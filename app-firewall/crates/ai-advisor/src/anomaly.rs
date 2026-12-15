//! Local offline anomaly scorer.
//!
//! Learns a per-app baseline from historical connection metadata:
//! destinations, ports, volume, and time of day. Flags deviations with a
//! score in \[0.0, 1.0\] and a human-readable reason.

use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};

use afw_core::event::ConnectionEvent;
use chrono::Timelike;
use serde::{Deserialize, Serialize};

use crate::provider::AdvisorRecommendation;

const SOURCE: &str = "local-anomaly";

/// Learned baseline for a single application.
#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq)]
pub struct AppBaseline {
    pub app_path: String,
    /// Distinct remote hosts observed.
    pub hosts: HashSet<String>,
    /// Distinct remote ports observed.
    pub ports: HashSet<u16>,
    /// Hours of day (0–23) in which traffic was observed.
    pub hours: HashSet<u32>,
    /// Running mean of bytes (when available).
    pub mean_bytes: f64,
    /// Running M2 for Welford variance of bytes.
    pub m2_bytes: f64,
    /// Number of observations that contributed to byte stats.
    pub byte_samples: u64,
    /// Total observations.
    pub observations: u64,
}

impl AppBaseline {
    pub fn new(app_path: impl Into<String>) -> Self {
        Self {
            app_path: app_path.into(),
            ..Default::default()
        }
    }

    pub fn observe(&mut self, event: &ConnectionEvent) {
        self.hosts.insert(normalize_host(&event.remote_host));
        self.ports.insert(event.remote_port);
        self.hours.insert(event.timestamp.hour());
        self.observations += 1;

        if let Some(bytes) = event.bytes {
            let x = bytes as f64;
            self.byte_samples += 1;
            let n = self.byte_samples as f64;
            let delta = x - self.mean_bytes;
            self.mean_bytes += delta / n;
            let delta2 = x - self.mean_bytes;
            self.m2_bytes += delta * delta2;
        }
    }

    pub fn stddev_bytes(&self) -> f64 {
        if self.byte_samples < 2 {
            return 0.0;
        }
        (self.m2_bytes / (self.byte_samples as f64 - 1.0)).sqrt()
    }

    /// Score how anomalous `event` is relative to this baseline.
    ///
    /// Returns `(score, reasons)` where score is 0.0 (normal) … 1.0 (highly anomalous).
    pub fn score_event(&self, event: &ConnectionEvent) -> (f64, Vec<String>) {
        if self.observations == 0 {
            return (
                0.15,
                vec!["no baseline yet; treating as mildly uncertain".into()],
            );
        }

        let mut score = 0.0_f64;
        let mut reasons = Vec::new();
        let host = normalize_host(&event.remote_host);

        if !self.hosts.contains(&host) {
            score += 0.35;
            reasons.push(format!("new destination host: {host}"));
        }
        if !self.ports.contains(&event.remote_port) {
            score += 0.25;
            reasons.push(format!("new remote port: {}", event.remote_port));
        }
        let hour = event.timestamp.hour();
        if !self.hours.contains(&hour) {
            score += 0.2;
            reasons.push(format!("unusual hour of day: {hour:02}:00"));
        }
        if let Some(bytes) = event.bytes {
            if self.byte_samples >= 5 {
                let std = self.stddev_bytes();
                if std > 0.0 {
                    let z = ((bytes as f64) - self.mean_bytes).abs() / std;
                    if z > 3.0 {
                        score += 0.3;
                        reasons.push(format!(
                            "volume anomaly: {bytes} bytes (z={z:.1}, mean={:.0})",
                            self.mean_bytes
                        ));
                    } else if z > 2.0 {
                        score += 0.15;
                        reasons.push(format!(
                            "elevated volume: {bytes} bytes (z={z:.1})"
                        ));
                    }
                } else if (bytes as f64) > self.mean_bytes * 10.0 && self.mean_bytes > 0.0 {
                    score += 0.25;
                    reasons.push(format!(
                        "volume spike: {bytes} vs mean {:.0}",
                        self.mean_bytes
                    ));
                }
            }
        }

        // Cold-start dampening: few observations → lower confidence.
        if self.observations < 5 {
            score *= 0.5;
            reasons.push(format!(
                "cold start ({}/5 observations)",
                self.observations
            ));
        }

        (score.clamp(0.0, 1.0), reasons)
    }
}

fn normalize_host(host: &str) -> String {
    host.trim().to_ascii_lowercase()
}

/// Collection of per-app baselines with optional JSON persistence.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct BaselineStore {
    apps: HashMap<String, AppBaseline>,
    #[serde(skip)]
    path: Option<PathBuf>,
}

impl BaselineStore {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn open(path: impl AsRef<Path>) -> std::io::Result<Self> {
        let path = path.as_ref().to_path_buf();
        let mut store = if path.exists() {
            let data = std::fs::read_to_string(&path)?;
            if data.trim().is_empty() {
                Self::new()
            } else {
                serde_json::from_str(&data).unwrap_or_default()
            }
        } else {
            if let Some(parent) = path.parent() {
                std::fs::create_dir_all(parent)?;
            }
            Self::new()
        };
        store.path = Some(path);
        Ok(store)
    }

    pub fn persist(&self) -> std::io::Result<()> {
        if let Some(ref path) = self.path {
            if let Some(parent) = path.parent() {
                std::fs::create_dir_all(parent)?;
            }
            let data = serde_json::to_string_pretty(self)
                .map_err(|e| std::io::Error::new(std::io::ErrorKind::InvalidData, e))?;
            std::fs::write(path, data)?;
        }
        Ok(())
    }

    fn key(app_path: &str) -> String {
        app_path.replace('\\', "/").to_ascii_lowercase()
    }

    pub fn observe(&mut self, event: &ConnectionEvent) {
        let key = Self::key(&event.app_path);
        let baseline = self
            .apps
            .entry(key)
            .or_insert_with(|| AppBaseline::new(&event.app_path));
        baseline.observe(event);
    }

    pub fn get(&self, app_path: &str) -> Option<&AppBaseline> {
        self.apps.get(&Self::key(app_path))
    }

    pub fn apps(&self) -> &HashMap<String, AppBaseline> {
        &self.apps
    }
}

/// Offline anomaly scorer that trains on observed events and advises on new ones.
#[derive(Debug, Default)]
pub struct AnomalyScorer {
    store: BaselineStore,
    /// Minimum score to suggest block (vs allow-with-caution).
    pub block_threshold: f64,
}

impl AnomalyScorer {
    pub fn new() -> Self {
        Self {
            store: BaselineStore::new(),
            block_threshold: 0.55,
        }
    }

    pub fn with_store(store: BaselineStore) -> Self {
        Self {
            store,
            block_threshold: 0.55,
        }
    }

    pub fn store(&self) -> &BaselineStore {
        &self.store
    }

    pub fn store_mut(&mut self) -> &mut BaselineStore {
        &mut self.store
    }

    /// Train on an event (call after the connection is known / allowed).
    pub fn learn(&mut self, event: &ConnectionEvent) {
        self.store.observe(event);
    }

    /// Produce a recommendation for a pending connection **without** updating the baseline.
    pub fn advise(&self, event: &ConnectionEvent) -> AdvisorRecommendation {
        let (score, reasons) = match self.store.get(&event.app_path) {
            Some(b) => b.score_event(event),
            None => (
                0.2,
                vec!["unknown application; no baseline".into()],
            ),
        };

        let reason = if reasons.is_empty() {
            "within learned baseline".into()
        } else {
            reasons.join("; ")
        };

        if score >= self.block_threshold {
            AdvisorRecommendation::block(score, reason, SOURCE)
        } else {
            AdvisorRecommendation::allow(score, reason, SOURCE)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use afw_core::event::{ConnectionDirection, ConnectionEvent};
    use chrono::{TimeZone, Utc};
    use tempfile::tempdir;

    fn ev(app: &str, host: &str, port: u16, hour: u32, bytes: Option<u64>) -> ConnectionEvent {
        let mut e = ConnectionEvent::new(app, ConnectionDirection::Outbound, host, port);
        e.timestamp = Utc.with_ymd_and_hms(2024, 6, 15, hour, 0, 0).unwrap();
        e.bytes = bytes;
        e
    }

    #[test]
    fn learns_baseline_and_flags_new_host() {
        let mut scorer = AnomalyScorer::new();
        for _ in 0..10 {
            scorer.learn(&ev("/bin/browser", "cdn.example.com", 443, 14, Some(1500)));
        }
        let normal = scorer.advise(&ev("/bin/browser", "cdn.example.com", 443, 14, Some(1600)));
        assert!(!normal.suggests_block(), "score={}", normal.score);

        let weird = scorer.advise(&ev("/bin/browser", "evil.example.net", 4443, 3, Some(50_000)));
        assert!(weird.suggests_block(), "score={} reason={}", weird.score, weird.reason);
        assert!(weird.reason.contains("new destination"));
    }

    #[test]
    fn cold_start_dampens_score() {
        let mut scorer = AnomalyScorer::new();
        scorer.learn(&ev("/bin/app", "a.com", 80, 10, Some(100)));
        let rec = scorer.advise(&ev("/bin/app", "brand-new.com", 9999, 2, Some(100)));
        // With only 1 observation, dampening should keep score moderate.
        assert!(rec.score < 0.55, "score={}", rec.score);
        assert!(rec.reason.contains("cold start"));
    }

    #[test]
    fn volume_anomaly_detected() {
        let mut baseline = AppBaseline::new("/bin/sync");
        for _ in 0..20 {
            let e = ev("/bin/sync", "backup.local", 873, 2, Some(1000));
            baseline.observe(&e);
        }
        let spike = ev("/bin/sync", "backup.local", 873, 2, Some(100_000));
        let (score, reasons) = baseline.score_event(&spike);
        assert!(score > 0.2, "score={score}");
        assert!(reasons.iter().any(|r| r.contains("volume")));
    }

    #[test]
    fn unknown_app_mild_uncertainty() {
        let scorer = AnomalyScorer::new();
        let rec = scorer.advise(&ev("/bin/never-seen", "x.com", 443, 12, None));
        assert!(!rec.suggests_block());
        assert!(rec.reason.contains("no baseline") || rec.reason.contains("unknown"));
    }

    #[test]
    fn baseline_store_persists() {
        let dir = tempdir().unwrap();
        let path = dir.path().join("baselines.json");
        {
            let mut store = BaselineStore::open(&path).unwrap();
            store.observe(&ev("/Bin/App", "h.com", 443, 9, Some(10)));
            store.persist().unwrap();
        }
        let store = BaselineStore::open(&path).unwrap();
        assert!(store.get("/bin/app").is_some());
        assert_eq!(store.get("/bin/app").unwrap().observations, 1);
    }

    #[test]
    fn new_port_contributes_to_score() {
        let mut baseline = AppBaseline::new("/bin/x");
        for _ in 0..8 {
            baseline.observe(&ev("/bin/x", "h.com", 443, 12, Some(100)));
        }
        let (score, reasons) = baseline.score_event(&ev("/bin/x", "h.com", 22, 12, Some(100)));
        assert!(score >= 0.25);
        assert!(reasons.iter().any(|r| r.contains("port")));
    }
}

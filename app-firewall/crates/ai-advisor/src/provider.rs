use serde::{Deserialize, Serialize};
use thiserror::Error;

use afw_core::event::ConnectionEvent;

/// Suggested action from an advisor (never applied automatically unless user opts in).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct AdvisorRecommendation {
    /// Suggested action: "allow" or "block".
    pub suggest: String,
    /// Confidence / anomaly score in \[0.0, 1.0\].
    pub score: f64,
    /// Human-readable reason (localized by the UI if needed).
    pub reason: String,
    /// Provider id (e.g. "local-anomaly", "llm-reputation").
    pub source: String,
}

impl AdvisorRecommendation {
    pub fn allow(score: f64, reason: impl Into<String>, source: impl Into<String>) -> Self {
        Self {
            suggest: "allow".into(),
            score: score.clamp(0.0, 1.0),
            reason: reason.into(),
            source: source.into(),
        }
    }

    pub fn block(score: f64, reason: impl Into<String>, source: impl Into<String>) -> Self {
        Self {
            suggest: "block".into(),
            score: score.clamp(0.0, 1.0),
            reason: reason.into(),
            source: source.into(),
        }
    }

    pub fn suggests_block(&self) -> bool {
        self.suggest.eq_ignore_ascii_case("block")
    }
}

#[derive(Debug, Error)]
pub enum ProviderError {
    #[error("provider disabled")]
    Disabled,
    #[error("provider error: {0}")]
    Message(String),
}

/// Pluggable reputation / LLM provider.
///
/// Implementations **must** receive only connection metadata (see [`ConnectionEvent`]),
/// never payloads, process memory, or file contents beyond the app path/hash already
/// present on the event.
pub trait ReputationProvider: Send + Sync {
    fn name(&self) -> &str;

    /// Returns a recommendation, or `None` if the provider has no opinion.
    fn advise(
        &self,
        event: &ConnectionEvent,
    ) -> Result<Option<AdvisorRecommendation>, ProviderError>;
}

/// No-op provider used when remote AI is off (default).
#[derive(Debug, Default, Clone)]
pub struct NullProvider;

impl ReputationProvider for NullProvider {
    fn name(&self) -> &str {
        "null"
    }

    fn advise(
        &self,
        _event: &ConnectionEvent,
    ) -> Result<Option<AdvisorRecommendation>, ProviderError> {
        Ok(None)
    }
}

/// Optional LLM / cloud reputation provider interface.
///
/// This MVP ships a **stub** that refuses to call the network unless explicitly
/// configured. Wire a real HTTP client behind this type in a future release.
///
/// Privacy contract: only connection metadata fields may be sent — never payloads.
#[derive(Debug, Clone)]
pub struct LlmReputationProvider {
    pub endpoint: Option<String>,
    pub api_key_env: String,
    pub enabled: bool,
}

impl Default for LlmReputationProvider {
    fn default() -> Self {
        Self {
            endpoint: None,
            api_key_env: "AFW_LLM_API_KEY".into(),
            enabled: false,
        }
    }
}

impl ReputationProvider for LlmReputationProvider {
    fn name(&self) -> &str {
        "llm-reputation"
    }

    fn advise(
        &self,
        event: &ConnectionEvent,
    ) -> Result<Option<AdvisorRecommendation>, ProviderError> {
        if !self.enabled {
            return Err(ProviderError::Disabled);
        }
        if self.endpoint.is_none() {
            return Err(ProviderError::Message(
                "no endpoint configured for LLM provider".into(),
            ));
        }
        // Privacy: only metadata fields are eligible for a future HTTP body.
        // We intentionally do not perform any network I/O in this MVP stub.
        let _metadata = serde_json::json!({
            "app_path": event.app_path,
            "app_hash": event.app_hash,
            "direction": event.direction,
            "remote_host": event.remote_host,
            "remote_port": event.remote_port,
            "protocol": event.protocol,
            "bytes": event.bytes,
            // Explicitly omitted: payloads, headers, bodies, file contents.
        });
        Ok(Some(AdvisorRecommendation::allow(
            0.5,
            "LLM provider stub: no remote call performed (configure and implement HTTP client)",
            self.name(),
        )))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use afw_core::event::{ConnectionDirection, ConnectionEvent};

    #[test]
    fn null_provider_silent() {
        let p = NullProvider;
        let ev = ConnectionEvent::new("/bin/a", ConnectionDirection::Outbound, "1.1.1.1", 443);
        assert!(p.advise(&ev).unwrap().is_none());
    }

    #[test]
    fn llm_disabled_by_default() {
        let p = LlmReputationProvider::default();
        let ev = ConnectionEvent::new("/bin/a", ConnectionDirection::Outbound, "1.1.1.1", 443);
        assert!(matches!(p.advise(&ev), Err(ProviderError::Disabled)));
    }

    #[test]
    fn recommendation_helpers() {
        let r = AdvisorRecommendation::block(1.5, "bad", "test");
        assert!(r.suggests_block());
        assert_eq!(r.score, 1.0);
    }
}

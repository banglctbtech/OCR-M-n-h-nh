use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

/// Direction of a network connection relative to the local host.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ConnectionDirection {
    Outbound,
    Inbound,
}

impl ConnectionDirection {
    pub fn as_str(self) -> &'static str {
        match self {
            ConnectionDirection::Outbound => "outbound",
            ConnectionDirection::Inbound => "inbound",
        }
    }

    pub fn parse(s: &str) -> Option<Self> {
        match s.to_ascii_lowercase().as_str() {
            "outbound" | "out" => Some(ConnectionDirection::Outbound),
            "inbound" | "in" => Some(ConnectionDirection::Inbound),
            _ => None,
        }
    }
}

/// Lifecycle status of a observed connection.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ConnectionStatus {
    /// Detected; decision pending or not yet applied.
    Pending,
    Allowed,
    Blocked,
    /// Dropped by the network stack / filter before a user decision.
    Dropped,
}

/// A single observed connection attempt (metadata only — never payloads).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ConnectionEvent {
    pub id: String,
    pub timestamp: DateTime<Utc>,
    pub app_path: String,
    pub app_hash: Option<String>,
    pub direction: ConnectionDirection,
    pub remote_host: String,
    pub remote_port: u16,
    pub local_port: Option<u16>,
    pub protocol: String,
    /// Approximate byte volume if known (for anomaly scoring).
    pub bytes: Option<u64>,
    pub status: ConnectionStatus,
    /// Rule id that decided this event, if any.
    pub decided_by: Option<String>,
    pub note: Option<String>,
}

impl ConnectionEvent {
    pub fn new(
        app_path: impl Into<String>,
        direction: ConnectionDirection,
        remote_host: impl Into<String>,
        remote_port: u16,
    ) -> Self {
        Self {
            id: Uuid::new_v4().to_string(),
            timestamp: Utc::now(),
            app_path: app_path.into(),
            app_hash: None,
            direction,
            remote_host: remote_host.into(),
            remote_port,
            local_port: None,
            protocol: "tcp".into(),
            bytes: None,
            status: ConnectionStatus::Pending,
            decided_by: None,
            note: None,
        }
    }

    pub fn with_hash(mut self, hash: impl Into<String>) -> Self {
        self.app_hash = Some(hash.into());
        self
    }

    pub fn with_protocol(mut self, protocol: impl Into<String>) -> Self {
        self.protocol = protocol.into();
        self
    }

    pub fn with_bytes(mut self, bytes: u64) -> Self {
        self.bytes = Some(bytes);
        self
    }

    pub fn with_local_port(mut self, port: u16) -> Self {
        self.local_port = Some(port);
        self
    }

    pub fn hour_of_day(&self) -> u32 {
        self.timestamp.hour()
    }
}

use chrono::Timelike;

/// In-memory connection event log (also serializable for persistence).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EventLog {
    events: Vec<ConnectionEvent>,
    #[serde(default = "default_max_entries")]
    max_entries: usize,
}

fn default_max_entries() -> usize {
    10_000
}

impl Default for EventLog {
    fn default() -> Self {
        Self::new(default_max_entries())
    }
}

impl EventLog {
    pub fn new(max_entries: usize) -> Self {
        Self {
            events: Vec::new(),
            max_entries: max_entries.max(1),
        }
    }

    pub fn record(&mut self, event: ConnectionEvent) {
        self.events.push(event);
        if self.events.len() > self.max_entries {
            let excess = self.events.len() - self.max_entries;
            self.events.drain(0..excess);
        }
    }

    pub fn update_status(
        &mut self,
        event_id: &str,
        status: ConnectionStatus,
        decided_by: Option<String>,
        note: Option<String>,
    ) -> bool {
        if let Some(ev) = self.events.iter_mut().find(|e| e.id == event_id) {
            ev.status = status;
            ev.decided_by = decided_by;
            if note.is_some() {
                ev.note = note;
            }
            return true;
        }
        false
    }

    pub fn list(&self) -> &[ConnectionEvent] {
        &self.events
    }

    pub fn list_for_app(&self, app_path: &str) -> Vec<&ConnectionEvent> {
        self.events
            .iter()
            .filter(|e| e.app_path.eq_ignore_ascii_case(app_path))
            .collect()
    }

    pub fn clear(&mut self) {
        self.events.clear();
    }

    pub fn len(&self) -> usize {
        self.events.len()
    }

    pub fn is_empty(&self) -> bool {
        self.events.is_empty()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn event_log_trims_to_max() {
        let mut log = EventLog::new(3);
        for i in 0..5 {
            log.record(ConnectionEvent::new(
                format!("/bin/app{i}"),
                ConnectionDirection::Outbound,
                "1.1.1.1",
                443,
            ));
        }
        assert_eq!(log.len(), 3);
        assert!(log.list()[0].app_path.ends_with("app2"));
    }

    #[test]
    fn update_status_works() {
        let mut log = EventLog::new(10);
        let ev = ConnectionEvent::new("/bin/curl", ConnectionDirection::Outbound, "8.8.8.8", 53);
        let id = ev.id.clone();
        log.record(ev);
        assert!(log.update_status(
            &id,
            ConnectionStatus::Allowed,
            Some("rule-1".into()),
            Some("ok".into())
        ));
        let stored = &log.list()[0];
        assert_eq!(stored.status, ConnectionStatus::Allowed);
        assert_eq!(stored.decided_by.as_deref(), Some("rule-1"));
    }

    #[test]
    fn direction_parse() {
        assert_eq!(
            ConnectionDirection::parse("out"),
            Some(ConnectionDirection::Outbound)
        );
        assert_eq!(
            ConnectionDirection::parse("INBOUND"),
            Some(ConnectionDirection::Inbound)
        );
        assert_eq!(ConnectionDirection::parse("sideways"), None);
    }
}

use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::event::ConnectionDirection;

/// Unique identifier for a firewall rule.
#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub struct RuleId(pub String);

impl RuleId {
    pub fn new() -> Self {
        Self(Uuid::new_v4().to_string())
    }
}

impl Default for RuleId {
    fn default() -> Self {
        Self::new()
    }
}

impl std::fmt::Display for RuleId {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}", self.0)
    }
}

/// What to do when a rule matches.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Action {
    Allow,
    Block,
    Ask,
}

impl Action {
    pub fn as_str(self) -> &'static str {
        match self {
            Action::Allow => "allow",
            Action::Block => "block",
            Action::Ask => "ask",
        }
    }

    pub fn parse(s: &str) -> Option<Self> {
        match s.to_ascii_lowercase().as_str() {
            "allow" => Some(Action::Allow),
            "block" => Some(Action::Block),
            "ask" => Some(Action::Ask),
            _ => None,
        }
    }
}

/// Scope filters that refine when a rule applies.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct RuleScope {
    /// Optional remote host (IP or hostname). `None` = any host.
    pub remote_host: Option<String>,
    /// Optional remote port. `None` = any port.
    pub remote_port: Option<u16>,
    /// Optional direction. `None` = both directions.
    pub direction: Option<ConnectionDirection>,
}

impl RuleScope {
    pub fn any() -> Self {
        Self::default()
    }

    pub fn matches(&self, host: &str, port: u16, direction: ConnectionDirection) -> bool {
        if let Some(ref expected) = self.remote_host {
            if !hosts_equal(expected, host) {
                return false;
            }
        }
        if let Some(expected) = self.remote_port {
            if expected != port {
                return false;
            }
        }
        if let Some(expected) = self.direction {
            if expected != direction {
                return false;
            }
        }
        true
    }
}

fn hosts_equal(a: &str, b: &str) -> bool {
    a.eq_ignore_ascii_case(b)
}

/// A persisted firewall rule keyed primarily by application identity.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Rule {
    pub id: RuleId,
    /// Absolute path of the application binary.
    pub app_path: String,
    /// Optional SHA-256 hex digest of the binary (content binding).
    pub app_hash: Option<String>,
    pub action: Action,
    pub scope: RuleScope,
    /// Human-readable note (e.g. reason from user or AI).
    pub note: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    /// Priority: higher wins when multiple rules match. Default 0.
    pub priority: i32,
}

impl Rule {
    pub fn new(app_path: impl Into<String>, action: Action) -> Self {
        let now = Utc::now();
        Self {
            id: RuleId::new(),
            app_path: app_path.into(),
            app_hash: None,
            action,
            scope: RuleScope::any(),
            note: None,
            created_at: now,
            updated_at: now,
            priority: 0,
        }
    }

    pub fn with_hash(mut self, hash: impl Into<String>) -> Self {
        self.app_hash = Some(hash.into());
        self
    }

    pub fn with_scope(mut self, scope: RuleScope) -> Self {
        self.scope = scope;
        self
    }

    pub fn with_note(mut self, note: impl Into<String>) -> Self {
        self.note = Some(note.into());
        self
    }

    pub fn with_priority(mut self, priority: i32) -> Self {
        self.priority = priority;
        self
    }

    /// Does this rule apply to the given connection identity?
    pub fn matches_app(&self, app_path: &str, app_hash: Option<&str>) -> bool {
        if !paths_equal(&self.app_path, app_path) {
            return false;
        }
        // If the rule binds a hash, the connection must present the same hash.
        if let Some(ref expected) = self.app_hash {
            match app_hash {
                Some(h) if hashes_equal(expected, h) => {}
                _ => return false,
            }
        }
        true
    }
}

fn paths_equal(a: &str, b: &str) -> bool {
    // Normalize for cross-platform tests: case-insensitive on Windows-style paths.
    let a = a.replace('\\', "/");
    let b = b.replace('\\', "/");
    a.eq_ignore_ascii_case(&b)
}

fn hashes_equal(a: &str, b: &str) -> bool {
    a.eq_ignore_ascii_case(b)
}

/// Result of matching a connection against the rule set.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct RuleMatch {
    pub rule: Rule,
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::event::ConnectionDirection;

    #[test]
    fn scope_any_matches_everything() {
        let scope = RuleScope::any();
        assert!(scope.matches("1.2.3.4", 443, ConnectionDirection::Outbound));
        assert!(scope.matches("example.com", 80, ConnectionDirection::Inbound));
    }

    #[test]
    fn scope_filters_host_port_direction() {
        let scope = RuleScope {
            remote_host: Some("api.example.com".into()),
            remote_port: Some(443),
            direction: Some(ConnectionDirection::Outbound),
        };
        assert!(scope.matches("api.example.com", 443, ConnectionDirection::Outbound));
        assert!(!scope.matches("other.com", 443, ConnectionDirection::Outbound));
        assert!(!scope.matches("api.example.com", 80, ConnectionDirection::Outbound));
        assert!(!scope.matches("api.example.com", 443, ConnectionDirection::Inbound));
    }

    #[test]
    fn rule_matches_app_path_case_insensitive() {
        let rule = Rule::new(r"C:\Program Files\App\app.exe", Action::Allow);
        assert!(rule.matches_app(r"c:\program files\app\app.exe", None));
        assert!(!rule.matches_app(r"C:\Other\app.exe", None));
    }

    #[test]
    fn rule_hash_binding() {
        let rule = Rule::new("/usr/bin/curl", Action::Allow).with_hash("abc123");
        assert!(rule.matches_app("/usr/bin/curl", Some("ABC123")));
        assert!(!rule.matches_app("/usr/bin/curl", Some("deadbeef")));
        assert!(!rule.matches_app("/usr/bin/curl", None));
    }

    #[test]
    fn action_parse_roundtrip() {
        assert_eq!(Action::parse("allow"), Some(Action::Allow));
        assert_eq!(Action::parse("BLOCK"), Some(Action::Block));
        assert_eq!(Action::parse("Ask"), Some(Action::Ask));
        assert_eq!(Action::parse("maybe"), None);
        assert_eq!(Action::Allow.as_str(), "allow");
    }
}

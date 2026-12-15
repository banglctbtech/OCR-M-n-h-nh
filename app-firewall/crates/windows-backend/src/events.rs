//! Net event model for WFP event subscription.
//!
//! On Windows, `FwpmNetEventSubscribe0` (or newer) delivers classify drops /
//! allows. Here we define the mapped user-mode event used by the decision
//! engine and CLI prompt loop.

use afw_core::event::{ConnectionDirection, ConnectionEvent, ConnectionStatus};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum NetEventKind {
    ClassifyAllow,
    ClassifyDrop,
    AbilityDisabledByPolicy,
    Unknown,
}

/// A network event observed via WFP subscription (metadata only).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ObservedNetEvent {
    pub kind: NetEventKind,
    pub app_path: String,
    pub direction: ConnectionDirection,
    pub remote_host: String,
    pub remote_port: u16,
    pub local_port: Option<u16>,
    pub protocol: String,
}

impl ObservedNetEvent {
    pub fn to_connection_event(&self) -> ConnectionEvent {
        let status = match self.kind {
            NetEventKind::ClassifyAllow => ConnectionStatus::Allowed,
            NetEventKind::ClassifyDrop => ConnectionStatus::Dropped,
            _ => ConnectionStatus::Pending,
        };
        let mut ev = ConnectionEvent::new(
            &self.app_path,
            self.direction,
            &self.remote_host,
            self.remote_port,
        )
        .with_protocol(&self.protocol);
        if let Some(lp) = self.local_port {
            ev = ev.with_local_port(lp);
        }
        ev.status = status;
        ev
    }

    /// Drops on unknown apps are the primary signal for the MVP prompt loop.
    pub fn should_prompt(&self) -> bool {
        matches!(self.kind, NetEventKind::ClassifyDrop)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn drop_maps_to_prompt() {
        let obs = ObservedNetEvent {
            kind: NetEventKind::ClassifyDrop,
            app_path: r"C:\App\app.exe".into(),
            direction: ConnectionDirection::Outbound,
            remote_host: "10.0.0.1".into(),
            remote_port: 443,
            local_port: Some(50000),
            protocol: "tcp".into(),
        };
        assert!(obs.should_prompt());
        let ev = obs.to_connection_event();
        assert_eq!(ev.status, ConnectionStatus::Dropped);
        assert_eq!(ev.remote_port, 443);
    }

    #[test]
    fn allow_does_not_prompt() {
        let obs = ObservedNetEvent {
            kind: NetEventKind::ClassifyAllow,
            app_path: r"C:\App\app.exe".into(),
            direction: ConnectionDirection::Inbound,
            remote_host: "10.0.0.2".into(),
            remote_port: 80,
            local_port: None,
            protocol: "tcp".into(),
        };
        assert!(!obs.should_prompt());
    }
}

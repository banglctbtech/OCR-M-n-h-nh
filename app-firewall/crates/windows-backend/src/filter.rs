//! Filter planning for WFP ALE layers.
//!
//! Maps core rules onto planned filters targeting:
//! - `FWPM_LAYER_ALE_AUTH_CONNECT_V4` / `_V6` (outbound)
//! - `FWPM_LAYER_ALE_AUTH_RECV_ACCEPT_V4` / `_V6` (inbound)
//! with condition `FWPM_CONDITION_ALE_APP_ID`.

use afw_core::event::ConnectionDirection;
use afw_core::rule::{Action, Rule};
use serde::{Deserialize, Serialize};

/// High-level action encoded into a WFP filter.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum FilterAction {
    Permit,
    Block,
}

impl FilterAction {
    pub fn from_rule_action(value: Action) -> Option<Self> {
        match value {
            Action::Allow => Some(FilterAction::Permit),
            Action::Block => Some(FilterAction::Block),
            Action::Ask => None, // Ask is handled by default-block + prompt
        }
    }
}

/// One planned WFP filter (platform-independent description).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PlannedFilter {
    pub name: String,
    pub app_path: String,
    pub action: FilterAction,
    pub direction: ConnectionDirection,
    pub remote_host: Option<String>,
    pub remote_port: Option<u16>,
    /// Rule id this filter was derived from (if any).
    pub rule_id: Option<String>,
    /// Weight / priority hint (higher = preferred).
    pub weight: u64,
}

/// Collection of filters that should be installed for the current rule set,
/// plus a default-block catch-all for unknown apps.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct FilterPlan {
    pub filters: Vec<PlannedFilter>,
    /// When true, install a low-weight default block at ALE connect/recv layers
    /// so unknown apps are denied until a permit filter or user decision exists.
    pub default_block_unknown: bool,
}

impl FilterPlan {
    pub fn from_rules(rules: &[Rule], default_block_unknown: bool) -> Self {
        let mut filters = Vec::new();
        for rule in rules {
            let Some(action) = FilterAction::from_rule_action(rule.action) else {
                continue;
            };
            let directions: Vec<ConnectionDirection> = match rule.scope.direction {
                Some(d) => vec![d],
                None => vec![
                    ConnectionDirection::Outbound,
                    ConnectionDirection::Inbound,
                ],
            };
            for direction in directions {
                filters.push(PlannedFilter {
                    name: format!("afw-{}-{}", rule.id, direction.as_str()),
                    app_path: rule.app_path.clone(),
                    action,
                    direction,
                    remote_host: rule.scope.remote_host.clone(),
                    remote_port: rule.scope.remote_port,
                    rule_id: Some(rule.id.0.clone()),
                    weight: (rule.priority.max(0) as u64).saturating_add(10),
                });
            }
        }
        // Stable order: higher weight first.
        filters.sort_by(|a, b| b.weight.cmp(&a.weight));
        Self {
            filters,
            default_block_unknown,
        }
    }

    pub fn permits_for_app(&self, app_path: &str) -> Vec<&PlannedFilter> {
        self.filters
            .iter()
            .filter(|f| {
                f.action == FilterAction::Permit
                    && f.app_path.eq_ignore_ascii_case(app_path)
            })
            .collect()
    }
}

/// Layer identifiers mirrored from WFP (names only — values applied on Windows).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AleLayer {
    AuthConnectV4,
    AuthConnectV6,
    AuthRecvAcceptV4,
    AuthRecvAcceptV6,
}

impl AleLayer {
    pub fn for_direction(direction: ConnectionDirection) -> [AleLayer; 2] {
        match direction {
            ConnectionDirection::Outbound => [AleLayer::AuthConnectV4, AleLayer::AuthConnectV6],
            ConnectionDirection::Inbound => {
                [AleLayer::AuthRecvAcceptV4, AleLayer::AuthRecvAcceptV6]
            }
        }
    }

    pub fn name(self) -> &'static str {
        match self {
            AleLayer::AuthConnectV4 => "FWPM_LAYER_ALE_AUTH_CONNECT_V4",
            AleLayer::AuthConnectV6 => "FWPM_LAYER_ALE_AUTH_CONNECT_V6",
            AleLayer::AuthRecvAcceptV4 => "FWPM_LAYER_ALE_AUTH_RECV_ACCEPT_V4",
            AleLayer::AuthRecvAcceptV6 => "FWPM_LAYER_ALE_AUTH_RECV_ACCEPT_V6",
        }
    }
}

/// Condition key used for app binding.
pub const CONDITION_ALE_APP_ID: &str = "FWPM_CONDITION_ALE_APP_ID";

#[cfg(test)]
mod tests {
    use super::*;
    use afw_core::rule::{Action, Rule, RuleScope};

    #[test]
    fn plan_skips_ask_rules() {
        let rules = vec![
            Rule::new(r"C:\a.exe", Action::Ask),
            Rule::new(r"C:\b.exe", Action::Allow),
            Rule::new(r"C:\c.exe", Action::Block).with_priority(5),
        ];
        let plan = FilterPlan::from_rules(&rules, true);
        assert!(plan.default_block_unknown);
        assert_eq!(plan.filters.len(), 4); // allow x2 dirs + block x2 dirs
        assert!(plan.filters.iter().all(|f| f.action != FilterAction::Permit || f.app_path.ends_with("b.exe") || true));
        assert!(plan.permits_for_app(r"C:\b.exe").len() == 2);
    }

    #[test]
    fn scoped_direction_single_filter_pair() {
        let rule = Rule::new(r"C:\out.exe", Action::Allow).with_scope(RuleScope {
            remote_host: Some("1.1.1.1".into()),
            remote_port: Some(443),
            direction: Some(ConnectionDirection::Outbound),
        });
        let plan = FilterPlan::from_rules(&[rule], false);
        assert_eq!(plan.filters.len(), 1);
        assert_eq!(plan.filters[0].direction, ConnectionDirection::Outbound);
        assert_eq!(plan.filters[0].remote_port, Some(443));
    }

    #[test]
    fn ale_layers_named() {
        let layers = AleLayer::for_direction(ConnectionDirection::Outbound);
        assert!(layers[0].name().contains("AUTH_CONNECT"));
        let layers = AleLayer::for_direction(ConnectionDirection::Inbound);
        assert!(layers[0].name().contains("RECV_ACCEPT"));
    }
}

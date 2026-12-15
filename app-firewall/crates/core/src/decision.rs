//! Decision flow: match rules → allow / block / ask the user.

use serde::{Deserialize, Serialize};

use crate::error::Result;
use crate::event::{ConnectionDirection, ConnectionEvent, ConnectionStatus, EventLog};
use crate::rule::{Action, Rule, RuleId, RuleScope};
use crate::store::RuleStore;

/// Request describing a connection that needs a decision.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct DecisionRequest {
    pub app_path: String,
    pub app_hash: Option<String>,
    pub direction: ConnectionDirection,
    pub remote_host: String,
    pub remote_port: u16,
    pub protocol: String,
    pub bytes: Option<u64>,
}

impl DecisionRequest {
    pub fn to_event(&self) -> ConnectionEvent {
        let mut ev = ConnectionEvent::new(
            &self.app_path,
            self.direction,
            &self.remote_host,
            self.remote_port,
        )
        .with_protocol(&self.protocol);
        if let Some(ref h) = self.app_hash {
            ev = ev.with_hash(h);
        }
        if let Some(b) = self.bytes {
            ev = ev.with_bytes(b);
        }
        ev
    }
}

/// Outcome of evaluating a connection against the rule set.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum DecisionOutcome {
    Allow { rule_id: RuleId },
    Block { rule_id: RuleId },
    /// No decisive rule — UI must prompt the user.
    Ask {
        event: ConnectionEvent,
        /// Soft hints from matching Ask rules (if any).
        hint_rule_ids: Vec<RuleId>,
    },
}

/// User response to an Ask prompt.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum PromptResponse {
    AllowOnce,
    BlockOnce,
    /// Persist an Allow rule for this app (+ optional scope).
    AlwaysAllow,
    /// Persist a Block rule for this app (+ optional scope).
    AlwaysBlock,
}

/// Coordinates rule lookup, event logging, and persistence of "always" answers.
pub struct DecisionEngine<S: RuleStore> {
    store: S,
    events: EventLog,
    /// Default action when no rule matches. MVP defaults to Ask.
    default_action: Action,
}

impl<S: RuleStore> DecisionEngine<S> {
    pub fn new(store: S) -> Self {
        Self {
            store,
            events: EventLog::new(10_000),
            default_action: Action::Ask,
        }
    }

    pub fn with_event_capacity(mut self, max: usize) -> Self {
        self.events = EventLog::new(max);
        self
    }

    pub fn store(&self) -> &S {
        &self.store
    }

    pub fn store_mut(&mut self) -> &mut S {
        &mut self.store
    }

    pub fn events(&self) -> &EventLog {
        &self.events
    }

    pub fn events_mut(&mut self) -> &mut EventLog {
        &mut self.events
    }

    /// Evaluate a connection. Records a Pending event; updates status for
    /// Allow/Block. Ask leaves the event Pending for the UI to resolve.
    pub fn evaluate(&mut self, req: &DecisionRequest) -> Result<DecisionOutcome> {
        let mut event = req.to_event();
        let matches = self.store.find_matching(
            &req.app_path,
            req.app_hash.as_deref(),
            &req.remote_host,
            req.remote_port,
            req.direction,
        )?;

        // Prefer first non-Ask match by priority (already sorted).
        for rule in &matches {
            match rule.action {
                Action::Allow => {
                    event.status = ConnectionStatus::Allowed;
                    event.decided_by = Some(rule.id.0.clone());
                    let rule_id = rule.id.clone();
                    self.events.record(event);
                    return Ok(DecisionOutcome::Allow { rule_id });
                }
                Action::Block => {
                    event.status = ConnectionStatus::Blocked;
                    event.decided_by = Some(rule.id.0.clone());
                    let rule_id = rule.id.clone();
                    self.events.record(event);
                    return Ok(DecisionOutcome::Block { rule_id });
                }
                Action::Ask => continue,
            }
        }

        let hint_rule_ids: Vec<RuleId> = matches
            .iter()
            .filter(|r| r.action == Action::Ask)
            .map(|r| r.id.clone())
            .collect();

        // No decisive rule — fall through to default.
        match self.default_action {
            Action::Allow => {
                event.status = ConnectionStatus::Allowed;
                self.events.record(event);
                Ok(DecisionOutcome::Allow {
                    rule_id: RuleId("default-allow".into()),
                })
            }
            Action::Block => {
                event.status = ConnectionStatus::Blocked;
                self.events.record(event);
                Ok(DecisionOutcome::Block {
                    rule_id: RuleId("default-block".into()),
                })
            }
            Action::Ask => {
                event.status = ConnectionStatus::Pending;
                let outcome = DecisionOutcome::Ask {
                    event: event.clone(),
                    hint_rule_ids,
                };
                self.events.record(event);
                Ok(outcome)
            }
        }
    }

    /// Apply a user prompt response. Optionally remembers a durable rule.
    pub fn apply_prompt(
        &mut self,
        event: &ConnectionEvent,
        response: PromptResponse,
        remember_scope: RuleScope,
    ) -> Result<DecisionOutcome> {
        match response {
            PromptResponse::AllowOnce => {
                self.events.update_status(
                    &event.id,
                    ConnectionStatus::Allowed,
                    Some("once".into()),
                    None,
                );
                Ok(DecisionOutcome::Allow {
                    rule_id: RuleId("once-allow".into()),
                })
            }
            PromptResponse::BlockOnce => {
                self.events.update_status(
                    &event.id,
                    ConnectionStatus::Blocked,
                    Some("once".into()),
                    None,
                );
                Ok(DecisionOutcome::Block {
                    rule_id: RuleId("once-block".into()),
                })
            }
            PromptResponse::AlwaysAllow => {
                let rule = Rule::new(&event.app_path, Action::Allow)
                    .with_scope(remember_scope)
                    .with_note("user: always allow");
                let rule = if let Some(ref h) = event.app_hash {
                    rule.with_hash(h)
                } else {
                    rule
                };
                let rule_id = rule.id.clone();
                self.store.upsert(rule)?;
                self.events.update_status(
                    &event.id,
                    ConnectionStatus::Allowed,
                    Some(rule_id.0.clone()),
                    None,
                );
                Ok(DecisionOutcome::Allow { rule_id })
            }
            PromptResponse::AlwaysBlock => {
                let rule = Rule::new(&event.app_path, Action::Block)
                    .with_scope(remember_scope)
                    .with_note("user: always block");
                let rule = if let Some(ref h) = event.app_hash {
                    rule.with_hash(h)
                } else {
                    rule
                };
                let rule_id = rule.id.clone();
                self.store.upsert(rule)?;
                self.events.update_status(
                    &event.id,
                    ConnectionStatus::Blocked,
                    Some(rule_id.0.clone()),
                    None,
                );
                Ok(DecisionOutcome::Block { rule_id })
            }
        }
    }

    pub fn add_rule(&mut self, rule: Rule) -> Result<()> {
        self.store.upsert(rule)
    }

    pub fn remove_rule(&mut self, id: &RuleId) -> Result<bool> {
        self.store.remove(id)
    }

    pub fn list_rules(&self) -> Result<Vec<Rule>> {
        self.store.list()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::store::SqliteRuleStore;

    fn req(app: &str, host: &str, port: u16) -> DecisionRequest {
        DecisionRequest {
            app_path: app.into(),
            app_hash: None,
            direction: ConnectionDirection::Outbound,
            remote_host: host.into(),
            remote_port: port,
            protocol: "tcp".into(),
            bytes: Some(1200),
        }
    }

    #[test]
    fn unknown_app_asks() {
        let store = SqliteRuleStore::open_in_memory().unwrap();
        let mut engine = DecisionEngine::new(store);
        let outcome = engine.evaluate(&req("/bin/unknown", "1.1.1.1", 443)).unwrap();
        assert!(matches!(outcome, DecisionOutcome::Ask { .. }));
        assert_eq!(engine.events().len(), 1);
        assert_eq!(engine.events().list()[0].status, ConnectionStatus::Pending);
    }

    #[test]
    fn allow_rule_short_circuits() {
        let store = SqliteRuleStore::open_in_memory().unwrap();
        let mut engine = DecisionEngine::new(store);
        engine
            .add_rule(Rule::new("/bin/curl", Action::Allow))
            .unwrap();
        let outcome = engine.evaluate(&req("/bin/curl", "1.1.1.1", 443)).unwrap();
        assert!(matches!(outcome, DecisionOutcome::Allow { .. }));
    }

    #[test]
    fn block_rule_short_circuits() {
        let store = SqliteRuleStore::open_in_memory().unwrap();
        let mut engine = DecisionEngine::new(store);
        engine
            .add_rule(Rule::new("/bin/malware", Action::Block))
            .unwrap();
        let outcome = engine
            .evaluate(&req("/bin/malware", "evil.com", 443))
            .unwrap();
        assert!(matches!(outcome, DecisionOutcome::Block { .. }));
    }

    #[test]
    fn higher_priority_wins() {
        let store = SqliteRuleStore::open_in_memory().unwrap();
        let mut engine = DecisionEngine::new(store);
        engine
            .add_rule(Rule::new("/bin/app", Action::Block).with_priority(1))
            .unwrap();
        engine
            .add_rule(
                Rule::new("/bin/app", Action::Allow)
                    .with_scope(RuleScope {
                        remote_host: Some("cdn.example.com".into()),
                        remote_port: None,
                        direction: None,
                    })
                    .with_priority(100),
            )
            .unwrap();
        let outcome = engine
            .evaluate(&req("/bin/app", "cdn.example.com", 443))
            .unwrap();
        assert!(matches!(outcome, DecisionOutcome::Allow { .. }));
    }

    #[test]
    fn always_allow_persists_rule() {
        let store = SqliteRuleStore::open_in_memory().unwrap();
        let mut engine = DecisionEngine::new(store);
        let outcome = engine.evaluate(&req("/bin/git", "github.com", 443)).unwrap();
        let DecisionOutcome::Ask { event, .. } = outcome else {
            panic!("expected Ask");
        };
        let decided = engine
            .apply_prompt(&event, PromptResponse::AlwaysAllow, RuleScope::any())
            .unwrap();
        assert!(matches!(decided, DecisionOutcome::Allow { .. }));
        assert_eq!(engine.list_rules().unwrap().len(), 1);

        // Second connection should be allowed without asking.
        let outcome2 = engine.evaluate(&req("/bin/git", "gitlab.com", 22)).unwrap();
        assert!(matches!(outcome2, DecisionOutcome::Allow { .. }));
    }

    #[test]
    fn always_block_persists_rule() {
        let store = SqliteRuleStore::open_in_memory().unwrap();
        let mut engine = DecisionEngine::new(store);
        let outcome = engine.evaluate(&req("/bin/bad", "x.com", 80)).unwrap();
        let DecisionOutcome::Ask { event, .. } = outcome else {
            panic!("expected Ask");
        };
        engine
            .apply_prompt(
                &event,
                PromptResponse::AlwaysBlock,
                RuleScope {
                    remote_host: Some("x.com".into()),
                    remote_port: None,
                    direction: None,
                },
            )
            .unwrap();
        let again = engine.evaluate(&req("/bin/bad", "x.com", 443)).unwrap();
        assert!(matches!(again, DecisionOutcome::Block { .. }));
        // Different host still asks (scoped block).
        let other = engine.evaluate(&req("/bin/bad", "y.com", 80)).unwrap();
        assert!(matches!(other, DecisionOutcome::Ask { .. }));
    }

    #[test]
    fn allow_once_does_not_persist() {
        let store = SqliteRuleStore::open_in_memory().unwrap();
        let mut engine = DecisionEngine::new(store);
        let outcome = engine.evaluate(&req("/bin/once", "h.com", 1)).unwrap();
        let DecisionOutcome::Ask { event, .. } = outcome else {
            panic!("expected Ask");
        };
        engine
            .apply_prompt(&event, PromptResponse::AllowOnce, RuleScope::any())
            .unwrap();
        assert!(engine.list_rules().unwrap().is_empty());
        let again = engine.evaluate(&req("/bin/once", "h.com", 1)).unwrap();
        assert!(matches!(again, DecisionOutcome::Ask { .. }));
    }
}

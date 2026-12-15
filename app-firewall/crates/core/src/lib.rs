//! Platform-independent rule engine for the per-application firewall.
//!
//! Models applications by path + content hash, evaluates allow/block/ask
//! decisions, persists rules, and records connection events.

pub mod decision;
pub mod error;
pub mod event;
pub mod rule;
pub mod store;

pub use decision::{DecisionEngine, DecisionOutcome, DecisionRequest, PromptResponse};
pub use error::{CoreError, Result};
pub use event::{ConnectionDirection, ConnectionEvent, ConnectionStatus, EventLog};
pub use rule::{Action, Rule, RuleId, RuleMatch, RuleScope};
pub use store::{JsonRuleStore, RuleStore, SqliteRuleStore};

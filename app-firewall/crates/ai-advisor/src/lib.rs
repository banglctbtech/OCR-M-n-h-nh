//! AI defense layer for the per-application firewall.
//!
//! - Local offline anomaly scorer learns a per-app baseline and flags deviations.
//! - Optional pluggable LLM/reputation providers receive **connection metadata only**
//!   (never payloads) and are **off by default**.
//! - AI only **recommends**; automatic blocking is a user setting defaulting to off.

pub mod anomaly;
pub mod provider;
pub mod settings;

pub use anomaly::{AnomalyScorer, AppBaseline, BaselineStore};
pub use provider::{
    AdvisorRecommendation, LlmReputationProvider, NullProvider, ProviderError, ReputationProvider,
};
pub use settings::AiSettings;

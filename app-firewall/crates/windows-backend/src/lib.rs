//! Windows Filtering Platform (WFP) backend for the per-application firewall.
//!
//! # Architecture tradeoff (MVP)
//!
//! True **block-until-user-answers** requires a WFP **callout driver** that can
//! pend classify decisions in kernel mode until user-mode responds. This MVP
//! instead uses **block-then-prompt**:
//!
//! 1. Persistent ALE filters with `FWPM_CONDITION_ALE_APP_ID` block unknown apps.
//! 2. Net event subscription surfaces new/dropped connections to user mode.
//! 3. The UI prompts; on Allow, a permit filter is added (and optionally a rule
//!    is persisted via `afw-core`).
//!
//! A callout driver is documented as future work — see the crate-level README
//! section in `app-firewall/README.md`.
//!
//! # Testing
//!
//! The WFP FFI path is **not executed on Linux**. Unit tests cover the filter
//! plan / event mapping logic with stubs. `cargo check --target
//! x86_64-pc-windows-gnu` validates that the Windows API bindings compile.

pub mod error;
pub mod events;
pub mod filter;
pub mod engine;

pub use engine::{BackendConfig, FirewallBackend};
pub use error::{BackendError, Result};
pub use events::{NetEventKind, ObservedNetEvent};
pub use filter::{FilterAction, FilterPlan, PlannedFilter};

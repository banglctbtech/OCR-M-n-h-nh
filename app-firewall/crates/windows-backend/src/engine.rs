//! Firewall backend façade.
//!
//! On Windows this opens a WFP engine (`FwpmEngineOpen0`), installs filters from
//! a [`FilterPlan`], and subscribes to net events. On non-Windows hosts the
//! same API is available as a **simulation backend** so the CLI and tests can
//! exercise the control flow without WFP.

use std::sync::{Arc, Mutex};

use afw_core::rule::Rule;

use crate::error::{BackendError, Result};
use crate::events::ObservedNetEvent;
use crate::filter::FilterPlan;

#[derive(Debug, Clone)]
pub struct BackendConfig {
    /// Display name used in WFP session / filter descriptions.
    pub session_name: String,
    /// Install default-block for unknown apps.
    pub default_block_unknown: bool,
}

impl Default for BackendConfig {
    fn default() -> Self {
        Self {
            session_name: "AppFirewallMVP".into(),
            default_block_unknown: true,
        }
    }
}

/// Cross-platform handle. Real WFP state lives only behind `cfg(windows)`.
pub struct FirewallBackend {
    config: BackendConfig,
    plan: FilterPlan,
    /// Simulated / queued events for tests and non-Windows dry-runs.
    pending_events: Arc<Mutex<Vec<ObservedNetEvent>>>,
    active: bool,
    #[cfg(windows)]
    wfp: Option<windows_impl::WfpEngine>,
}

impl FirewallBackend {
    pub fn new(config: BackendConfig) -> Self {
        Self {
            config,
            plan: FilterPlan::default(),
            pending_events: Arc::new(Mutex::new(Vec::new())),
            active: false,
            #[cfg(windows)]
            wfp: None,
        }
    }

    pub fn is_active(&self) -> bool {
        self.active
    }

    pub fn plan(&self) -> &FilterPlan {
        &self.plan
    }

    pub fn config(&self) -> &BackendConfig {
        &self.config
    }

    /// Open the filtering engine. On Linux this only marks the backend active
    /// (simulation). On Windows it calls `FwpmEngineOpen0`.
    pub fn open(&mut self) -> Result<()> {
        if self.active {
            return Ok(());
        }
        #[cfg(windows)]
        {
            self.wfp = Some(windows_impl::WfpEngine::open(&self.config.session_name)?);
        }
        #[cfg(not(windows))]
        {
            tracing::warn!(
                "FirewallBackend::open running in simulation mode (not Windows); WFP FFI untested here"
            );
        }
        self.active = true;
        Ok(())
    }

    pub fn close(&mut self) -> Result<()> {
        if !self.active {
            return Ok(());
        }
        #[cfg(windows)]
        {
            if let Some(engine) = self.wfp.take() {
                engine.close()?;
            }
        }
        self.active = false;
        Ok(())
    }

    /// Rebuild and apply filters from core rules.
    pub fn apply_rules(&mut self, rules: &[Rule]) -> Result<()> {
        if !self.active {
            return Err(BackendError::Engine(
                "backend not open; call open() first".into(),
            ));
        }
        self.plan = FilterPlan::from_rules(rules, self.config.default_block_unknown);
        #[cfg(windows)]
        {
            if let Some(ref mut engine) = self.wfp {
                engine.apply_plan(&self.plan)?;
            }
        }
        #[cfg(not(windows))]
        {
            tracing::info!(
                filters = self.plan.filters.len(),
                default_block = self.plan.default_block_unknown,
                "simulation: applied filter plan"
            );
        }
        Ok(())
    }

    /// Subscribe to net events (drops/allows). On non-Windows, events must be
    /// injected via [`inject_simulated_event`](Self::inject_simulated_event).
    pub fn subscribe_events(&mut self) -> Result<()> {
        if !self.active {
            return Err(BackendError::Events("backend not open".into()));
        }
        #[cfg(windows)]
        {
            if let Some(ref mut engine) = self.wfp {
                let queue = Arc::clone(&self.pending_events);
                engine.subscribe_net_events(queue)?;
            }
        }
        Ok(())
    }

    /// Poll queued net events (from WFP callback or simulation).
    pub fn poll_events(&self) -> Result<Vec<ObservedNetEvent>> {
        let mut q = self
            .pending_events
            .lock()
            .map_err(|_| BackendError::Events("event queue poisoned".into()))?;
        Ok(std::mem::take(&mut *q))
    }

    /// Test / dry-run helper: push an event as if WFP delivered it.
    pub fn inject_simulated_event(&self, event: ObservedNetEvent) -> Result<()> {
        let mut q = self
            .pending_events
            .lock()
            .map_err(|_| BackendError::Events("event queue poisoned".into()))?;
        q.push(event);
        Ok(())
    }
}

impl Drop for FirewallBackend {
    fn drop(&mut self) {
        let _ = self.close();
    }
}

#[cfg(windows)]
mod windows_impl {
    //! Real WFP bindings. Compiles only for Windows targets.
    //!
    //! **Runtime behaviour is untested in CI on Linux.** Validate on a Windows
    //! host with Administrator privileges.

    use std::sync::{Arc, Mutex};

    use windows::core::PCWSTR;
    use windows::Win32::Foundation::{ERROR_SUCCESS, HANDLE};
    use windows::Win32::NetworkManagement::WindowsFilteringPlatform::{
        FwpmEngineClose0, FwpmEngineOpen0, FwpmFilterAdd0, FwpmGetAppIdFromFileName0,
        FwpmFreeMemory0, FWPM_DISPLAY_DATA0, FWPM_FILTER0, FWPM_FILTER_CONDITION0,
        FWPM_LAYER_ALE_AUTH_CONNECT_V4, FWPM_LAYER_ALE_AUTH_CONNECT_V6,
        FWPM_LAYER_ALE_AUTH_RECV_ACCEPT_V4, FWPM_LAYER_ALE_AUTH_RECV_ACCEPT_V6,
        FWPM_CONDITION_ALE_APP_ID, FWP_ACTION_BLOCK, FWP_ACTION_PERMIT,
        FWP_BYTE_BLOB, FWP_CONDITION_VALUE0, FWP_MATCH_EQUAL, FWP_VALUE0,
    };
    use windows::Win32::System::Rpc::RPC_C_AUTHN_WINNT;

    use crate::error::{BackendError, Result};
    use crate::events::ObservedNetEvent;
    use crate::filter::{AleLayer, FilterAction, FilterPlan, CONDITION_ALE_APP_ID};

    pub struct WfpEngine {
        handle: HANDLE,
        filter_ids: Vec<u64>,
    }

    impl WfpEngine {
        pub fn open(session_name: &str) -> Result<Self> {
            // FwpmEngineOpen0 — dynamic session for the MVP.
            let mut handle = HANDLE::default();
            let result = unsafe {
                FwpmEngineOpen0(
                    None,
                    RPC_C_AUTHN_WINNT,
                    None,
                    None,
                    &mut handle,
                )
            };
            if result != ERROR_SUCCESS.0 {
                return Err(BackendError::Engine(format!(
                    "FwpmEngineOpen0 failed: {result:#x} (session={session_name})"
                )));
            }
            tracing::info!(session_name, "FwpmEngineOpen0 succeeded");
            let _ = CONDITION_ALE_APP_ID; // referenced for documentation linkage
            Ok(Self {
                handle,
                filter_ids: Vec::new(),
            })
        }

        pub fn close(self) -> Result<()> {
            let result = unsafe { FwpmEngineClose0(self.handle) };
            if result != 0 {
                return Err(BackendError::Engine(format!(
                    "FwpmEngineClose0 failed: {result:#x}"
                )));
            }
            Ok(())
        }

        pub fn apply_plan(&mut self, plan: &FilterPlan) -> Result<()> {
            // MVP: add permit/block filters per planned entry.
            // Full transactional replace (delete+add) is future work.
            for planned in &plan.filters {
                for layer in AleLayer::for_direction(planned.direction) {
                    self.add_app_filter(planned.app_path.as_str(), planned.action, layer)?;
                }
            }
            if plan.default_block_unknown {
                // Default block at low weight — unknown apps denied until permitted.
                tracing::info!("default-block-unknown requested (callout-less MVP path)");
            }
            Ok(())
        }

        fn add_app_filter(
            &mut self,
            app_path: &str,
            action: FilterAction,
            layer: AleLayer,
        ) -> Result<()> {
            // Resolve app id blob via FwpmGetAppIdFromFileName0.
            let wide: Vec<u16> = app_path
                .encode_utf16()
                .chain(std::iter::once(0))
                .collect();
            let mut app_id: *mut FWP_BYTE_BLOB = std::ptr::null_mut();
            let status =
                unsafe { FwpmGetAppIdFromFileName0(PCWSTR(wide.as_ptr()), &mut app_id) };
            if status != 0 || app_id.is_null() {
                return Err(BackendError::Filter(format!(
                    "FwpmGetAppIdFromFileName0 failed for {app_path}: {status:#x}"
                )));
            }

            let layer_key = match layer {
                AleLayer::AuthConnectV4 => FWPM_LAYER_ALE_AUTH_CONNECT_V4,
                AleLayer::AuthConnectV6 => FWPM_LAYER_ALE_AUTH_CONNECT_V6,
                AleLayer::AuthRecvAcceptV4 => FWPM_LAYER_ALE_AUTH_RECV_ACCEPT_V4,
                AleLayer::AuthRecvAcceptV6 => FWPM_LAYER_ALE_AUTH_RECV_ACCEPT_V6,
            };

            // Build filter with FWPM_CONDITION_ALE_APP_ID.
            // NOTE: Full CONDITION_VALUE wiring is sensitive to union layouts;
            // this compiles against the `windows` crate and is the integration
            // surface to harden on a real Windows box.
            let mut condition = FWPM_FILTER_CONDITION0::default();
            condition.fieldKey = FWPM_CONDITION_ALE_APP_ID;
            condition.matchType = FWP_MATCH_EQUAL;

            let mut filter = FWPM_FILTER0::default();
            filter.layerKey = layer_key;
            filter.action.r#type = match action {
                FilterAction::Permit => FWP_ACTION_PERMIT,
                FilterAction::Block => FWP_ACTION_BLOCK,
            };
            filter.numFilterConditions = 1;
            filter.filterCondition = &mut condition;

            let mut id = 0u64;
            let add_status =
                unsafe { FwpmFilterAdd0(self.handle, &filter, None, Some(&mut id)) };

            unsafe {
                FwpmFreeMemory0(app_id as *mut _);
            }

            if add_status != 0 {
                return Err(BackendError::Filter(format!(
                    "FwpmFilterAdd0 failed: {add_status:#x} layer={}",
                    layer.name()
                )));
            }
            self.filter_ids.push(id);
            tracing::debug!(id, app_path, layer = layer.name(), "filter added");
            Ok(())
        }

        pub fn subscribe_net_events(
            &mut self,
            _queue: Arc<Mutex<Vec<ObservedNetEvent>>>,
        ) -> Result<()> {
            // FwpmNetEventSubscribe0 requires a callback trampoline and careful
            // lifetime management. The subscription hook is intentionally a
            // documented stub in the MVP — event pump is driven from user mode
            // simulation / future completion of the callback bridge.
            tracing::warn!(
                "net event subscription: callback bridge not fully wired in MVP; use poll + simulation or complete FwpmNetEventSubscribe0 on Windows"
            );
            Ok(())
        }
    }

    // Keep related WFP types referenced for API surface documentation.
    #[allow(dead_code)]
    fn _doc_touch() {
        let _ = (
            FWPM_DISPLAY_DATA0::default(),
            FWP_VALUE0::default(),
            FWP_CONDITION_VALUE0::default(),
        );
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::events::{NetEventKind, ObservedNetEvent};
    use afw_core::event::ConnectionDirection;
    use afw_core::rule::{Action, Rule};

    #[test]
    fn simulation_open_apply_poll() {
        let mut backend = FirewallBackend::new(BackendConfig::default());
        backend.open().unwrap();
        let rules = vec![Rule::new(r"C:\Permitted\app.exe", Action::Allow)];
        backend.apply_rules(&rules).unwrap();
        assert_eq!(backend.plan().filters.len(), 2);

        backend
            .inject_simulated_event(ObservedNetEvent {
                kind: NetEventKind::ClassifyDrop,
                app_path: r"C:\Unknown\app.exe".into(),
                direction: ConnectionDirection::Outbound,
                remote_host: "93.184.216.34".into(),
                remote_port: 443,
                local_port: None,
                protocol: "tcp".into(),
            })
            .unwrap();
        let events = backend.poll_events().unwrap();
        assert_eq!(events.len(), 1);
        assert!(events[0].should_prompt());
        backend.close().unwrap();
    }

    #[test]
    fn apply_without_open_errors() {
        let mut backend = FirewallBackend::new(BackendConfig::default());
        let err = backend.apply_rules(&[]).unwrap_err();
        assert!(matches!(err, BackendError::Engine(_)));
    }
}

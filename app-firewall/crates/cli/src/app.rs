use std::path::PathBuf;

use afw_ai_advisor::{
    AiSettings, AnomalyScorer, BaselineStore, LlmReputationProvider, NullProvider,
    ReputationProvider,
};
use afw_core::decision::{DecisionEngine, DecisionOutcome, DecisionRequest};
use afw_core::event::{ConnectionDirection, ConnectionEvent, EventLog};
use afw_core::rule::{Action, Rule, RuleId, RuleScope};
use afw_core::store::{JsonRuleStore, SqliteRuleStore};
use afw_windows_backend::{BackendConfig, FirewallBackend};
#[cfg(not(windows))]
use afw_windows_backend::{NetEventKind, ObservedNetEvent};

use crate::prompt;
use crate::ui;

pub struct AppContext {
    pub data_dir: PathBuf,
    pub engine: DecisionEngine<SqliteRuleStore>,
    pub scorer: AnomalyScorer,
    pub settings: AiSettings,
    pub backend: FirewallBackend,
    log_path: PathBuf,
    baselines_path: PathBuf,
}

impl AppContext {
    pub fn open(data_dir: Option<PathBuf>) -> Result<Self, Box<dyn std::error::Error>> {
        let data_dir = data_dir.unwrap_or_else(default_data_dir);
        std::fs::create_dir_all(&data_dir)?;

        let db_path = data_dir.join("rules.db");
        let store = SqliteRuleStore::open(&db_path)?;
        let mut engine = DecisionEngine::new(store).with_event_capacity(10_000);

        let log_path = data_dir.join("connections.json");
        if log_path.exists() {
            let data = std::fs::read_to_string(&log_path)?;
            if !data.trim().is_empty() {
                let log: EventLog = serde_json::from_str(&data)?;
                *engine.events_mut() = log;
            }
        }

        let baselines_path = data_dir.join("baselines.json");
        let baseline_store = BaselineStore::open(&baselines_path)?;
        let scorer = AnomalyScorer::with_store(baseline_store);

        let settings_path = data_dir.join("ai-settings.json");
        let settings = if settings_path.exists() {
            serde_json::from_str(&std::fs::read_to_string(&settings_path)?)?
        } else {
            AiSettings::default()
        };

        let backend = FirewallBackend::new(BackendConfig::default());

        Ok(Self {
            data_dir,
            engine,
            scorer,
            settings,
            backend,
            log_path,
            baselines_path,
        })
    }

    pub fn persist_log(&self) -> Result<(), Box<dyn std::error::Error>> {
        let data = serde_json::to_string_pretty(self.engine.events())?;
        std::fs::write(&self.log_path, data)?;
        Ok(())
    }

    pub fn persist_all(&mut self) -> Result<(), Box<dyn std::error::Error>> {
        self.persist_log()?;
        self.scorer.store_mut().persist()?;
        let settings_path = self.data_dir.join("ai-settings.json");
        std::fs::write(&settings_path, serde_json::to_string_pretty(&self.settings)?)?;
        // Touch baselines path association
        let _ = &self.baselines_path;
        Ok(())
    }
}

fn default_data_dir() -> PathBuf {
    // Avoid the `dirs` crate (pulls edition2024 windows-sys on newer releases).
    if let Ok(dir) = std::env::var("AFW_DATA_DIR") {
        return PathBuf::from(dir);
    }
    if let Ok(base) = std::env::var("LOCALAPPDATA").or_else(|_| std::env::var("XDG_CONFIG_HOME")) {
        return PathBuf::from(base).join("app-firewall");
    }
    if let Ok(home) = std::env::var("USERPROFILE").or_else(|_| std::env::var("HOME")) {
        return PathBuf::from(home).join(".config").join("app-firewall");
    }
    PathBuf::from(".app-firewall")
}

pub fn add_rule(
    ctx: &mut AppContext,
    app: &str,
    action: &str,
    host: Option<&str>,
    port: Option<u16>,
    direction: Option<&str>,
    hash: Option<&str>,
    note: Option<&str>,
) -> Result<(), Box<dyn std::error::Error>> {
    let action = Action::parse(action).ok_or("action must be allow|block|ask")?;
    let direction = match direction {
        Some(d) => Some(ConnectionDirection::parse(d).ok_or("direction must be outbound|inbound")?),
        None => None,
    };
    let mut rule = Rule::new(app, action).with_scope(RuleScope {
        remote_host: host.map(|s| s.to_string()),
        remote_port: port,
        direction,
    });
    if let Some(h) = hash {
        rule = rule.with_hash(h);
    }
    if let Some(n) = note {
        rule = rule.with_note(n);
    }
    println!("id={}", rule.id);
    ctx.engine.add_rule(rule)?;
    Ok(())
}

pub fn print_advice(
    ctx: &mut AppContext,
    app: &str,
    host: &str,
    port: u16,
    bytes: Option<u64>,
) -> Result<(), Box<dyn std::error::Error>> {
    let mut ev = ConnectionEvent::new(app, ConnectionDirection::Outbound, host, port);
    ev.bytes = bytes;
    if ctx.settings.local_scorer_enabled {
        let rec = ctx.scorer.advise(&ev);
        ui::print_recommendation(&rec);
    } else {
        println!("local scorer disabled");
    }
    if ctx.settings.remote_provider_enabled {
        let provider = LlmReputationProvider {
            enabled: true,
            endpoint: std::env::var("AFW_LLM_ENDPOINT").ok(),
            ..Default::default()
        };
        match provider.advise(&ev) {
            Ok(Some(rec)) => ui::print_recommendation(&rec),
            Ok(None) => println!("remote provider: no opinion"),
            Err(e) => println!("remote provider: {e}"),
        }
    } else {
        let _ = NullProvider;
        println!("remote LLM provider: off (default)");
    }
    Ok(())
}

pub fn run_loop(ctx: &mut AppContext) -> Result<(), Box<dyn std::error::Error>> {
    ctx.backend.open()?;
    let rules = ctx.engine.list_rules()?;
    ctx.backend.apply_rules(&rules)?;
    ctx.backend.subscribe_events()?;

    println!("app-firewall running (ctrl+c to stop)");
    println!("data dir: {}", ctx.data_dir.display());
    #[cfg(not(windows))]
    {
        println!("note: simulation mode on non-Windows — inject demo event once");
        ctx.backend.inject_simulated_event(ObservedNetEvent {
            kind: NetEventKind::ClassifyDrop,
            app_path: "/usr/bin/curl".into(),
            direction: ConnectionDirection::Outbound,
            remote_host: "example.com".into(),
            remote_port: 443,
            local_port: None,
            protocol: "tcp".into(),
        })?;
    }

    // Single-pass MVP loop: drain events, prompt, re-apply filters.
    let events = ctx.backend.poll_events()?;
    for obs in events {
        if !obs.should_prompt() {
            let ev = obs.to_connection_event();
            ctx.engine.events_mut().record(ev.clone());
            if matches!(
                ev.status,
                afw_core::event::ConnectionStatus::Allowed
            ) {
                ctx.scorer.learn(&ev);
            }
            continue;
        }

        let dir = obs.direction.as_str();
        prompt::handle_prompt(
            ctx,
            &obs.app_path,
            None,
            &obs.remote_host,
            obs.remote_port,
            dir,
        )?;
    }

    // Refresh WFP filters from updated rules.
    let rules = ctx.engine.list_rules()?;
    ctx.backend.apply_rules(&rules)?;
    ctx.backend.close()?;
    Ok(())
}

/// Shared decision + optional AI recommendation used by prompt UI and future tray.
pub fn decide_with_advice(
    ctx: &mut AppContext,
    req: &DecisionRequest,
) -> Result<(DecisionOutcome, Option<afw_ai_advisor::AdvisorRecommendation>), Box<dyn std::error::Error>>
{
    let outcome = ctx.engine.evaluate(req)?;
    let advice = if ctx.settings.local_scorer_enabled {
        let ev = req.to_event();
        Some(ctx.scorer.advise(&ev))
    } else {
        None
    };

    if let Some(ref rec) = advice {
        if ctx.settings.should_auto_block(rec.score, rec.suggests_block()) {
            if let DecisionOutcome::Ask { ref event, .. } = outcome {
                let blocked = ctx.engine.apply_prompt(
                    event,
                    afw_core::decision::PromptResponse::AlwaysBlock,
                    RuleScope::any(),
                )?;
                return Ok((blocked, advice));
            }
        }
    }

    Ok((outcome, advice))
}

// Keep JsonRuleStore / RuleId referenced for tray-ready API surface.
#[allow(dead_code)]
fn _tray_ready_exports() {
    let _ = std::any::type_name::<JsonRuleStore>();
    let _ = std::any::type_name::<RuleId>();
}

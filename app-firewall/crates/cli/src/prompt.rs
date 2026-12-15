use afw_core::decision::{DecisionOutcome, DecisionRequest, PromptResponse};
use afw_core::event::ConnectionDirection;
use afw_core::rule::RuleScope;

use crate::app::{self, AppContext};
use crate::ui;

/// Library-friendly prompt entry used by CLI today and tray/Tauri later.
pub fn handle_prompt(
    ctx: &mut AppContext,
    app: &str,
    hash: Option<&str>,
    host: &str,
    port: u16,
    direction: &str,
) -> Result<(), Box<dyn std::error::Error>> {
    let direction = ConnectionDirection::parse(direction)
        .ok_or("direction must be outbound|inbound")?;
    let req = DecisionRequest {
        app_path: app.into(),
        app_hash: hash.map(|s| s.to_string()),
        direction,
        remote_host: host.into(),
        remote_port: port,
        protocol: "tcp".into(),
        bytes: None,
    };

    let (outcome, advice) = app::decide_with_advice(ctx, &req)?;
    if let Some(rec) = advice {
        ui::print_recommendation(&rec);
    }

    match outcome {
        DecisionOutcome::Allow { rule_id } => {
            println!("ALLOWED by rule {rule_id}");
            let ev = req.to_event();
            ctx.scorer.learn(&ev);
        }
        DecisionOutcome::Block { rule_id } => {
            println!("BLOCKED by rule {rule_id}");
        }
        DecisionOutcome::Ask { event, .. } => {
            ui::print_prompt(&event);
            let response = ui::read_prompt_response()?;
            let scope = match response {
                PromptResponse::AlwaysAllow | PromptResponse::AlwaysBlock => {
                    ui::read_remember_scope(&event)?
                }
                _ => RuleScope::any(),
            };
            let decided = ctx.engine.apply_prompt(&event, response, scope)?;
            match decided {
                DecisionOutcome::Allow { .. } => {
                    println!("allowed");
                    ctx.scorer.learn(&event);
                }
                DecisionOutcome::Block { .. } => println!("blocked"),
                DecisionOutcome::Ask { .. } => unreachable!(),
            }
        }
    }
    Ok(())
}

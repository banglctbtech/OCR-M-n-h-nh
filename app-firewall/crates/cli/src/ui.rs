use std::io::{self, Write};

use afw_ai_advisor::AdvisorRecommendation;
use afw_core::decision::PromptResponse;
use afw_core::event::{ConnectionEvent, EventLog};
use afw_core::rule::{Rule, RuleScope};

/// Print a connection prompt. Kept pure for reuse by a future tray GUI.
pub fn print_prompt(event: &ConnectionEvent) {
    println!();
    println!("=== Yêu cầu kết nối / Connection request ===");
    println!("  App:       {}", event.app_path);
    if let Some(ref h) = event.app_hash {
        println!("  Hash:      {h}");
    }
    println!("  Direction: {}", event.direction.as_str());
    println!("  Remote:    {}:{}", event.remote_host, event.remote_port);
    println!("  Protocol:  {}", event.protocol);
    println!();
    println!("  [A] Allow once");
    println!("  [B] Block once");
    println!("  [R] Always allow (remember)");
    println!("  [X] Always block (remember)");
    print!("Choice: ");
    let _ = io::stdout().flush();
}

pub fn read_prompt_response() -> io::Result<PromptResponse> {
    let mut line = String::new();
    io::stdin().read_line(&mut line)?;
    let choice = line.trim().to_ascii_lowercase();
    Ok(match choice.as_str() {
        "a" | "allow" => PromptResponse::AllowOnce,
        "b" | "block" => PromptResponse::BlockOnce,
        "r" | "always" | "always-allow" => PromptResponse::AlwaysAllow,
        "x" | "always-block" => PromptResponse::AlwaysBlock,
        _ => {
            eprintln!("unknown choice; defaulting to block once");
            PromptResponse::BlockOnce
        }
    })
}

pub fn read_remember_scope(event: &ConnectionEvent) -> io::Result<RuleScope> {
    println!("Remember scope:");
    println!("  [1] Entire app (any host/port)");
    println!("  [2] This host only ({})", event.remote_host);
    println!("  [3] This host:port ({}:{})", event.remote_host, event.remote_port);
    print!("Scope [1]: ");
    let _ = io::stdout().flush();
    let mut line = String::new();
    io::stdin().read_line(&mut line)?;
    Ok(match line.trim() {
        "2" => RuleScope {
            remote_host: Some(event.remote_host.clone()),
            remote_port: None,
            direction: Some(event.direction),
        },
        "3" => RuleScope {
            remote_host: Some(event.remote_host.clone()),
            remote_port: Some(event.remote_port),
            direction: Some(event.direction),
        },
        _ => RuleScope::any(),
    })
}

pub fn print_recommendation(rec: &AdvisorRecommendation) {
    println!(
        "AI advice [{}]: suggest={} score={:.2} — {}",
        rec.source, rec.suggest, rec.score, rec.reason
    );
}

pub fn print_rules(rules: &[Rule]) {
    if rules.is_empty() {
        println!("(no rules)");
        return;
    }
    for r in rules {
        println!(
            "{}\t{}\t{}\tprio={}\thost={:?}\tport={:?}\tdir={:?}\thash={:?}\tnote={:?}",
            r.id,
            r.action.as_str(),
            r.app_path,
            r.priority,
            r.scope.remote_host,
            r.scope.remote_port,
            r.scope.direction.map(|d| d.as_str()),
            r.app_hash,
            r.note
        );
    }
}

pub fn print_log(log: &EventLog, app: Option<&str>, limit: usize) {
    let events: Vec<&ConnectionEvent> = match app {
        Some(a) => log.list_for_app(a),
        None => log.list().iter().collect(),
    };
    let start = events.len().saturating_sub(limit);
    for ev in &events[start..] {
        println!(
            "{}\t{}\t{}\t{}:{}\t{:?}\t{:?}",
            ev.timestamp.to_rfc3339(),
            ev.direction.as_str(),
            ev.app_path,
            ev.remote_host,
            ev.remote_port,
            ev.status,
            ev.decided_by
        );
    }
    if events.is_empty() {
        println!("(empty log)");
    }
}

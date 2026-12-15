//! CLI frontend for the per-application firewall.
//!
//! Structured so a tray / Tauri GUI can later call the same library helpers
//! (`prompt`, `rules`, `log`) without rewriting decision logic.

mod app;
mod prompt;
mod ui;

use clap::{Parser, Subcommand};
use tracing_subscriber::EnvFilter;

use app::AppContext;

#[derive(Parser, Debug)]
#[command(name = "afw", about = "Per-application firewall (MVP)", version)]
struct Cli {
    /// Data directory (rules, baselines, logs). Defaults to platform config dir.
    #[arg(long, global = true)]
    data_dir: Option<std::path::PathBuf>,

    #[command(subcommand)]
    command: Commands,
}

#[derive(Subcommand, Debug)]
enum Commands {
    /// Interactive prompt loop (simulation on non-Windows; WFP on Windows).
    Run {
        /// Enable remote LLM advisor (off by default; metadata only).
        #[arg(long, default_value_t = false)]
        enable_llm: bool,
        /// Auto-block when AI strongly recommends block (default: off).
        #[arg(long, default_value_t = false)]
        auto_block: bool,
    },
    /// Simulate a single connection prompt (useful on Linux for demos/tests).
    Prompt {
        #[arg(long)]
        app: String,
        #[arg(long)]
        host: String,
        #[arg(long, default_value_t = 443)]
        port: u16,
        #[arg(long, default_value = "outbound")]
        direction: String,
        #[arg(long)]
        hash: Option<String>,
    },
    /// Rule management.
    #[command(subcommand)]
    Rules(RulesCmd),
    /// Connection event log.
    #[command(subcommand)]
    Log(LogCmd),
    /// Show AI advisor recommendation for a hypothetical connection.
    Advise {
        #[arg(long)]
        app: String,
        #[arg(long)]
        host: String,
        #[arg(long, default_value_t = 443)]
        port: u16,
        #[arg(long)]
        bytes: Option<u64>,
    },
}

#[derive(Subcommand, Debug)]
enum RulesCmd {
    List,
    Add {
        #[arg(long)]
        app: String,
        #[arg(long)]
        action: String,
        #[arg(long)]
        host: Option<String>,
        #[arg(long)]
        port: Option<u16>,
        #[arg(long)]
        direction: Option<String>,
        #[arg(long)]
        hash: Option<String>,
        #[arg(long)]
        note: Option<String>,
    },
    Remove {
        id: String,
    },
}

#[derive(Subcommand, Debug)]
enum LogCmd {
    List {
        #[arg(long)]
        app: Option<String>,
        #[arg(long, default_value_t = 50)]
        limit: usize,
    },
    Clear,
}

fn main() {
    tracing_subscriber::fmt()
        .with_env_filter(EnvFilter::from_default_env().add_directive("info".parse().unwrap()))
        .init();

    if let Err(e) = run() {
        eprintln!("error: {e}");
        std::process::exit(1);
    }
}

fn run() -> Result<(), Box<dyn std::error::Error>> {
    let cli = Cli::parse();
    let mut ctx = AppContext::open(cli.data_dir)?;

    match cli.command {
        Commands::Run {
            enable_llm,
            auto_block,
        } => {
            ctx.settings.remote_provider_enabled = enable_llm;
            ctx.settings.auto_block_on_recommend = auto_block;
            app::run_loop(&mut ctx)?;
        }
        Commands::Prompt {
            app,
            host,
            port,
            direction,
            hash,
        } => {
            prompt::handle_prompt(&mut ctx, &app, hash.as_deref(), &host, port, &direction)?;
        }
        Commands::Rules(RulesCmd::List) => {
            ui::print_rules(&ctx.engine.list_rules()?);
        }
        Commands::Rules(RulesCmd::Add {
            app,
            action,
            host,
            port,
            direction,
            hash,
            note,
        }) => {
            app::add_rule(
                &mut ctx,
                &app,
                &action,
                host.as_deref(),
                port,
                direction.as_deref(),
                hash.as_deref(),
                note.as_deref(),
            )?;
            println!("rule added");
        }
        Commands::Rules(RulesCmd::Remove { id }) => {
            let removed = ctx
                .engine
                .remove_rule(&afw_core::rule::RuleId(id.clone()))?;
            if removed {
                println!("removed {id}");
            } else {
                println!("no rule with id {id}");
            }
        }
        Commands::Log(LogCmd::List { app, limit }) => {
            ui::print_log(ctx.engine.events(), app.as_deref(), limit);
        }
        Commands::Log(LogCmd::Clear) => {
            ctx.engine.events_mut().clear();
            ctx.persist_log()?;
            println!("log cleared");
        }
        Commands::Advise {
            app,
            host,
            port,
            bytes,
        } => {
            app::print_advice(&mut ctx, &app, &host, port, bytes)?;
        }
    }

    ctx.persist_all()?;
    Ok(())
}

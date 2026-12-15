use std::path::{Path, PathBuf};
use std::sync::Mutex;

use rusqlite::{params, Connection, OptionalExtension};

use crate::error::Result;
use crate::event::ConnectionDirection;
use crate::rule::{Action, Rule, RuleId, RuleScope};

/// Persistence backend for firewall rules.
pub trait RuleStore: Send + Sync {
    fn list(&self) -> Result<Vec<Rule>>;
    fn get(&self, id: &RuleId) -> Result<Option<Rule>>;
    fn upsert(&mut self, rule: Rule) -> Result<()>;
    fn remove(&mut self, id: &RuleId) -> Result<bool>;
    fn find_matching(
        &self,
        app_path: &str,
        app_hash: Option<&str>,
        host: &str,
        port: u16,
        direction: ConnectionDirection,
    ) -> Result<Vec<Rule>>;
}

/// JSON file rule store — portable and easy to inspect.
#[derive(Debug)]
pub struct JsonRuleStore {
    path: PathBuf,
    rules: Vec<Rule>,
}

impl JsonRuleStore {
    pub fn open(path: impl AsRef<Path>) -> Result<Self> {
        let path = path.as_ref().to_path_buf();
        let rules = if path.exists() {
            let data = std::fs::read_to_string(&path)?;
            if data.trim().is_empty() {
                Vec::new()
            } else {
                serde_json::from_str(&data)?
            }
        } else {
            if let Some(parent) = path.parent() {
                std::fs::create_dir_all(parent)?;
            }
            Vec::new()
        };
        Ok(Self { path, rules })
    }

    fn persist(&self) -> Result<()> {
        if let Some(parent) = self.path.parent() {
            std::fs::create_dir_all(parent)?;
        }
        let data = serde_json::to_string_pretty(&self.rules)?;
        std::fs::write(&self.path, data)?;
        Ok(())
    }
}

impl RuleStore for JsonRuleStore {
    fn list(&self) -> Result<Vec<Rule>> {
        Ok(self.rules.clone())
    }

    fn get(&self, id: &RuleId) -> Result<Option<Rule>> {
        Ok(self.rules.iter().find(|r| r.id == *id).cloned())
    }

    fn upsert(&mut self, rule: Rule) -> Result<()> {
        if let Some(existing) = self.rules.iter_mut().find(|r| r.id == rule.id) {
            *existing = rule;
        } else {
            self.rules.push(rule);
        }
        self.persist()
    }

    fn remove(&mut self, id: &RuleId) -> Result<bool> {
        let before = self.rules.len();
        self.rules.retain(|r| r.id != *id);
        let removed = self.rules.len() != before;
        if removed {
            self.persist()?;
        }
        Ok(removed)
    }

    fn find_matching(
        &self,
        app_path: &str,
        app_hash: Option<&str>,
        host: &str,
        port: u16,
        direction: ConnectionDirection,
    ) -> Result<Vec<Rule>> {
        let mut matched: Vec<Rule> = self
            .rules
            .iter()
            .filter(|r| r.matches_app(app_path, app_hash) && r.scope.matches(host, port, direction))
            .cloned()
            .collect();
        matched.sort_by(|a, b| b.priority.cmp(&a.priority));
        Ok(matched)
    }
}

/// SQLite rule store — better for concurrent / larger deployments.
#[derive(Debug)]
pub struct SqliteRuleStore {
    conn: Mutex<Connection>,
}

fn parse_dt(s: &str) -> chrono::DateTime<chrono::Utc> {
    chrono::DateTime::parse_from_rfc3339(s)
        .map(|dt| dt.with_timezone(&chrono::Utc))
        .unwrap_or_else(|_| chrono::Utc::now())
}

impl SqliteRuleStore {
    pub fn open(path: impl AsRef<Path>) -> Result<Self> {
        let path = path.as_ref();
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent)?;
        }
        let conn = Connection::open(path)?;
        let store = Self {
            conn: Mutex::new(conn),
        };
        store.migrate()?;
        Ok(store)
    }

    pub fn open_in_memory() -> Result<Self> {
        let conn = Connection::open_in_memory()?;
        let store = Self {
            conn: Mutex::new(conn),
        };
        store.migrate()?;
        Ok(store)
    }

    fn lock(&self) -> Result<std::sync::MutexGuard<'_, Connection>> {
        self.conn
            .lock()
            .map_err(|_| crate::error::CoreError::Store("sqlite mutex poisoned".into()))
    }

    fn migrate(&self) -> Result<()> {
        self.lock()?.execute_batch(
            r#"
            CREATE TABLE IF NOT EXISTS rules (
                id TEXT PRIMARY KEY NOT NULL,
                app_path TEXT NOT NULL,
                app_hash TEXT,
                action TEXT NOT NULL,
                remote_host TEXT,
                remote_port INTEGER,
                direction TEXT,
                note TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                priority INTEGER NOT NULL DEFAULT 0
            );
            CREATE INDEX IF NOT EXISTS idx_rules_app_path ON rules(app_path);
            "#,
        )?;
        Ok(())
    }

    fn row_to_rule(row: &rusqlite::Row<'_>) -> rusqlite::Result<Rule> {
        let action_str: String = row.get(3)?;
        let action = Action::parse(&action_str).unwrap_or(Action::Ask);
        let direction_str: Option<String> = row.get(6)?;
        let direction = direction_str.and_then(|s| ConnectionDirection::parse(&s));
        let remote_port: Option<i64> = row.get(5)?;
        Ok(Rule {
            id: RuleId(row.get(0)?),
            app_path: row.get(1)?,
            app_hash: row.get(2)?,
            action,
            scope: RuleScope {
                remote_host: row.get(4)?,
                remote_port: remote_port.map(|p| p as u16),
                direction,
            },
            note: row.get(7)?,
            created_at: parse_dt(&row.get::<_, String>(8)?),
            updated_at: parse_dt(&row.get::<_, String>(9)?),
            priority: row.get(10)?,
        })
    }
}

impl RuleStore for SqliteRuleStore {
    fn list(&self) -> Result<Vec<Rule>> {
        let conn = self.lock()?;
        let mut stmt = conn.prepare(
            "SELECT id, app_path, app_hash, action, remote_host, remote_port, direction, note, created_at, updated_at, priority FROM rules ORDER BY priority DESC",
        )?;
        let iter = stmt.query_map([], Self::row_to_rule)?;
        let mut rules = Vec::new();
        for r in iter {
            rules.push(r?);
        }
        Ok(rules)
    }

    fn get(&self, id: &RuleId) -> Result<Option<Rule>> {
        let conn = self.lock()?;
        let mut stmt = conn.prepare(
            "SELECT id, app_path, app_hash, action, remote_host, remote_port, direction, note, created_at, updated_at, priority FROM rules WHERE id = ?1",
        )?;
        let rule = stmt
            .query_row(params![id.0], Self::row_to_rule)
            .optional()?;
        Ok(rule)
    }

    fn upsert(&mut self, rule: Rule) -> Result<()> {
        self.lock()?.execute(
            r#"
            INSERT INTO rules (id, app_path, app_hash, action, remote_host, remote_port, direction, note, created_at, updated_at, priority)
            VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)
            ON CONFLICT(id) DO UPDATE SET
                app_path = excluded.app_path,
                app_hash = excluded.app_hash,
                action = excluded.action,
                remote_host = excluded.remote_host,
                remote_port = excluded.remote_port,
                direction = excluded.direction,
                note = excluded.note,
                updated_at = excluded.updated_at,
                priority = excluded.priority
            "#,
            params![
                rule.id.0,
                rule.app_path,
                rule.app_hash,
                rule.action.as_str(),
                rule.scope.remote_host,
                rule.scope.remote_port.map(|p| p as i64),
                rule.scope.direction.map(|d| d.as_str().to_string()),
                rule.note,
                rule.created_at.to_rfc3339(),
                rule.updated_at.to_rfc3339(),
                rule.priority,
            ],
        )?;
        Ok(())
    }

    fn remove(&mut self, id: &RuleId) -> Result<bool> {
        let n = self
            .lock()?
            .execute("DELETE FROM rules WHERE id = ?1", params![id.0])?;
        Ok(n > 0)
    }

    fn find_matching(
        &self,
        app_path: &str,
        app_hash: Option<&str>,
        host: &str,
        port: u16,
        direction: ConnectionDirection,
    ) -> Result<Vec<Rule>> {
        // Filter precisely in Rust for cross-platform path/hash equality.
        let conn = self.lock()?;
        let mut stmt = conn.prepare(
            "SELECT id, app_path, app_hash, action, remote_host, remote_port, direction, note, created_at, updated_at, priority FROM rules",
        )?;
        let iter = stmt.query_map([], Self::row_to_rule)?;
        let mut matched = Vec::new();
        for r in iter {
            let rule = r?;
            if rule.matches_app(app_path, app_hash) && rule.scope.matches(host, port, direction) {
                matched.push(rule);
            }
        }
        matched.sort_by(|a, b| b.priority.cmp(&a.priority));
        Ok(matched)
    }
}

/// Compute SHA-256 hex digest of a file (used to bind rules to binary content).
pub fn hash_file(path: impl AsRef<Path>) -> Result<String> {
    use sha2::{Digest, Sha256};
    let data = std::fs::read(path)?;
    let digest = Sha256::digest(&data);
    Ok(hex::encode(digest))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::event::ConnectionDirection;
    use tempfile::tempdir;

    fn sample_rule(path: &str, action: Action) -> Rule {
        Rule::new(path, action)
            .with_hash("deadbeef")
            .with_scope(RuleScope {
                remote_host: Some("api.example.com".into()),
                remote_port: Some(443),
                direction: Some(ConnectionDirection::Outbound),
            })
    }

    #[test]
    fn json_store_roundtrip() {
        let dir = tempdir().unwrap();
        let path = dir.path().join("rules.json");
        let mut store = JsonRuleStore::open(&path).unwrap();
        let rule = sample_rule("/usr/bin/curl", Action::Allow);
        let id = rule.id.clone();
        store.upsert(rule).unwrap();

        let store2 = JsonRuleStore::open(&path).unwrap();
        let got = store2.get(&id).unwrap().expect("rule present");
        assert_eq!(got.action, Action::Allow);
        assert_eq!(got.app_path, "/usr/bin/curl");
    }

    #[test]
    fn json_find_matching_priority() {
        let dir = tempdir().unwrap();
        let mut store = JsonRuleStore::open(dir.path().join("r.json")).unwrap();
        let low = Rule::new("/bin/app", Action::Block).with_priority(1);
        let high = Rule::new("/bin/app", Action::Allow)
            .with_scope(RuleScope {
                remote_host: Some("ok.com".into()),
                remote_port: None,
                direction: None,
            })
            .with_priority(10);
        store.upsert(low).unwrap();
        store.upsert(high).unwrap();

        let matches = store
            .find_matching("/bin/app", None, "ok.com", 80, ConnectionDirection::Outbound)
            .unwrap();
        assert_eq!(matches.len(), 2);
        assert_eq!(matches[0].action, Action::Allow);
        assert_eq!(matches[0].priority, 10);
    }

    #[test]
    fn sqlite_store_crud() {
        let mut store = SqliteRuleStore::open_in_memory().unwrap();
        let rule = sample_rule(r"C:\Tools\wget.exe", Action::Block);
        let id = rule.id.clone();
        store.upsert(rule).unwrap();
        assert!(store.get(&id).unwrap().is_some());
        let list = store.list().unwrap();
        assert_eq!(list.len(), 1);
        assert!(store.remove(&id).unwrap());
        assert!(store.get(&id).unwrap().is_none());
    }

    #[test]
    fn sqlite_find_matching() {
        let mut store = SqliteRuleStore::open_in_memory().unwrap();
        store
            .upsert(sample_rule("/usr/bin/curl", Action::Allow))
            .unwrap();
        let hits = store
            .find_matching(
                "/usr/bin/curl",
                Some("deadbeef"),
                "api.example.com",
                443,
                ConnectionDirection::Outbound,
            )
            .unwrap();
        assert_eq!(hits.len(), 1);
        let miss = store
            .find_matching(
                "/usr/bin/curl",
                Some("deadbeef"),
                "evil.com",
                443,
                ConnectionDirection::Outbound,
            )
            .unwrap();
        assert!(miss.is_empty());
    }

    #[test]
    fn hash_file_stable() {
        let dir = tempdir().unwrap();
        let f = dir.path().join("bin");
        std::fs::write(&f, b"hello-firewall").unwrap();
        let h1 = hash_file(&f).unwrap();
        let h2 = hash_file(&f).unwrap();
        assert_eq!(h1, h2);
        assert_eq!(h1.len(), 64);
    }

    #[test]
    fn remove_missing_returns_false() {
        let mut store = SqliteRuleStore::open_in_memory().unwrap();
        assert!(!store.remove(&RuleId::new()).unwrap());
    }
}

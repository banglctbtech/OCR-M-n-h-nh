import fs from "node:fs";
import path from "node:path";
import { checkRelayToken, isOcrRelayConfigured } from "@/lib/ocr/relay-hub";

export type OcrDbRecord = {
  id: number;
  layer: string;
  value_id: string;
  captured_at: string;
  label_confidence: number;
  value_confidence: number;
  method: string;
  room: string;
  created_at: string;
};

export type OcrDbInsert = {
  layer: string;
  value_id: string;
  captured_at?: string;
  label_confidence?: number;
  value_confidence?: number;
  method?: string;
  room?: string;
};

type DbBackend = {
  kind: "sqlite" | "json";
  path: string;
  list: (limit?: number) => OcrDbRecord[];
  insert: (row: OcrDbInsert) => OcrDbRecord;
  update: (id: number, patch: Partial<OcrDbInsert>) => OcrDbRecord | null;
  remove: (id: number) => boolean;
};

declare global {
  // eslint-disable-next-line no-var
  var __ocrDbBackend: DbBackend | undefined;
}

function dbPath(): string {
  const fromEnv = process.env.OCR_DB_PATH?.trim();
  if (fromEnv) return fromEnv;
  return path.join(process.cwd(), "data", "ocr-records.sqlite");
}

function jsonFallbackPath(sqlitePath: string): string {
  return sqlitePath.replace(/\.sqlite$/i, "") + ".json";
}

function openJsonBackend(filePath: string): DbBackend {
  const ensure = () => {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify({ seq: 0, rows: [] }, null, 2));
    }
  };
  const read = (): { seq: number; rows: OcrDbRecord[] } => {
    ensure();
    try {
      return JSON.parse(fs.readFileSync(filePath, "utf8")) as {
        seq: number;
        rows: OcrDbRecord[];
      };
    } catch {
      return { seq: 0, rows: [] };
    }
  };
  const write = (data: { seq: number; rows: OcrDbRecord[] }) => {
    ensure();
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  };

  return {
    kind: "json",
    path: filePath,
    list(limit = 200) {
      return read().rows.slice(0, limit);
    },
    insert(row) {
      const data = read();
      const id = data.seq + 1;
      const rec: OcrDbRecord = {
        id,
        layer: row.layer,
        value_id: row.value_id,
        captured_at: row.captured_at || new Date().toISOString(),
        label_confidence: row.label_confidence ?? 0,
        value_confidence: row.value_confidence ?? 0,
        method: row.method || "",
        room: row.room || "",
        created_at: new Date().toISOString(),
      };
      data.seq = id;
      data.rows.unshift(rec);
      write(data);
      return rec;
    },
    update(id, patch) {
      const data = read();
      const idx = data.rows.findIndex((r) => r.id === id);
      if (idx < 0) return null;
      const next = {
        ...data.rows[idx],
        ...patch,
        value_id: patch.value_id ?? data.rows[idx].value_id,
        layer: patch.layer ?? data.rows[idx].layer,
      };
      data.rows[idx] = next;
      write(data);
      return next;
    },
    remove(id) {
      const data = read();
      const before = data.rows.length;
      data.rows = data.rows.filter((r) => r.id !== id);
      write(data);
      return data.rows.length < before;
    },
  };
}

function openSqliteBackend(filePath: string): DbBackend {
  // Lazy require so client bundles never touch native module.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Database = require("better-sqlite3") as typeof import("better-sqlite3");
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const db = new Database(filePath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS ocr_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      layer TEXT NOT NULL,
      value_id TEXT NOT NULL,
      captured_at TEXT NOT NULL,
      label_confidence REAL NOT NULL DEFAULT 0,
      value_confidence REAL NOT NULL DEFAULT 0,
      method TEXT NOT NULL DEFAULT '',
      room TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_ocr_records_captured ON ocr_records(captured_at DESC);
  `);

  return {
    kind: "sqlite",
    path: filePath,
    list(limit = 200) {
      return db
        .prepare(
          `SELECT id, layer, value_id, captured_at, label_confidence, value_confidence, method, room, created_at
           FROM ocr_records ORDER BY id DESC LIMIT ?`,
        )
        .all(limit) as OcrDbRecord[];
    },
    insert(row) {
      const captured_at = row.captured_at || new Date().toISOString();
      const created_at = new Date().toISOString();
      const info = db
        .prepare(
          `INSERT INTO ocr_records (layer, value_id, captured_at, label_confidence, value_confidence, method, room, created_at)
           VALUES (@layer, @value_id, @captured_at, @label_confidence, @value_confidence, @method, @room, @created_at)`,
        )
        .run({
          layer: row.layer,
          value_id: row.value_id,
          captured_at,
          label_confidence: row.label_confidence ?? 0,
          value_confidence: row.value_confidence ?? 0,
          method: row.method || "",
          room: row.room || "",
          created_at,
        });
      return {
        id: Number(info.lastInsertRowid),
        layer: row.layer,
        value_id: row.value_id,
        captured_at,
        label_confidence: row.label_confidence ?? 0,
        value_confidence: row.value_confidence ?? 0,
        method: row.method || "",
        room: row.room || "",
        created_at,
      };
    },
    update(id, patch) {
      const current = db
        .prepare(`SELECT * FROM ocr_records WHERE id = ?`)
        .get(id) as OcrDbRecord | undefined;
      if (!current) return null;
      const next = {
        layer: patch.layer ?? current.layer,
        value_id: patch.value_id ?? current.value_id,
        captured_at: patch.captured_at ?? current.captured_at,
        label_confidence: patch.label_confidence ?? current.label_confidence,
        value_confidence: patch.value_confidence ?? current.value_confidence,
        method: patch.method ?? current.method,
        room: patch.room ?? current.room,
      };
      db.prepare(
        `UPDATE ocr_records SET layer=@layer, value_id=@value_id, captured_at=@captured_at,
         label_confidence=@label_confidence, value_confidence=@value_confidence, method=@method, room=@room
         WHERE id=@id`,
      ).run({ ...next, id });
      return { ...current, ...next };
    },
    remove(id) {
      const info = db.prepare(`DELETE FROM ocr_records WHERE id = ?`).run(id);
      return info.changes > 0;
    },
  };
}

export function getOcrDb(): DbBackend {
  if (globalThis.__ocrDbBackend) return globalThis.__ocrDbBackend;
  const sqliteFile = dbPath();
  try {
    globalThis.__ocrDbBackend = openSqliteBackend(sqliteFile);
  } catch (err) {
    console.warn(
      "[ocr-db] SQLite unavailable, falling back to JSON file:",
      err instanceof Error ? err.message : err,
    );
    globalThis.__ocrDbBackend = openJsonBackend(jsonFallbackPath(sqliteFile));
  }
  return globalThis.__ocrDbBackend;
}

export function assertOcrApiToken(request: Request, bodyToken?: string | null) {
  const headerToken = request.headers.get("x-ocr-relay-token");
  const token = bodyToken ?? headerToken;
  if (!isOcrRelayConfigured()) {
    return Response.json(
      {
        error:
          "OCR_RELAY_TOKEN chưa được cấu hình trên server — API OCR bị khóa.",
      },
      { status: 503 },
    );
  }
  if (!checkRelayToken(token)) {
    return Response.json(
      { error: "Token không đúng hoặc thiếu" },
      { status: 401 },
    );
  }
  return null;
}

export function recordsToCsv(rows: OcrDbRecord[]): string {
  const header = [
    "id",
    "layer",
    "value_id",
    "captured_at",
    "label_confidence",
    "value_confidence",
    "method",
    "room",
    "created_at",
  ];
  const escape = (v: string | number) => {
    const s = String(v ?? "");
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  return [
    header.join(","),
    ...rows.map((r) =>
      [
        r.id,
        r.layer,
        r.value_id,
        r.captured_at,
        r.label_confidence,
        r.value_confidence,
        r.method,
        r.room,
        r.created_at,
      ]
        .map(escape)
        .join(","),
    ),
  ].join("\n");
}

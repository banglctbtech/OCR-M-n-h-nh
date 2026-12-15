import { createHash, randomBytes, randomUUID, timingSafeEqual } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { hasDatabase, sql } from "@/lib/db";
import {
  API_KEY_SCOPES,
  type ApiKeyRecord,
  type ApiKeyScope,
  type CreateApiKeyResult,
  type PublicApiKey,
} from "@/lib/api-keys/types";

const DATA_DIR = path.join(process.cwd(), "data");
const FILE_PATH =
  process.env.API_KEYS_DATA_PATH?.trim() ||
  path.join(DATA_DIR, "api-keys.json");

type FileStore = { keys: ApiKeyRecord[] };

type ApiKeyRow = {
  id: string;
  name: string;
  key_prefix: string;
  key_hash: string;
  scopes: unknown;
  status: string;
  created_by: string | null;
  created_at: Date | string;
  last_used_at: Date | string | null;
  revoked_at: Date | string | null;
};

function asIso(value: Date | string | null | undefined): string | null {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function parseScopes(value: unknown): ApiKeyScope[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (s): s is ApiKeyScope =>
      typeof s === "string" &&
      (API_KEY_SCOPES as readonly string[]).includes(s),
  );
}

function rowToRecord(row: ApiKeyRow): ApiKeyRecord {
  return {
    id: row.id,
    name: row.name,
    keyPrefix: row.key_prefix,
    keyHash: row.key_hash,
    scopes: parseScopes(row.scopes),
    status: row.status === "revoked" ? "revoked" : "active",
    createdBy: row.created_by,
    createdAt: asIso(row.created_at) || new Date().toISOString(),
    lastUsedAt: asIso(row.last_used_at),
    revokedAt: asIso(row.revoked_at),
  };
}

export function toPublicApiKey(record: ApiKeyRecord): PublicApiKey {
  const { keyHash: _h, ...rest } = record;
  return rest;
}

export function hashApiKey(plaintext: string): string {
  return createHash("sha256").update(plaintext, "utf8").digest("hex");
}

function generatePlaintext(): { plaintext: string; prefix: string } {
  const secret = randomBytes(24).toString("base64url");
  const plaintext = `tbt_live_${secret}`;
  const prefix = plaintext.slice(0, 16);
  return { plaintext, prefix };
}

async function readFileStore(): Promise<FileStore> {
  await fs.mkdir(path.dirname(FILE_PATH), { recursive: true });
  try {
    const raw = await fs.readFile(FILE_PATH, "utf8");
    const parsed = JSON.parse(raw) as FileStore;
    return { keys: Array.isArray(parsed.keys) ? parsed.keys : [] };
  } catch {
    return { keys: [] };
  }
}

async function writeFileStore(store: FileStore) {
  await fs.mkdir(path.dirname(FILE_PATH), { recursive: true });
  await fs.writeFile(FILE_PATH, JSON.stringify(store, null, 2), "utf8");
}

export async function listApiKeys(): Promise<PublicApiKey[]> {
  if (!hasDatabase()) {
    const store = await readFileStore();
    return store.keys
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(toPublicApiKey);
  }
  const rows = await sql<ApiKeyRow>(
    "select * from api_keys order by created_at desc",
  );
  return rows.map((r) => toPublicApiKey(rowToRecord(r)));
}

export async function countActiveApiKeys(): Promise<number> {
  if (!hasDatabase()) {
    return (await readFileStore()).keys.filter((k) => k.status === "active")
      .length;
  }
  const rows = await sql<{ n: string }>(
    `select count(*)::text as n from api_keys where status = 'active'`,
  );
  return Number(rows[0]?.n || 0);
}

export async function createApiKey(input: {
  name: string;
  scopes: ApiKeyScope[];
  createdBy?: string | null;
}): Promise<CreateApiKeyResult> {
  const name = input.name.trim().slice(0, 120);
  if (!name) throw new Error("Tên API key bắt buộc");
  const scopes = [
    ...new Set(
      input.scopes.filter((s) =>
        (API_KEY_SCOPES as readonly string[]).includes(s),
      ),
    ),
  ];
  if (!scopes.length) throw new Error("Chọn ít nhất một quyền (scope)");

  const { plaintext, prefix } = generatePlaintext();
  const record: ApiKeyRecord = {
    id: `key_${randomUUID()}`,
    name,
    keyPrefix: prefix,
    keyHash: hashApiKey(plaintext),
    scopes,
    status: "active",
    createdBy: input.createdBy?.trim() || null,
    createdAt: new Date().toISOString(),
    lastUsedAt: null,
    revokedAt: null,
  };

  if (!hasDatabase()) {
    const store = await readFileStore();
    store.keys.unshift(record);
    await writeFileStore(store);
    return { key: toPublicApiKey(record), plaintext };
  }

  await sql(
    `insert into api_keys (
      id, name, key_prefix, key_hash, scopes, status, created_by, created_at
    ) values ($1,$2,$3,$4,$5::jsonb,$6,$7,$8::timestamptz)`,
    [
      record.id,
      record.name,
      record.keyPrefix,
      record.keyHash,
      JSON.stringify(record.scopes),
      record.status,
      record.createdBy,
      record.createdAt,
    ],
  );
  return { key: toPublicApiKey(record), plaintext };
}

export async function revokeApiKey(id: string): Promise<PublicApiKey | null> {
  const now = new Date().toISOString();
  if (!hasDatabase()) {
    const store = await readFileStore();
    const idx = store.keys.findIndex((k) => k.id === id);
    if (idx < 0) return null;
    store.keys[idx] = {
      ...store.keys[idx],
      status: "revoked",
      revokedAt: now,
    };
    await writeFileStore(store);
    return toPublicApiKey(store.keys[idx]);
  }
  const rows = await sql<ApiKeyRow>(
    `update api_keys set status = 'revoked', revoked_at = $2::timestamptz
     where id = $1 returning *`,
    [id, now],
  );
  return rows[0] ? toPublicApiKey(rowToRecord(rows[0])) : null;
}

export async function findActiveApiKeyByPlaintext(
  plaintext: string,
): Promise<ApiKeyRecord | null> {
  const hash = hashApiKey(plaintext);
  let record: ApiKeyRecord | null = null;

  if (!hasDatabase()) {
    const store = await readFileStore();
    record =
      store.keys.find((k) => k.status === "active" && k.keyHash === hash) ??
      null;
  } else {
    const rows = await sql<ApiKeyRow>(
      `select * from api_keys where key_hash = $1 and status = 'active' limit 1`,
      [hash],
    );
    record = rows[0] ? rowToRecord(rows[0]) : null;
  }

  if (!record) return null;

  // timing-safe compare of hashes (defense in depth)
  try {
    const a = Buffer.from(record.keyHash, "utf8");
    const b = Buffer.from(hash, "utf8");
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  } catch {
    return null;
  }

  return record;
}

export async function touchApiKeyLastUsed(id: string): Promise<void> {
  const now = new Date().toISOString();
  try {
    if (!hasDatabase()) {
      const store = await readFileStore();
      const idx = store.keys.findIndex((k) => k.id === id);
      if (idx < 0) return;
      store.keys[idx] = { ...store.keys[idx], lastUsedAt: now };
      await writeFileStore(store);
      return;
    }
    await sql(
      `update api_keys set last_used_at = $2::timestamptz where id = $1`,
      [id, now],
    );
  } catch {
    /* non-blocking */
  }
}

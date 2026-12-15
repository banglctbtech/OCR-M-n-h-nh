import { randomBytes } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { hasDatabase, sql } from "@/lib/db";
import type { WebhookSettings } from "@/lib/webhooks/types";

const DATA_DIR = path.join(process.cwd(), "data");
const FILE_PATH =
  process.env.WEBHOOK_SETTINGS_DATA_PATH?.trim() ||
  path.join(DATA_DIR, "webhook-settings.json");

type Row = {
  enabled: boolean;
  url: string | null;
  signing_secret: string | null;
  last_status: string | null;
  last_error: string | null;
  last_triggered_at: Date | string | null;
  updated_at: Date | string;
};

function asIso(value: Date | string | null | undefined): string | null {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function defaults(): WebhookSettings {
  return {
    enabled: false,
    url: null,
    signingSecret: null,
    lastStatus: null,
    lastError: null,
    lastTriggeredAt: null,
    updatedAt: new Date().toISOString(),
  };
}

function rowToSettings(row: Row): WebhookSettings {
  return {
    enabled: Boolean(row.enabled),
    url: row.url,
    signingSecret: row.signing_secret,
    lastStatus: row.last_status,
    lastError: row.last_error,
    lastTriggeredAt: asIso(row.last_triggered_at),
    updatedAt: asIso(row.updated_at) || new Date().toISOString(),
  };
}

async function readFile(): Promise<WebhookSettings> {
  await fs.mkdir(path.dirname(FILE_PATH), { recursive: true });
  try {
    const raw = await fs.readFile(FILE_PATH, "utf8");
    return { ...defaults(), ...(JSON.parse(raw) as WebhookSettings) };
  } catch {
    return defaults();
  }
}

async function writeFile(settings: WebhookSettings) {
  await fs.mkdir(path.dirname(FILE_PATH), { recursive: true });
  await fs.writeFile(FILE_PATH, JSON.stringify(settings, null, 2), "utf8");
}

export function generateWebhookSecret(): string {
  return `whsec_${randomBytes(24).toString("base64url")}`;
}

/** Allow http/https including LAN/Docker hostnames. */
export function isValidWebhookUrl(url: string): boolean {
  try {
    const u = new URL(url.trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export async function getWebhookSettings(): Promise<WebhookSettings> {
  if (!hasDatabase()) return readFile();
  const rows = await sql<Row>(
    `select enabled, url, signing_secret, last_status, last_error,
            last_triggered_at, updated_at
     from webhook_settings where id = 1 limit 1`,
  );
  if (!rows[0]) {
    await sql(
      `insert into webhook_settings (id, enabled) values (1, false)
       on conflict (id) do nothing`,
    );
    return defaults();
  }
  return rowToSettings(rows[0]);
}

export async function saveWebhookSettings(input: {
  enabled: boolean;
  url: string | null;
  rotateSecret?: boolean;
}): Promise<WebhookSettings> {
  const current = await getWebhookSettings();
  let signingSecret = current.signingSecret;
  if (!signingSecret || input.rotateSecret) {
    signingSecret = generateWebhookSecret();
  }
  const url = input.url?.trim() || null;
  if (input.enabled && url && !isValidWebhookUrl(url)) {
    throw new Error("URL webhook không hợp lệ (cần http:// hoặc https://)");
  }
  const next: WebhookSettings = {
    ...current,
    enabled: Boolean(input.enabled),
    url,
    signingSecret,
    updatedAt: new Date().toISOString(),
  };

  if (!hasDatabase()) {
    await writeFile(next);
    return next;
  }

  await sql(
    `insert into webhook_settings (
      id, enabled, url, signing_secret, last_status, last_error,
      last_triggered_at, updated_at
    ) values (1, $1, $2, $3, $4, $5, $6::timestamptz, $7::timestamptz)
    on conflict (id) do update set
      enabled = excluded.enabled,
      url = excluded.url,
      signing_secret = excluded.signing_secret,
      updated_at = excluded.updated_at`,
    [
      next.enabled,
      next.url,
      next.signingSecret,
      current.lastStatus,
      current.lastError,
      current.lastTriggeredAt,
      next.updatedAt,
    ],
  );
  return getWebhookSettings();
}

export async function recordWebhookDelivery(result: {
  status: string;
  error: string | null;
}): Promise<void> {
  const now = new Date().toISOString();
  if (!hasDatabase()) {
    const current = await readFile();
    await writeFile({
      ...current,
      lastStatus: result.status,
      lastError: result.error,
      lastTriggeredAt: now,
      updatedAt: now,
    });
    return;
  }
  await sql(
    `update webhook_settings set
      last_status = $1,
      last_error = $2,
      last_triggered_at = $3::timestamptz,
      updated_at = $3::timestamptz
     where id = 1`,
    [result.status, result.error, now],
  );
}

/** Public admin view — still includes secret for admin UI rotate/display. */
export function toAdminWebhookView(settings: WebhookSettings) {
  return {
    enabled: settings.enabled,
    url: settings.url,
    signingSecret: settings.signingSecret,
    lastStatus: settings.lastStatus,
    lastError: settings.lastError,
    lastTriggeredAt: settings.lastTriggeredAt,
    updatedAt: settings.updatedAt,
  };
}

import pg from "pg";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";

let pool: pg.Pool | undefined;
let schemaReady: Promise<void> | undefined;

export function hasDatabase() {
  return databaseUrl !== "";
}

/** Idempotent schema bootstrap (matches migrations/*.sql). */
async function ensureSchema(client: pg.Pool) {
  await client.query(`
    create table if not exists site_content (
      id integer primary key check (id = 1),
      payload jsonb not null,
      updated_at timestamptz not null default now()
    )
  `);
  await client.query(`
    create table if not exists admin_users (
      id text primary key,
      username text unique not null,
      display_name text not null,
      role text not null check (role in ('admin', 'editor')),
      password_hash text not null,
      active boolean not null default true,
      session_version integer not null default 1,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    )
  `);
  await client.query(`
    create table if not exists inquiries (
      id text primary key,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(),
      name text not null,
      company text not null,
      email text not null,
      phone text not null,
      industry_id text,
      industry_label text,
      solution_id text,
      solution_label text,
      project_id text,
      message text,
      lang text not null default 'vi' check (lang in ('vi', 'en')),
      utm_source text,
      utm_medium text,
      utm_campaign text,
      referrer text,
      page_url text,
      funnel_stage text not null default 'new'
        check (funnel_stage in ('new', 'analyzed', 'contacted', 'site_survey', 'quoted', 'won', 'lost')),
      notes text,
      javis_status text not null default 'pending'
        check (javis_status in ('pending', 'done', 'skipped', 'failed')),
      javis_summary text,
      javis_priority text check (javis_priority is null or javis_priority in ('high', 'medium', 'low')),
      javis_suggested_solutions jsonb not null default '[]'::jsonb,
      javis_survey_questions jsonb not null default '[]'::jsonb,
      javis_raw jsonb,
      javis_error text,
      systeme_status text not null default 'pending'
        check (systeme_status in ('pending', 'synced', 'skipped', 'failed')),
      systeme_contact_id text,
      systeme_tags jsonb not null default '[]'::jsonb,
      systeme_error text
    )
  `);
  await client.query(
    `create index if not exists inquiries_created_at_idx on inquiries (created_at desc)`,
  );
  await client.query(
    `create index if not exists inquiries_funnel_stage_idx on inquiries (funnel_stage)`,
  );
  await client.query(
    `create index if not exists inquiries_email_idx on inquiries (email)`,
  );
  await client.query(`
    create table if not exists api_keys (
      id text primary key,
      name text not null,
      key_prefix text not null,
      key_hash text not null unique,
      scopes jsonb not null default '[]'::jsonb,
      status text not null default 'active' check (status in ('active', 'revoked')),
      created_by text,
      created_at timestamptz not null default now(),
      last_used_at timestamptz,
      revoked_at timestamptz
    )
  `);
  await client.query(
    `create index if not exists api_keys_status_idx on api_keys (status)`,
  );
  await client.query(
    `create index if not exists api_keys_prefix_idx on api_keys (key_prefix)`,
  );
  await client.query(`
    create table if not exists webhook_settings (
      id integer primary key check (id = 1),
      enabled boolean not null default false,
      url text,
      signing_secret text,
      last_status text,
      last_error text,
      last_triggered_at timestamptz,
      updated_at timestamptz not null default now()
    )
  `);
  await client.query(
    `insert into webhook_settings (id, enabled) values (1, false)
     on conflict (id) do nothing`,
  );
}

function getPool(): pg.Pool {
  if (!hasDatabase()) {
    throw new Error("DATABASE_URL is not configured");
  }
  pool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
  return pool;
}

async function ensureReady() {
  const p = getPool();
  schemaReady ??= ensureSchema(p).catch((error: unknown) => {
    schemaReady = undefined;
    throw error;
  });
  await schemaReady;
}

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  await ensureReady();
  return (await getPool().query(text, params)).rows as T[];
}

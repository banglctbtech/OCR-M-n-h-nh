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
);

create index if not exists api_keys_status_idx on api_keys (status);
create index if not exists api_keys_prefix_idx on api_keys (key_prefix);

-- Singleton row (id = 1). Never stored inside public site_content JSONB.
create table if not exists webhook_settings (
  id integer primary key check (id = 1),
  enabled boolean not null default false,
  url text,
  signing_secret text,
  last_status text,
  last_error text,
  last_triggered_at timestamptz,
  updated_at timestamptz not null default now()
);

insert into webhook_settings (id, enabled)
values (1, false)
on conflict (id) do nothing;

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
);

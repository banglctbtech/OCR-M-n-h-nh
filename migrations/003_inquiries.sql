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
);

create index if not exists inquiries_created_at_idx on inquiries (created_at desc);
create index if not exists inquiries_funnel_stage_idx on inquiries (funnel_stage);
create index if not exists inquiries_email_idx on inquiries (email);

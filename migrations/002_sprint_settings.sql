create table if not exists sprint_settings (
  id text primary key,
  theme text not null default '',
  goal text not null default '',
  updated_at timestamptz not null default now()
);

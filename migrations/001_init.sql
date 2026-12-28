create table if not exists posts (
  id text primary key,
  title text not null,
  stage text not null,
  summary text not null default '',
  target_date text,
  format_summary text not null default '',
  cover_image text not null default '',
  video_drive_url text not null default '',
  cover_drive_url text not null default '',
  caption text not null default '',
  shorts_title text not null default '',
  script_hook text not null default '',
  notes text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists trial_hooks (
  id text primary key,
  post_id text not null references posts(id) on delete cascade,
  variant text not null,
  hook_text text not null default '',
  view_count integer not null default 0,
  status text not null default 'planned',
  is_winner boolean not null default false,
  unique (post_id, variant)
);

create table if not exists hooks (
  id text primary key,
  code text not null,
  category text not null,
  category_label text not null,
  title text not null,
  exact_hook text not null,
  creator text not null default '',
  source_title text not null default '',
  source_url text not null default '',
  views integer,
  outlier text not null default '',
  formula text not null default '',
  beats text not null default '',
  best_format text not null default '',
  viral_lever text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists app_meta (
  key text primary key,
  value text not null
);

create index if not exists posts_stage_idx on posts (stage);
create index if not exists trial_hooks_post_idx on trial_hooks (post_id);
create index if not exists hooks_category_idx on hooks (category);

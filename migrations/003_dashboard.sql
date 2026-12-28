create table if not exists platform_stats (
  id text primary key,
  platform text not null,
  handle text not null default '',
  followers integer not null default 0,
  likes integer not null default 0,
  weekly_delta integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists video_logs (
  id text primary key,
  title text not null,
  platform text not null,
  views integer not null default 0,
  likes integer not null default 0,
  saves integer not null default 0,
  posted_on text,
  created_at timestamptz not null default now()
);

create table if not exists milestones (
  id text primary key,
  follower_target integer not null,
  title text not null,
  unlock_action text not null,
  done boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table hooks add column if not exists platform text not null default '';

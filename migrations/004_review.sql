create table if not exists review_videos (
  id text primary key,
  title text not null,
  status text not null default 'in_review',
  video_url text not null default '',
  duration double precision not null default 0,
  timeline jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists review_files (
  video_id text primary key references review_videos(id) on delete cascade,
  content_type text not null,
  bytes bytea not null,
  byte_size integer not null,
  updated_at timestamptz not null default now()
);

create table if not exists review_comments (
  id text primary key,
  video_id text not null references review_videos(id) on delete cascade,
  at_seconds double precision not null,
  segment_id text,
  body text not null,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists review_edits (
  id text primary key,
  video_id text not null references review_videos(id) on delete cascade,
  segment_id text not null,
  kind text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists review_comments_video_idx on review_comments (video_id, at_seconds);
create index if not exists review_edits_video_idx on review_edits (video_id, created_at);

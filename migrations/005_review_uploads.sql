create table if not exists review_uploads (
  video_id text primary key references review_videos(id) on delete cascade,
  content_type text not null,
  byte_size integer not null,
  received integer not null default 0,
  bytes bytea not null default ''::bytea,
  updated_at timestamptz not null default now()
);

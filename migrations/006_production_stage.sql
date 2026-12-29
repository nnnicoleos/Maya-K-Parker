alter table posts add column if not exists production_stage text not null default 'script';
alter table posts add column if not exists status_note text not null default '';

alter table review_videos add column if not exists stage text not null default 'stitched';
alter table review_videos add column if not exists status_note text not null default '';

create index if not exists posts_production_stage_idx on posts (production_stage);
create index if not exists review_videos_stage_idx on review_videos (stage);

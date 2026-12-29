import { randomUUID } from "node:crypto";
import { sql } from "./db";
import {
  SAMPLE_PIPELINE_TIMELINE,
  isReviewStatus,
  normalizeTimeline,
  type ReviewComment,
  type ReviewEdit,
  type ReviewStatus,
  type ReviewTimeline,
  type ReviewVideo,
} from "./review";
import { isProductionStage, type ProductionStage } from "./production";

const MAX_VIDEOS = 200;
const MAX_FILE_BYTES = 80 * 1024 * 1024;

type VideoRow = {
  id: string;
  title: string;
  status: string;
  stage: string;
  status_note: string;
  video_url: string;
  duration: number | string;
  timeline: ReviewTimeline | string;
  has_file: boolean | string | number;
  created_at: string | Date;
  updated_at: string | Date;
};

function iso(value: string | Date): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

function parseTimeline(value: ReviewTimeline | string): ReviewTimeline {
  if (typeof value === "string") {
    try {
      return normalizeTimeline(JSON.parse(value));
    } catch {
      return normalizeTimeline(null);
    }
  }
  return normalizeTimeline(value);
}

function mapVideo(row: VideoRow): ReviewVideo {
  return {
    id: row.id,
    title: row.title,
    status: isReviewStatus(row.status) ? row.status : "in_review",
    stage: isProductionStage(row.stage) ? row.stage : "stitched",
    status_note: row.status_note || "",
    video_url: row.video_url,
    duration: Number(row.duration) || 0,
    timeline: parseTimeline(row.timeline),
    has_file: row.has_file === true || row.has_file === "t" || row.has_file === 1,
    created_at: iso(row.created_at),
    updated_at: iso(row.updated_at),
  };
}

function mapComment(
  row: Omit<ReviewComment, "at_seconds" | "resolved" | "created_at"> & {
    at_seconds: number | string;
    resolved: boolean | string | number;
    created_at: string | Date;
  },
): ReviewComment {
  return {
    ...row,
    at_seconds: Number(row.at_seconds) || 0,
    resolved: row.resolved === true || row.resolved === "t" || row.resolved === "true" || row.resolved === 1,
    created_at: iso(row.created_at),
  };
}

function mapEdit(row: ReviewEdit & { payload: Record<string, unknown> | string; created_at: string | Date }): ReviewEdit {
  return {
    ...row,
    payload: typeof row.payload === "string" ? (JSON.parse(row.payload) as Record<string, unknown>) : row.payload,
    created_at: iso(row.created_at),
  };
}

const VIDEO_SELECT = `
  select v.*, exists(select 1 from review_files f where f.video_id = v.id) as has_file
  from review_videos v
`;

export async function ensureReviewSeeded() {
  await sql(
    `update review_videos
     set title = case id
       when 'review-week-1-mon-v5' then 'Sample · Week 1 Mon v5'
       when 'review-week-1-tue-v5' then 'Sample · Week 1 Tue v5'
       else title
     end
     where id in ('review-week-1-mon-v5', 'review-week-1-tue-v5')
       and title in ('Week 1 Mon v5', 'Week 1 Tue v5')`,
  );
  const rows = await sql<{ n: string }>("select count(*)::text as n from review_videos");
  if (Number(rows[0]?.n ?? 0) > 0) return;
  const timeline = normalizeTimeline(SAMPLE_PIPELINE_TIMELINE);
  for (const sample of [
    { id: "review-week-1-mon-v5", title: "Sample · Week 1 Mon v5", video_url: "/__cursor/assets/week-1-mon-v5.mp4" },
    { id: "review-week-1-tue-v5", title: "Sample · Week 1 Tue v5", video_url: "/__cursor/assets/week-1-tue-v5.mp4" },
  ]) {
    await sql(
      `insert into review_videos (id, title, status, video_url, duration, timeline)
       values ($1, $2, 'in_review', $3, $4, $5::jsonb)
       on conflict (id) do nothing`,
      [sample.id, sample.title, sample.video_url, timeline.duration, JSON.stringify(timeline)],
    );
  }
}

export async function listReviewVideos(): Promise<ReviewVideo[]> {
  await ensureReviewSeeded();
  const rows = await sql<VideoRow>(`${VIDEO_SELECT} order by v.updated_at desc`);
  return rows.map(mapVideo);
}

export async function getReviewVideo(id: string, detail = false): Promise<ReviewVideo | null> {
  await ensureReviewSeeded();
  const rows = await sql<VideoRow>(`${VIDEO_SELECT} where v.id = $1`, [id]);
  if (!rows[0]) return null;
  const video = mapVideo(rows[0]);
  if (!detail) return video;
  const comments = await sql<ReviewComment & { created_at: string | Date }>(
    "select * from review_comments where video_id = $1 order by at_seconds asc, created_at asc",
    [id],
  );
  const edits = await sql<ReviewEdit & { created_at: string | Date }>(
    "select * from review_edits where video_id = $1 order by created_at asc",
    [id],
  );
  return { ...video, comments: comments.map(mapComment), edits: edits.map(mapEdit) };
}

export async function createReviewVideo(input: {
  title: string;
  video_url?: string;
  timeline: unknown;
  status?: ReviewStatus;
  stage?: ProductionStage;
  status_note?: string;
}): Promise<ReviewVideo> {
  await ensureReviewSeeded();
  const count = await sql<{ n: string }>("select count(*)::text as n from review_videos");
  if (Number(count[0]?.n ?? 0) >= MAX_VIDEOS) throw new Error("Review list is full");
  const timeline = normalizeTimeline(input.timeline);
  const id = `review-${randomUUID()}`;
  await sql(
    `insert into review_videos (id, title, status, video_url, duration, timeline, stage, status_note)
     values ($1, $2, $3, $4, $5, $6::jsonb, $7, $8)`,
    [
      id,
      input.title,
      input.status ?? "in_review",
      input.video_url ?? "",
      timeline.duration,
      JSON.stringify(timeline),
      input.stage ?? "stitched",
      input.status_note ?? "",
    ],
  );
  const video = await getReviewVideo(id, true);
  if (!video) throw new Error("Failed to create review video");
  return video;
}

export async function updateReviewVideo(
  id: string,
  patch: {
    title?: string;
    status?: ReviewStatus;
    video_url?: string;
    timeline?: unknown;
    stage?: ProductionStage;
    status_note?: string;
  },
): Promise<ReviewVideo | null> {
  const current = await getReviewVideo(id);
  if (!current) return null;
  const timeline = patch.timeline === undefined ? current.timeline : normalizeTimeline(patch.timeline);
  await sql(
    `update review_videos
     set title = $2, status = $3, video_url = $4, duration = $5, timeline = $6::jsonb,
         stage = $7, status_note = $8, updated_at = now()
     where id = $1`,
    [
      id,
      patch.title ?? current.title,
      patch.status ?? current.status,
      patch.video_url ?? current.video_url,
      timeline.duration,
      JSON.stringify(timeline),
      patch.stage ?? current.stage,
      patch.status_note ?? current.status_note,
    ],
  );
  return getReviewVideo(id, true);
}

export async function addReviewComment(input: {
  video_id: string;
  at_seconds: number;
  segment_id?: string | null;
  body: string;
}): Promise<ReviewComment | null> {
  const video = await getReviewVideo(input.video_id);
  if (!video) return null;
  const id = `comment-${randomUUID()}`;
  await sql(
    `insert into review_comments (id, video_id, at_seconds, segment_id, body)
     values ($1, $2, $3, $4, $5)`,
    [id, input.video_id, input.at_seconds, input.segment_id ?? null, input.body],
  );
  if (video.status !== "approved") {
    await sql("update review_videos set status = 'changes_requested', updated_at = now() where id = $1", [input.video_id]);
  }
  const rows = await sql<ReviewComment & { created_at: string | Date }>("select * from review_comments where id = $1", [id]);
  return rows[0] ? mapComment(rows[0]) : null;
}

export async function setReviewCommentResolved(id: string, resolved: boolean): Promise<ReviewComment | null> {
  const rows = await sql<ReviewComment & { created_at: string | Date }>(
    "update review_comments set resolved = $2 where id = $1 returning *",
    [id, resolved],
  );
  return rows[0] ? mapComment(rows[0]) : null;
}

export async function addReviewEdit(input: {
  video_id: string;
  segment_id: string;
  kind: ReviewEdit["kind"];
  payload: Record<string, unknown>;
}): Promise<ReviewEdit | null> {
  const video = await getReviewVideo(input.video_id);
  if (!video) return null;
  const id = `edit-${randomUUID()}`;
  await sql(
    `insert into review_edits (id, video_id, segment_id, kind, payload)
     values ($1, $2, $3, $4, $5::jsonb)`,
    [id, input.video_id, input.segment_id, input.kind, JSON.stringify(input.payload)],
  );
  if (video.status !== "approved") {
    await sql("update review_videos set status = 'changes_requested', updated_at = now() where id = $1", [input.video_id]);
  }
  const rows = await sql<ReviewEdit & { created_at: string | Date }>("select * from review_edits where id = $1", [id]);
  return rows[0] ? mapEdit(rows[0]) : null;
}

export async function saveReviewFile(videoId: string, contentType: string, bytes: Buffer): Promise<boolean> {
  const video = await getReviewVideo(videoId);
  if (!video) return false;
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_FILE_BYTES) throw new Error("Video must be between 1 byte and 80 MB");
  await sql(
    `insert into review_files (video_id, content_type, bytes, byte_size, updated_at)
     values ($1, $2, $3, $4, now())
     on conflict (video_id) do update
     set content_type = excluded.content_type, bytes = excluded.bytes, byte_size = excluded.byte_size, updated_at = now()`,
    [videoId, contentType, bytes, bytes.byteLength],
  );
  await sql(
    "update review_videos set video_url = $2, updated_at = now() where id = $1",
    [videoId, `/api/review/videos/${videoId}/file`],
  );
  return true;
}

export async function getReviewFile(videoId: string): Promise<{ contentType: string; bytes: Buffer } | null> {
  const rows = await sql<{ content_type: string; bytes: Buffer | Uint8Array }>(
    "select content_type, bytes from review_files where video_id = $1",
    [videoId],
  );
  if (!rows[0]) return null;
  const raw = rows[0].bytes;
  return { contentType: rows[0].content_type, bytes: Buffer.isBuffer(raw) ? raw : Buffer.from(raw) };
}

export async function startReviewUpload(videoId: string, contentType: string, byteSize: number): Promise<boolean> {
  const video = await getReviewVideo(videoId);
  if (!video) return false;
  if (byteSize <= 0 || byteSize > MAX_FILE_BYTES) throw new Error("Video must be between 1 byte and 80 MB");
  await sql(
    `insert into review_uploads (video_id, content_type, byte_size, received, bytes, updated_at)
     values ($1, $2, $3, 0, ''::bytea, now())
     on conflict (video_id) do update
     set content_type = excluded.content_type, byte_size = excluded.byte_size, received = 0, bytes = ''::bytea, updated_at = now()`,
    [videoId, contentType, byteSize],
  );
  return true;
}

export async function appendReviewUpload(videoId: string, offset: number, chunk: Buffer): Promise<number> {
  const rows = await sql<{ received: number; byte_size: number }>(
    "select received, byte_size from review_uploads where video_id = $1",
    [videoId],
  );
  const current = rows[0];
  if (!current) throw new Error("Upload was not started");
  if (offset !== Number(current.received)) throw new Error("Chunk offset does not match");
  if (chunk.byteLength === 0 || chunk.byteLength > 3 * 1024 * 1024) throw new Error("Chunk must be between 1 byte and 3 MB");
  const next = offset + chunk.byteLength;
  if (next > Number(current.byte_size)) throw new Error("Chunk is past the declared size");
  await sql(
    `update review_uploads
     set bytes = bytes || $2::bytea, received = $3, updated_at = now()
     where video_id = $1`,
    [videoId, chunk, next],
  );
  return next;
}

export async function finishReviewUpload(videoId: string): Promise<boolean> {
  const rows = await sql<{ content_type: string; byte_size: number; received: number; bytes: Buffer | Uint8Array }>(
    "select content_type, byte_size, received, bytes from review_uploads where video_id = $1",
    [videoId],
  );
  const current = rows[0];
  if (!current) throw new Error("Upload was not started");
  if (Number(current.received) !== Number(current.byte_size)) throw new Error("Upload is incomplete");
  const raw = current.bytes;
  const bytes = Buffer.isBuffer(raw) ? raw : Buffer.from(raw);
  const saved = await saveReviewFile(videoId, current.content_type, bytes);
  await sql("delete from review_uploads where video_id = $1", [videoId]);
  return saved;
}

export { MAX_FILE_BYTES };

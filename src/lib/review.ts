export const REVIEW_STATUSES = ["in_review", "changes_requested", "approved"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const REVIEW_STATUS_LABELS: Record<ReviewStatus, string> = {
  in_review: "In review",
  changes_requested: "Changes requested",
  approved: "Approved",
};

export type ReviewSegment = {
  id: string;
  label: string;
  text?: string;
  start: number;
  end: number;
  take?: number;
  sourceStart?: number;
  sourceEnd?: number;
};

export type ReviewTimeline = {
  version: 1;
  duration: number;
  speed: number;
  tracks: {
    clips: ReviewSegment[];
    captions: ReviewSegment[];
    cards: ReviewSegment[];
    sfx: ReviewSegment[];
  };
};

export type ReviewComment = {
  id: string;
  video_id: string;
  at_seconds: number;
  segment_id: string | null;
  body: string;
  resolved: boolean;
  created_at: string;
};

export type ReviewEdit = {
  id: string;
  video_id: string;
  segment_id: string;
  kind: "caption_text" | "nudge" | "cut";
  payload: Record<string, unknown>;
  created_at: string;
};

export type ReviewVideo = {
  id: string;
  title: string;
  status: ReviewStatus;
  stage: import("./production").ProductionStage;
  status_note: string;
  video_url: string;
  duration: number;
  timeline: ReviewTimeline;
  has_file: boolean;
  created_at: string;
  updated_at: string;
  comments?: ReviewComment[];
  edits?: ReviewEdit[];
};

export function isReviewStatus(value: unknown): value is ReviewStatus {
  return typeof value === "string" && (REVIEW_STATUSES as readonly string[]).includes(value);
}

function num(value: unknown, fallback = 0): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(60 * 60, n));
}

function text(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\u0000/g, "").slice(0, max);
}

function segment(value: unknown, fallbackId: string): ReviewSegment | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const start = num(row.start);
  const end = num(row.end, start);
  if (end < start) return null;
  const label = text(row.label, 200) || text(row.text, 200) || fallbackId;
  const next: ReviewSegment = {
    id: text(row.id, 80) || fallbackId,
    label,
    start,
    end,
  };
  const body = text(row.text, 2000);
  if (body) next.text = body;
  if (row.take != null && Number.isFinite(Number(row.take))) next.take = Math.round(Number(row.take));
  if (row.sourceStart != null) next.sourceStart = num(row.sourceStart);
  if (row.sourceEnd != null) next.sourceEnd = num(row.sourceEnd);
  return next;
}

function track(value: unknown, prefix: string): ReviewSegment[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, 400)
    .map((item, index) => segment(item, `${prefix}-${index + 1}`))
    .filter((item): item is ReviewSegment => item != null);
}

function fromPipeline(raw: Record<string, unknown>): ReviewTimeline | null {
  if (!Array.isArray(raw.segs)) return null;
  const speed = num(raw.speed, 1) || 1;
  const clips: ReviewSegment[] = [];
  for (const [index, item] of raw.segs.slice(0, 200).entries()) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const sourceStart = num(row.src_start);
    const sourceEnd = num(row.src_end, sourceStart);
    const start = num(row.tight_start);
    const end = start + Math.max(0, sourceEnd - sourceStart) / speed;
    const take = row.take == null ? index + 1 : Math.round(Number(row.take) || index + 1);
    clips.push({
      id: `take-${take}`,
      label: `Take ${take}`,
      start,
      end,
      take,
      sourceStart,
      sourceEnd,
    });
  }
  const duration = num(raw.final_dur, clips.at(-1)?.end ?? 0);
  return {
    version: 1,
    duration,
    speed,
    tracks: {
      clips,
      captions: track(raw.captions, "caption"),
      cards: track(raw.cards, "card"),
      sfx: track(raw.sfx, "sfx"),
    },
  };
}

export function normalizeTimeline(input: unknown): ReviewTimeline {
  const empty: ReviewTimeline = {
    version: 1,
    duration: 0,
    speed: 1,
    tracks: { clips: [], captions: [], cards: [], sfx: [] },
  };
  if (!input || typeof input !== "object") return empty;
  const raw = input as Record<string, unknown>;
  const pipeline = fromPipeline(raw);
  if (pipeline) return pipeline;
  const tracks = raw.tracks && typeof raw.tracks === "object" ? (raw.tracks as Record<string, unknown>) : raw;
  const clips = track(tracks.clips, "clip");
  const captions = track(tracks.captions, "caption");
  const cards = track(tracks.cards, "card");
  const sfx = track(tracks.sfx, "sfx");
  const last = [...clips, ...captions, ...cards, ...sfx].reduce((max, item) => Math.max(max, item.end), 0);
  return {
    version: 1,
    duration: num(raw.duration, last),
    speed: num(raw.speed, 1) || 1,
    tracks: { clips, captions, cards, sfx },
  };
}

export function formatTimecode(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe - mins * 60;
  return `${mins}:${secs.toFixed(1).padStart(4, "0")}`;
}

export const SAMPLE_PIPELINE_TIMELINE = {
  segs: [
    { take: 1, src_start: 0.0, src_end: 19.78, tight_start: 0.0 },
    { take: 2, src_start: 0.13, src_end: 14.83, tight_start: 19.755 },
    { take: 3, src_start: 0.0, src_end: 14.16, tight_start: 34.43 },
    { take: 4, src_start: 0.19, src_end: 8.51, tight_start: 48.565 },
  ],
  speed: 1.0,
  final_dur: 56.885,
  tight_dur: 56.885,
  captions: [
    { id: "caption-1", text: "AI is moving fast.", start: 0.4, end: 2.8 },
    { id: "caption-2", text: "One paycheck is the risk.", start: 3.0, end: 6.2 },
    { id: "caption-3", text: "Here is the backup plan.", start: 20.2, end: 23.4 },
  ],
  cards: [{ id: "card-1", text: "Job of the week", start: 0.2, end: 3.2 }],
  sfx: [{ id: "sfx-1", label: "soft whoosh", start: 19.6, end: 20.1 }],
};

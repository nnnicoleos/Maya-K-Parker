import { randomUUID } from "node:crypto";
import { sql } from "./db";
import {
  SEED_MILESTONES,
  SEED_PLATFORMS,
  SEED_VIDEOS,
  platformFromUrl,
  type Milestone,
  type PlatformStat,
  type VideoLog,
} from "./dashboard";
import { SEED_HOOKS } from "./seed-hooks";
import { DEFAULT_SPRINT, LEGACY_POST_IDS, STRATEGY_DAYS } from "./strategy";
import { isProductionStage, type ProductionStage } from "./production";
import type { Hook, Post, Stage, TrialHook, TrialStatus } from "./types";

export type SprintSettings = {
  theme: string;
  goal: string;
  updated_at: string;
};

export class StoreLimitError extends Error {
  status = 409;
  constructor(message: string) {
    super(message);
  }
}

const ROW_LIMITS = {
  posts: 2000,
  hooks: 2000,
  video_logs: 2000,
  milestones: 200,
} as const;

async function assertRoom(table: keyof typeof ROW_LIMITS) {
  const rows = await sql<{ n: string }>(`select count(*)::text as n from ${table}`);
  if (Number(rows[0]?.n ?? 0) >= ROW_LIMITS[table]) {
    throw new StoreLimitError("This list is full");
  }
}

type PostRow = Omit<Post, "trial_hooks" | "created_at" | "updated_at"> & {
  created_at: string | Date;
  updated_at: string | Date;
};

function iso(value: string | Date): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

function mapPost(row: PostRow, trial_hooks: TrialHook[]): Post {
  return {
    ...row,
    production_stage: isProductionStage(row.production_stage) ? row.production_stage : "script",
    status_note: row.status_note || "",
    target_date: row.target_date || null,
    created_at: iso(row.created_at),
    updated_at: iso(row.updated_at),
    trial_hooks,
  };
}

function mapHook(row: Hook & { created_at: string | Date }): Hook {
  return {
    ...row,
    platform: row.platform || platformFromUrl(row.source_url),
    views: row.views == null ? null : Number(row.views),
    created_at: iso(row.created_at),
  };
}

function mapPlatform(row: PlatformStat & { updated_at: string | Date }): PlatformStat {
  return {
    ...row,
    followers: Number(row.followers) || 0,
    likes: Number(row.likes) || 0,
    weekly_delta: Number(row.weekly_delta) || 0,
    updated_at: iso(row.updated_at),
  };
}

function mapVideo(row: VideoLog & { created_at: string | Date }): VideoLog {
  return {
    ...row,
    views: Number(row.views) || 0,
    likes: Number(row.likes) || 0,
    saves: Number(row.saves) || 0,
    posted_on: row.posted_on || null,
    created_at: iso(row.created_at),
  };
}

function mapMilestone(row: Omit<Milestone, "done"> & { done: boolean | string | number }): Milestone {
  return {
    ...row,
    follower_target: Number(row.follower_target) || 0,
    sort_order: Number(row.sort_order) || 0,
    done: row.done === true || row.done === "t" || row.done === "true" || row.done === 1,
  };
}

async function ensureTrialSlots(postId: string) {
  for (const variant of ["A", "B", "C"] as const) {
    await sql(
      `insert into trial_hooks (id, post_id, variant, hook_text, view_count, status, is_winner)
       values ($1, $2, $3, '', 0, 'planned', false)
       on conflict (post_id, variant) do nothing`,
      [`trial-${postId}-${variant}`, postId, variant],
    );
  }
}

export async function ensureSeeded() {
  await clearLegacySeedPosts();
  await ensureSprintRow();
  await ensureDashboardSeeded();

  const seeded = await sql<{ value: string }>("select value from app_meta where key = $1", ["seeded"]);
  if (seeded[0]?.value === "1") {
    return;
  }

  const hookCount = await sql<{ n: string }>("select count(*)::text as n from hooks");

  if (Number(hookCount[0]?.n ?? 0) === 0) {
    for (const hook of SEED_HOOKS) {
      await sql(
        `insert into hooks (
          id, code, category, category_label, title, exact_hook, creator, source_title,
          source_url, views, outlier, formula, beats, best_format, viral_lever, notes, platform
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
        [
          `hook-${hook.code.toLowerCase()}`,
          hook.code,
          hook.category,
          hook.category_label,
          hook.title,
          hook.exact_hook,
          hook.creator,
          hook.source_title,
          hook.source_url,
          hook.views,
          hook.outlier,
          hook.formula,
          hook.beats,
          hook.best_format,
          hook.viral_lever,
          hook.notes,
          platformFromUrl(hook.source_url),
        ],
      );
    }
  }

  await sql(
    `insert into app_meta (key, value) values ($1, $2)
     on conflict (key) do update set value = excluded.value`,
    ["seeded", "1"],
  );
}

async function clearLegacySeedPosts() {
  const cleared = await sql<{ value: string }>("select value from app_meta where key = $1", ["legacy_posts_cleared"]);
  if (cleared[0]?.value === "1") return;
  for (const id of LEGACY_POST_IDS) {
    await sql("delete from trial_hooks where post_id = $1", [id]);
    await sql("delete from posts where id = $1", [id]);
  }
  await sql(
    `insert into app_meta (key, value) values ($1, $2)
     on conflict (key) do update set value = excluded.value`,
    ["legacy_posts_cleared", "1"],
  );
}

async function ensureDashboardSeeded() {
  const seeded = await sql<{ value: string }>("select value from app_meta where key = $1", ["dashboard_seeded"]);
  if (seeded[0]?.value !== "1") {
    for (const platform of SEED_PLATFORMS) {
      await sql(
        `insert into platform_stats (id, platform, handle, followers, likes, weekly_delta)
         values ($1, $2, $3, $4, $5, $6)
         on conflict (id) do nothing`,
        [platform.id, platform.platform, platform.handle, platform.followers, platform.likes, platform.weekly_delta],
      );
    }
    for (const video of SEED_VIDEOS) {
      await sql(
        `insert into video_logs (id, title, platform, views, likes, saves, posted_on)
         values ($1, $2, $3, $4, $5, $6, $7)
         on conflict (id) do nothing`,
        [video.id, video.title, video.platform, video.views, video.likes, video.saves, video.posted_on],
      );
    }
    for (const milestone of SEED_MILESTONES) {
      await sql(
        `insert into milestones (id, follower_target, title, unlock_action, done, sort_order)
         values ($1, $2, $3, $4, $5, $6)
         on conflict (id) do nothing`,
        [
          milestone.id,
          milestone.follower_target,
          milestone.title,
          milestone.unlock_action,
          milestone.done,
          milestone.sort_order,
        ],
      );
    }
    await sql(
      `insert into app_meta (key, value) values ($1, $2)
       on conflict (key) do update set value = excluded.value`,
      ["dashboard_seeded", "1"],
    );
  }

  const hooks = await sql<{ id: string; source_url: string; platform: string }>(
    "select id, source_url, platform from hooks",
  );
  for (const hook of hooks) {
    if (hook.platform) continue;
    await sql("update hooks set platform = $2 where id = $1", [hook.id, platformFromUrl(hook.source_url)]);
  }
}

async function ensureSprintRow() {
  await sql(
    `insert into sprint_settings (id, theme, goal)
     values ($1, $2, $3)
     on conflict (id) do nothing`,
    ["current", DEFAULT_SPRINT.theme, DEFAULT_SPRINT.goal],
  );
}

export async function getSprint(): Promise<SprintSettings> {
  await ensureSeeded();
  const rows = await sql<{ theme: string; goal: string; updated_at: string | Date }>(
    "select theme, goal, updated_at from sprint_settings where id = $1",
    ["current"],
  );
  const row = rows[0];
  return {
    theme: row?.theme ?? DEFAULT_SPRINT.theme,
    goal: row?.goal ?? DEFAULT_SPRINT.goal,
    updated_at: row ? iso(row.updated_at) : new Date().toISOString(),
  };
}

export async function updateSprint(patch: { theme?: string; goal?: string }): Promise<SprintSettings> {
  const current = await getSprint();
  const theme = patch.theme ?? current.theme;
  const goal = patch.goal ?? current.goal;
  await sql("update sprint_settings set theme = $2, goal = $3, updated_at = now() where id = $1", [
    "current",
    theme,
    goal,
  ]);
  return getSprint();
}

export async function createPostFromDay(dayId: string): Promise<Post | null> {
  const day = STRATEGY_DAYS.find((item) => item.id === dayId);
  if (!day) return null;
  const sprint = await getSprint();
  return createPost({
    title: `${day.short} · ${day.job}`,
    stage: "idea",
    summary: `${day.day} · ${day.question} · ${day.format}`,
    format_summary: day.format,
    notes: [
      `Created from Strategy · ${day.day}.`,
      `Viewer question: ${day.question}`,
      `Content job: ${day.job}`,
      day.detail ? `Angle: ${day.detail}` : "",
      `Format: ${day.format}`,
      `Cheat code: ${day.cheatCode}`,
      sprint.theme ? `Sprint: ${sprint.theme}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
  });
}

export async function listPosts(): Promise<Post[]> {
  await ensureSeeded();
  const posts = await sql<PostRow>("select * from posts order by sort_order asc, created_at desc");
  const trials = await sql<TrialHook>("select * from trial_hooks order by variant asc");
  const byPost = new Map<string, TrialHook[]>();
  for (const trial of trials) {
    const list = byPost.get(trial.post_id) ?? [];
    list.push({
      ...trial,
      view_count: Number(trial.view_count) || 0,
      is_winner: Boolean(trial.is_winner),
    });
    byPost.set(trial.post_id, list);
  }
  return posts.map((post) => mapPost(post, byPost.get(post.id) ?? []));
}

export async function getPost(id: string): Promise<Post | null> {
  await ensureSeeded();
  const posts = await sql<PostRow>("select * from posts where id = $1", [id]);
  if (!posts[0]) return null;
  await ensureTrialSlots(id);
  const trials = await sql<TrialHook>("select * from trial_hooks where post_id = $1 order by variant asc", [id]);
  return mapPost(
    posts[0],
    trials.map((trial) => ({
      ...trial,
      view_count: Number(trial.view_count) || 0,
      is_winner: Boolean(trial.is_winner),
    })),
  );
}

export async function createPost(input: {
  title: string;
  stage?: Stage;
  summary?: string;
  notes?: string;
  script_hook?: string;
  format_summary?: string;
}): Promise<Post> {
  await ensureSeeded();
  await assertRoom("posts");
  const id = `post-${randomUUID()}`;
  const maxSort = await sql<{ n: number | null }>("select max(sort_order) as n from posts");
  const sort = Number(maxSort[0]?.n ?? 0) + 1;
  await sql(
    `insert into posts (id, title, stage, summary, notes, script_hook, format_summary, sort_order)
     values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [
      id,
      input.title,
      input.stage ?? "idea",
      input.summary ?? "",
      input.notes ?? "",
      input.script_hook ?? "",
      input.format_summary ?? "",
      sort,
    ],
  );
  await ensureTrialSlots(id);
  const post = await getPost(id);
  if (!post) throw new Error("Failed to create post");
  return post;
}

export async function updatePost(
  id: string,
  patch: Partial<{
    title: string;
    stage: Stage;
    production_stage: ProductionStage;
    status_note: string;
    summary: string;
    target_date: string | null;
    format_summary: string;
    cover_image: string;
    video_drive_url: string;
    cover_drive_url: string;
    caption: string;
    shorts_title: string;
    script_hook: string;
    notes: string;
    sort_order: number;
  }>,
): Promise<Post | null> {
  const existing = await getPost(id);
  if (!existing) return null;
  const next = { ...existing, ...patch };
  await sql(
    `update posts set
      title = $2, stage = $3, summary = $4, target_date = $5, format_summary = $6,
      cover_image = $7, video_drive_url = $8, cover_drive_url = $9, caption = $10,
      shorts_title = $11, script_hook = $12, notes = $13, sort_order = $14,
      production_stage = $15, status_note = $16, updated_at = now()
     where id = $1`,
    [
      id,
      next.title,
      next.stage,
      next.summary,
      next.target_date,
      next.format_summary,
      next.cover_image,
      next.video_drive_url,
      next.cover_drive_url,
      next.caption,
      next.shorts_title,
      next.script_hook,
      next.notes,
      next.sort_order,
      next.production_stage,
      next.status_note,
    ],
  );
  return getPost(id);
}

export async function deletePost(id: string): Promise<boolean> {
  const existing = await sql<{ id: string }>("select id from posts where id = $1", [id]);
  if (!existing[0]) return false;
  await sql("delete from trial_hooks where post_id = $1", [id]);
  await sql("delete from posts where id = $1", [id]);
  return true;
}

export async function updateTrialHook(
  id: string,
  patch: Partial<{ hook_text: string; view_count: number; status: TrialStatus; is_winner: boolean }>,
): Promise<TrialHook | null> {
  const rows = await sql<TrialHook>("select * from trial_hooks where id = $1", [id]);
  const current = rows[0];
  if (!current) return null;
  const next = {
    hook_text: patch.hook_text ?? current.hook_text,
    view_count: patch.view_count ?? Number(current.view_count) ?? 0,
    status: patch.status ?? current.status,
    is_winner: patch.is_winner ?? Boolean(current.is_winner),
  };
  if (next.is_winner) {
    next.status = "winner";
    await sql("update trial_hooks set is_winner = false, status = case when status = 'winner' then 'testing' else status end where post_id = $1 and id <> $2", [
      current.post_id,
      id,
    ]);
  } else if (current.is_winner && patch.is_winner === false && next.status === "winner") {
    next.status = "testing";
  }
  await sql(
    `update trial_hooks set hook_text = $2, view_count = $3, status = $4, is_winner = $5 where id = $1`,
    [id, next.hook_text, next.view_count, next.status, next.is_winner],
  );
  await sql("update posts set updated_at = now() where id = $1", [current.post_id]);
  const updated = await sql<TrialHook>("select * from trial_hooks where id = $1", [id]);
  const row = updated[0];
  return row
    ? { ...row, view_count: Number(row.view_count) || 0, is_winner: Boolean(row.is_winner) }
    : null;
}

export async function listHooks(): Promise<Hook[]> {
  await ensureSeeded();
  const rows = await sql<Hook & { created_at: string | Date }>(
    "select * from hooks order by category asc, code asc, created_at asc",
  );
  return rows.map(mapHook);
}

export async function createHook(input: {
  code: string;
  category: string;
  category_label: string;
  title: string;
  exact_hook: string;
  creator: string;
  source_title: string;
  source_url: string;
  views: number | null;
  outlier: string;
  formula: string;
  beats: string;
  best_format: string;
  viral_lever: string;
  notes: string;
  platform?: string;
}): Promise<Hook> {
  await ensureSeeded();
  await assertRoom("hooks");
  const id = `hook-${randomUUID()}`;
  const platform = input.platform?.trim() || platformFromUrl(input.source_url);
  await sql(
    `insert into hooks (
      id, code, category, category_label, title, exact_hook, creator, source_title,
      source_url, views, outlier, formula, beats, best_format, viral_lever, notes, platform
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
    [
      id,
      input.code,
      input.category,
      input.category_label,
      input.title,
      input.exact_hook,
      input.creator,
      input.source_title,
      input.source_url,
      input.views,
      input.outlier,
      input.formula,
      input.beats,
      input.best_format,
      input.viral_lever,
      input.notes,
      platform,
    ],
  );
  const rows = await sql<Hook & { created_at: string | Date }>("select * from hooks where id = $1", [id]);
  return mapHook(rows[0]);
}

export async function getHook(id: string): Promise<Hook | null> {
  await ensureSeeded();
  const rows = await sql<Hook & { created_at: string | Date }>("select * from hooks where id = $1", [id]);
  return rows[0] ? mapHook(rows[0]) : null;
}

export async function getDashboard(): Promise<{
  platforms: PlatformStat[];
  videos: VideoLog[];
  milestones: Milestone[];
}> {
  await ensureSeeded();
  const [platforms, videos, milestones] = await Promise.all([
    sql<PlatformStat & { updated_at: string | Date }>(
      "select * from platform_stats order by case id when 'instagram' then 1 when 'tiktok' then 2 else 3 end",
    ),
    sql<VideoLog & { created_at: string | Date }>(
      "select * from video_logs order by created_at desc, id desc",
    ),
    sql<Omit<Milestone, "done"> & { done: boolean | string | number }>(
      "select * from milestones order by sort_order asc, follower_target asc",
    ),
  ]);
  return {
    platforms: platforms.map(mapPlatform),
    videos: videos.map(mapVideo),
    milestones: milestones.map(mapMilestone),
  };
}

export async function updatePlatform(
  id: string,
  patch: { handle?: string; followers?: number; likes?: number; weekly_delta?: number },
): Promise<PlatformStat | null> {
  await ensureSeeded();
  const rows = await sql<PlatformStat & { updated_at: string | Date }>("select * from platform_stats where id = $1", [id]);
  const current = rows[0] ? mapPlatform(rows[0]) : null;
  if (!current) return null;
  const next = {
    handle: patch.handle ?? current.handle,
    followers: patch.followers ?? current.followers,
    likes: patch.likes ?? current.likes,
    weekly_delta: patch.weekly_delta ?? current.weekly_delta,
  };
  await sql(
    `update platform_stats
     set handle = $2, followers = $3, likes = $4, weekly_delta = $5, updated_at = now()
     where id = $1`,
    [id, next.handle, next.followers, next.likes, next.weekly_delta],
  );
  const updated = await sql<PlatformStat & { updated_at: string | Date }>("select * from platform_stats where id = $1", [id]);
  return updated[0] ? mapPlatform(updated[0]) : null;
}

export async function createVideoLog(input: {
  title: string;
  platform: VideoLog["platform"];
  views: number;
  likes: number;
  saves: number;
  posted_on: string | null;
}): Promise<VideoLog> {
  await ensureSeeded();
  await assertRoom("video_logs");
  const id = `video-${randomUUID()}`;
  await sql(
    `insert into video_logs (id, title, platform, views, likes, saves, posted_on)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [id, input.title, input.platform, input.views, input.likes, input.saves, input.posted_on],
  );
  const rows = await sql<VideoLog & { created_at: string | Date }>("select * from video_logs where id = $1", [id]);
  return mapVideo(rows[0]);
}

export async function updateVideoLog(
  id: string,
  patch: {
    title?: string;
    platform?: VideoLog["platform"];
    views?: number;
    likes?: number;
    saves?: number;
    posted_on?: string | null;
  },
): Promise<VideoLog | null> {
  await ensureSeeded();
  const rows = await sql<VideoLog & { created_at: string | Date }>("select * from video_logs where id = $1", [id]);
  const current = rows[0] ? mapVideo(rows[0]) : null;
  if (!current) return null;
  const next = {
    title: patch.title && patch.title.length > 0 ? patch.title : current.title,
    platform: patch.platform ?? current.platform,
    views: patch.views ?? current.views,
    likes: patch.likes ?? current.likes,
    saves: patch.saves ?? current.saves,
    posted_on: patch.posted_on === undefined ? current.posted_on : patch.posted_on,
  };
  await sql(
    `update video_logs set title = $2, platform = $3, views = $4, likes = $5, saves = $6, posted_on = $7 where id = $1`,
    [id, next.title, next.platform, next.views, next.likes, next.saves, next.posted_on],
  );
  const updated = await sql<VideoLog & { created_at: string | Date }>("select * from video_logs where id = $1", [id]);
  return updated[0] ? mapVideo(updated[0]) : null;
}

export async function deleteVideoLog(id: string): Promise<boolean> {
  await ensureSeeded();
  const rows = await sql<{ id: string }>("delete from video_logs where id = $1 returning id", [id]);
  return Boolean(rows[0]);
}

export async function createMilestone(input: {
  follower_target: number;
  title: string;
  unlock_action: string;
}): Promise<Milestone> {
  await ensureSeeded();
  await assertRoom("milestones");
  const id = `milestone-${randomUUID()}`;
  const max = await sql<{ n: string }>("select coalesce(max(sort_order), 0)::text as n from milestones");
  const sort_order = Number(max[0]?.n ?? 0) + 1;
  await sql(
    `insert into milestones (id, follower_target, title, unlock_action, done, sort_order)
     values ($1, $2, $3, $4, false, $5)`,
    [id, input.follower_target, input.title, input.unlock_action, sort_order],
  );
  const rows = await sql<Omit<Milestone, "done"> & { done: boolean | string | number }>(
    "select * from milestones where id = $1",
    [id],
  );
  return mapMilestone(rows[0]);
}

export async function updateMilestone(
  id: string,
  patch: { follower_target?: number; title?: string; unlock_action?: string; done?: boolean },
): Promise<Milestone | null> {
  await ensureSeeded();
  const rows = await sql<Omit<Milestone, "done"> & { done: boolean | string | number }>(
    "select * from milestones where id = $1",
    [id],
  );
  const current = rows[0] ? mapMilestone(rows[0]) : null;
  if (!current) return null;
  const next = {
    follower_target: patch.follower_target ?? current.follower_target,
    title: patch.title && patch.title.length > 0 ? patch.title : current.title,
    unlock_action: patch.unlock_action && patch.unlock_action.length > 0 ? patch.unlock_action : current.unlock_action,
    done: patch.done ?? current.done,
  };
  await sql(
    `update milestones set follower_target = $2, title = $3, unlock_action = $4, done = $5 where id = $1`,
    [id, next.follower_target, next.title, next.unlock_action, next.done],
  );
  const updated = await sql<Omit<Milestone, "done"> & { done: boolean | string | number }>(
    "select * from milestones where id = $1",
    [id],
  );
  return updated[0] ? mapMilestone(updated[0]) : null;
}

export async function deleteMilestone(id: string): Promise<boolean> {
  await ensureSeeded();
  const rows = await sql<{ id: string }>("delete from milestones where id = $1 returning id", [id]);
  return Boolean(rows[0]);
}

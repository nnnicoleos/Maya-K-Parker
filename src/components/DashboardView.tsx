"use client";

import { useMemo, useState } from "react";
import {
  VIDEO_PLATFORM_LABELS,
  type Milestone,
  type PlatformStat,
  type VideoLog,
} from "@/lib/dashboard";
function formatDelta(value: number): string {
  if (value > 0) return `+${value.toLocaleString()}`;
  return value.toLocaleString();
}

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function DashboardView({
  platforms,
  videos,
  milestones,
  onSavePlatform,
  onSaveVideo,
  onDeleteVideo,
  onCreateVideo,
  onSaveMilestone,
  onCreateMilestone,
  onDeleteMilestone,
}: {
  platforms: PlatformStat[];
  videos: VideoLog[];
  milestones: Milestone[];
  onSavePlatform: (id: string, patch: Partial<PlatformStat>) => Promise<void>;
  onSaveVideo: (id: string, patch: Partial<VideoLog>) => Promise<void>;
  onDeleteVideo: (id: string) => Promise<void>;
  onCreateVideo: (payload: {
    title: string;
    platform: VideoLog["platform"];
    views: number;
    likes: number;
    saves: number;
    posted_on: string | null;
  }) => Promise<void>;
  onSaveMilestone: (id: string, patch: Partial<Milestone>) => Promise<void>;
  onCreateMilestone: (payload: { follower_target: number; title: string; unlock_action: string }) => Promise<void>;
  onDeleteMilestone: (id: string) => Promise<void>;
}) {
  const [editingPlatform, setEditingPlatform] = useState<PlatformStat | "all" | null>(null);
  const [videoDraft, setVideoDraft] = useState<VideoLog | "new" | null>(null);
  const [milestoneDraft, setMilestoneDraft] = useState<Milestone | "new" | null>(null);

  const audience = useMemo(
    () => platforms.reduce((sum, item) => sum + item.followers, 0),
    [platforms],
  );

  return (
    <>
      <div className="topbar">
        <div className="brand">
          <h1>Dashboard</h1>
          <p>Followers, latest videos, and the next unlock</p>
        </div>
        <button className="ghost-btn" onClick={() => setEditingPlatform("all")}>
          Update Stats
        </button>
      </div>

      <div className="stat-grid">
        {platforms.map((platform) => (
          <button key={platform.id} className="stat-card" onClick={() => setEditingPlatform(platform)}>
            <span className="kicker">{platform.platform}</span>
            <strong className="stat-count">{platform.followers.toLocaleString()}</strong>
            <span className="muted">{platform.handle || "Add handle"}</span>
            <span className={`delta ${platform.weekly_delta > 0 ? "up" : platform.weekly_delta < 0 ? "down" : ""}`}>
              {formatDelta(platform.weekly_delta)} this week
            </span>
            {platform.id === "tiktok" ? <span className="muted">{platform.likes.toLocaleString()} likes</span> : null}
          </button>
        ))}
      </div>

      <div className="section-head">
        <div className="group-label">LATEST VIDEOS</div>
        <button className="solid-btn" onClick={() => setVideoDraft("new")}>
          + Log Video
        </button>
      </div>
      {videos.length === 0 && <div className="empty">No videos logged yet.</div>}
      {videos.map((video) => (
        <button key={video.id} className="card video-row" onClick={() => setVideoDraft(video)}>
          <div className="video-title">
            <span className={`platform-badge badge-${video.platform}`}>{VIDEO_PLATFORM_LABELS[video.platform]}</span>
            <strong>{video.title}</strong>
          </div>
          <div className="video-metrics">
            <span>{video.views.toLocaleString()} views</span>
            <span>{video.likes.toLocaleString()} likes</span>
            <span>{video.saves.toLocaleString()} saves</span>
            <span className="muted">{formatDate(video.posted_on)}</span>
          </div>
        </button>
      ))}

      <div className="section-head">
        <div className="group-label">GOALS & MILESTONES</div>
        <button className="solid-btn" onClick={() => setMilestoneDraft("new")}>
          + Add Goal
        </button>
      </div>
      <p className="muted ladder-note">{audience.toLocaleString()} combined followers across the three platforms</p>
      {milestones.map((milestone) => {
        const pct = milestone.follower_target > 0 ? Math.min(100, Math.round((audience / milestone.follower_target) * 100)) : 0;
        return (
          <button
            key={milestone.id}
            className={`card milestone-card ${milestone.done ? "done" : ""}`}
            onClick={() => setMilestoneDraft(milestone)}
          >
            <div className="day-head">
              <strong>{milestone.title}</strong>
              <span className={`pill ${milestone.done ? "pill-sage" : "pill-sand"}`}>
                {milestone.done ? "Done" : `${pct}%`}
              </span>
            </div>
            <p className="unlock">Once we hit {milestone.follower_target.toLocaleString()} → {milestone.unlock_action}</p>
            <div className="progress" aria-hidden="true">
              <span style={{ width: `${milestone.done ? 100 : pct}%` }} />
            </div>
            <p className="muted">
              {audience.toLocaleString()} / {milestone.follower_target.toLocaleString()}
            </p>
          </button>
        );
      })}

      {editingPlatform && (
        <StatsModal
          platforms={editingPlatform === "all" ? platforms : [editingPlatform]}
          onClose={() => setEditingPlatform(null)}
          onSave={onSavePlatform}
        />
      )}
      {videoDraft && (
        <VideoModal
          video={videoDraft === "new" ? null : videoDraft}
          onClose={() => setVideoDraft(null)}
          onSave={async (payload) => {
            if (videoDraft === "new") await onCreateVideo(payload);
            else await onSaveVideo(videoDraft.id, payload);
            setVideoDraft(null);
          }}
          onDelete={
            videoDraft === "new"
              ? undefined
              : async () => {
                  await onDeleteVideo(videoDraft.id);
                  setVideoDraft(null);
                }
          }
        />
      )}
      {milestoneDraft && (
        <MilestoneModal
          milestone={milestoneDraft === "new" ? null : milestoneDraft}
          onClose={() => setMilestoneDraft(null)}
          onSave={async (payload) => {
            if (milestoneDraft === "new") await onCreateMilestone(payload);
            else await onSaveMilestone(milestoneDraft.id, payload);
            setMilestoneDraft(null);
          }}
          onDelete={
            milestoneDraft === "new"
              ? undefined
              : async () => {
                  await onDeleteMilestone(milestoneDraft.id);
                  setMilestoneDraft(null);
                }
          }
        />
      )}
    </>
  );
}

function StatsModal({
  platforms,
  onClose,
  onSave,
}: {
  platforms: PlatformStat[];
  onClose: () => void;
  onSave: (id: string, patch: Partial<PlatformStat>) => Promise<void>;
}) {
  const [drafts, setDrafts] = useState(
    platforms.map((platform) => ({
      id: platform.id,
      handle: platform.handle,
      followers: String(platform.followers),
      likes: String(platform.likes),
      weekly_delta: String(platform.weekly_delta),
    })),
  );
  const [saving, setSaving] = useState(false);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <h2 className="section-title">Update stats</h2>
        {drafts.map((draft, index) => (
          <div key={draft.id} className="stats-block">
            <strong>{platforms[index]?.platform}</strong>
            <div className="field">
              <label>Handle</label>
              <input
                value={draft.handle}
                onChange={(e) =>
                  setDrafts((current) => current.map((item) => (item.id === draft.id ? { ...item, handle: e.target.value } : item)))
                }
              />
            </div>
            <div className="field-row">
              <div className="field">
                <label>Followers</label>
                <input
                  inputMode="numeric"
                  value={draft.followers}
                  onChange={(e) =>
                    setDrafts((current) =>
                      current.map((item) => (item.id === draft.id ? { ...item, followers: e.target.value } : item)),
                    )
                  }
                />
              </div>
              <div className="field">
                <label>Weekly delta</label>
                <input
                  inputMode="numeric"
                  value={draft.weekly_delta}
                  onChange={(e) =>
                    setDrafts((current) =>
                      current.map((item) => (item.id === draft.id ? { ...item, weekly_delta: e.target.value } : item)),
                    )
                  }
                />
              </div>
            </div>
            <div className="field">
              <label>Likes</label>
              <input
                inputMode="numeric"
                value={draft.likes}
                onChange={(e) =>
                  setDrafts((current) => current.map((item) => (item.id === draft.id ? { ...item, likes: e.target.value } : item)))
                }
              />
            </div>
          </div>
        ))}
        <div className="row-actions">
          <button
            className="solid-btn"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              try {
                for (const draft of drafts) {
                  await onSave(draft.id, {
                    handle: draft.handle,
                    followers: Number(draft.followers || 0),
                    likes: Number(draft.likes || 0),
                    weekly_delta: Number(draft.weekly_delta || 0),
                  });
                }
                onClose();
              } finally {
                setSaving(false);
              }
            }}
          >
            Save stats
          </button>
          <button className="ghost-btn" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

function VideoModal({
  video,
  onClose,
  onSave,
  onDelete,
}: {
  video: VideoLog | null;
  onClose: () => void;
  onSave: (payload: {
    title: string;
    platform: VideoLog["platform"];
    views: number;
    likes: number;
    saves: number;
    posted_on: string | null;
  }) => Promise<void>;
  onDelete?: () => Promise<void>;
}) {
  const [title, setTitle] = useState(video?.title ?? "");
  const [platform, setPlatform] = useState<VideoLog["platform"]>(video?.platform ?? "tiktok");
  const [views, setViews] = useState(String(video?.views ?? ""));
  const [likes, setLikes] = useState(String(video?.likes ?? ""));
  const [saves, setSaves] = useState(String(video?.saves ?? ""));
  const [postedOn, setPostedOn] = useState(video?.posted_on ?? "");

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <h2 className="section-title">{video ? "Edit video" : "Log video"}</h2>
        <div className="field">
          <label>Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="field">
          <label>Platform</label>
          <select value={platform} onChange={(e) => setPlatform(e.target.value as VideoLog["platform"])}>
            <option value="ig">IG</option>
            <option value="tiktok">TikTok</option>
            <option value="shorts">Shorts</option>
          </select>
        </div>
        <div className="field-row">
          <div className="field">
            <label>Views</label>
            <input inputMode="numeric" value={views} onChange={(e) => setViews(e.target.value)} />
          </div>
          <div className="field">
            <label>Likes</label>
            <input inputMode="numeric" value={likes} onChange={(e) => setLikes(e.target.value)} />
          </div>
          <div className="field">
            <label>Saves</label>
            <input inputMode="numeric" value={saves} onChange={(e) => setSaves(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label>Date</label>
          <input type="date" value={postedOn} onChange={(e) => setPostedOn(e.target.value)} />
        </div>
        <div className="row-actions">
          <button
            className="solid-btn"
            onClick={() =>
              onSave({
                title: title.trim(),
                platform,
                views: Number(views || 0),
                likes: Number(likes || 0),
                saves: Number(saves || 0),
                posted_on: postedOn || null,
              })
            }
          >
            Save video
          </button>
          {onDelete ? (
            <button className="ghost-btn" onClick={() => onDelete()}>
              Delete
            </button>
          ) : null}
          <button className="ghost-btn" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

function MilestoneModal({
  milestone,
  onClose,
  onSave,
  onDelete,
}: {
  milestone: Milestone | null;
  onClose: () => void;
  onSave: (payload: { follower_target: number; title: string; unlock_action: string; done: boolean }) => Promise<void>;
  onDelete?: () => Promise<void>;
}) {
  const [title, setTitle] = useState(milestone?.title ?? "");
  const [target, setTarget] = useState(String(milestone?.follower_target ?? 1000));
  const [unlock, setUnlock] = useState(milestone?.unlock_action ?? "");
  const [done, setDone] = useState(milestone?.done ?? false);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <h2 className="section-title">{milestone ? "Edit goal" : "Add goal"}</h2>
        <div className="field">
          <label>Milestone</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="1,000 Followers" />
        </div>
        <div className="field">
          <label>Follower target</label>
          <input inputMode="numeric" value={target} onChange={(e) => setTarget(e.target.value)} />
        </div>
        <div className="field">
          <label>Once we hit this, we do</label>
          <textarea value={unlock} onChange={(e) => setUnlock(e.target.value)} />
        </div>
        {milestone ? (
          <label className="check-row">
            <input type="checkbox" checked={done} onChange={(e) => setDone(e.target.checked)} />
            Mark complete
          </label>
        ) : null}
        <div className="row-actions">
          <button
            className="solid-btn"
            onClick={() =>
              onSave({
                follower_target: Number(target || 0),
                title: title.trim(),
                unlock_action: unlock.trim(),
                done,
              })
            }
          >
            Save goal
          </button>
          {onDelete ? (
            <button className="ghost-btn" onClick={() => onDelete()}>
              Delete
            </button>
          ) : null}
          <button className="ghost-btn" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

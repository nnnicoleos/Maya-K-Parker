"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DashboardView } from "@/components/DashboardView";
import { ReviewView } from "@/components/ReviewView";
import { StageBar } from "@/components/StageBar";
import { outlierScore, type Milestone, type PlatformStat, type VideoLog } from "@/lib/dashboard";
import { formatViews, isSafeOpenUrl } from "@/lib/format";
import { OCCUPATION_STATS, OCCUPATIONS, SPRINT_BANK, STRATEGY_DAYS } from "@/lib/strategy";
import {
  HOOK_CATEGORIES,
  STAGE_LABELS,
  STAGE_SHORT,
  STAGES,
  type Hook,
  type Post,
  type Stage,
  type TrialHook,
  type TrialStatus,
} from "@/lib/types";
import {
  PRODUCTION_STAGES,
  PRODUCTION_STAGE_SHORT,
  type ProductionStage,
} from "@/lib/production";

type Tab = "dashboard" | "board" | "strategy" | "hooks" | "review" | "trials";
type HookSort = "outlier" | "views" | "newest";
type Sprint = { theme: string; goal: string; updated_at: string };

const emptyPostDraft = {
  title: "",
  summary: "",
  notes: "",
};

export function MayaHub() {
  const [tab, setTab] = useState<Tab>("dashboard");
  const [posts, setPosts] = useState<Post[]>([]);
  const [hooks, setHooks] = useState<Hook[]>([]);
  const [sprint, setSprint] = useState<Sprint>({ theme: "", goal: "", updated_at: "" });
  const [platforms, setPlatforms] = useState<PlatformStat[]>([]);
  const [videos, setVideos] = useState<VideoLog[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stageFilter, setStageFilter] = useState<Stage | "all">("all");
  const [productionFilter, setProductionFilter] = useState<ProductionStage | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [moveFor, setMoveFor] = useState<Post | null>(null);
  const [showNewIdea, setShowNewIdea] = useState(false);
  const [newIdea, setNewIdea] = useState(emptyPostDraft);
  const [hookQuery, setHookQuery] = useState("");
  const [hookCategory, setHookCategory] = useState("all");
  const [hookPlatform, setHookPlatform] = useState("all");
  const [hookSort, setHookSort] = useState<HookSort>("outlier");
  const [expandedHook, setExpandedHook] = useState<string | null>(null);
  const [showAddHook, setShowAddHook] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);

  const selected = posts.find((post) => post.id === selectedId) ?? null;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [selectedId, tab]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 1600);
  }, []);

  const refresh = useCallback(async () => {
    const [postRes, hookRes, sprintRes, dashRes] = await Promise.all([
      fetch("/api/posts"),
      fetch("/api/hooks"),
      fetch("/api/sprint"),
      fetch("/api/dashboard"),
    ]);
    if (!postRes.ok || !hookRes.ok || !sprintRes.ok || !dashRes.ok) throw new Error("Could not load the hub");
    const postJson = (await postRes.json()) as { posts: Post[] };
    const hookJson = (await hookRes.json()) as { hooks: Hook[] };
    const sprintJson = (await sprintRes.json()) as { sprint: Sprint };
    const dashJson = (await dashRes.json()) as {
      platforms: PlatformStat[];
      videos: VideoLog[];
      milestones: Milestone[];
    };
    setPosts(postJson.posts);
    setHooks(hookJson.hooks);
    setSprint(sprintJson.sprint);
    setPlatforms(dashJson.platforms);
    setVideos(dashJson.videos);
    setMilestones(dashJson.milestones);
  }, []);

  useEffect(() => {
    refresh()
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not load"))
      .finally(() => setLoading(false));
  }, [refresh]);

  const counts = useMemo(() => {
    const next = Object.fromEntries(STAGES.map((stage) => [stage, 0])) as Record<Stage, number>;
    for (const post of posts) next[post.stage] += 1;
    return next;
  }, [posts]);

  const productionCounts = useMemo(() => {
    const next = Object.fromEntries(PRODUCTION_STAGES.map((stage) => [stage, 0])) as Record<ProductionStage, number>;
    for (const post of posts) next[post.production_stage] += 1;
    return next;
  }, [posts]);

  const visiblePosts = useMemo(() => {
    return posts.filter((post) => {
      if (stageFilter !== "all" && post.stage !== stageFilter) return false;
      if (productionFilter !== "all" && post.production_stage !== productionFilter) return false;
      return true;
    });
  }, [posts, stageFilter, productionFilter]);

  const grouped = useMemo(() => {
    return STAGES.map((stage) => ({
      stage,
      posts: visiblePosts.filter((post) => post.stage === stage),
    })).filter((group) => group.posts.length > 0);
  }, [visiblePosts, stageFilter]);

  const filteredHooks = useMemo(() => {
    const q = hookQuery.trim().toLowerCase();
    const next = hooks.filter((hook) => {
      if (hookCategory !== "all" && hook.category !== hookCategory) return false;
      if (hookPlatform !== "all" && hook.platform !== hookPlatform) return false;
      if (!q) return true;
      return [hook.exact_hook, hook.creator, hook.title, hook.formula, hook.category_label, hook.code, hook.source_title, hook.platform]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
    next.sort((a, b) => {
      if (hookSort === "views") return (b.views ?? 0) - (a.views ?? 0);
      if (hookSort === "newest") return b.created_at.localeCompare(a.created_at);
      return outlierScore(b.outlier) - outlierScore(a.outlier);
    });
    return next;
  }, [hooks, hookQuery, hookCategory, hookPlatform, hookSort]);

  async function copyCaption(caption: string) {
    if (!caption.trim()) {
      showToast("No caption yet");
      return;
    }
    await navigator.clipboard.writeText(caption);
    showToast("Copied!");
  }

  async function patchPost(id: string, patch: Record<string, unknown>) {
    const res = await fetch(`/api/posts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) throw new Error("Save failed");
    const json = (await res.json()) as { post: Post };
    setPosts((current) => current.map((post) => (post.id === id ? json.post : post)));
    return json.post;
  }

  async function moveStage(post: Post, stage: Stage) {
    await patchPost(post.id, { stage });
    setMoveFor(null);
  }

  async function createIdea() {
    const res = await fetch("/api/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newIdea.title.trim() || "Untitled idea",
        summary: newIdea.summary,
        notes: newIdea.notes,
        stage: "idea",
      }),
    });
    if (!res.ok) throw new Error("Could not add idea");
    const json = (await res.json()) as { post: Post };
    setPosts((current) => [...current, json.post]);
    setShowNewIdea(false);
    setNewIdea(emptyPostDraft);
    setSelectedId(json.post.id);
    setTab("board");
  }

  async function turnIntoIdea(hook: Hook) {
    const res = await fetch(`/api/hooks/${hook.id}/idea`, { method: "POST" });
    if (!res.ok) throw new Error("Could not turn hook into idea");
    const json = (await res.json()) as { post: Post };
    setPosts((current) => [...current, json.post]);
    showToast("Added to Board");
    setTab("board");
    setStageFilter("idea");
    setSelectedId(json.post.id);
  }

  async function patchTrial(id: string, patch: Record<string, unknown>) {
    const res = await fetch(`/api/trials/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) throw new Error("Could not save trial hook");
    await refresh();
  }

  if (loading) {
    return (
      <main className="app-shell">
        <p className="muted">Opening Maya Hub…</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="app-shell">
        <p>{error}</p>
      </main>
    );
  }

  return (
    <main className="app-shell">
      {selected ? (
        <PostDetail
          post={selected}
          onBack={() => setSelectedId(null)}
          onCopy={copyCaption}
          onSave={patchPost}
          onTrial={patchTrial}
          onDelete={async () => {
            const res = await fetch(`/api/posts/${selected.id}`, { method: "DELETE" });
            if (!res.ok) throw new Error("Could not delete");
            setPosts((current) => current.filter((post) => post.id !== selected.id));
            setSelectedId(null);
          }}
        />
      ) : (
        <>
          {tab === "dashboard" && (
            <DashboardView
              platforms={platforms}
              videos={videos}
              milestones={milestones}
              onSavePlatform={async (id, patch) => {
                const res = await fetch(`/api/dashboard/platforms/${id}`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(patch),
                });
                if (!res.ok) throw new Error("Could not save stats");
                const json = (await res.json()) as { platform: PlatformStat };
                setPlatforms((current) => current.map((item) => (item.id === id ? json.platform : item)));
              }}
              onSaveVideo={async (id, patch) => {
                const res = await fetch(`/api/dashboard/videos/${id}`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(patch),
                });
                if (!res.ok) throw new Error("Could not save video");
                const json = (await res.json()) as { video: VideoLog };
                setVideos((current) => current.map((item) => (item.id === id ? json.video : item)));
              }}
              onDeleteVideo={async (id) => {
                const res = await fetch(`/api/dashboard/videos/${id}`, { method: "DELETE" });
                if (!res.ok) throw new Error("Could not delete video");
                setVideos((current) => current.filter((item) => item.id !== id));
              }}
              onCreateVideo={async (payload) => {
                const res = await fetch("/api/dashboard/videos", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(payload),
                });
                if (!res.ok) throw new Error("Could not log video");
                const json = (await res.json()) as { video: VideoLog };
                setVideos((current) => [json.video, ...current]);
              }}
              onSaveMilestone={async (id, patch) => {
                const res = await fetch(`/api/dashboard/milestones/${id}`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(patch),
                });
                if (!res.ok) throw new Error("Could not save goal");
                const json = (await res.json()) as { milestone: Milestone };
                setMilestones((current) => current.map((item) => (item.id === id ? json.milestone : item)));
              }}
              onCreateMilestone={async (payload) => {
                const res = await fetch("/api/dashboard/milestones", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(payload),
                });
                if (!res.ok) throw new Error("Could not add goal");
                const json = (await res.json()) as { milestone: Milestone };
                setMilestones((current) => [...current, json.milestone]);
              }}
              onDeleteMilestone={async (id) => {
                const res = await fetch(`/api/dashboard/milestones/${id}`, { method: "DELETE" });
                if (!res.ok) throw new Error("Could not delete goal");
                setMilestones((current) => current.filter((item) => item.id !== id));
              }}
            />
          )}
          {tab === "strategy" && (
            <StrategyView
              sprint={sprint}
              onSaveSprint={async (next) => {
                const res = await fetch("/api/sprint", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(next),
                });
                if (!res.ok) throw new Error("Could not save sprint");
                const json = (await res.json()) as { sprint: Sprint };
                setSprint(json.sprint);
              }}
              onCreateFromDay={async (dayId) => {
                const res = await fetch("/api/strategy/day", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ day: dayId }),
                });
                if (!res.ok) throw new Error("Could not create post");
                const json = (await res.json()) as { post: Post };
                setPosts((current) => [...current, json.post]);
                showToast("Added to Board");
                setTab("board");
                setStageFilter("idea");
              }}
            />
          )}
          {tab === "board" && (
            <BoardView
              counts={counts}
              stageFilter={stageFilter}
              setStageFilter={setStageFilter}
              productionFilter={productionFilter}
              setProductionFilter={setProductionFilter}
              productionCounts={productionCounts}
              grouped={grouped}
              onOpen={setSelectedId}
              onCopy={copyCaption}
              onMove={setMoveFor}
              onProductionStage={(post, production_stage) => {
                void patchPost(post.id, { production_stage }).catch((err: unknown) =>
                  setError(err instanceof Error ? err.message : "Could not update stage"),
                );
              }}
              onNew={() => setShowNewIdea(true)}
              boardEmpty={posts.length === 0}
              dragId={dragId}
              setDragId={setDragId}
              onDropStage={async (stage) => {
                if (!dragId) return;
                const post = posts.find((item) => item.id === dragId);
                if (post && post.stage !== stage) await patchPost(post.id, { stage });
                setDragId(null);
              }}
            />
          )}
          {tab === "hooks" && (
            <OutliersView
              hooks={filteredHooks}
              total={hooks.length}
              query={hookQuery}
              setQuery={setHookQuery}
              category={hookCategory}
              setCategory={setHookCategory}
              platform={hookPlatform}
              setPlatform={setHookPlatform}
              sort={hookSort}
              setSort={setHookSort}
              expandedHook={expandedHook}
              setExpandedHook={setExpandedHook}
              onTurnIntoIdea={turnIntoIdea}
              onAdd={() => setShowAddHook(true)}
            />
          )}
          {tab === "review" && <ReviewView />}
          {tab === "trials" && (
            <TrialReelsView
              posts={posts}
              onTrial={patchTrial}
              onOpen={setSelectedId}
              onNew={() => {
                setTab("board");
                setShowNewIdea(true);
              }}
            />
          )}
        </>
      )}

      <nav className="bottom-nav" aria-label="Primary">
        <button className={`nav-pill ${tab === "dashboard" && !selected ? "active" : ""}`} onClick={() => { setTab("dashboard"); setSelectedId(null); }}>
          <NavIcon name="dashboard" />
          Dashboard
        </button>
        <button className={`nav-pill ${tab === "board" && !selected ? "active" : ""}`} onClick={() => { setTab("board"); setSelectedId(null); }}>
          <NavIcon name="board" />
          Board
        </button>
        <button className={`nav-pill ${tab === "strategy" && !selected ? "active" : ""}`} onClick={() => { setTab("strategy"); setSelectedId(null); }}>
          <NavIcon name="strategy" />
          Strategy
        </button>
        <button className={`nav-pill ${tab === "hooks" && !selected ? "active" : ""}`} onClick={() => { setTab("hooks"); setSelectedId(null); }}>
          <NavIcon name="hooks" />
          Outliers
        </button>
        <button className={`nav-pill ${tab === "review" && !selected ? "active" : ""}`} onClick={() => { setTab("review"); setSelectedId(null); }}>
          <NavIcon name="review" />
          Review
        </button>
        <button className={`nav-pill ${tab === "trials" && !selected ? "active" : ""}`} onClick={() => { setTab("trials"); setSelectedId(null); }}>
          <NavIcon name="trials" />
          Trials
        </button>
      </nav>

      {toast && <div className="toast">{toast}</div>}

      {moveFor && (
        <div className="modal-backdrop" onClick={() => setMoveFor(null)}>
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <h2 className="section-title">Move stage</h2>
            <p className="muted">{moveFor.title}</p>
            <div className="stage-grid">
              {STAGES.map((stage) => (
                <button key={stage} className="ghost-btn" onClick={() => moveStage(moveFor, stage)}>
                  {STAGE_LABELS[stage]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {showNewIdea && (
        <div className="modal-backdrop" onClick={() => setShowNewIdea(false)}>
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <h2 className="section-title">New post</h2>
            <div className="field">
              <label>Title</label>
              <input value={newIdea.title} onChange={(e) => setNewIdea({ ...newIdea, title: e.target.value })} />
            </div>
            <div className="field">
              <label>Summary</label>
              <input value={newIdea.summary} onChange={(e) => setNewIdea({ ...newIdea, summary: e.target.value })} />
            </div>
            <div className="field">
              <label>Notes</label>
              <textarea value={newIdea.notes} onChange={(e) => setNewIdea({ ...newIdea, notes: e.target.value })} />
            </div>
            <div className="row-actions">
              <button className="solid-btn" onClick={() => createIdea().catch((err: unknown) => showToast(err instanceof Error ? err.message : "Could not add"))}>
                Add post
              </button>
              <button className="ghost-btn" onClick={() => setShowNewIdea(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {showAddHook && (
        <AddHookModal
          onClose={() => setShowAddHook(false)}
          onSave={async (payload) => {
            const res = await fetch("/api/hooks", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            });
            if (!res.ok) throw new Error("Could not add hook");
            const json = (await res.json()) as { hook: Hook };
            setHooks((current) => [...current, json.hook]);
            setShowAddHook(false);
          }}
        />
      )}
    </main>
  );
}

function BoardView({
  counts,
  stageFilter,
  setStageFilter,
  productionFilter,
  setProductionFilter,
  productionCounts,
  grouped,
  onOpen,
  onCopy,
  onMove,
  onProductionStage,
  onNew,
  boardEmpty,
  dragId,
  setDragId,
  onDropStage,
}: {
  counts: Record<Stage, number>;
  stageFilter: Stage | "all";
  setStageFilter: (stage: Stage | "all") => void;
  productionFilter: ProductionStage | "all";
  setProductionFilter: (stage: ProductionStage | "all") => void;
  productionCounts: Record<ProductionStage, number>;
  grouped: { stage: Stage; posts: Post[] }[];
  onOpen: (id: string) => void;
  onCopy: (caption: string) => void;
  onMove: (post: Post) => void;
  onProductionStage: (post: Post, stage: ProductionStage) => void;
  onNew: () => void;
  boardEmpty: boolean;
  dragId: string | null;
  setDragId: (id: string | null) => void;
  onDropStage: (stage: Stage) => void;
}) {
  return (
    <>
      <div className="topbar">
        <div className="brand">
          <h1>Maya Hub</h1>
          <p>Pipeline for Reels, TikTok, and Shorts</p>
        </div>
        <button className="new-idea" onClick={onNew}>
          + New Post
        </button>
      </div>
      <div className="filters">
        <button className={`filter-pill ${stageFilter === "all" ? "active" : ""}`} onClick={() => setStageFilter("all")}>
          All ({Object.values(counts).reduce((a, b) => a + b, 0)})
        </button>
        {STAGES.map((stage) => (
          <button
            key={stage}
            className={`filter-pill ${stageFilter === stage ? "active" : ""} ${stage === "script_review" ? "script" : ""} ${stage === "editing" ? "editing" : ""}`}
            onClick={() => setStageFilter(stage)}
          >
            {STAGE_SHORT[stage]} ({counts[stage]})
          </button>
        ))}
      </div>
      <div className="filters">
        <button
          className={`filter-pill ${productionFilter === "all" ? "active" : ""}`}
          onClick={() => setProductionFilter("all")}
        >
          All production ({Object.values(productionCounts).reduce((a, b) => a + b, 0)})
        </button>
        {PRODUCTION_STAGES.map((stage) => (
          <button
            key={stage}
            className={`filter-pill ${productionFilter === stage ? "active" : ""}`}
            onClick={() => setProductionFilter(stage)}
          >
            {PRODUCTION_STAGE_SHORT[stage]} ({productionCounts[stage]})
          </button>
        ))}
      </div>
      {grouped.length === 0 && (
        <div className="empty">
          <p>{boardEmpty ? "The Board is clear for this week’s sprint." : "No posts in this stage yet."}</p>
          <button className="solid-btn" onClick={onNew}>
            + New Post
          </button>
        </div>
      )}
      {grouped.map((group) => (
        <section
          key={group.stage}
          onDragOver={(event) => event.preventDefault()}
          onDrop={() => onDropStage(group.stage)}
          className={dragId ? "drop-target" : undefined}
        >
          <div className="group-label">
            {STAGE_LABELS[group.stage].toUpperCase()}
            {group.stage === "script_review" ? " (WAITING ON YOU)" : ""}
          </div>
          {group.posts.map((post) => (
            <article
              key={post.id}
              className="card"
              draggable
              onDragStart={() => setDragId(post.id)}
              onDragEnd={() => setDragId(null)}
            >
              <StageBar
                stage={post.production_stage}
                note={post.status_note}
                onChange={(production_stage) => onProductionStage(post, production_stage)}
              />
              <button className="card-tap" onClick={() => onOpen(post.id)}>
                <div className={`post-card ${post.cover_image ? "" : "no-thumb"}`}>
                  {post.cover_image ? <img className="thumb" src={post.cover_image} alt="" /> : null}
                  <div>
                    <h2>{post.title}</h2>
                    <p className="muted">{post.summary || "No summary yet"}</p>
                    <div className="card-actions">
                      <span className={`stage-pill stage-${post.stage}`}>{STAGE_LABELS[post.stage]}</span>
                      {post.video_drive_url ? <span className="pill pill-lavender">Drive Linked</span> : null}
                    </div>
                  </div>
                </div>
              </button>
              <div className="card-actions">
                <button className="solid-btn" onClick={() => onCopy(post.caption)}>
                  Copy Caption
                </button>
                {post.video_drive_url && isSafeOpenUrl(post.video_drive_url) ? (
                  <a className="ghost-btn" href={post.video_drive_url} target="_blank" rel="noreferrer">
                    Open Drive
                  </a>
                ) : null}
                {post.stage === "script_review" ? (
                  <button className="butter-btn" onClick={() => onOpen(post.id)}>
                    Approve Script
                  </button>
                ) : (
                  <button className="ghost-btn" onClick={() => onMove(post)}>
                    Move Stage
                  </button>
                )}
              </div>
            </article>
          ))}
        </section>
      ))}
    </>
  );
}

function OutliersView({
  hooks,
  total,
  query,
  setQuery,
  category,
  setCategory,
  platform,
  setPlatform,
  sort,
  setSort,
  expandedHook,
  setExpandedHook,
  onTurnIntoIdea,
  onAdd,
}: {
  hooks: Hook[];
  total: number;
  query: string;
  setQuery: (value: string) => void;
  category: string;
  setCategory: (value: string) => void;
  platform: string;
  setPlatform: (value: string) => void;
  sort: HookSort;
  setSort: (value: HookSort) => void;
  expandedHook: string | null;
  setExpandedHook: (value: string | null) => void;
  onTurnIntoIdea: (hook: Hook) => void;
  onAdd: () => void;
}) {
  const platforms = ["all", "YouTube", "TikTok", "Instagram"];
  return (
    <>
      <div className="topbar">
        <div className="brand">
          <h1>Outliers</h1>
          <p>Radar of verified hooks that beat their channel baseline</p>
        </div>
        <div className="topbar-actions">
          <span className="pill pill-lavender">{total} verified</span>
          <button className="solid-btn" onClick={onAdd}>
            + Add Outlier
          </button>
        </div>
      </div>
      <input
        className="search"
        placeholder="Search outliers, niches, or creators…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="filters filters-wrap">
        <button className={`filter-pill ${category === "all" ? "active" : ""}`} onClick={() => setCategory("all")}>
          All topics
        </button>
        {HOOK_CATEGORIES.map((item) => (
          <button
            key={item.id}
            className={`filter-pill ${category === item.id ? "active" : ""}`}
            onClick={() => setCategory(item.id)}
          >
            {item.id} · {item.label}
          </button>
        ))}
      </div>
      <div className="filters filters-wrap">
        {platforms.map((item) => (
          <button
            key={item}
            className={`filter-pill ${platform === item ? "active" : ""}`}
            onClick={() => setPlatform(item)}
          >
            {item === "all" ? "All platforms" : item}
          </button>
        ))}
      </div>
      <div className="filters filters-wrap">
        {(
          [
            ["outlier", "Outlier score"],
            ["views", "Views"],
            ["newest", "Newest"],
          ] as const
        ).map(([id, label]) => (
          <button key={id} className={`filter-pill ${sort === id ? "active" : ""}`} onClick={() => setSort(id)}>
            {label}
          </button>
        ))}
      </div>
      {hooks.length === 0 && <div className="empty">No outliers match that search.</div>}
      {hooks.map((hook) => (
        <article key={hook.id} className="card hook-card">
          <div className="hook-meta">
            <div className="outlier-row">
              <span className="outlier">{hook.outlier || "—"}</span>
              <span className="views-label">{hook.views != null ? formatViews(hook.views) : "Views unknown"}</span>
              {hook.platform ? <span className="platform-badge">{hook.platform}</span> : null}
            </div>
            <span className="muted">{hook.creator || hook.code}</span>
          </div>
          <h2>“{hook.exact_hook}”</h2>
          {hook.formula ? <p className="formula">Formula: {hook.formula}</p> : null}
          {expandedHook === hook.id ? (
            <div className="beats">
              <strong>{hook.code}</strong> · {hook.title}
              <br />
              {hook.beats}
              {hook.best_format ? (
                <>
                  <br />
                  Best format: {hook.best_format}
                </>
              ) : null}
              {hook.notes ? (
                <>
                  <br />
                  {hook.notes}
                </>
              ) : null}
            </div>
          ) : null}
          <div className="card-actions">
            <button className="solid-btn" onClick={() => onTurnIntoIdea(hook)}>
              + Turn into Idea
            </button>
            {hook.source_url && isSafeOpenUrl(hook.source_url) ? (
              <a className="ghost-btn" href={hook.source_url} target="_blank" rel="noreferrer">
                Source ›
              </a>
            ) : null}
            <button className="ghost-btn" onClick={() => setExpandedHook(expandedHook === hook.id ? null : hook.id)}>
              {expandedHook === hook.id ? "Hide beats" : "Beat structure"}
            </button>
          </div>
        </article>
      ))}
    </>
  );
}

function TrialReelsView({
  posts,
  onTrial,
  onOpen,
  onNew,
}: {
  posts: Post[];
  onTrial: (id: string, patch: Record<string, unknown>) => Promise<void>;
  onOpen: (id: string) => void;
  onNew: () => void;
}) {
  return (
    <>
      <div className="topbar">
        <div className="brand">
          <h1>Trial Reels</h1>
          <p>A/B/C hook tests for Instagram Trial Reels</p>
        </div>
      </div>
      {posts.length === 0 && (
        <div className="empty">
          <p>No Trial Reel tests yet. Create a post to start Hook A/B/C.</p>
          <button className="solid-btn" onClick={onNew}>
            + New Post
          </button>
        </div>
      )}
      {posts.map((post) => (
        <article key={post.id} className="card trial-card">
          <div className="trial-meta">
            <h2>{post.title}</h2>
            <span className={`stage-pill stage-${post.stage}`}>{STAGE_LABELS[post.stage]}</span>
          </div>
          {post.trial_hooks.map((trial) => (
            <TrialEditor key={trial.id} trial={trial} onTrial={onTrial} />
          ))}
          <button className="ghost-btn" onClick={() => onOpen(post.id)}>
            Open post
          </button>
        </article>
      ))}
    </>
  );
}

function TrialEditor({
  trial,
  onTrial,
}: {
  trial: TrialHook;
  onTrial: (id: string, patch: Record<string, unknown>) => Promise<void>;
}) {
  const [text, setText] = useState(trial.hook_text);
  const [views, setViews] = useState(String(trial.view_count || ""));
  const saveTimer = useRef<number | null>(null);
  useEffect(() => {
    setText(trial.hook_text);
    setViews(String(trial.view_count || ""));
  }, [trial.hook_text, trial.view_count]);

  function queueSave(patch: Record<string, unknown>) {
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      onTrial(trial.id, patch);
    }, 350);
  }

  return (
    <div className="trial-line">
      <span className={`hook-chip chip-${trial.variant.toLowerCase()}`}>Hook {trial.variant}</span>
      <div>
        <textarea
          className="inline-input"
          rows={2}
          value={text}
          placeholder={`Hook ${trial.variant} text`}
          onChange={(e) => {
            setText(e.target.value);
            queueSave({ hook_text: e.target.value });
          }}
          onBlur={() => {
            if (text !== trial.hook_text) onTrial(trial.id, { hook_text: text });
          }}
        />
        <div className="row-actions">
          <input
            className="inline-input"
            style={{ maxWidth: 120 }}
            inputMode="numeric"
            placeholder="Views"
            value={views}
            onChange={(e) => {
              setViews(e.target.value);
              queueSave({ view_count: Number(e.target.value || 0) });
            }}
            onBlur={() => onTrial(trial.id, { view_count: Number(views || 0) })}
          />
          <select
            className="inline-input"
            style={{ maxWidth: 140 }}
            value={trial.status}
            onChange={(e) => onTrial(trial.id, { status: e.target.value as TrialStatus, is_winner: e.target.value === "winner" })}
          >
            <option value="planned">Planned</option>
            <option value="testing">Testing</option>
            <option value="winner">Winner</option>
          </select>
          <button
            className={trial.is_winner ? "butter-btn" : "ghost-btn"}
            onClick={() => onTrial(trial.id, { is_winner: !trial.is_winner, status: !trial.is_winner ? "winner" : "testing" })}
          >
            {trial.is_winner ? "Winner" : "Mark winner"}
          </button>
        </div>
      </div>
    </div>
  );
}

function PostDetail({
  post,
  onBack,
  onCopy,
  onSave,
  onTrial,
  onDelete,
}: {
  post: Post;
  onBack: () => void;
  onCopy: (caption: string) => void;
  onSave: (id: string, patch: Record<string, unknown>) => Promise<Post>;
  onTrial: (id: string, patch: Record<string, unknown>) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [draft, setDraft] = useState(post);
  const [saved, setSaved] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    setDraft(post);
    // Reset the editor only when opening a different post, so autosave
    // responses do not clobber in-progress typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post.id]);

  useEffect(() => {
    setDraft((current) => ({ ...current, trial_hooks: post.trial_hooks }));
  }, [post.trial_hooks]);

  function update<K extends keyof Post>(key: K, value: Post[K]) {
    const next = { ...draft, [key]: value };
    setDraft(next);
    setSaved(false);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      onSave(post.id, {
        title: next.title,
        stage: next.stage,
        production_stage: next.production_stage,
        status_note: next.status_note,
        summary: next.summary,
        target_date: next.target_date,
        format_summary: next.format_summary,
        cover_image: next.cover_image,
        video_drive_url: next.video_drive_url,
        cover_drive_url: next.cover_drive_url,
        caption: next.caption,
        shorts_title: next.shorts_title,
        script_hook: next.script_hook,
        notes: next.notes,
      })
        .then(() => setSaved(true))
        .catch(() => setSaved(false));
    }, 450);
  }

  return (
    <>
      <div className="detail-head">
        <button className="back-btn" onClick={onBack}>
          ‹ Back
        </button>
        <span className={`stage-pill stage-${draft.stage}`}>{STAGE_LABELS[draft.stage]}</span>
      </div>
      <StageBar
        stage={draft.production_stage}
        note={draft.status_note}
        onChange={(production_stage) => update("production_stage", production_stage)}
      />
      <h1 className="detail-title">{draft.title}</h1>
      <p className="saved">{saved ? "Saved automatically" : "Saving…"}</p>

      <section className="card">
        <div className="drive-row">
          {draft.cover_image ? <img className="thumb" src={draft.cover_image} alt="" /> : <div className="thumb" />}
          <div>
            <div className="kicker">Files in Google Drive</div>
            <p className="muted">{draft.format_summary || draft.summary}</p>
            <div className="row-actions">
              {draft.video_drive_url && isSafeOpenUrl(draft.video_drive_url) ? (
                <a className="solid-btn" href={draft.video_drive_url} target="_blank" rel="noreferrer">
                  Open Video
                </a>
              ) : null}
              {draft.cover_drive_url && isSafeOpenUrl(draft.cover_drive_url) ? (
                <a className="ghost-btn" href={draft.cover_drive_url} target="_blank" rel="noreferrer">
                  Open Cover
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="field">
          <label>Title</label>
          <input value={draft.title} onChange={(e) => update("title", e.target.value)} />
        </div>
        <div className="field">
          <label>Stage</label>
          <select value={draft.stage} onChange={(e) => update("stage", e.target.value as Stage)}>
            {STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {STAGE_LABELS[stage]}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Status note</label>
          <input
            value={draft.status_note}
            maxLength={160}
            placeholder="Animating clips 5-13"
            onChange={(e) => update("status_note", e.target.value)}
          />
        </div>
        <div className="field">
          <label>Target date</label>
          <input type="date" value={draft.target_date ?? ""} onChange={(e) => update("target_date", e.target.value || null)} />
        </div>
        <div className="field">
          <label>Format summary</label>
          <input value={draft.format_summary} onChange={(e) => update("format_summary", e.target.value)} />
        </div>
        <div className="field">
          <label>Summary</label>
          <input value={draft.summary} onChange={(e) => update("summary", e.target.value)} />
        </div>
        <div className="field">
          <label>Video Drive URL</label>
          <input value={draft.video_drive_url} onChange={(e) => update("video_drive_url", e.target.value)} />
        </div>
        <div className="field">
          <label>Cover Drive URL</label>
          <input value={draft.cover_drive_url} onChange={(e) => update("cover_drive_url", e.target.value)} />
        </div>
        <div className="field">
          <label>Cover image path</label>
          <input value={draft.cover_image} onChange={(e) => update("cover_image", e.target.value)} />
        </div>
      </section>

      <section className="card">
        <div className="kicker">Caption (tap to edit or copy)</div>
        <div className="field">
          <textarea value={draft.caption} onChange={(e) => update("caption", e.target.value)} />
        </div>
        <button className="butter-btn" onClick={() => onCopy(draft.caption)}>
          Copy Caption
        </button>
      </section>

      <section className="card">
        <div className="field">
          <label>YouTube Shorts title</label>
          <input value={draft.shorts_title} onChange={(e) => update("shorts_title", e.target.value)} />
        </div>
        <div className="field">
          <label>Script / hook</label>
          <textarea value={draft.script_hook} onChange={(e) => update("script_hook", e.target.value)} />
        </div>
      </section>

      <section className="card">
        <div className="kicker">Trial Reel hook tests (3 variants)</div>
        {draft.trial_hooks.map((trial) => (
          <TrialEditor key={trial.id} trial={trial} onTrial={onTrial} />
        ))}
      </section>

      <section className="card">
        <div className="kicker">Your notes (type anything here)</div>
        <div className="field">
          <textarea value={draft.notes} onChange={(e) => update("notes", e.target.value)} />
        </div>
        <p className="saved">{saved ? "Saved automatically" : "Saving…"}</p>
      </section>

      <section className="card">
        {!confirmDelete ? (
          <button className="ghost-btn" onClick={() => setConfirmDelete(true)}>
            Delete post
          </button>
        ) : (
          <div className="row-actions">
            <button className="solid-btn" onClick={() => onDelete()}>
              Confirm delete
            </button>
            <button className="ghost-btn" onClick={() => setConfirmDelete(false)}>
              Keep post
            </button>
          </div>
        )}
      </section>
    </>
  );
}

function AddHookModal({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [form, setForm] = useState({
    code: "",
    category: "A",
    exact_hook: "",
    creator: "",
    source_url: "",
    views: "",
    outlier: "",
    formula: "",
    beats: "",
    platform: "YouTube",
  });

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <h2 className="section-title">Add outlier</h2>
        {(
          [
            ["code", "Code"],
            ["exact_hook", "Exact hook"],
            ["creator", "Creator"],
            ["source_url", "Source URL"],
            ["views", "Views"],
            ["outlier", "Outlier"],
            ["formula", "Formula"],
            ["beats", "Beat structure"],
          ] as const
        ).map(([key, label]) => (
          <div className="field" key={key}>
            <label>{label}</label>
            {key === "exact_hook" || key === "formula" || key === "beats" ? (
              <textarea value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
            ) : (
              <input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
            )}
          </div>
        ))}
        <div className="field">
          <label>Platform</label>
          <select value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })}>
            <option value="YouTube">YouTube</option>
            <option value="TikTok">TikTok</option>
            <option value="Instagram">Instagram</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <div className="field">
          <label>Category</label>
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {HOOK_CATEGORIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.id} · {item.label}
              </option>
            ))}
          </select>
        </div>
        <div className="row-actions">
          <button
            className="solid-btn"
            onClick={() =>
              onSave({
                ...form,
                views: form.views ? Number(form.views) : null,
                category_label: HOOK_CATEGORIES.find((item) => item.id === form.category)?.label ?? "Custom",
                title: form.exact_hook.slice(0, 80),
              })
            }
          >
            Save outlier
          </button>
          <button className="ghost-btn" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

function StrategyView({
  sprint,
  onSaveSprint,
  onCreateFromDay,
}: {
  sprint: Sprint;
  onSaveSprint: (next: { theme: string; goal: string }) => Promise<void>;
  onCreateFromDay: (dayId: string) => Promise<void>;
}) {
  const [theme, setTheme] = useState(sprint.theme);
  const [goal, setGoal] = useState(sprint.goal);
  const [saved, setSaved] = useState(true);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    setTheme(sprint.theme);
    setGoal(sprint.goal);
  }, [sprint.theme, sprint.goal]);

  function queueSave(nextTheme: string, nextGoal: string) {
    setSaved(false);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      onSaveSprint({ theme: nextTheme, goal: nextGoal })
        .then(() => setSaved(true))
        .catch(() => setSaved(false));
    }, 450);
  }

  return (
    <>
      <div className="topbar">
        <div className="brand">
          <h1>Strategy</h1>
          <p>Monday builds one job’s AI backup plan. Sunday pairs the weekly receipts with Now Is the Time.</p>
        </div>
      </div>

      <section className="card sprint-banner">
        <div className="kicker">Weekly sprint</div>
        <div className="field">
          <label>Current theme</label>
          <input
            value={theme}
            onChange={(e) => {
              setTheme(e.target.value);
              queueSave(e.target.value, goal);
            }}
          />
        </div>
        <div className="field">
          <label>Goal</label>
          <textarea
            value={goal}
            onChange={(e) => {
              setGoal(e.target.value);
              queueSave(theme, e.target.value);
            }}
          />
        </div>
        <p className="saved">{saved ? "Saved automatically" : "Saving…"}</p>
      </section>

      <div className="group-label">THE 7-DAY DAILY SERVING LOOP</div>
      {STRATEGY_DAYS.map((day) => (
        <article key={day.id} className="card day-card">
          <div className="day-head">
            <strong>{day.day}</strong>
            <span className="pill pill-lavender">{day.question}</span>
          </div>
          <h2>{day.job}</h2>
          {day.detail ? <p className="muted day-detail">{day.detail}</p> : null}
          <div className="card-actions">
            <span className="pill pill-sand">{day.format}</span>
            <span className="pill pill-butter">{day.cheatCode}</span>
          </div>
          <div className="card-actions">
            <button className="solid-btn" onClick={() => onCreateFromDay(day.id)}>
              + Create Post from Day
            </button>
          </div>
        </article>
      ))}

      <details className="card bank">
        <summary>Top 12 occupations for Monday</summary>
        <div className="bank-scroll">
          {OCCUPATION_STATS.map((stat) => (
            <p key={stat} className="muted">
              {stat}
            </p>
          ))}
          {OCCUPATIONS.map((item) => (
            <article key={item.rank} className="bank-item">
              <div className="day-head">
                <strong>
                  {item.rank}. {item.role}
                </strong>
                <span className="pill pill-sand">{item.tier}</span>
              </div>
              <p className="muted">Quick AI service: {item.service}</p>
              <p className="muted">Tiny tool: {item.tool}</p>
            </article>
          ))}
        </div>
      </details>

      <details className="card bank">
        <summary>16-week sprint bank</summary>
        <div className="bank-scroll">
          {SPRINT_BANK.map((week) => (
            <article key={week.week} className="bank-item">
              <div className="day-head">
                <strong>{week.week}</strong>
                <span className="pill pill-lavender">{week.month}</span>
              </div>
              <h2>{week.theme}</h2>
            </article>
          ))}
        </div>
      </details>
    </>
  );
}

function NavIcon({ name }: { name: "dashboard" | "board" | "strategy" | "hooks" | "review" | "trials" }) {
  const common = { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8 };
  if (name === "dashboard") {
    return (
      <svg {...common} aria-hidden="true">
        <rect x="3" y="3" width="8" height="8" rx="1.5" />
        <rect x="13" y="3" width="8" height="5" rx="1.5" />
        <rect x="13" y="10" width="8" height="11" rx="1.5" />
        <rect x="3" y="13" width="8" height="8" rx="1.5" />
      </svg>
    );
  }
  if (name === "board") {
    return (
      <svg {...common} aria-hidden="true">
        <rect x="3" y="4" width="7" height="16" rx="1.5" />
        <rect x="14" y="4" width="7" height="10" rx="1.5" />
      </svg>
    );
  }
  if (name === "strategy") {
    return (
      <svg {...common} aria-hidden="true">
        <circle cx="12" cy="12" r="8" />
        <path d="M12 8v4l3 2" />
      </svg>
    );
  }
  if (name === "review") {
    return (
      <svg {...common} aria-hidden="true">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M8 12h8M8 9h5" />
      </svg>
    );
  }
  if (name === "hooks") {
    return (
      <svg {...common} aria-hidden="true">
        <path d="M8 7h11M8 12h11M8 17h11" />
        <circle cx="5" cy="7" r="1" fill="currentColor" />
        <circle cx="5" cy="12" r="1" fill="currentColor" />
        <circle cx="5" cy="17" r="1" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg {...common} aria-hidden="true">
      <rect x="4" y="6" width="16" height="12" rx="2" />
      <path d="M10 10l5 2-5 2z" fill="currentColor" stroke="none" />
    </svg>
  );
}

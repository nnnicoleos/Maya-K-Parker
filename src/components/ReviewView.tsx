"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { StageBar } from "@/components/StageBar";
import {
  PRODUCTION_STAGES,
  PRODUCTION_STAGE_SHORT,
  type ProductionStage,
} from "@/lib/production";
import {
  REVIEW_STATUS_LABELS,
  formatTimecode,
  type ReviewComment,
  type ReviewEdit,
  type ReviewSegment,
  type ReviewVideo,
} from "@/lib/review";

function describeEdit(item: ReviewEdit): string {
  if (item.kind === "caption_text") return `Caption changed to “${String(item.payload.text ?? "")}”`;
  if (item.kind === "nudge") {
    return `Moved to ${formatTimecode(Number(item.payload.start) || 0)} – ${formatTimecode(Number(item.payload.end) || 0)}`;
  }
  return "Marked to cut";
}

const TRACKS = [
  { key: "clips", label: "Takes" },
  { key: "captions", label: "Captions" },
  { key: "cards", label: "Cards" },
  { key: "sfx", label: "Sound" },
] as const;

export function ReviewView() {
  const [videos, setVideos] = useState<ReviewVideo[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [video, setVideo] = useState<ReviewVideo | null>(null);
  const [error, setError] = useState("");
  const [comment, setComment] = useState("");
  const [selectedSegment, setSelectedSegment] = useState<ReviewSegment | null>(null);
  const [captionDraft, setCaptionDraft] = useState("");
  const [videoError, setVideoError] = useState("");
  const [stageFilter, setStageFilter] = useState<ProductionStage | "all">("all");
  const [noteDraft, setNoteDraft] = useState("");
  const player = useRef<HTMLVideoElement | null>(null);

  async function readJson<T>(res: Response, fallback: string): Promise<T> {
    const text = await res.text();
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new Error(fallback);
    }
  }

  async function loadList() {
    const res = await fetch("/api/review");
    if (!res.ok) throw new Error("Could not load review videos");
    const json = await readJson<{ videos: ReviewVideo[] }>(res, "Could not load review videos");
    setVideos(json.videos ?? []);
  }

  async function loadVideo(id: string, keepSegmentId?: string | null) {
    const res = await fetch(`/api/review/${id}`);
    if (!res.ok) throw new Error("Could not load this video");
    const json = await readJson<{ video: ReviewVideo }>(res, "Could not load this video");
    setVideo(json.video);
    setNoteDraft(json.video.status_note);
    setVideoError("");
    setSelectedId(id);
    const segments = Object.values(json.video.timeline.tracks ?? {}).flat();
    const kept = keepSegmentId ? segments.find((segment) => segment.id === keepSegmentId) ?? null : null;
    setSelectedSegment(kept);
    if (kept) setCaptionDraft(kept.text || kept.label);
  }

  useEffect(() => {
    loadList().catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not load"));
  }, []);

  const duration = video?.duration || video?.timeline.duration || 1;
  const comments = video?.comments ?? [];
  const edits = video?.edits ?? [];

  function seek(seconds: number) {
    if (!player.current) return;
    player.current.currentTime = seconds;
    player.current.pause();
  }

  async function addComment() {
    if (!video || !comment.trim()) return;
    const at = player.current?.currentTime ?? selectedSegment?.start ?? 0;
    const res = await fetch(`/api/review/${video.id}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        body: comment.trim(),
        at_seconds: at,
        segment_id: selectedSegment?.id ?? null,
      }),
    });
    if (!res.ok) throw new Error("Could not save comment");
    setComment("");
    await loadVideo(video.id, selectedSegment?.id);
    await loadList();
  }

  async function toggleResolved(item: ReviewComment) {
    const res = await fetch(`/api/review/comments/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resolved: !item.resolved }),
    });
    if (!res.ok) throw new Error("Could not update comment");
    if (video) await loadVideo(video.id, selectedSegment?.id);
  }

  async function saveEdit(kind: ReviewEdit["kind"], payload: Record<string, unknown>) {
    if (!video || !selectedSegment) return;
    const res = await fetch(`/api/review/${video.id}/edits`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, segment_id: selectedSegment.id, payload }),
    });
    if (!res.ok) throw new Error("Could not save edit");
    await loadVideo(video.id, selectedSegment.id);
    await loadList();
  }

  async function approve() {
    if (!video) return;
    const res = await fetch(`/api/review/${video.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "approved" }),
    });
    if (!res.ok) throw new Error("Could not approve");
    await loadVideo(video.id);
    await loadList();
  }

  const markers = useMemo(() => comments.filter((item) => !item.resolved), [comments]);
  const visibleVideos = useMemo(
    () => (stageFilter === "all" ? videos : videos.filter((item) => item.stage === stageFilter)),
    [videos, stageFilter],
  );

  async function saveProduction(id: string, patch: { stage?: ProductionStage; status_note?: string }) {
    const res = await fetch(`/api/review/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) throw new Error("Could not update stage");
    if (selectedId === id) await loadVideo(id, selectedSegment?.id);
    await loadList();
  }

  if (!selectedId || !video) {
    return (
      <>
        <div className="topbar">
          <div className="brand">
            <h1>Review</h1>
            <p>Pause on the moment, leave a note, or mark a small edit.</p>
          </div>
        </div>
        {error ? <p className="muted">{error}</p> : null}
        <div className="filters">
          <button className={`filter-pill ${stageFilter === "all" ? "active" : ""}`} onClick={() => setStageFilter("all")}>
            All ({videos.length})
          </button>
          {PRODUCTION_STAGES.map((stage) => (
            <button
              key={stage}
              className={`filter-pill ${stageFilter === stage ? "active" : ""}`}
              onClick={() => setStageFilter(stage)}
            >
              {PRODUCTION_STAGE_SHORT[stage]} ({videos.filter((item) => item.stage === stage).length})
            </button>
          ))}
        </div>
        {videos.length === 0 && !error ? <p className="muted">No videos are waiting for review yet.</p> : null}
        {videos.length > 0 && visibleVideos.length === 0 ? <p className="muted">No videos in this stage.</p> : null}
        {visibleVideos.map((item) => (
          <article key={item.id} className="card">
            <StageBar
              stage={item.stage}
              note={item.status_note}
              onChange={(stage) => saveProduction(item.id, { stage }).catch((err: unknown) => setError(String(err)))}
            />
            <button className="card-tap review-row" onClick={() => loadVideo(item.id).catch((err: unknown) => setError(String(err)))}>
              <div>
                <strong>{item.title}</strong>
                <p className="muted">
                  {formatTimecode(item.duration)}
                  {item.has_file ? "" : item.video_url.startsWith("/__cursor/assets/") ? " · Sample file" : " · No file yet"}
                </p>
              </div>
              <span className={`pill ${item.status === "approved" ? "pill-sage" : item.status === "changes_requested" ? "pill-butter" : "pill-lavender"}`}>
                {REVIEW_STATUS_LABELS[item.status]}
              </span>
            </button>
          </article>
        ))}
      </>
    );
  }

  return (
    <>
      <div className="topbar">
        <div className="brand">
          <button className="ghost-btn" onClick={() => { setSelectedId(null); setVideo(null); }}>
            Back
          </button>
          <h1>{video.title}</h1>
          <p>{REVIEW_STATUS_LABELS[video.status]}</p>
        </div>
        <button
          className="solid-btn"
          disabled={video.status === "approved"}
          onClick={() => approve().catch((err: unknown) => setError(String(err)))}
        >
          {video.status === "approved" ? "Approved" : "Approve"}
        </button>
      </div>

      <StageBar
        stage={video.stage}
        note={video.status_note}
        onChange={(stage) => saveProduction(video.id, { stage }).catch((err: unknown) => setError(String(err)))}
      />
      <form
        className="stage-note-form"
        onSubmit={(event) => {
          event.preventDefault();
          saveProduction(video.id, { status_note: noteDraft }).catch((err: unknown) => setError(String(err)));
        }}
      >
        <input
          aria-label="Status note"
          value={noteDraft}
          maxLength={160}
          placeholder="Animating clips 5-13"
          onChange={(event) => setNoteDraft(event.target.value)}
        />
        <button className="ghost-btn" type="submit">
          Save note
        </button>
      </form>

      <video
        ref={player}
        className="review-player"
        src={video.video_url}
        controls
        playsInline
        preload="metadata"
        onError={() => setVideoError("This video could not be played. Ask for the file to be uploaded again.")}
      />
      {videoError ? <p className="muted">{videoError}</p> : null}

      <div className="review-timeline" aria-label="Edit timeline">
        <div className="review-scroll">
        {TRACKS.map((track) => (
          <div key={track.key} className="review-track">
            <span>{track.label}</span>
            <div className="review-lane" style={{ width: `${Math.max(640, duration * 28)}px` }}>
              {(video.timeline.tracks?.[track.key] ?? []).map((segment) => (
                <button
                  key={segment.id}
                  className={`review-seg ${selectedSegment?.id === segment.id ? "active" : ""}`}
                  style={{
                    left: `${(segment.start / duration) * 100}%`,
                    width: `${Math.max(2, ((segment.end - segment.start) / duration) * 100)}%`,
                  }}
                  onClick={() => {
                    setSelectedSegment(segment);
                    setCaptionDraft(segment.text || segment.label);
                    seek(segment.start);
                  }}
                >
                  {segment.text || segment.label}
                </button>
              ))}
              {track.key === "clips"
                ? markers.map((item) => (
                    <i
                      key={item.id}
                      className="review-marker"
                      style={{ left: `${(item.at_seconds / duration) * 100}%` }}
                    />
                  ))
                : null}
            </div>
          </div>
        ))}
        </div>
      </div>

      <section className="card">
        <div className="kicker">Comment at {formatTimecode(player.current?.currentTime ?? selectedSegment?.start ?? 0)}</div>
        <textarea
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder="Say cafe properly here"
        />
        <button className="solid-btn" onClick={() => addComment().catch((err: unknown) => setError(String(err)))}>
          Add comment
        </button>
      </section>

      {selectedSegment ? (
        <section className="card">
          <div className="kicker">Selected segment</div>
          <h2>{selectedSegment.label}</h2>
          <p className="muted">
            {formatTimecode(selectedSegment.start)} – {formatTimecode(selectedSegment.end)}
          </p>
          {selectedSegment.text != null || (video.timeline.tracks?.captions ?? []).some((item) => item.id === selectedSegment.id) ? (
            <div className="field">
              <label>Caption text</label>
              <textarea value={captionDraft} onChange={(event) => setCaptionDraft(event.target.value)} />
              <button className="ghost-btn" onClick={() => saveEdit("caption_text", { text: captionDraft }).catch((err: unknown) => setError(String(err)))}>
                Save caption edit
              </button>
            </div>
          ) : null}
          <div className="card-actions">
            <button
              className="ghost-btn"
              onClick={() =>
                saveEdit("nudge", { start: Math.max(0, selectedSegment.start - 0.1), end: selectedSegment.end }).catch((err: unknown) =>
                  setError(String(err)),
                )
              }
            >
              Start −0.1s
            </button>
            <button
              className="ghost-btn"
              onClick={() =>
                saveEdit("nudge", { start: selectedSegment.start + 0.1, end: selectedSegment.end }).catch((err: unknown) => setError(String(err)))
              }
            >
              Start +0.1s
            </button>
            <button
              className="ghost-btn"
              onClick={() =>
                saveEdit("nudge", { start: selectedSegment.start, end: Math.max(selectedSegment.start, selectedSegment.end - 0.1) }).catch(
                  (err: unknown) => setError(String(err)),
                )
              }
            >
              End −0.1s
            </button>
            <button
              className="ghost-btn"
              onClick={() =>
                saveEdit("nudge", { start: selectedSegment.start, end: selectedSegment.end + 0.1 }).catch((err: unknown) => setError(String(err)))
              }
            >
              End +0.1s
            </button>
            <button className="ghost-btn" onClick={() => saveEdit("cut", { cut: true }).catch((err: unknown) => setError(String(err)))}>
              Mark to cut
            </button>
          </div>
        </section>
      ) : null}

      <div className="group-label">COMMENTS</div>
      {comments.length === 0 ? <p className="muted">No comments yet.</p> : null}
      {comments.map((item) => (
        <article key={item.id} className="card">
          <div className="day-head">
            <button className="ghost-btn" onClick={() => seek(item.at_seconds)}>
              {formatTimecode(item.at_seconds)}
            </button>
            <span className={`pill ${item.resolved ? "pill-sage" : "pill-sand"}`}>{item.resolved ? "Resolved" : "Open"}</span>
          </div>
          <p>{item.body}</p>
          <button className="ghost-btn" onClick={() => toggleResolved(item).catch((err: unknown) => setError(String(err)))}>
            {item.resolved ? "Reopen" : "Mark resolved"}
          </button>
        </article>
      ))}

      <div className="group-label">EDIT REQUESTS</div>
      {edits.length === 0 ? <p className="muted">No edit requests yet.</p> : null}
      {edits.map((item) => (
        <article key={item.id} className="card">
          <strong>{item.kind === "caption_text" ? "Caption" : item.kind === "nudge" ? "Timing" : "Cut"}</strong>
          <p className="muted">{describeEdit(item)}</p>
        </article>
      ))}
      {error ? <p className="muted">{error}</p> : null}
    </>
  );
}

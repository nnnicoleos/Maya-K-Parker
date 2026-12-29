import { privateJson, requireViewer } from "@/lib/auth";
import { addReviewEdit } from "@/lib/review-store";
import type { ReviewEdit } from "@/lib/review";
import { clip } from "@/lib/validate";

export const dynamic = "force-dynamic";

const KINDS = new Set(["caption_text", "nudge", "cut"]);

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireViewer(request);
  if (denied) return denied;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const kind = typeof body?.kind === "string" ? body.kind : "";
  const segmentId = clip(body?.segment_id, 80).trim();
  if (!KINDS.has(kind) || !segmentId) return privateJson({ error: "Edit kind and segment are required" }, 400);
  const payload = body?.payload && typeof body.payload === "object" && !Array.isArray(body.payload)
    ? (body.payload as Record<string, unknown>)
    : {};
  if (kind === "caption_text") payload.text = clip(payload.text, 2000);
  if (kind === "nudge") {
    payload.start = Number(payload.start);
    payload.end = Number(payload.end);
    if (!Number.isFinite(payload.start) || !Number.isFinite(payload.end)) {
      return privateJson({ error: "Nudge needs start and end" }, 400);
    }
  }
  const edit = await addReviewEdit({
    video_id: id,
    segment_id: segmentId,
    kind: kind as ReviewEdit["kind"],
    payload,
  });
  if (!edit) return privateJson({ error: "Not found" }, 404);
  return privateJson({ edit }, 201);
}

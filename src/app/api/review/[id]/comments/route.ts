import { privateJson, requireViewer } from "@/lib/auth";
import { addReviewComment } from "@/lib/review-store";
import { clip } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireViewer(request);
  if (denied) return denied;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const text = clip(body?.body, 2000).trim();
  const at = Number(body?.at_seconds);
  if (!text || !Number.isFinite(at) || at < 0) return privateJson({ error: "Comment and time are required" }, 400);
  const segment = typeof body?.segment_id === "string" ? clip(body.segment_id, 80) : null;
  const comment = await addReviewComment({
    video_id: id,
    at_seconds: Math.min(at, 3600),
    segment_id: segment,
    body: text,
  });
  if (!comment) return privateJson({ error: "Not found" }, 404);
  return privateJson({ comment }, 201);
}

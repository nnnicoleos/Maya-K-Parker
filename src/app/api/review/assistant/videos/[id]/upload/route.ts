import { privateJson, requireAssistant } from "@/lib/auth";
import { appendReviewUpload, finishReviewUpload, startReviewUpload } from "@/lib/review-store";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireAssistant(request);
  if (denied) return denied;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const contentType = typeof body?.content_type === "string" ? body.content_type : "video/mp4";
  const byteSize = Number(body?.byte_size);
  if (contentType !== "video/mp4" && contentType !== "video/quicktime") {
    return privateJson({ error: "Upload an mp4 or mov file" }, 415);
  }
  try {
    const started = await startReviewUpload(id, contentType, byteSize);
    if (!started) return privateJson({ error: "Not found" }, 404);
    return privateJson({ ok: true, chunk_bytes: 3 * 1024 * 1024 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not start upload";
    return privateJson({ error: message }, 400);
  }
}

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireAssistant(request);
  if (denied) return denied;
  const { id } = await context.params;
  const offset = Number(new URL(request.url).searchParams.get("offset") ?? "");
  if (!Number.isInteger(offset) || offset < 0) return privateJson({ error: "offset is required" }, 400);
  const chunk = Buffer.from(await request.arrayBuffer());
  try {
    const received = await appendReviewUpload(id, offset, chunk);
    return privateJson({ ok: true, received });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Chunk failed";
    return privateJson({ error: message }, 400);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireAssistant(request);
  if (denied) return denied;
  const { id } = await context.params;
  try {
    const saved = await finishReviewUpload(id);
    if (!saved) return privateJson({ error: "Not found" }, 404);
    return privateJson({ ok: true, video_url: `/api/review/videos/${id}/file` });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not finish upload";
    return privateJson({ error: message }, 400);
  }
}

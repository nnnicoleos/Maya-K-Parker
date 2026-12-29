import { hasReviewToken, privateJson, requireViewer } from "@/lib/auth";
import { MAX_FILE_BYTES, saveReviewFile } from "@/lib/review-store";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!hasReviewToken(request)) {
    const denied = await requireViewer(request);
    if (denied) return denied;
  }
  const { id } = await context.params;
  const contentType = request.headers.get("content-type")?.split(";")[0]?.trim() || "video/mp4";
  if (contentType !== "video/mp4" && contentType !== "video/quicktime") {
    return privateJson({ error: "Upload an mp4 or mov file" }, 415);
  }
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > MAX_FILE_BYTES) return privateJson({ error: "Video must be 80 MB or smaller" }, 413);
  const bytes = Buffer.from(await request.arrayBuffer());
  try {
    const saved = await saveReviewFile(id, contentType, bytes);
    if (!saved) return privateJson({ error: "Not found" }, 404);
    return privateJson({ ok: true, video_url: `/api/review/videos/${id}/file`, bytes: bytes.byteLength });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed";
    return privateJson({ error: message }, 400);
  }
}

import { privateJson, requireViewer } from "@/lib/auth";
import { getReviewVideo, updateReviewVideo } from "@/lib/review-store";
import { isReviewStatus } from "@/lib/review";
import { isProductionStage } from "@/lib/production";
import { clip, isUuidLike } from "@/lib/validate";

export const dynamic = "force-dynamic";

function validId(id: string) {
  return isUuidLike(id) || id.startsWith("review-");
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireViewer(request);
  if (denied) return denied;
  const { id } = await context.params;
  if (!validId(id)) return privateJson({ error: "Not found" }, 404);
  try {
    const video = await getReviewVideo(id, true);
    if (!video) return privateJson({ error: "Not found" }, 404);
    return privateJson({ video });
  } catch {
    return privateJson({ error: "Could not load this video" }, 500);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireViewer(request);
  if (denied) return denied;
  const { id } = await context.params;
  if (!validId(id)) return privateJson({ error: "Not found" }, 404);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return privateJson({ error: "Invalid JSON" }, 400);
  if ("status" in body && !isReviewStatus(body.status)) return privateJson({ error: "Invalid status" }, 400);
  if ("stage" in body && !isProductionStage(body.stage)) return privateJson({ error: "Invalid stage" }, 400);
  if (!("status" in body) && !("stage" in body) && !("status_note" in body)) {
    return privateJson({ error: "Nothing to update" }, 400);
  }
  const video = await updateReviewVideo(id, {
    status: isReviewStatus(body.status) ? body.status : undefined,
    stage: isProductionStage(body.stage) ? body.stage : undefined,
    status_note: "status_note" in body ? clip(body.status_note, 160) : undefined,
  });
  if (!video) return privateJson({ error: "Not found" }, 404);
  return privateJson({ video });
}

import { privateJson, requireAssistant } from "@/lib/auth";
import { getReviewVideo, updateReviewVideo } from "@/lib/review-store";
import { isReviewStatus } from "@/lib/review";
import { isProductionStage } from "@/lib/production";
import { clip, safeHttpUrl } from "@/lib/validate";

export const dynamic = "force-dynamic";

async function authorize(request: Request) {
  return requireAssistant(request);
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await authorize(request);
  if (denied) return denied;
  const { id } = await context.params;
  const video = await getReviewVideo(id, true);
  if (!video) return privateJson({ error: "Not found" }, 404);
  return privateJson({ video });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await authorize(request);
  if (denied) return denied;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return privateJson({ error: "Invalid JSON" }, 400);
  if ("stage" in body && !isProductionStage(body.stage)) return privateJson({ error: "Invalid stage" }, 400);
  const rawUrl = typeof body.video_url === "string" ? body.video_url.trim() : undefined;
  const video = await updateReviewVideo(id, {
    title: "title" in body ? clip(body.title, 200).trim() : undefined,
    status: isReviewStatus(body.status) ? body.status : undefined,
    video_url: rawUrl === undefined ? undefined : rawUrl.startsWith("/") ? rawUrl.slice(0, 500) : safeHttpUrl(rawUrl),
    timeline: "timeline" in body ? body.timeline : undefined,
    stage: isProductionStage(body.stage) ? body.stage : undefined,
    status_note: "status_note" in body ? clip(body.status_note, 160) : undefined,
  });
  if (!video) return privateJson({ error: "Not found" }, 404);
  return privateJson({ video });
}

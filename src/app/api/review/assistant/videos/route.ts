import { privateJson, requireAssistant } from "@/lib/auth";
import { createReviewVideo, listReviewVideos } from "@/lib/review-store";
import { isProductionStage } from "@/lib/production";
import { clip, safeHttpUrl } from "@/lib/validate";

export const dynamic = "force-dynamic";

async function authorize(request: Request) {
  return requireAssistant(request);
}

export async function GET(request: Request) {
  const denied = await authorize(request);
  if (denied) return denied;
  const videos = await listReviewVideos();
  return privateJson({ videos });
}

export async function POST(request: Request) {
  const denied = await authorize(request);
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return privateJson({ error: "Invalid JSON" }, 400);
  const title = clip(body.title, 200).trim();
  if (!title) return privateJson({ error: "Title is required" }, 400);
  if ("stage" in body && !isProductionStage(body.stage)) return privateJson({ error: "Invalid stage" }, 400);
  const rawUrl = typeof body.video_url === "string" ? body.video_url.trim() : "";
  const videoUrl = rawUrl.startsWith("/") ? rawUrl.slice(0, 500) : safeHttpUrl(rawUrl);
  try {
    const video = await createReviewVideo({
      title,
      video_url: videoUrl,
      timeline: body.timeline ?? body,
      stage: isProductionStage(body.stage) ? body.stage : undefined,
      status_note: "status_note" in body ? clip(body.status_note, 160) : undefined,
    });
    return privateJson({ video }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create video";
    return privateJson({ error: message }, 409);
  }
}

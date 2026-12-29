import { privateJson, requireViewer } from "@/lib/auth";
import { listReviewVideos } from "@/lib/review-store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await requireViewer(request);
  if (denied) return denied;
  try {
    const videos = await listReviewVideos();
    return privateJson({ videos });
  } catch {
    return privateJson({ error: "Could not load review videos" }, 500);
  }
}

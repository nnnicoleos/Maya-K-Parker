import { privateJson, requireViewer } from "@/lib/auth";
import { setReviewCommentResolved } from "@/lib/review-store";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireViewer(request);
  if (denied) return denied;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body.resolved !== "boolean") return privateJson({ error: "resolved is required" }, 400);
  const comment = await setReviewCommentResolved(id, body.resolved);
  if (!comment) return privateJson({ error: "Not found" }, 404);
  return privateJson({ comment });
}

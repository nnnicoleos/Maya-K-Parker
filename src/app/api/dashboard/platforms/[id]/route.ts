import { NextResponse } from "next/server";
import { isErrorResponse, limitWrites, readJsonBody } from "@/lib/request";
import { updatePlatform } from "@/lib/store";
import { asInt, clip, isUuidLike } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const limited = limitWrites();
  if (limited) return limited;
  const { id } = await context.params;
  if (!isUuidLike(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await readJsonBody(request);
  if (isErrorResponse(body)) return body;
  const platform = await updatePlatform(id, {
    handle: "handle" in body ? clip(body.handle, 80) : undefined,
    followers: "followers" in body ? asInt(body.followers) : undefined,
    likes: "likes" in body ? asInt(body.likes) : undefined,
    weekly_delta:
      "weekly_delta" in body
        ? Math.max(-1_000_000, Math.min(1_000_000, Math.trunc(Number(body.weekly_delta) || 0)))
        : undefined,
  });
  if (!platform) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ platform });
}

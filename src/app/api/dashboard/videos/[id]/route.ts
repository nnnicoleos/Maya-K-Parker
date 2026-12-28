import { NextResponse } from "next/server";
import { isErrorResponse, limitWrites, readJsonBody } from "@/lib/request";
import { deleteVideoLog, updateVideoLog } from "@/lib/store";
import { asInt, clip, isUuidLike, optionalDate, MAX } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const limited = limitWrites();
  if (limited) return limited;
  const { id } = await context.params;
  if (!isUuidLike(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await readJsonBody(request);
  if (isErrorResponse(body)) return body;
  const video = await updateVideoLog(id, {
    title: "title" in body ? clip(body.title, MAX.title).trim() : undefined,
    platform: body.platform === "ig" || body.platform === "tiktok" || body.platform === "shorts" ? body.platform : undefined,
    views: "views" in body ? asInt(body.views) : undefined,
    likes: "likes" in body ? asInt(body.likes) : undefined,
    saves: "saves" in body ? asInt(body.saves) : undefined,
    posted_on: "posted_on" in body ? optionalDate(body.posted_on) : undefined,
  });
  if (!video) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ video });
}

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
  const limited = limitWrites();
  if (limited) return limited;
  const { id } = await context.params;
  if (!isUuidLike(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const ok = await deleteVideoLog(id);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

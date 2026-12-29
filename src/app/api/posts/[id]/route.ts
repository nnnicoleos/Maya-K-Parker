import { NextResponse } from "next/server";
import { isErrorResponse, limitWrites, readJsonBody } from "@/lib/request";
import { deletePost, getPost, updatePost } from "@/lib/store";
import {
  clip,
  isStage,
  isUuidLike,
  MAX,
  optionalDate,
  safeCoverPath,
  safeHttpUrl,
} from "@/lib/validate";
import { isProductionStage } from "@/lib/production";

export const dynamic = "force-dynamic";

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isUuidLike(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const post = await getPost(id);
  if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ post });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const limited = limitWrites();
  if (limited) return limited;
  const { id } = await context.params;
  if (!isUuidLike(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await readJsonBody(request);
  if (isErrorResponse(body)) return body;

  const patch: Parameters<typeof updatePost>[1] = {};
  if ("title" in body) patch.title = clip(body.title, MAX.title).trim() || "Untitled idea";
  if ("stage" in body) {
    if (!isStage(body.stage)) return NextResponse.json({ error: "Invalid stage" }, { status: 400 });
    patch.stage = body.stage;
  }
  if ("production_stage" in body) {
    if (!isProductionStage(body.production_stage)) {
      return NextResponse.json({ error: "Invalid production stage" }, { status: 400 });
    }
    patch.production_stage = body.production_stage;
  }
  if ("status_note" in body) patch.status_note = clip(body.status_note, 160);
  if ("summary" in body) patch.summary = clip(body.summary, MAX.summary);
  if ("target_date" in body) patch.target_date = optionalDate(body.target_date);
  if ("format_summary" in body) patch.format_summary = clip(body.format_summary, MAX.format);
  if ("cover_image" in body) patch.cover_image = safeCoverPath(body.cover_image);
  if ("video_drive_url" in body) patch.video_drive_url = safeHttpUrl(body.video_drive_url);
  if ("cover_drive_url" in body) patch.cover_drive_url = safeHttpUrl(body.cover_drive_url);
  if ("caption" in body) patch.caption = clip(body.caption, MAX.caption);
  if ("shorts_title" in body) patch.shorts_title = clip(body.shorts_title, MAX.shorts);
  if ("script_hook" in body) patch.script_hook = clip(body.script_hook, MAX.script);
  if ("notes" in body) patch.notes = clip(body.notes, MAX.notes);

  const post = await updatePost(id, patch);
  if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ post });
}

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
  const limited = limitWrites();
  if (limited) return limited;
  const { id } = await context.params;
  if (!isUuidLike(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const ok = await deletePost(id);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

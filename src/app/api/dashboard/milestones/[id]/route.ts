import { NextResponse } from "next/server";
import { isErrorResponse, limitWrites, readJsonBody } from "@/lib/request";
import { deleteMilestone, updateMilestone } from "@/lib/store";
import { asInt, clip, isUuidLike, MAX } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const limited = limitWrites();
  if (limited) return limited;
  const { id } = await context.params;
  if (!isUuidLike(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await readJsonBody(request);
  if (isErrorResponse(body)) return body;
  const milestone = await updateMilestone(id, {
    follower_target: "follower_target" in body ? asInt(body.follower_target) : undefined,
    title: "title" in body ? clip(body.title, MAX.title).trim() : undefined,
    unlock_action: "unlock_action" in body ? clip(body.unlock_action, MAX.notes).trim() : undefined,
    done: "done" in body ? Boolean(body.done) : undefined,
  });
  if (!milestone) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ milestone });
}

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
  const limited = limitWrites();
  if (limited) return limited;
  const { id } = await context.params;
  if (!isUuidLike(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const ok = await deleteMilestone(id);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

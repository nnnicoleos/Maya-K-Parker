import { NextResponse } from "next/server";
import { isErrorResponse, limitWrites, readJsonBody } from "@/lib/request";
import { updateTrialHook } from "@/lib/store";
import { asInt, clip, isTrialStatus, isUuidLike, MAX } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const limited = limitWrites();
  if (limited) return limited;
  const { id } = await context.params;
  if (!isUuidLike(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await readJsonBody(request);
  if (isErrorResponse(body)) return body;

  const patch: Parameters<typeof updateTrialHook>[1] = {};
  if ("hook_text" in body) patch.hook_text = clip(body.hook_text, MAX.hook);
  if ("view_count" in body) patch.view_count = asInt(body.view_count);
  if ("status" in body) {
    if (!isTrialStatus(body.status)) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    patch.status = body.status;
  }
  if ("is_winner" in body) patch.is_winner = Boolean(body.is_winner);

  const trial = await updateTrialHook(id, patch);
  if (!trial) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ trial });
}

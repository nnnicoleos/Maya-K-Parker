import { NextResponse } from "next/server";
import { storeErrorResponse } from "@/lib/api-error";
import { isErrorResponse, limitWrites, readJsonBody } from "@/lib/request";
import { createMilestone } from "@/lib/store";
import { asInt, clip, MAX } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const limited = limitWrites();
  if (limited) return limited;
  const body = await readJsonBody(request);
  if (isErrorResponse(body)) return body;
  const title = clip(body.title, MAX.title).trim();
  const unlock_action = clip(body.unlock_action, MAX.summary).trim();
  if (!title || !unlock_action) {
    return NextResponse.json({ error: "Title and unlock action are required" }, { status: 400 });
  }
  try {
    const milestone = await createMilestone({
      follower_target: asInt(body.follower_target, 1000),
      title,
      unlock_action,
    });
    return NextResponse.json({ milestone }, { status: 201 });
  } catch (error) {
    const response = storeErrorResponse(error);
    if (response) return response;
    throw error;
  }
}

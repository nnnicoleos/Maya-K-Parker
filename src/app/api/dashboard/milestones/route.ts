import { NextResponse } from "next/server";
import { createMilestone } from "@/lib/store";
import { asInt, clip, MAX } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  const title = clip(body.title, MAX.title).trim();
  const unlock_action = clip(body.unlock_action, MAX.summary).trim();
  if (!title || !unlock_action) {
    return NextResponse.json({ error: "Title and unlock action are required" }, { status: 400 });
  }
  const milestone = await createMilestone({
    follower_target: asInt(body.follower_target, 1000),
    title,
    unlock_action,
  });
  return NextResponse.json({ milestone }, { status: 201 });
}

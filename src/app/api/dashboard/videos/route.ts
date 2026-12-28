import { NextResponse } from "next/server";
import { createVideoLog } from "@/lib/store";
import { asInt, clip, optionalDate, MAX } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  const title = clip(body.title, MAX.title).trim();
  if (!title) return NextResponse.json({ error: "Title is required" }, { status: 400 });
  const platform = body.platform === "ig" || body.platform === "shorts" ? body.platform : "tiktok";
  const video = await createVideoLog({
    title,
    platform,
    views: asInt(body.views),
    likes: asInt(body.likes),
    saves: asInt(body.saves),
    posted_on: optionalDate(body.posted_on),
  });
  return NextResponse.json({ video }, { status: 201 });
}

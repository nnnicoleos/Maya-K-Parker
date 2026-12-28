import { NextResponse } from "next/server";
import { createPostFromDay } from "@/lib/store";
import { clip } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  const dayId = clip(body.day, 8).trim().toLowerCase();
  const post = await createPostFromDay(dayId);
  if (!post) return NextResponse.json({ error: "Unknown day" }, { status: 400 });
  return NextResponse.json({ post }, { status: 201 });
}

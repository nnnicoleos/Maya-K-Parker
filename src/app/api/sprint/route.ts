import { NextResponse } from "next/server";
import { getSprint, updateSprint } from "@/lib/store";
import { clip, MAX } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function GET() {
  const sprint = await getSprint();
  return NextResponse.json({ sprint });
}

export async function PATCH(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  const sprint = await updateSprint({
    theme: "theme" in body ? clip(body.theme, MAX.title) : undefined,
    goal: "goal" in body ? clip(body.goal, MAX.notes) : undefined,
  });
  return NextResponse.json({ sprint });
}

import { NextResponse } from "next/server";
import { isErrorResponse, limitWrites, readJsonBody } from "@/lib/request";
import { getSprint, updateSprint } from "@/lib/store";
import { clip, MAX } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function GET() {
  const sprint = await getSprint();
  return NextResponse.json({ sprint });
}

export async function PATCH(request: Request) {
  const limited = limitWrites();
  if (limited) return limited;
  const body = await readJsonBody(request);
  if (isErrorResponse(body)) return body;
  const sprint = await updateSprint({
    theme: "theme" in body ? clip(body.theme, MAX.title) : undefined,
    goal: "goal" in body ? clip(body.goal, MAX.notes) : undefined,
  });
  return NextResponse.json({ sprint });
}

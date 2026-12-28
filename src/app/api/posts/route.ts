import { NextResponse } from "next/server";
import { storeErrorResponse } from "@/lib/api-error";
import { isErrorResponse, limitWrites, readJsonBody } from "@/lib/request";
import { createPost, listPosts } from "@/lib/store";
import { clip, isStage, MAX } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function GET() {
  const posts = await listPosts();
  return NextResponse.json({ posts });
}

export async function POST(request: Request) {
  const limited = limitWrites();
  if (limited) return limited;
  const body = await readJsonBody(request);
  if (isErrorResponse(body)) return body;
  const title = clip(body.title, MAX.title).trim() || "Untitled idea";
  const stage = isStage(body.stage) ? body.stage : "idea";
  try {
    const post = await createPost({
      title,
      stage,
      summary: clip(body.summary, MAX.summary),
      notes: clip(body.notes, MAX.notes),
      script_hook: clip(body.script_hook, MAX.script),
      format_summary: clip(body.format_summary, MAX.format),
    });
    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    const response = storeErrorResponse(error);
    if (response) return response;
    throw error;
  }
}

import { NextResponse } from "next/server";
import { storeErrorResponse } from "@/lib/api-error";
import { isErrorResponse, limitWrites, readJsonBody } from "@/lib/request";
import { createPostFromDay } from "@/lib/store";
import { clip } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const limited = limitWrites();
  if (limited) return limited;
  const body = await readJsonBody(request);
  if (isErrorResponse(body)) return body;
  const dayId = clip(body.day, 8).trim().toLowerCase();
  try {
    const post = await createPostFromDay(dayId);
    if (!post) return NextResponse.json({ error: "Unknown day" }, { status: 400 });
    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    const response = storeErrorResponse(error);
    if (response) return response;
    throw error;
  }
}

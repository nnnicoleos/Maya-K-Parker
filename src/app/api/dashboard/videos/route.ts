import { NextResponse } from "next/server";
import { storeErrorResponse } from "@/lib/api-error";
import { isErrorResponse, limitWrites, readJsonBody } from "@/lib/request";
import { createVideoLog } from "@/lib/store";
import { asInt, clip, optionalDate, MAX } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const limited = limitWrites();
  if (limited) return limited;
  const body = await readJsonBody(request);
  if (isErrorResponse(body)) return body;
  const title = clip(body.title, MAX.title).trim();
  if (!title) return NextResponse.json({ error: "Title is required" }, { status: 400 });
  const platform = body.platform === "ig" || body.platform === "shorts" ? body.platform : "tiktok";
  try {
    const video = await createVideoLog({
      title,
      platform,
      views: asInt(body.views),
      likes: asInt(body.likes),
      saves: asInt(body.saves),
      posted_on: optionalDate(body.posted_on),
    });
    return NextResponse.json({ video }, { status: 201 });
  } catch (error) {
    const response = storeErrorResponse(error);
    if (response) return response;
    throw error;
  }
}

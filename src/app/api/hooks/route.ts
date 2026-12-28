import { NextResponse } from "next/server";
import { storeErrorResponse } from "@/lib/api-error";
import { isErrorResponse, limitWrites, readJsonBody } from "@/lib/request";
import { createHook, listHooks } from "@/lib/store";
import { asInt, clip, MAX, safeHttpUrl } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function GET() {
  const hooks = await listHooks();
  return NextResponse.json({ hooks });
}

export async function POST(request: Request) {
  const limited = limitWrites();
  if (limited) return limited;
  const body = await readJsonBody(request);
  if (isErrorResponse(body)) return body;
  const exact_hook = clip(body.exact_hook, MAX.hook).trim();
  if (!exact_hook) return NextResponse.json({ error: "Hook text is required" }, { status: 400 });
  const category = clip(body.category, 8).trim().toUpperCase() || "A";
  try {
    const hook = await createHook({
      code: clip(body.code, MAX.code).trim() || "NEW",
      category,
      category_label: clip(body.category_label, MAX.category) || "Custom",
      title: clip(body.title, MAX.title).trim() || exact_hook.slice(0, 80),
      exact_hook,
      creator: clip(body.creator, MAX.creator),
      source_title: clip(body.source_title, MAX.sourceTitle),
      source_url: safeHttpUrl(body.source_url),
      views: body.views == null || body.views === "" ? null : asInt(body.views),
      outlier: clip(body.outlier, MAX.outlier),
      formula: clip(body.formula, MAX.formula),
      beats: clip(body.beats, MAX.beats),
      best_format: clip(body.best_format, MAX.format),
      viral_lever: clip(body.viral_lever, MAX.format),
      notes: clip(body.notes, MAX.notes),
      platform: clip(body.platform, 40),
    });
    return NextResponse.json({ hook }, { status: 201 });
  } catch (error) {
    const response = storeErrorResponse(error);
    if (response) return response;
    throw error;
  }
}

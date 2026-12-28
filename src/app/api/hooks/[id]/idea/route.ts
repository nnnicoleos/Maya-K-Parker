import { NextResponse } from "next/server";
import { storeErrorResponse } from "@/lib/api-error";
import { limitWrites } from "@/lib/request";
import { createPost, getHook } from "@/lib/store";
import { isUuidLike } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function POST(_: Request, context: { params: Promise<{ id: string }> }) {
  const limited = limitWrites();
  if (limited) return limited;
  const { id } = await context.params;
  if (!isUuidLike(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const hook = await getHook(id);
  if (!hook) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const notes = [
    `Turned from Outliers ${hook.code}.`,
    hook.formula ? `Formula: ${hook.formula}` : "",
    hook.source_url ? `Source: ${hook.source_url}` : "",
    hook.creator ? `Creator: ${hook.creator}` : "",
    hook.outlier ? `Outlier: ${hook.outlier}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const post = await createPost({
      title: hook.title || hook.exact_hook.slice(0, 80),
      stage: "idea",
      summary: hook.formula ? `Hook ${hook.code} · ${hook.outlier || "verified"}` : `Hook ${hook.code}`,
      notes,
      script_hook: hook.formula || hook.exact_hook,
      format_summary: hook.best_format,
    });
    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    const response = storeErrorResponse(error);
    if (response) return response;
    throw error;
  }
}

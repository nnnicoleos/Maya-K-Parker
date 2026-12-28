import { NextResponse } from "next/server";
import { StoreLimitError } from "@/lib/store";

export function storeErrorResponse(error: unknown): NextResponse | null {
  if (error instanceof StoreLimitError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  return null;
}

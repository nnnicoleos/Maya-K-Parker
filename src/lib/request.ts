import { NextResponse } from "next/server";

const MAX_BODY_BYTES = 64_000;
const WRITE_WINDOW_MS = 60_000;
const MAX_WRITES_PER_WINDOW = 180;

const writeTimes: number[] = [];

export async function readJsonBody(request: Request): Promise<Record<string, unknown> | NextResponse> {
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Request is too large" }, { status: 413 });
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Request is too large" }, { status: 413 });
  }
  try {
    const body = JSON.parse(text) as unknown;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }
    return body as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
}

export function limitWrites(): NextResponse | null {
  const now = Date.now();
  while (writeTimes.length > 0 && now - writeTimes[0] > WRITE_WINDOW_MS) writeTimes.shift();
  if (writeTimes.length >= MAX_WRITES_PER_WINDOW) {
    return NextResponse.json({ error: "Too many changes. Try again in a minute." }, { status: 429 });
  }
  writeTimes.push(now);
  return null;
}

export function isErrorResponse(value: Record<string, unknown> | NextResponse): value is NextResponse {
  return value instanceof NextResponse;
}

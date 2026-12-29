import { timingSafeEqual } from "node:crypto";
import { requireViewer } from "./viewer";

export { requireViewer };

function bearer(request: Request): string {
  const header = request.headers.get("authorization") ?? "";
  return header.startsWith("Bearer ") ? header.slice(7).trim() : "";
}

function sameSecret(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function reviewApiToken(): string {
  const configured = process.env.REVIEW_API_TOKEN?.trim() ?? "";
  if (configured) return configured;
  const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
  return published ? "" : "local-review";
}

export function hasReviewToken(request: Request): boolean {
  const expected = reviewApiToken();
  const given = bearer(request);
  if (!expected || !given) return false;
  return sameSecret(given, expected);
}

export async function requireViewerOrReviewToken(request: Request): Promise<Response | null> {
  if (hasReviewToken(request)) return null;
  return requireViewer(request);
}

export function privateJson(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}

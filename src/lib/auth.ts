import { requireViewer } from "./viewer";

export { requireViewer };

export async function requireAssistant(request: Request): Promise<Response | null> {
  return requireViewer(request);
}

export function privateJson(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}

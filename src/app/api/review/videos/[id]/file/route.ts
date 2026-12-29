import { requireViewerOrReviewToken } from "@/lib/auth";
import { getReviewFile } from "@/lib/review-store";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await requireViewerOrReviewToken(request);
  if (denied) return denied;
  const { id } = await context.params;
  const file = await getReviewFile(id);
  if (!file) return Response.json({ error: "Not found" }, { status: 404 });

  const size = file.bytes.byteLength;
  const range = request.headers.get("range");
  const headers = new Headers({
    "content-type": file.contentType,
    "accept-ranges": "bytes",
    "cache-control": "private, no-store",
  });

  if (range) {
    const match = /bytes=(\d+)-(\d*)/.exec(range);
    if (!match) return new Response(null, { status: 416, headers });
    const start = Number(match[1]);
    const end = match[2] ? Number(match[2]) : size - 1;
    if (start >= size || end >= size || start > end) return new Response(null, { status: 416, headers });
    const slice = file.bytes.subarray(start, end + 1);
    headers.set("content-range", `bytes ${start}-${end}/${size}`);
    headers.set("content-length", String(slice.byteLength));
    return new Response(new Uint8Array(slice), { status: 206, headers });
  }

  headers.set("content-length", String(size));
  return new Response(new Uint8Array(file.bytes), { status: 200, headers });
}

import { NextResponse, type NextRequest } from "next/server";
import { requireViewer } from "@/lib/viewer";

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (!path.startsWith("/api/")) return NextResponse.next();
  if (path.startsWith("/api/review/assistant")) return NextResponse.next();

  const denied = await requireViewer(request);
  if (denied) return denied;
  const response = NextResponse.next();
  response.headers.set("cache-control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/api/:path*"],
};

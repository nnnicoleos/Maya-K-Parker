import { NextResponse } from "next/server";
import { getDashboard } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const dashboard = await getDashboard();
  return NextResponse.json(dashboard);
}

import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    application: "DETBN-UAM",
    timestamp: new Date().toISOString(),
  });
}

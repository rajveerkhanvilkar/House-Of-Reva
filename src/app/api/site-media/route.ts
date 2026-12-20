import { NextResponse } from "next/server";
import { getSiteMediaState } from "@/lib/site-media";

export const dynamic = "force-dynamic";

export async function GET() {
  const state = await getSiteMediaState();
  return NextResponse.json({ slots: state.slots });
}

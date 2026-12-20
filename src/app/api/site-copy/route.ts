import { NextResponse } from "next/server";
import { getSiteCopyState } from "@/lib/site-copy";

export const dynamic = "force-dynamic";

export async function GET() {
  const state = await getSiteCopyState();
  return NextResponse.json({ values: state.values });
}

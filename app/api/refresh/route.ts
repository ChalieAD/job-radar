import { NextResponse } from "next/server";
import { runPipeline } from "@/lib/pipeline";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

// "Search now" button. The site is behind Vercel Authentication, so only the owner reaches this.
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== new URL(req.url).host) {
    return NextResponse.json({ error: "bad origin" }, { status: 403 });
  }
  try {
    return NextResponse.json(await runPipeline(360));
  } catch (e) {
    return NextResponse.json({ error: String((e as Error).message) }, { status: 500 });
  }
}

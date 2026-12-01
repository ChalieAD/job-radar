import { NextResponse } from "next/server";
import { safeEqual } from "@/lib/auth";
import { runPipeline } from "@/lib/pipeline";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

// Called once a day by Vercel Cron, which sends "Authorization: Bearer $CRON_SECRET".
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization") ?? "";
  if (!secret || !safeEqual(auth, `Bearer ${secret}`)) {
    return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  }
  try {
    return NextResponse.json(await runPipeline());
  } catch (e) {
    return NextResponse.json({ error: String((e as Error).message) }, { status: 500 });
  }
}

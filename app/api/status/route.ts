import { NextResponse } from "next/server";
import { setStatus } from "@/lib/server";

const ALLOWED = new Set(["new", "saved", "applied", "interview", "offer", "rejected", "hidden"]);

export async function POST(req: Request) {
  // Same-origin check: blocks other sites from changing statuses (CSRF).
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(req.url).host) {
    return NextResponse.json({ error: "bad origin" }, { status: 403 });
  }
  const { id, status } = await req.json().catch(() => ({}));
  if (typeof id !== "string" || !/^[a-f0-9]{16}$/.test(id) || !ALLOWED.has(status)) {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  await setStatus(id, status);
  return NextResponse.json({ ok: true });
}

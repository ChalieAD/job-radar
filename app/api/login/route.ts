import { NextResponse } from "next/server";
import { COOKIE, safeEqual, sessionValue } from "@/lib/auth";

const attempts = new Map<string, { n: number; at: number }>();

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const now = Date.now();
  const a = attempts.get(ip);
  if (a && now - a.at < 15 * 60_000 && a.n >= 10) {
    return NextResponse.redirect(new URL("/login?e=wait", req.url), 303);
  }
  const form = await req.formData();
  const password = String(form.get("password") ?? "");
  const expected = process.env.JR_SITE_PASSWORD ?? "";
  if (!expected || !safeEqual(password, expected)) {
    attempts.set(ip, { n: (a && now - a.at < 15 * 60_000 ? a.n : 0) + 1, at: now });
    return NextResponse.redirect(new URL("/login?e=1", req.url), 303);
  }
  attempts.delete(ip);
  const res = NextResponse.redirect(new URL("/", req.url), 303);
  res.cookies.set(COOKIE, await sessionValue(), {
    httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}

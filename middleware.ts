import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, safeEqual, sessionValue } from "@/lib/auth";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/login" || pathname === "/api/login" || pathname === "/api/cron") return NextResponse.next(); // cron checks its own secret
  const cookie = req.cookies.get(COOKIE)?.value ?? "";
  if (process.env.JR_SITE_PASSWORD && safeEqual(cookie, await sessionValue())) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  return NextResponse.redirect(new URL("/login", req.url));
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt).*)"] };

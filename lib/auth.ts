// Works in both the Edge middleware and Node route handlers (Web Crypto).
export const COOKIE = "wg_session";

export async function sessionValue(): Promise<string> {
  const password = process.env.JR_SITE_PASSWORD ?? "";
  const secret = process.env.JR_SITE_TOKEN ?? "";
  const data = new TextEncoder().encode(`${password}:${secret}:wegettinthisjob`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

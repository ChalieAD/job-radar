import "server-only";

export type Job = {
  id: string; title: string; company: string | null; location: string | null; mode: string | null;
  salary_min: number | null; salary_max: number | null; url: string | null; source: string | null;
  date_posted: string | null; lane: string | null; score: number | null; fit: string | null;
  why: string | null; risk: string | null; pitch: string | null; sales_heavy: boolean; matched: string[]; gaps: string[];
  status: string; first_seen: string;
};

function env(name: string) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env ${name}`);
  return v;
}

async function rpc<T>(fn: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${env("SUPABASE_URL")}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: env("SUPABASE_PUBLISHABLE_KEY"), "Content-Type": "application/json" },
    body: JSON.stringify({ p_token: env("JR_SITE_TOKEN"), ...body }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`${fn} failed: ${res.status}`);
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

export const listJobs = () => rpc<Job[]>("jr_list", {});
export const setStatus = (id: string, status: string) => rpc<null>("jr_set_status", { p_id: id, p_status: status });

export type LastRun = { started_at: string; finished_at: string | null; result: Record<string, unknown> | null };
export const lastRun = async () => (await rpc<LastRun[]>("jr_last_run", {}))?.[0] ?? null;

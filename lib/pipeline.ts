import "server-only";
import { createHash } from "node:crypto";
import { COMMUTABLE, GAPS, HAVE, HOME, LEARNING, SALARY_FLOOR, SEARCHES, TRUSTED_PUBLISHERS } from "./profile";

// Daily pipeline: official APIs only (Adzuna, Reed, JSearch / Google for Jobs).
// Every source is optional: one without a key is skipped, one that fails never stops the run.

type Raw = {
  title: string; company: string; location: string; description: string; url: string | null;
  salary_min: number | null; salary_max: number | null; date_posted: string; source: string; lane?: string;
  reedId?: number;
};
type Job = Raw & { id: string; mode: string };

const UA = { "User-Agent": "wegettinthisjob/1.0 (personal job search)" };

const clean = (t?: string | null) =>
  (t ?? "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&#39;|&rsquo;/g, "'")
    .replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();

const norm = (s?: string | null) => (s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
const jobId = (company: string, title: string, location: string) =>
  createHash("sha1").update([norm(company), norm(title), norm(location.split(",")[0])].join("|")).digest("hex").slice(0, 16);

const has = (pats: RegExp[], text: string) => pats.some((p) => p.test(text));

function detectMode(text: string, location: string) {
  const t = `${text} ${location}`.toLowerCase();
  if (/\bhybrid\b|\bdays? (a|per) week in (the )?office\b|\d days? in (the )?office/.test(t)) return "hybrid";
  if (/\bfully remote\b|\bremote[- ]first\b|\bwork from home\b|\bremote\b/.test(t)) return "remote";
  return location ? "onsite" : "unknown";
}

const SALES_TITLE = /\b(sales|business development|bdr|sdr|account executive|account manager|telesales|lead generation)\b/;
const SALES_TERMS = [/\bcold call/, /\bquotas?\b/, /\bote\b/, /\bcommission\b/, /\bclos(e|ing) deals\b/, /\bnew business\b/,
  /\bpipeline generation\b/, /\boutbound\b/, /\bsales targets?\b/];
const SENIOR = /\b(senior|sr\.?|lead|principal|head of|director|staff|vp)\b/;
const LANE_TITLE = /\b(ai|automation|automate|workflow|no-?code|low-?code|enablement|gtm|revops|llm|genai|e-?commerce|marketing|content|growth|digital|brand|social|fashion|partnerships|business development|operations|ops|insights?)\b/;
const AI_MENTION = /\b(ai|artificial intelligence|claude|chatgpt|openai|llms?|generative|gen ?ai|automation)\b/;
const HOT_TOOLS = /\b(claude|n8n|llms?|ai agents?|zapier|make\.com|openai|chatgpt|prompt)\b/;

// Split an ad into "required" text and "nice to have" text, so a wish-list item never counts against you.
function splitRequired(text: string) {
  const m = text.search(/\b(nice[- ]to[- ]haves?|desirable|bonus points|a plus|advantageous|preferred but not|not essential|would be great)\b/);
  return m === -1 ? { req: text, nice: "" } : { req: text.slice(0, m), nice: text.slice(m) };
}

const CODING = /\b(python|sql|javascript|typescript|java|c#|c\+\+|golang|rust|react|node\.?js|django|flask|pytorch|tensorflow|kubernetes|terraform|scala)\b/g;
const CODER_TITLE = /\b(engineer|developer|data scientist|programmer|architect|devops|ml|machine learning)\b/;

// What to lead with in the application, picked from Chalie's real projects.
function pitchFor(matched: string[], title: string) {
  const m = new Set(matched);
  if (/\b(automation|no-?code|workflow|enablement|adoption|implementation|operations|ops)\b/.test(title))
    return "Lead with how you design AI workflows and get them running: DYK (10 agents) and Candle Intel (5 agents) as proof.";
  if (m.has("Short-form video") || /\b(content|creative|video|social)\b/.test(title))
    return "Lead with DYK: an AI pipeline that turns one idea into a finished video for about 50p.";
  if (m.has("E-commerce") || m.has("Fashion / retail") || /\b(e-?commerce|fashion|retail)\b/.test(title))
    return "Lead with your Vinted/Depop resale business and ResellRadar's live trend data.";
  if (m.has("Market research") || m.has("Market & competitor insight") || /\b(insight|research|analyst)\b/.test(title))
    return "Lead with Candle Intel: daily AI competitor reports with pricing and positioning advice.";
  if (/\b(marketing|growth|brand|seo)\b/.test(title))
    return "Lead with your marketing degree plus the AI tools you've built to automate marketing work.";
  return "Lead with DYK and Candle Intel: real AI automation you built and shipped.";
}

export function scoreJob(job: Job) {
  const title = job.title.toLowerCase();
  const text = `${job.title} ${job.description}`.toLowerCase();
  const { req } = splitRequired(text);
  const notes: string[] = [];
  let dealbreaker = false;

  const matched = Object.keys(HAVE).filter((k) => has(HAVE[k], text));
  const learning = Object.keys(LEARNING).filter((k) => has(LEARNING[k], text));
  // Gaps only count if they're in the required part of the ad.
  const gaps = [...Object.keys(GAPS).filter((k) => has(GAPS[k], req)), ...learning.filter((k) => has(LEARNING[k], req))];

  let score = 28 + Math.min(matched.length * 3, 24);
  if (LANE_TITLE.test(title)) score += 10; else score -= 20;
  if (AI_MENTION.test(text)) score += 5;
  if (HOT_TOOLS.test(text)) score += 8;
  if (job.mode === "remote") score += 8;
  else if (job.mode === "hybrid") score += 4;
  if (/\b(graduate|junior|entry[- ]level|associate|trainee|apprentice|executive|coordinator|specialist)\b/.test(title)) score += 8;

  // Dealbreakers: these jobs are hidden completely.
  const codingRequired = new Set([...req.matchAll(CODING)].map((x) => x[1])).size;
  if (CODER_TITLE.test(title) && !/\b(prompt|automation|no-?code|gtm)\b/.test(title)) dealbreaker = true;
  if (codingRequired >= 2) dealbreaker = true;
  if (SENIOR.test(title)) dealbreaker = true;
  // Gig "AI trainer" work and pay-to-train "no experience needed" schemes aren't real jobs for you.
  if (/\b(data trainer|ai trainer|ai training|data contributor|annotat\w*|freelance|lecturer|instructor|tutor)\b/.test(title)) dealbreaker = true;
  if (/no experience (needed|required)/.test(title)) dealbreaker = true;
  if (/\b(alignerr|mindrift|outlier|dataannotation|remotasks|appen|telus)\b/.test((job.company ?? "").toLowerCase())) dealbreaker = true;
  const years = [...req.matchAll(/(\d{1,2})\+?\s*(?:years|yrs)/g)].map((m) => Number(m[1])).filter((n) => n < 20);
  if (years.length && Math.max(...years) >= 4) dealbreaker = true;
  if (/\b(computer science|cs) degree\b|degree in computer science/.test(req)) dealbreaker = true;
  if (job.salary_max && job.salary_max < SALARY_FLOOR) dealbreaker = true;

  // Softer signals: small penalties plus a short heads-up.
  if (codingRequired === 1) { score -= 8; notes.push("Mentions one coding language: say you build with it through Claude Code."); }
  if (years.length && Math.max(...years) === 3) { score -= 8; notes.push("Asks for 3 years' experience: count your projects and resale business."); }
  const salesHits = SALES_TERMS.filter((p) => p.test(text)).length;
  const salesHeavy = SALES_TITLE.test(title) || salesHits >= 3;
  if (salesHeavy) { score -= 10; notes.push("Sales-heavy: targets, outreach or commission."); }
  if (/\bmanager\b/.test(title)) { score -= 12; notes.push("Manager title: check whether it needs people management."); }
  if (/\b(administrator|assistant)\b/.test(title)) score -= 8;
  if (job.description.length < 400) notes.push("Only a snippet of the ad was available.");

  score = Math.max(0, Math.min(100, score));
  const fit = score >= 80 ? "Strong fit" : score >= 68 ? "Good fit" : "Worth a look";
  let why = matched.length ? `You already do ${matched.slice(0, 4).join(", ")}.` : "Fits your lanes.";
  if (job.mode === "remote" || job.mode === "hybrid") why += ` ${job.mode[0].toUpperCase()}${job.mode.slice(1)}.`;
  return {
    ...job, score, fit, why, pitch: pitchFor(matched, title), risk: notes[0] ?? "",
    sales_heavy: salesHeavy, matched, gaps, dealbreaker,
  };
}

async function getJSON(url: string, init: RequestInit = {}) {
  const res = await fetch(url, { ...init, headers: { ...UA, ...(init.headers ?? {}) }, signal: AbortSignal.timeout(45000), cache: "no-store" });
  if (!res.ok) throw new Error(`${res.status} ${url.split("?")[0]}`);
  return res.json();
}

async function adzuna(query: string, remote: boolean): Promise<Raw[]> {
  const id = process.env.ADZUNA_APP_ID, key = process.env.ADZUNA_APP_KEY;
  if (!id || !key) return [];
  const p = new URLSearchParams({ app_id: id, app_key: key, results_per_page: "50", max_days_old: "7",
    what: remote ? `${query} remote` : query, "content-type": "application/json" });
  if (!remote) { p.set("where", HOME); p.set("distance", "30"); }
  const d = await getJSON(`https://api.adzuna.com/v1/api/jobs/gb/search/1?${p}`);
  return (d.results ?? []).map((j: any) => ({
    title: clean(j.title), company: j.company?.display_name ?? "", location: j.location?.display_name ?? "",
    description: clean(j.description), url: j.redirect_url ?? null, salary_min: j.salary_min ?? null, salary_max: j.salary_max ?? null,
    date_posted: (j.created ?? "").slice(0, 10), source: "Adzuna",
  }));
}

const reedAuth = () => "Basic " + Buffer.from(`${process.env.REED_API_KEY}:`).toString("base64");

async function reed(query: string, remote: boolean): Promise<Raw[]> {
  if (!process.env.REED_API_KEY) return [];
  const p = new URLSearchParams({ keywords: remote ? `${query} remote` : query, resultsToTake: "100" });
  if (!remote) { p.set("locationName", HOME); p.set("distanceFromLocation", "20"); }
  const d = await getJSON(`https://www.reed.co.uk/api/1.0/search?${p}`, { headers: { Authorization: reedAuth() } });
  return (d.results ?? []).map((j: any) => {
    const [dd, mm, yy] = String(j.date ?? "").split("/");
    return {
      title: clean(j.jobTitle), company: j.employerName ?? "", location: j.locationName ?? "",
      description: clean(j.jobDescription), url: j.jobUrl ?? null, salary_min: j.minimumSalary ?? null,
      salary_max: j.maximumSalary ?? null, date_posted: yy ? `${yy}-${mm}-${dd}` : "", source: "Reed", reedId: j.jobId,
    };
  });
}

async function reedDetails(job: Job) {
  const d = await getJSON(`https://www.reed.co.uk/api/1.0/jobs/${job.reedId}`, { headers: { Authorization: reedAuth() } });
  return { ...job, description: clean(d.jobDescription) || job.description, url: d.externalUrl || d.jobUrl || job.url };
}

async function jsearch(query: string, remote: boolean): Promise<Raw[]> {
  const key = process.env.RAPIDAPI_KEY;
  if (!key) return [];
  const p = new URLSearchParams({
    query: remote ? `${query} jobs remote in United Kingdom` : `${query} jobs in ${HOME}, UK`,
    page: "1", num_pages: "1", country: "gb", date_posted: "week",
  });
  if (remote) p.set("work_from_home", "true");
  const d = await getJSON(`https://jsearch.p.rapidapi.com/search-v2?${p}`, {
    headers: { "X-RapidAPI-Key": key, "X-RapidAPI-Host": "jsearch.p.rapidapi.com" },
  });
  return (d.data?.jobs ?? []).flatMap((j: any) => {
    // UK only.
    if (j.job_country && String(j.job_country).toUpperCase() !== "GB") return [];
    // Prefer a direct company application link, else a trusted job site. Drop anything else.
    const options: { publisher?: string; apply_link?: string; is_direct?: boolean }[] = [
      { publisher: j.job_publisher, apply_link: j.job_apply_link, is_direct: j.job_apply_is_direct },
      ...(j.apply_options ?? []),
    ];
    const pick = options.find((o) => o.apply_link && o.is_direct)
      ?? options.find((o) => o.apply_link && TRUSTED_PUBLISHERS.test(o.publisher ?? ""));
    if (!pick) return [];
    const yearly = !j.job_salary_period || String(j.job_salary_period).toUpperCase() === "YEAR";
    return [{
      title: clean(j.job_title), company: j.employer_name ?? "",
      location: [j.job_city, "UK"].filter(Boolean).join(", "),
      description: (j.job_is_remote ? "Remote. " : "") + clean(j.job_description), url: pick.apply_link ?? null,
      salary_min: yearly ? j.job_min_salary ?? null : null, salary_max: yearly ? j.job_max_salary ?? null : null,
      date_posted: (j.job_posted_at_datetime_utc ?? "").slice(0, 10),
      source: pick.is_direct ? `Direct · ${j.employer_name ?? "company site"}` : String(pick.publisher),
    }];
  });
}

async function settle(tasks: Promise<Raw[]>[], warnings: string[]) {
  const results = await Promise.allSettled(tasks);
  return results.flatMap((r) => {
    if (r.status === "fulfilled") return r.value;
    warnings.push(String(r.reason?.message ?? r.reason));
    return [];
  });
}

async function ingestRpc<T>(fn: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${process.env.SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: process.env.SUPABASE_PUBLISHABLE_KEY!, "Content-Type": "application/json" },
    body: JSON.stringify({ p_token: process.env.JR_INGEST_TOKEN, ...body }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`${fn} failed: ${res.status}`);
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

// Runs the pipeline unless another run started in the last `minMinutes` (protects the free API quota).
export async function runPipeline(minMinutes = 60) {
  const runId = await ingestRpc<number | null>("jr_try_start", { p_min_minutes: minMinutes });
  if (!runId) return { skipped: true, reason: `A search already ran in the last ${minMinutes} minutes.` };
  try {
    const result = await doRun();
    await ingestRpc("jr_finish", { p_id: runId, p_result: result });
    return result;
  } catch (e) {
    await ingestRpc("jr_finish", { p_id: runId, p_result: { error: String((e as Error).message) } }).catch(() => {});
    throw e;
  }
}

async function doRun() {
  const warnings: string[] = [];
  const raw: Raw[] = [];

  // Adzuna + Reed: every search, Manchester and remote. Batched to stay polite.
  for (const [lane, query] of SEARCHES) {
    const batch = await settle([adzuna(query, false), adzuna(query, true), reed(query, false), reed(query, true)], warnings);
    raw.push(...batch.map((j) => ({ ...j, lane })));
  }

  // JSearch free plan = 200 requests/month: rotate 3 searches x 2 locations = 6 a day.
  const perDay = Math.floor(Number(process.env.JSEARCH_DAILY ?? 6) / 2);
  const dayNum = Math.floor(Date.now() / 86400000);
  for (let i = 0; i < perDay; i++) {
    const [lane, query] = SEARCHES[(dayNum * perDay + i) % SEARCHES.length];
    const batch = await settle([jsearch(query, false), jsearch(query, true)], warnings);
    raw.push(...batch.map((j) => ({ ...j, lane })));
  }

  // De-duplicate across sources, keeping the longest description.
  const byId = new Map<string, Job>();
  for (const r of raw) {
    if (!r.title) continue;
    const j: Job = { ...r, mode: detectMode(r.description, r.location), id: jobId(r.company, r.title, r.location) };
    // On-site or hybrid only counts if it's commutable from Manchester; everything else must be remote.
    if (j.mode !== "remote" && !COMMUTABLE.test(j.location.toLowerCase())) continue;
    const prev = byId.get(j.id);
    if (!prev || j.description.length > prev.description.length) byId.set(j.id, j);
  }

  // Re-score jobs already saved, so scoring improvements apply to them too.
  try {
    const existing = await fetch(`${process.env.SUPABASE_URL}/rest/v1/rpc/jr_list`, {
      method: "POST",
      headers: { apikey: process.env.SUPABASE_PUBLISHABLE_KEY!, "Content-Type": "application/json" },
      body: JSON.stringify({ p_token: process.env.JR_SITE_TOKEN }),
      cache: "no-store",
    }).then((r) => (r.ok ? r.json() : []));
    for (const e of existing as any[]) {
      if (byId.has(e.id) || !e.title) continue;
      byId.set(e.id, {
        id: e.id, title: e.title, company: e.company ?? "", location: e.location ?? "", description: e.description ?? "",
        url: e.url, salary_min: e.salary_min, salary_max: e.salary_max, date_posted: e.date_posted ?? "", source: e.source ?? "",
        lane: e.lane ?? undefined, mode: e.mode ?? "unknown",
      });
    }
  } catch (e) {
    warnings.push(`rescore: ${(e as Error).message}`);
  }

  let scored = [...byId.values()].map(scoreJob);
  // Full Reed descriptions for promising jobs, then re-score.
  const promising = scored.filter((j) => j.reedId && j.score >= 50).sort((a, b) => b.score - a.score).slice(0, 30);
  const detailed = await Promise.allSettled(promising.map((j) => reedDetails(j)));
  const upgraded = new Map(detailed.flatMap((d) => (d.status === "fulfilled" ? [[d.value.id, scoreJob(d.value)] as const] : [])));
  scored = scored.map((j) => upgraded.get(j.id) ?? j);

  const trustedSource = (s: string) => /^(Direct|Adzuna|Reed)\b/.test(s) || TRUSTED_PUBLISHERS.test(s.replace(/^Google Jobs · /, ""));
  const keep = scored
    .filter((j) => !j.dealbreaker && j.score >= 60)
    .filter((j) => (j.mode === "remote" || COMMUTABLE.test(j.location.toLowerCase())) && trustedSource(j.source))
    .sort((a, b) => b.score - a.score)
    .map(({ reedId, dealbreaker, ...j }) => ({ ...j, salary_min: j.salary_min || null, salary_max: j.salary_max || null }));

  let saved = 0;
  for (let i = 0; i < keep.length; i += 200) {
    const res = await fetch(`${process.env.SUPABASE_URL}/rest/v1/rpc/jr_ingest`, {
      method: "POST",
      headers: { apikey: process.env.SUPABASE_PUBLISHABLE_KEY!, "Content-Type": "application/json" },
      body: JSON.stringify({ p_token: process.env.JR_INGEST_TOKEN, p_jobs: keep.slice(i, i + 200) }),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`save failed: ${res.status}`);
    saved += Number(await res.text()) || 0;
  }
  // Anything no longer passing the filters drops off the list (your saved/applied jobs are untouched).
  await ingestRpc("jr_filter", { p_keep_ids: keep.map((j) => j.id) });

  const sources = {
    adzuna: Boolean(process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY),
    reed: Boolean(process.env.REED_API_KEY),
    jsearch: Boolean(process.env.RAPIDAPI_KEY),
  };
  return { fetched: raw.length, unique: byId.size, kept: keep.length, saved, sources, warnings: warnings.slice(0, 10) };
}

"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { Job } from "@/lib/server";

const STAGES = [
  { id: "saved", label: "To apply" },
  { id: "applied", label: "Applied" },
  { id: "interview", label: "Interview" },
  { id: "offer", label: "Offer" },
];

function pay(j: Job) {
  const k = (n: number) => `£${Math.round(n / 1000)}k`;
  if (j.salary_min && j.salary_max && j.salary_min !== j.salary_max) return `${k(j.salary_min)}–${k(j.salary_max)}`;
  if (j.salary_max || j.salary_min) return k((j.salary_max || j.salary_min) as number);
  return "Salary not listed";
}

function where(j: Job) {
  const m = j.mode === "remote" ? "Remote" : j.mode === "hybrid" ? "Hybrid" : null;
  return [j.location, m].filter(Boolean).join(" · ") || "Location not listed";
}

function ago(iso: string | null) {
  if (!iso) return "never";
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
}

export default function Board({ initialJobs, today, error, lastRunAt }: { initialJobs: Job[]; today: string; error: boolean; lastRunAt: string | null }) {
  const router = useRouter();
  const [jobs, setJobs] = useState(initialJobs);
  const [searching, setSearching] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function searchNow() {
    setSearching(true);
    setNote(null);
    try {
      const res = await fetch("/api/refresh", { method: "POST" });
      const data = await res.json();
      if (data.skipped) setNote("Already searched in the last 6 hours, to protect your free quota.");
      else if (data.error) setNote("Search failed. Try again later.");
      else setNote(`Found ${data.kept} matching jobs.`);
      router.refresh();
    } catch {
      setNote("Search failed. Try again later.");
    } finally {
      setSearching(false);
    }
  }
  const [filter, setFilter] = useState<"all" | "remote" | "hybrid">("all");
  const [hideSales, setHideSales] = useState(false);
  const [limit, setLimit] = useState(20);

  async function move(id: string, status: string) {
    const prev = jobs;
    setJobs((js) => js.map((j) => (j.id === id ? { ...j, status } : j)));
    const res = await fetch("/api/status", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }),
    });
    if (!res.ok) setJobs(prev);
  }

  const dayAgo = Date.now() - 24 * 3600 * 1000;
  const open = jobs.filter((j) => j.status === "new");
  const fresh = open.filter((j) => new Date(j.first_seen).getTime() > dayAgo);
  const strong = fresh.filter((j) => (j.score ?? 0) >= 80 && !j.sales_heavy).length;

  const shown = useMemo(
    () => open
      .filter((j) => filter === "all" || j.mode === filter)
      .filter((j) => !(hideSales && j.sales_heavy)),
    [open, filter, hideSales],
  );

  const gaps = useMemo(() => {
    const pool = jobs.filter((j) => (j.score ?? 0) >= 50 && !j.sales_heavy);
    const counts = new Map<string, number>();
    pool.forEach((j) => j.gaps.forEach((g) => counts.set(g, (counts.get(g) ?? 0) + 1)));
    return { total: pool.length, list: [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10) };
  }, [jobs]);

  return (
    <div className="wrap">
      <header style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 16, paddingTop: 36 }}>
        <a href="/" style={{ fontWeight: 600, fontSize: 15, letterSpacing: "0.02em" }}>wegettinthisjob</a>
        <nav style={{ display: "flex", gap: 32, fontSize: 14, flexWrap: "wrap" }}>
          <a href="#matches">Matches</a>
          <a href="#tracker" className="muted">Tracker</a>
          <a href="#skills" className="muted">Skills to learn</a>
        </nav>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span className="muted" style={{ fontSize: 13 }}>{searching ? "Searching…" : `Last search ${ago(lastRunAt)}`}</span>
          <button className="pill" onClick={searchNow} disabled={searching}>{searching ? "Searching…" : "Search now"}</button>
        </div>
      </header>

      <section style={{ padding: "120px 0 72px" }}>
        <p className="eyebrow" style={{ marginBottom: 20 }}>{today}</p>
        <h1 className="serif hero" style={{ margin: 0, fontSize: 76, lineHeight: 1.02, letterSpacing: "-0.01em" }}>
          {error ? "Can't reach the job list." : fresh.length === 0 ? "No new matches yet." : `${fresh.length} new ${fresh.length === 1 ? "match" : "matches"}.`}
          <br />
          <span style={{ color: "#9a9a9a" }}>
            {error ? "Try again in a minute." : strong > 0 ? `${strong} strong ${strong === 1 ? "fit" : "fits"} today.` : `${open.length} open in total.`}
          </span>
        </h1>
        <p className="muted" style={{ margin: "28px 0 0", fontSize: 15 }}>AI · marketing · e-commerce · fashion · BD · Manchester or UK remote · £25k+</p>
        {note && <p style={{ margin: "12px 0 0", fontSize: 14 }}>{note}</p>}
      </section>

      <section id="matches">
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 16, paddingBottom: 20, borderBottom: "1px solid #111" }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {(["all", "remote", "hybrid"] as const).map((f) => (
              <button key={f} className={`pill ${filter === f ? "on" : ""}`} onClick={() => setFilter(f)} aria-pressed={filter === f}>
                {f === "all" ? "All" : f === "remote" ? "Remote" : "Hybrid"}
              </button>
            ))}
          </div>
          <button onClick={() => setHideSales(!hideSales)} aria-pressed={hideSales}
            style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 44, background: "none", border: "none", fontSize: 14, color: "#111" }}>
            <span style={{ width: 36, height: 20, borderRadius: 999, position: "relative", display: "inline-block", background: hideSales ? "#111" : "#d4d4d4", transition: "background .2s" }}>
              <span style={{ position: "absolute", top: 2, left: hideSales ? 18 : 2, width: 16, height: 16, borderRadius: "50%", background: "#fff", transition: "left .2s" }} />
            </span>
            Hide sales-heavy roles
          </button>
        </div>

        {shown.slice(0, limit).map((j) => {
          const level = (j.score ?? 0) >= 80 ? 3 : (j.score ?? 0) >= 68 ? 2 : 1;
          const color = level === 3 ? "var(--accent)" : level === 2 ? "#111" : "#6b6b6b";
          return (
            <article key={j.id} className="job">
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: "50%", display: "inline-block", background: level === 3 ? "var(--accent)" : level === 2 ? "#111" : "#c4c4c4" }} />
                  <span style={{ fontSize: 13, color, fontWeight: 500 }}>{j.fit} · {j.score}</span>
                </div>
                <h2 style={{ margin: "0 0 6px", fontSize: 22, fontWeight: 500, letterSpacing: "-0.01em" }}>{j.title}</h2>
                <p className="muted" style={{ margin: "0 0 20px", fontSize: 15 }}>{j.company || "Company not listed"} · {where(j)} · {pay(j)}</p>
                <p style={{ margin: "0 0 6px", fontSize: 14, lineHeight: 1.55 }}><span className="muted">Why you —</span> {j.why}</p>
                {j.pitch && <p style={{ margin: "0 0 6px", fontSize: 14, lineHeight: 1.55 }}><span className="muted">Lead with —</span> {j.pitch}</p>}
                {j.risk && <p className="muted" style={{ margin: 0, fontSize: 13, lineHeight: 1.55 }}>Heads-up: {j.risk}</p>}
              </div>
              <div className="job-actions">
                <span className="muted" style={{ fontSize: 13 }}>{j.source}{j.date_posted ? ` · ${new Date(j.date_posted).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : ""}</span>
                <div className="btns">
                  <button className="pill" onClick={() => move(j.id, "hidden")}>Not for me</button>
                  <button className="pill" onClick={() => move(j.id, "saved")}>Save</button>
                  {j.url && <a className="pill dark" href={j.url} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center" }}>Open job</a>}
                </div>
              </div>
            </article>
          );
        })}
        {shown.length === 0 && !error && <p className="muted" style={{ padding: "48px 0", margin: 0, fontSize: 15 }}>Nothing here with these filters.</p>}
        {shown.length > limit && (
          <div style={{ padding: "32px 0" }}><button className="pill" onClick={() => setLimit(limit + 20)}>Show more ({shown.length - limit} left)</button></div>
        )}
      </section>

      <section id="tracker" style={{ paddingTop: 120 }}>
        <h3 className="serif" style={{ margin: "0 0 28px", fontSize: 40 }}>Tracker</h3>
        <div className="cols4" style={{ borderTop: "1px solid #111", paddingTop: 24 }}>
          {STAGES.map((s, i) => {
            const items = jobs.filter((j) => j.status === s.id);
            const next = STAGES[i + 1];
            return (
              <div key={s.id}>
                <p className="eyebrow" style={{ marginBottom: 16 }}>{s.label} · {items.length}</p>
                {items.length === 0 && <p style={{ margin: 0, fontSize: 15, color: "var(--faint)" }}>—</p>}
                {items.map((j) => (
                  <div key={j.id} style={{ marginBottom: 16, fontSize: 15 }}>
                    <a href={j.url ?? "#"} target="_blank" rel="noopener noreferrer">{j.company || j.title}</a>
                    <div className="muted" style={{ fontSize: 13, marginTop: 2 }}>{j.title}</div>
                    <div style={{ display: "flex", gap: 12, marginTop: 6, fontSize: 13 }}>
                      {next && <button onClick={() => move(j.id, next.id)} style={{ background: "none", border: "none", padding: 0, minHeight: 28, fontSize: 13, color: "var(--accent)" }}>→ {next.label}</button>}
                      <button onClick={() => move(j.id, "rejected")} style={{ background: "none", border: "none", padding: 0, minHeight: 28, fontSize: 13, color: "var(--muted)" }}>Close</button>
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </section>

      <section id="skills" style={{ padding: "120px 0 140px" }}>
        <h3 className="serif" style={{ margin: "0 0 10px", fontSize: 40 }}>Skills to learn</h3>
        <p className="muted" style={{ margin: "0 0 28px", fontSize: 15 }}>
          Asked for in your matches but missing from your CV. They're never added to a tailored CV until you actually have them.
        </p>
        <div style={{ borderTop: "1px solid #111" }}>
          {gaps.list.length === 0 && <p className="muted" style={{ padding: "18px 0", margin: 0, fontSize: 15 }}>Nothing yet. This fills up as jobs come in.</p>}
          {gaps.list.map(([skill, n]) => (
            <div key={skill} style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, padding: "18px 0", borderBottom: "1px solid var(--line)", fontSize: 15 }}>
              <span>{skill}</span>
              <span className="muted">in {n} of {gaps.total} good matches</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

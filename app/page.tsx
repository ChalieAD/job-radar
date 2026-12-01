import { lastRun, listJobs, type Job, type LastRun } from "@/lib/server";
import Board from "./board";

export const dynamic = "force-dynamic";

export default async function Home() {
  let jobs: Job[] = [];
  let run: LastRun | null = null;
  let error = false;
  try {
    [jobs, run] = await Promise.all([listJobs(), lastRun()]);
  } catch {
    error = true;
  }
  const now = new Date();
  const today = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/London" });
  return <Board initialJobs={jobs} today={today} error={error} lastRunAt={run?.started_at ?? null} />;
}

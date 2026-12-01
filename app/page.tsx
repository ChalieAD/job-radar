import { listJobs, type Job } from "@/lib/server";
import Board from "./board";

export const dynamic = "force-dynamic";

export default async function Home() {
  let jobs: Job[] = [];
  let error = false;
  try {
    jobs = await listJobs();
  } catch {
    error = true;
  }
  const now = new Date();
  const today = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/London" });
  return <Board initialJobs={jobs} today={today} error={error} />;
}

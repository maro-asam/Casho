/**
 * The daily backup for the hourly cron, called by Vercel Cron (vercel.json),
 * which sends `Authorization: Bearer <CRON_SECRET>` by itself. When cron-job.org
 * hasn't run the hourly job for a while, this tells the admins (Telegram +
 * email) and runs it now (lib/cron/heartbeat.ts → runWatchdog). Once a day only:
 * Vercel's Hobby plan refuses to deploy a cron that runs more often.
 */
import { NextResponse, type NextRequest } from "next/server";
import { isCronRequest, runWatchdog } from "@/lib/cron/heartbeat";

export async function GET(req: NextRequest) {
  if (!isCronRequest(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await runWatchdog());
}

/**
 * The hourly job (lib/cron/registry.ts → "renew-subscriptions"): settles Kashier
 * top-ups whose callback never came, renews due subscriptions from the store
 * balance and closes unpaid ones, warns stores whose balance won't cover the
 * next renewal, re-syncs sales commissions, alerts reps, releases stock held by
 * unpaid orders, renews domains Casho registered, applies analytics retention
 * and runs the Lead Management sweeps. Called every hour by cron-job.org with
 * `Authorization: Bearer <CRON_SECRET>`.
 *
 * Each run leaves a heartbeat (lib/cron/heartbeat.ts). If cron-job.org stops,
 * the daily /api/cron/watchdog (vercel.json) alerts the admins and runs it.
 */
import { cronRouteHandler } from "@/lib/cron/heartbeat";

const handler = cronRouteHandler("renew-subscriptions");

export const GET = handler;
export const POST = handler;

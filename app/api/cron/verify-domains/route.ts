/**
 * Re-checks custom domains: activates PENDING ones whose DNS is now right and
 * flags ACTIVE ones that broke (lib/cron/registry.ts). Trigger from an external
 * scheduler (e.g. cron-job.org, every 10–30 min) with
 * `Authorization: Bearer <CRON_SECRET>`. Each run leaves a heartbeat (lib/cron).
 */
import { cronRouteHandler } from "@/lib/cron/heartbeat";

const handler = cronRouteHandler("verify-domains");

export const GET = handler;
export const POST = handler;

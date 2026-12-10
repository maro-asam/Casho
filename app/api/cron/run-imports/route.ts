/**
 * Advances store imports (Shopify, WooCommerce) while nobody has the import page open.
 * Trigger from an external scheduler (e.g. cron-job.org, every minute) with
 * `Authorization: Bearer <CRON_SECRET>`. Each run leaves a heartbeat (lib/cron).
 */
import { cronRouteHandler } from "@/lib/cron/heartbeat";

export const maxDuration = 60;

const handler = cronRouteHandler("run-imports");

export const GET = handler;
export const POST = handler;

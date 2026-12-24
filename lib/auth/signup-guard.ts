/**
 * Signup flood protection: a bot that opens hundreds of accounts also creates
 * hundreds of stores and sends hundreds of verification emails (Brevo quota,
 * sender reputation). Two layers, no new table:
 *   1. A honeypot field people never see (`SIGNUP_HONEYPOT`): filled = a bot.
 *   2. Per IP: SIGNUP_PER_HOUR accounts an hour, SIGNUP_PER_DAY a day, counted
 *      on the `SIGNUP_CREATED` rows of SecurityLog (indexed on event + time).
 */

import { prisma } from "@/lib/prisma";

export { SIGNUP_HONEYPOT, isHoneypotFilled } from "./signup-honeypot";
export const SIGNUP_PER_HOUR = 3;
export const SIGNUP_PER_DAY = 10;
const HOUR = 60 * 60 * 1000;

/** Pure: whether one more signup from this IP goes over a limit. */
export function signupLimitReached(lastHour: number, lastDay: number) {
  return lastHour >= SIGNUP_PER_HOUR || lastDay >= SIGNUP_PER_DAY;
}

/** No IP (local runs) → never blocked. A failed count lets the signup through: the flow must not break. */
export async function signupAllowedFrom(ipAddress: string | null): Promise<boolean> {
  if (!ipAddress) return true;
  try {
    const now = Date.now();
    const where = (ms: number) => ({ event: "SIGNUP_CREATED", ipAddress, createdAt: { gte: new Date(now - ms) } });
    const [lastHour, lastDay] = await Promise.all([prisma.securityLog.count({ where: where(HOUR) }), prisma.securityLog.count({ where: where(24 * HOUR) })]);
    return !signupLimitReached(lastHour, lastDay);
  } catch (error) {
    console.error("[signup-guard] count failed", error);
    return true;
  }
}

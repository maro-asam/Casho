"use server";

import { requireUserId } from "@/actions/auth/require-user-id.actions";
import { getDashboardContext } from "@/lib/store/store-guard";
import { countNavBadges } from "@/lib/dashboard/nav-badges";
import type { NavBadges } from "@/app/(merchant)/_components/main/dashboard-nav";

/** Refetched by the dashboard shell on navigation and every minute. The store always comes from the session. */
export async function GetNavBadgesAction(): Promise<NavBadges> {
  await requireUserId();
  const ctx = await getDashboardContext();
  return ctx ? countNavBadges(ctx.storeId) : {};
}

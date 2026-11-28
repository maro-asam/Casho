"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { DashboardAccess } from "@/lib/store/dashboard-sections";

/** The signed-in user's role in the dashboard's store (owner, manager, staff). */
const AccessContext = createContext<DashboardAccess | null>(null);

export function DashboardAccessProvider({ access, children }: { access: DashboardAccess; children: ReactNode }) {
  return <AccessContext.Provider value={access}>{children}</AccessContext.Provider>;
}

/** Null outside the dashboard shell (treated as the owner's full view). */
export function useDashboardAccess() {
  return useContext(AccessContext);
}

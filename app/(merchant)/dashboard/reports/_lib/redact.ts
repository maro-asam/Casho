import type { ReportsData } from "./types";

/**
 * The reports without cost prices or profit, for a team member who may see
 * sales but not `finance.profit`. The numbers are taken out on the server, so
 * they never reach the browser (the trend chart is a client component).
 */
export function withoutCosts(data: ReportsData): ReportsData {
  const zero = { current: 0, previous: 0 };
  return {
    ...data,
    kpis: { ...data.kpis, grossProfit: zero },
    pnl: { ...data.pnl, cogs: 0, grossProfit: zero, margin: zero, costCoverage: 0, productsMissingCost: 0 },
    series: data.series.map((p) => ({ ...p, profit: 0, prevProfit: 0 })),
    products: data.products.map((p) => ({ ...p, profit: null, margin: null })),
    categories: data.categories.map((c) => ({ ...c, profit: null })),
    inventory: {
      ...data.inventory,
      valueCost: 0,
      productsMissingCost: 0,
      deadStockValue: data.inventory.deadStockRetail,
    },
    runningOut: data.runningOut.map((r) => ({ ...r, valueCost: null })),
    deadStock: data.deadStock.map((r) => ({ ...r, valueCost: null })),
    insights: data.insights.filter((i) => !i.costs),
  };
}

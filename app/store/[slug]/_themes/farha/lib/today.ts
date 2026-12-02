"use client";

import { useSyncExternalStore } from "react";

export type Day = { year: number; month: number; day: number };

const noop = () => () => {};
const localKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};
const parse = (key: string): Day => {
  const [year, month, day] = key.split("-").map(Number);
  return { year, month, day };
};

/** The shopper's own calendar day. The server's day (`serverDay`, "Y-M-D")
 *  renders first and hydrates as is; the device's day takes over right after,
 *  so a page cached across midnight or another time zone still counts right. */
export function useToday(serverDay: string): Day {
  return parse(useSyncExternalStore(noop, localKey, () => serverDay));
}

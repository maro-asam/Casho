"use client";

import { useMemo } from "react";

import { parseRide, rideParam, type Ride } from "@/lib/products/fitment";
import { useLocalList } from "../../shared/local-list";
import { ridesKey } from "../lib/events";

const KEEP = 4;

/** The shopper's saved models, kept in this browser. `ride` is the one in use. */
export function useRide(storeSlug: string) {
  const { list, pushFront, remove } = useLocalList(ridesKey(storeSlug), KEEP);
  const rides = useMemo(() => list.map((raw) => ({ raw, ride: parseRide(raw) })).filter((r): r is { raw: string; ride: Ride } => !!r.ride), [list]);
  return { ride: rides[0]?.ride ?? null, rides, save: (r: Ride) => pushFront(rideParam(r)), forget: remove };
}

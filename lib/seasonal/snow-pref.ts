"use client";

import { useCallback, useSyncExternalStore } from "react";

// Per browser: a merchant who turns the dashboard snow off keeps it off here.
const KEY = "casho-dashboard-snow-off";
const EVENT = "casho:dashboard-snow";

function read(): boolean {
  try {
    return window.localStorage.getItem(KEY) !== "1";
  } catch {
    return true;
  }
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(EVENT, onChange);
  };
}

/** Whether this browser wants the dashboard snow, and a setter. */
export function useDashboardSnow(): [boolean, (on: boolean) => void] {
  const on = useSyncExternalStore(subscribe, read, () => true);
  const set = useCallback((next: boolean) => {
    try {
      if (next) window.localStorage.removeItem(KEY);
      else window.localStorage.setItem(KEY, "1");
    } catch {
      // Storage blocked: the switch still works until the page reloads.
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return [on, set];
}

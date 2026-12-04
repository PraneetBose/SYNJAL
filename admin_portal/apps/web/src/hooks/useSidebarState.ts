"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

export const SIDEBAR_MIN = 200;
export const SIDEBAR_MAX = 400;
export const SIDEBAR_DEFAULT = 240;
export const SIDEBAR_ICON_WIDTH = 72;

export interface SidebarState {
  width: number;
  /** Icon-only mode. */
  collapsed: boolean;
  /** Fully hidden (desktop). */
  hidden: boolean;
}

const KEY = "synjal.sidebar";
const DEFAULTS: SidebarState = { width: SIDEBAR_DEFAULT, collapsed: false, hidden: false };
const listeners = new Set<() => void>();

const clamp = (n: number) => Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, Math.round(n)));

function read(): string {
  try {
    return window.localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function parse(raw: string): SidebarState {
  if (!raw) return DEFAULTS;
  try {
    const v = JSON.parse(raw) as Partial<SidebarState>;
    return {
      width: typeof v.width === "number" ? clamp(v.width) : DEFAULTS.width,
      collapsed: v.collapsed === true,
      hidden: v.hidden === true,
    };
  } catch {
    return DEFAULTS;
  }
}

/** Sidebar layout state, persisted in localStorage. Server render uses defaults, so there is no hydration mismatch. */
export function useSidebarState() {
  const raw = useSyncExternalStore(subscribe, read, () => "");
  const state = useMemo(() => parse(raw), [raw]);

  const update = useCallback((patch: Partial<SidebarState>) => {
    const next = { ...parse(read()), ...patch };
    if (patch.width !== undefined) next.width = clamp(patch.width);
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Storage unavailable (private mode): state simply won't persist.
    }
    listeners.forEach((l) => l());
  }, []);

  return { state, update };
}

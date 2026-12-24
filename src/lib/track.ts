"use client";

import type { BrowserEventType } from "./events";
import type { PlatformId } from "./platforms";
import { newRequestId } from "./use-browser";

const KEY = "tapsay.session";
let memorySession: string | null = null;

/** Anonymous per-tab session id. Not a person: just groups one visit's events. */
export function sessionId(): string {
  if (memorySession) return memorySession;
  try {
    const existing = window.sessionStorage.getItem(KEY);
    if (existing) return (memorySession = existing);
    const id = newRequestId();
    window.sessionStorage.setItem(KEY, id);
    return (memorySession = id);
  } catch {
    return (memorySession = newRequestId());
  }
}

/** Fire-and-forget. Never awaits, never throws, never blocks navigation. */
export function track(
  type: BrowserEventType,
  where: { tagToken: string } | { slug: string },
  platform?: PlatformId,
) {
  try {
    const body = JSON.stringify({ type, ...where, platform, sessionId: sessionId() });
    if (navigator.sendBeacon?.("/api/events", body)) return;
    void fetch("/api/events", { method: "POST", body, keepalive: true }).catch(() => {});
  } catch {
    // Analytics is best-effort.
  }
}

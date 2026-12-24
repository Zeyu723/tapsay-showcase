"use client";

import { useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

/**
 * Read a browser-only value (origin, feature support) without a hydration
 * mismatch: the server and first client render use `serverValue`.
 */
export function useBrowserValue<T>(get: () => T, serverValue: T): T {
  return useSyncExternalStore(noopSubscribe, get, () => serverValue);
}

const getOrigin = () => window.location.origin;
const getCanShare = () => typeof navigator.share === "function";

/**
 * crypto.randomUUID only exists on HTTPS/localhost. Phones testing over the LAN
 * use plain http, so fall back to getRandomValues (available everywhere).
 */
export function newRequestId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export const useOrigin = () => useBrowserValue(getOrigin, "");
export const useCanSystemShare = () => useBrowserValue(getCanShare, false);

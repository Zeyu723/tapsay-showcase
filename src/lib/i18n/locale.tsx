"use client";

import { createContext, useCallback, useContext, useSyncExternalStore } from "react";
import type { Locale, Localized } from "../merchants/types";
import { messages, type Messages } from "./messages";

const STORAGE_KEY = "tapsay.locale";
const listeners = new Set<() => void>();
/** Fallback when localStorage is blocked, so the toggle still works this visit. */
let memoryLocale: Locale | null = null;

function readStoredLocale(): Locale | null {
  if (memoryLocale) return memoryLocale;
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    return v === "zh" || v === "en" ? v : null;
  } catch {
    return null;
  }
}

/** Manual choice wins; otherwise follow the phone's language. */
function getClientLocale(): Locale {
  const stored = readStoredLocale();
  if (stored) return stored;
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
  return langs.some((l) => l?.toLowerCase().startsWith("zh")) ? "zh" : "en";
}

// Pages are prerendered, so the server cannot know the phone's language.
// It renders English, and the client switches after hydration if needed.
const getServerLocale = (): Locale => "en";

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

type LocaleContextValue = {
  locale: Locale;
  t: Messages;
  setLocale: (l: Locale) => void;
  pick: (text: Localized) => string;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const locale = useSyncExternalStore(subscribe, getClientLocale, getServerLocale);

  const setLocale = useCallback((l: Locale) => {
    memoryLocale = l;
    try {
      window.localStorage.setItem(STORAGE_KEY, l);
    } catch {
      // Private mode etc. The choice just won't be remembered.
    }
    document.documentElement.lang = l === "zh" ? "zh-CN" : "en-AU";
    listeners.forEach((cb) => cb());
  }, []);

  const pick = useCallback((text: Localized) => text[locale], [locale]);

  return (
    <LocaleContext.Provider value={{ locale, t: messages[locale], setLocale, pick }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used inside <LocaleProvider>");
  return ctx;
}

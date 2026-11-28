"use client";

import { useEffect } from "react";
import { LOCALE_STORAGE_KEY, Locale, useLocaleStore } from "@/store/useLocaleStore";

export function LocaleSync() {
  const setLocale = useLocaleStore((state) => state.setLocale);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LOCALE_STORAGE_KEY) as Locale | null;
      if (saved === "fr" || saved === "en" || saved === "ja") {
        setLocale(saved);
      }
    } catch {
      // Ignorer
    }
  }, [setLocale]);

  return null;
}
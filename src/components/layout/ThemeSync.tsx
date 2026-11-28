"use client";

import { useEffect, useLayoutEffect } from "react";
import {
  THEME_STORAGE_KEY,
  readStoredThemeOverride,
  useThemeStore,
} from "@/store/useThemeStore";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function ThemeSync() {
  const syncFromEnvironment = useThemeStore((s) => s.syncFromEnvironment);
  const handleSystemChange = useThemeStore((s) => s.handleSystemChange);
  const handleStorageChange = useThemeStore((s) => s.handleStorageChange);

  useIsomorphicLayoutEffect(() => {
    syncFromEnvironment();
  }, [syncFromEnvironment]);

  useEffect(() => {
    const mediaQuery =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-color-scheme: dark)")
        : null;

    const onMediaChange = (event: MediaQueryListEvent) => {
      handleSystemChange(event.matches);
    };

    if (mediaQuery) {
      if (typeof mediaQuery.addEventListener === "function") {
        mediaQuery.addEventListener("change", onMediaChange);
      } else if (typeof mediaQuery.addListener === "function") {
        mediaQuery.addListener(onMediaChange);
      }
    }

    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY) {
        handleStorageChange(event.newValue);
      } else if (event.key === null) {
        handleStorageChange(readStoredThemeOverride());
      }
    };

    window.addEventListener("storage", onStorage);

    return () => {
      window.removeEventListener("storage", onStorage);
      if (mediaQuery) {
        if (typeof mediaQuery.removeEventListener === "function") {
          mediaQuery.removeEventListener("change", onMediaChange);
        } else if (typeof mediaQuery.removeListener === "function") {
          mediaQuery.removeListener(onMediaChange);
        }
      }
    };
  }, [handleSystemChange, handleStorageChange]);

  return null;
}

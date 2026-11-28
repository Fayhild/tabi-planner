import { create } from "zustand";

export type ThemeOverride = "light" | "dark" | null;
export type ThemePreference = "light" | "dark" | "system";

export const THEME_STORAGE_KEY = "tabi-color-scheme";

export function readStoredThemeOverride(): ThemeOverride {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === "light" || raw === "dark") {
      return raw;
    }
  } catch {
    // Ignore storage errors (e.g., blocked third-party/site storage)
  }
  return null;
}

export function writeStoredThemeOverride(override: ThemeOverride): void {
  if (typeof window === "undefined") return;
  try {
    if (override === null) {
      window.localStorage.removeItem(THEME_STORAGE_KEY);
    } else {
      window.localStorage.setItem(THEME_STORAGE_KEY, override);
    }
  } catch {
    // Ignore storage errors while still applying theme in memory & DOM
  }
}

export function getSystemPrefersDark(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function applyColorSchemeMeta(override: ThemeOverride): void {
  if (typeof document === "undefined") return;
  const content = override ?? "light dark";
  let meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (!meta && document.head) {
    meta = document.createElement("meta");
    meta.name = "color-scheme";
    document.head.appendChild(meta);
  }
  if (meta && meta.content !== content) {
    meta.content = content;
  }
}

export function resolveIsNightMode(
  override: ThemeOverride,
  systemIsDark: boolean
): boolean {
  return override !== null ? override === "dark" : systemIsDark;
}

export interface ThemeState {
  override: ThemeOverride;
  systemIsDark: boolean;
  isNightMode: boolean;
  isInitialized: boolean;

  syncFromEnvironment: () => void;
  toggleTheme: () => void;
  setTheme: (preference: ThemePreference) => void;
  handleSystemChange: (matches: boolean) => void;
  handleStorageChange: (rawValue: string | null) => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  override: null,
  systemIsDark: false,
  isNightMode: false,
  isInitialized: false,

  syncFromEnvironment: () => {
    const override = readStoredThemeOverride();
    const systemIsDark = getSystemPrefersDark();
    applyColorSchemeMeta(override);
    set({
      override,
      systemIsDark,
      isNightMode: resolveIsNightMode(override, systemIsDark),
      isInitialized: true,
    });
  },

  toggleTheme: () => {
    const systemIsDark = getSystemPrefersDark();
    const currentOverride = get().isInitialized
      ? get().override
      : readStoredThemeOverride();
    const currentlyNight = resolveIsNightMode(currentOverride, systemIsDark);
    const targetIsNight = !currentlyNight;

    // Store explicit override only when differing from current system preference;
    // never retroactively clear a stored override when system preference changes later.
    const nextOverride: ThemeOverride =
      targetIsNight === systemIsDark ? null : targetIsNight ? "dark" : "light";

    writeStoredThemeOverride(nextOverride);
    applyColorSchemeMeta(nextOverride);

    set({
      override: nextOverride,
      systemIsDark,
      isNightMode: targetIsNight,
      isInitialized: true,
    });
  },

  setTheme: (preference: ThemePreference) => {
    const systemIsDark = getSystemPrefersDark();
    const nextOverride: ThemeOverride =
      preference === "system" ? null : preference;

    writeStoredThemeOverride(nextOverride);
    applyColorSchemeMeta(nextOverride);

    set({
      override: nextOverride,
      systemIsDark,
      isNightMode: resolveIsNightMode(nextOverride, systemIsDark),
      isInitialized: true,
    });
  },

  handleSystemChange: (matches: boolean) => {
    const override = get().override;
    set({
      systemIsDark: matches,
      isNightMode: resolveIsNightMode(override, matches),
      isInitialized: true,
    });
  },

  handleStorageChange: (rawValue: string | null) => {
    const nextOverride: ThemeOverride =
      rawValue === "light" || rawValue === "dark" ? rawValue : null;
    const systemIsDark = getSystemPrefersDark();
    applyColorSchemeMeta(nextOverride);
    set({
      override: nextOverride,
      systemIsDark,
      isNightMode: resolveIsNightMode(nextOverride, systemIsDark),
      isInitialized: true,
    });
  },
}));

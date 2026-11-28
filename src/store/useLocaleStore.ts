import { create } from "zustand";

export type Locale = "fr" | "en" | "ja";

export const LOCALE_STORAGE_KEY = "tabi-locale";
export const SUPPORTED_LOCALES: { code: Locale; label: string; nativeLabel: string }[] = [
  { code: "fr", label: "FR", nativeLabel: "Français" },
  { code: "en", label: "EN", nativeLabel: "English" },
  { code: "ja", label: "JP", nativeLabel: "日本語" },
];

interface LocaleState {
  locale: Locale;
  setLocale: (locale: Locale) => void;
}

export const useLocaleStore = create<LocaleState>((set) => ({
  locale: "fr",
  setLocale: (locale) => {
    set({ locale });
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(LOCALE_STORAGE_KEY, locale);
        document.documentElement.lang = locale;
      } catch {
        // Ignorer si le stockage local est bloqué
      }
    }
  },
}));
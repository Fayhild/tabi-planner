"use client";

import React from "react";
import { Moon, Sun } from "lucide-react";
import { ExportImport } from "@/components/shared/ExportImport";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { useThemeStore } from "@/store/useThemeStore";
import { useTranslation } from "@/hooks/useTranslation";

export function ToriiGateIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M2.5 3.5C6.5 4.3 12 4.5 12 4.5s5.5-.2 9.5-1v1.8c-3.5.7-7.5.9-9.5.9s-6-.2-9.5-.9V3.5z" />
      <rect x="3.5" y="6.8" width="17" height="1.8" rx="0.5" />
      <rect x="4.8" y="9.8" width="14.4" height="1.4" rx="0.4" />
      <rect x="6.2" y="5.8" width="2" height="15.2" rx="0.5" />
      <rect x="15.8" y="5.8" width="2" height="15.2" rx="0.5" />
      <rect x="11.4" y="6.8" width="1.2" height="3" />
    </svg>
  );
}

export interface HeaderProps {
  onLogoClick?: () => void;
}

export function Header({ onLogoClick }: HeaderProps) {
  const isNightMode = useThemeStore((state) => state.isNightMode);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const { t } = useTranslation();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-[#FBF7F0]/95 backdrop-blur-md transition-colors duration-300 dark:border-slate-800/90 dark:bg-[#121721]/95">
      <div className="flex h-16 items-center justify-between px-4 sm:px-8 gap-2">
        <button
          type="button"
          onClick={onLogoClick}
          title={t("header.backHome")}
          aria-label={t("header.backHome")}
          className="group flex items-center gap-3 text-left rounded-xl p-1 -ml-1 transition-colors hover:bg-white/70 dark:hover:bg-slate-800/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43] cursor-pointer min-w-0"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#C53D43] to-[#9E2F34] text-white shadow-md shadow-red-900/10 dark:shadow-black/30 transition-transform duration-200 group-hover:scale-105">
            <ToriiGateIcon className="h-6 w-6" />
          </div>

          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg text-slate-900 dark:text-[#F3EFE6] tracking-tight leading-none group-hover:text-[#C53D43] dark:group-hover:text-[#F07A7F] transition-colors truncate">
                旅プランナー
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#C53D43] bg-red-50 border border-red-200/60 dark:text-[#F48A8F] dark:bg-[#C53D43]/15 dark:border-[#E05258]/35 px-1.5 py-0.5 rounded shrink-0">
                Tabi Planner
              </span>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
              {t("header.subtitle")}
            </span>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <LanguageSwitcher />

          <button
            type="button"
            role="switch"
            aria-checked={isNightMode}
            onClick={toggleTheme}
            title={
              isNightMode ? t("header.switchToDay") : t("header.switchToNight")
            }
            className="group inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 shadow-sm transition-colors hover:border-[#C53D43]/45 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C53D43] focus-visible:ring-offset-2 dark:border-slate-700 dark:bg-[#18202C] dark:text-[#F3EFE6]/90 dark:hover:border-[#F07A7F]/55 dark:hover:bg-[#1E2736] dark:hover:text-white dark:focus-visible:ring-offset-[#121721] cursor-pointer select-none"
          >
            <span className="inline-flex items-center gap-1.5 dark:hidden">
              <Moon className="h-3.5 w-3.5 text-[#C53D43] transition-transform duration-300 group-hover:-rotate-12" />
              <span className="hidden sm:inline font-mono text-[11px] tracking-wide">
                {t("header.nightBadge")}
              </span>
              <span className="sr-only sm:hidden">{t("header.switchToNight")}</span>
            </span>
            <span className="hidden items-center gap-1.5 dark:inline-flex">
              <Sun className="h-3.5 w-3.5 text-[#E8C468] transition-transform duration-300 group-hover:rotate-45" />
              <span className="hidden sm:inline font-mono text-[11px] tracking-wide">
                {t("header.dayBadge")}
              </span>
              <span className="sr-only sm:hidden">{t("header.switchToDay")}</span>
            </span>
          </button>

          <ExportImport />
        </div>
      </div>
    </header>
  );
}
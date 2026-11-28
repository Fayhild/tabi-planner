"use client";

import React from "react";
import { FolderTree, Map, CalendarRange } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation, TranslationKey } from "@/hooks/useTranslation";

export type NavTab = "tree" | "map" | "itinerary";

export const NAV_TAB_ORDER: NavTab[] = ["tree", "map", "itinerary"];

interface TabItem {
  id: NavTab;
  labelKey: TranslationKey;
  jpLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const TABS: TabItem[] = [
  {
    id: "tree",
    labelKey: "nav.tree",
    jpLabel: "階層",
    icon: FolderTree,
  },
  {
    id: "map",
    labelKey: "nav.map",
    jpLabel: "地図",
    icon: Map,
  },
  {
    id: "itinerary",
    labelKey: "nav.itinerary",
    jpLabel: "旅程",
    icon: CalendarRange,
  },
];

export interface NavigationProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  className?: string;
}

export function Navigation({
  activeTab,
  onTabChange,
  className,
}: NavigationProps) {
  const { t, locale } = useTranslation();

  return (
    <nav
      className={cn(
        "shrink-0 border-b border-slate-200/90 bg-white/70 backdrop-blur-xs px-4 sm:px-8 transition-colors duration-300 dark:border-slate-800/90 dark:bg-[#161C28]/85",
        className
      )}
      aria-label={t("nav.ariaLabel")}
    >
      <div role="tablist" className="flex space-x-1 sm:space-x-8">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "group relative flex items-center gap-2 py-3.5 px-3 text-sm font-medium transition-all select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43]",
                isActive
                  ? "text-[#C53D43] dark:text-[#F07A7F] font-semibold"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50/60 dark:text-slate-400 dark:hover:text-[#F3EFE6] dark:hover:bg-slate-800/50 rounded-t-lg"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 transition-transform group-hover:scale-110",
                  isActive
                    ? "text-[#C53D43] dark:text-[#F07A7F]"
                    : "text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300"
                )}
              />
              <span>{t(tab.labelKey)}</span>
              {locale !== "ja" && (
                <span
                  className={cn(
                    "text-[10px] font-mono px-1.5 py-0.2 rounded transition-colors hidden sm:inline-block",
                    isActive
                      ? "bg-red-50 text-[#C53D43] border border-red-200/50 dark:bg-[#C53D43]/15 dark:text-[#F48A8F] dark:border-[#E05258]/35"
                      : "bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-400"
                  )}
                >
                  {tab.jpLabel}
                </span>
              )}

              {isActive && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#C53D43] dark:bg-[#F07A7F] shadow-xs" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
"use client";

import React, { useState, useRef, useEffect } from "react";
import { Globe, Check, ChevronDown } from "lucide-react";
import { SUPPORTED_LOCALES, useLocaleStore } from "@/store/useLocaleStore";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ className }: { className?: string }) {
  const locale = useLocaleStore((state) => state.locale);
  const setLocale = useLocaleStore((state) => state.setLocale);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentLocale =
    SUPPORTED_LOCALES.find((item) => item.code === locale) ??
    SUPPORTED_LOCALES[0];

  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent | TouchEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`Langue : ${currentLocale.nativeLabel}`}
        title={currentLocale.nativeLabel}
        className="group inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 shadow-sm transition-colors hover:border-[#C53D43]/45 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C53D43] focus-visible:ring-offset-2 dark:border-slate-700 dark:bg-[#18202C] dark:text-[#F3EFE6]/90 dark:hover:border-[#F07A7F]/55 dark:hover:bg-[#1E2736] dark:hover:text-white dark:focus-visible:ring-offset-[#121721] cursor-pointer select-none"
      >
        <Globe className="h-3.5 w-3.5 text-[#C53D43] dark:text-[#F07A7F] transition-transform duration-300 group-hover:rotate-12" />
        <span className="font-mono text-[11px] tracking-wide">
          <span className="hidden sm:inline">言語 · </span>
          <span className="font-semibold">{currentLocale.label}</span>
        </span>
        <ChevronDown
          className={cn(
            "h-3 w-3 text-slate-400 transition-transform duration-200 dark:text-slate-500",
            isOpen && "rotate-180"
          )}
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-1.5 w-36 origin-top-right rounded-lg border border-slate-200/90 bg-white/95 p-1 shadow-lg backdrop-blur-md dark:border-slate-700/90 dark:bg-[#18202C]/95"
        >
          {SUPPORTED_LOCALES.map((item) => {
            const isActive = item.code === locale;
            return (
              <button
                key={item.code}
                type="button"
                role="menuitemradio"
                aria-checked={isActive}
                onClick={() => {
                  setLocale(item.code);
                  setIsOpen(false);
                }}
                className={cn(
                  "flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer",
                  isActive
                    ? "bg-red-50/80 font-semibold text-[#C53D43] dark:bg-[#C53D43]/15 dark:text-[#F07A7F]"
                    : "text-slate-700 hover:bg-slate-100/80 dark:text-slate-300 dark:hover:bg-slate-800/70"
                )}
              >
                <span className="flex items-center gap-2">
                  <span className="font-mono text-[10px] uppercase opacity-70">
                    {item.label}
                  </span>
                  <span>{item.nativeLabel}</span>
                </span>
                {isActive && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-[#C53D43] dark:text-[#F07A7F]" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
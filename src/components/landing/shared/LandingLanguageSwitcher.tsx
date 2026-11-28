"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { useLocaleStore, Locale } from "@/store/useLocaleStore";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/utils";

const LOCALE_OPTIONS: {
  value: Locale;
  code: string;
  nativeLabel: string;
}[] = [
  { value: "fr", code: "FR", nativeLabel: "Français" },
  { value: "en", code: "EN", nativeLabel: "English" },
  { value: "ja", code: "JP", nativeLabel: "日本語" },
];

export interface LandingLanguageSwitcherProps {
  isNightMode?: boolean;
  variant?:
    | "default"
    | "minimal"
    | "zen"
    | "meguro"
    | "chureito"
    | "shirahige"
    | "fumikiri";
  align?: "left" | "right";
  className?: string;
}

export function LandingLanguageSwitcher({
  isNightMode = false,
  variant = "default",
  align = "left",
  className,
}: LandingLanguageSwitcherProps) {
  const locale = useLocaleStore((state) => state.locale);
  const setLocale = useLocaleStore((state) => state.setLocale);
  const { t } = useTranslation();

  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentOption =
    LOCALE_OPTIONS.find((opt) => opt.value === locale) ?? LOCALE_OPTIONS[0];

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const isZen = variant === "zen";
  const isMinimal = variant === "minimal";
  const isMeguro = variant === "meguro";
  const isChureito = variant === "chureito";
  const isShirahige = variant === "shirahige";
  const isFumikiri = variant === "fumikiri";
  const isCoastalOrTrain = isShirahige || isFumikiri;
  const useLightMenu = isZen || !isNightMode;
  const hideCodePrefix = isMinimal || isChureito;

  return (
    <div
      ref={containerRef}
      className={cn("pointer-events-auto relative inline-block", className)}
    >
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={t("landing.shared.languageSwitcherAria")}
        onClick={() => setIsOpen((prev) => !prev)}
        style={{ WebkitTapHighlightColor: "transparent" }}
        className={cn(
          "group inline-flex items-center gap-2 rounded-full border transition-colors duration-500 cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43]",
          isFumikiri
            ? cn(
                "px-3.5 py-2 text-xs font-medium",
                isNightMode
                  ? cn(
                      "bg-[#0F172A]/75 text-[#F8FAFC] hover:text-[#F59E0B] backdrop-blur-sm shadow-xs",
                      isOpen ? "border-[#F59E0B]/50" : "border-white/15"
                    )
                  : cn(
                      "bg-[#FBF7F0] text-[#0F172A] hover:text-[#C53D43] shadow-[0_6px_18px_rgba(15,23,42,0.10)]",
                      isOpen ? "border-[#C53D43]/45" : "border-[#0F172A]/12"
                    )
              )
            : isShirahige
              ? cn(
                  "backdrop-blur-sm px-3.5 py-2 shadow-xs text-xs font-medium",
                  isNightMode
                    ? cn(
                        "bg-[#0F172A]/75 text-[#F8FAFC] hover:text-[#F59E0B]",
                        isOpen ? "border-[#F59E0B]/50" : "border-white/15"
                      )
                    : cn(
                        "bg-[#FBF7F0]/80 text-[#0F172A] hover:text-[#C53D43]",
                        isOpen ? "border-[#C53D43]/45" : "border-[#0F172A]/12"
                      )
                )
              : isChureito
                ? cn(
                    "min-h-[38px] px-3.5 py-1.5 text-xs font-medium backdrop-blur-xs transition-all duration-300",
                    isNightMode
                      ? cn(
                          "bg-[#0B1528]/75 text-[#F8FAFC] hover:border-[#B8D4F5]/60",
                          isOpen ? "border-[#B8D4F5]/60" : "border-[#B8D4F5]/30"
                        )
                      : cn(
                          "bg-[#FBF7F0]/85 text-[#0F172A] hover:border-slate-400",
                          isOpen ? "border-slate-400" : "border-slate-300/80"
                        )
                  )
                : isMeguro
                  ? cn(
                      "px-4 py-2 text-xs font-medium shadow-xs active:scale-[0.98] duration-200",
                      isNightMode
                        ? cn(
                            "border-transparent bg-[#111D33] hover:bg-[#182847] hover:text-[#F07A7F]",
                            isOpen
                              ? "bg-[#182847] text-[#F07A7F]"
                              : "text-[#F8FAFC]"
                          )
                        : cn(
                            "border-[#0F172A]/12 bg-[#FBF7F0] hover:bg-[#FFFDF9] hover:text-[#C53D43]",
                            isOpen
                              ? "bg-[#FFFDF9] text-[#C53D43]"
                              : "text-[#0F172A]"
                          )
                    )
                  : isZen
                    ? "bg-[#FBF7F0]/80 backdrop-blur-sm border-[#0F172A]/12 px-3.5 py-2 shadow-xs text-xs font-medium text-[#0F172A] hover:text-[#C53D43] duration-200"
                    : isMinimal
                      ? cn(
                          "py-1.5 px-2.5 text-xs font-medium duration-200",
                          isOpen
                            ? isNightMode
                              ? "border-[#E05258]/50 bg-[#E05258]/15 text-[#F48A8F] focus-visible:outline-[#E05258]"
                              : "border-[#C53D43]/40 bg-[#C53D43]/5 text-[#C53D43]"
                            : isNightMode
                              ? "border-slate-700 text-slate-400 hover:text-slate-200 hover:border-slate-500 focus-visible:outline-[#E05258]"
                              : "border-stone-300/80 text-stone-500 hover:text-stone-800 hover:border-stone-400"
                        )
                      : cn(
                          "px-3 py-1.5 text-[11px] font-mono tracking-wider backdrop-blur-xs transition-all duration-300",
                          isNightMode
                            ? cn(
                                "bg-slate-800/75 text-[#F3EFE6]/90 hover:border-[#E05258]/60 hover:text-[#F3EFE6] focus-visible:outline-[#E05258]",
                                isOpen
                                  ? "border-[#E05258]/60"
                                  : "border-slate-700/90"
                              )
                            : cn(
                                "bg-[#FBF7F0]/80 text-stone-700 hover:border-[#C53D43]/50 hover:text-stone-900",
                                isOpen
                                  ? "border-[#C53D43]/50"
                                  : "border-stone-300/80"
                              )
                        )
        )}
      >
        <Globe
          className={cn(
            "shrink-0 transition-colors duration-200",
            isCoastalOrTrain
              ? cn(
                  "h-4 w-4",
                  isNightMode ? "text-[#F59E0B]" : "text-[#C53D43]"
                )
              : isChureito
                ? cn(
                    "h-3.5 w-3.5",
                    isNightMode ? "text-[#B8D4F5]" : "text-slate-500"
                  )
                : isMeguro
                  ? cn(
                      "h-4 w-4",
                      isNightMode
                        ? isOpen
                          ? "text-[#F07A7F]"
                          : "text-[#94A3B8] group-hover:text-[#F07A7F]"
                        : isOpen
                          ? "text-[#C53D43]"
                          : "text-[#475569] group-hover:text-[#C53D43]"
                    )
                  : isZen
                    ? cn(
                        "h-4 w-4",
                        isOpen
                          ? "text-[#C53D43]"
                          : "text-[#475569] group-hover:text-[#C53D43]"
                      )
                    : isMinimal
                      ? "h-3.5 w-3.5"
                      : cn(
                          "h-3.5 w-3.5",
                          isNightMode ? "text-[#E05258]" : "text-[#C53D43]"
                        )
          )}
        />

        {hideCodePrefix ? (
          <span>{currentOption.nativeLabel}</span>
        ) : isMeguro ? (
          <span className="font-mono text-xs tracking-wider">
            言語 · {currentOption.code}
          </span>
        ) : isZen || isCoastalOrTrain ? (
          <span className="font-mono text-[11px] tracking-wider">
            言語 · {currentOption.code}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5">
            <span className="font-serif text-[12px] leading-none">言語</span>
            <span className="opacity-50">·</span>
            <span className="font-semibold">{currentOption.code}</span>
          </span>
        )}

        <ChevronDown
          className={cn(
            "transition-transform duration-200",
            isCoastalOrTrain
              ? cn(
                  "h-3.5 w-3.5",
                  isNightMode
                    ? "text-[#94A3B8] group-hover:text-[#F59E0B]"
                    : "text-[#475569] group-hover:text-[#C53D43]"
                )
              : isMeguro
                ? cn(
                    "h-3.5 w-3.5",
                    isNightMode
                      ? "text-[#94A3B8] group-hover:text-[#F07A7F]"
                      : "text-[#475569] group-hover:text-[#C53D43]"
                  )
                : isZen
                  ? "h-3.5 w-3.5 text-[#475569] group-hover:text-[#C53D43]"
                  : "h-3 w-3 opacity-60",
            isOpen && "rotate-180"
          )}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label={t("landing.shared.languageSwitcherAria")}
          className={cn(
            "absolute mt-2 rounded-xl border p-1.5 z-50 transition-colors",
            hideCodePrefix ? "w-36" : "w-44",
            align === "right"
              ? "right-0 origin-top-right"
              : "left-0 origin-top-left",
            isCoastalOrTrain
              ? isNightMode
                ? "border-white/15 bg-[#0F172A]/95 text-[#F8FAFC] shadow-[0_12px_34px_rgba(2,6,23,0.65)] backdrop-blur-md"
                : "border-[#0F172A]/12 bg-[#FBF7F0] text-[#0F172A] shadow-[0_10px_28px_rgba(15,23,42,0.12)]"
              : isChureito
                ? isNightMode
                  ? "border-[#B8D4F5]/25 bg-[#0B1528]/95 text-[#F8FAFC] shadow-[0_12px_34px_rgba(7,13,26,0.55)] backdrop-blur-md"
                  : "border-slate-300/80 bg-[#FBF7F0]/95 text-[#0F172A] shadow-[0_10px_30px_rgba(28,25,23,0.08)] backdrop-blur-md"
                : isMeguro
                  ? isNightMode
                    ? "border-[#23375E] bg-[#111D33] text-[#F8FAFC] shadow-[0_12px_32px_rgba(5,10,22,0.55)]"
                    : "border-[#0F172A]/10 bg-[#FBF7F0] text-[#0F172A] shadow-[0_8px_24px_rgba(15,23,42,0.06)]"
                  : useLightMenu
                    ? "border-stone-300/80 bg-[#FBF7F0]/95 text-stone-800 shadow-lg shadow-stone-900/10 backdrop-blur-md"
                    : "border-slate-700/80 bg-[#171C26]/95 text-[#F3EFE6] shadow-lg shadow-black/40 backdrop-blur-md"
          )}
        >
          {LOCALE_OPTIONS.map((opt) => {
            const isSelected = opt.value === locale;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  setLocale(opt.value);
                  setIsOpen(false);
                }}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors cursor-pointer",
                  isSelected
                    ? useLightMenu
                      ? "bg-[#C53D43]/10 text-[#C53D43] font-medium"
                      : isCoastalOrTrain
                        ? "bg-[#F59E0B]/15 text-[#F59E0B] font-medium"
                        : isChureito
                          ? "bg-[#1A2D4F] text-[#F07A7F] font-medium"
                          : isMeguro
                            ? "bg-[#182847] text-[#F07A7F] font-medium"
                            : "bg-[#E05258]/15 text-[#F48A8F] font-medium"
                    : useLightMenu
                      ? "text-stone-600 hover:bg-stone-200/50 hover:text-stone-900"
                      : isCoastalOrTrain
                        ? "text-[#CBD5E1] hover:bg-white/10 hover:text-[#F8FAFC]"
                        : isChureito
                          ? "text-[#CBD5E1] hover:bg-[#1A2D4F]/70 hover:text-[#F8FAFC]"
                          : isMeguro
                            ? "text-[#CBD5E1] hover:bg-[#182847]/70 hover:text-[#F8FAFC]"
                            : "text-slate-300 hover:bg-slate-800/60 hover:text-[#F3EFE6]"
                )}
              >
                <span className="flex items-center gap-2.5">
                  {!hideCodePrefix && (
                    <span
                      className={cn(
                        "font-mono text-[10px] tracking-wider uppercase w-5 text-left",
                        isSelected
                          ? useLightMenu
                            ? "text-[#C53D43]"
                            : isCoastalOrTrain
                              ? "text-[#F59E0B]"
                              : isChureito || isMeguro
                                ? "text-[#F07A7F]"
                                : "text-[#E05258]"
                          : useLightMenu
                            ? "text-stone-400"
                            : isCoastalOrTrain || isChureito || isMeguro
                              ? "text-[#94A3B8]"
                              : "text-slate-500"
                      )}
                    >
                      {opt.code}
                    </span>
                  )}
                  <span>{opt.nativeLabel}</span>
                </span>

                {isSelected && (
                  <Check
                    className={cn(
                      "h-3.5 w-3.5 shrink-0",
                      useLightMenu
                        ? "text-[#C53D43]"
                        : isCoastalOrTrain
                          ? "text-[#F59E0B]"
                          : isChureito || isMeguro
                            ? "text-[#F07A7F]"
                            : "text-[#E05258]"
                    )}
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
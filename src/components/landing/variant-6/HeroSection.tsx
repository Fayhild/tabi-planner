"use client";

import React, { useMemo } from "react";
import { ArrowRight } from "lucide-react";
import { ToriiGateIcon } from "@/components/layout/Header";
import type { NavTab } from "@/components/layout/Navigation";
import {
  getDirectTabs,
  getHeroHierarchySteps,
} from "../shared/hierarchyData";
import { useTranslation } from "@/hooks/useTranslation";

export interface HeroSectionProps {
  isNight: boolean;
  onNavigate: (targetTab?: NavTab) => void;
}

export function HeroSection({ isNight, onNavigate }: HeroSectionProps) {
  const { t } = useTranslation();

  const heroHierarchySteps = useMemo(() => getHeroHierarchySteps(t), [t]);
  const directTabs = useMemo(() => getDirectTabs(t), [t]);

  return (
    <section className="relative z-10 min-h-screen w-full flex items-center pointer-events-none">
      <div className="max-w-xl pl-8 sm:pl-16 lg:pl-24 pr-6 -translate-y-4 sm:-translate-y-6 pointer-events-auto">
        {/* Brand Identity echoing Header.tsx */}
        <header className="flex items-center gap-3.5 animate-in fade-in slide-in-from-bottom-2 duration-700">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#C53D43] to-[#9E2F34] text-white shadow-sm">
            <ToriiGateIcon className="h-6 w-6" />
          </div>

          <div className="flex flex-col">
            <div className="flex items-center gap-2.5">
              <span
                className={`font-bold text-lg tracking-tight leading-none transition-colors duration-500 ${
                  isNight ? "text-[#F8FAFC]" : "text-[#0F172A]"
                }`}
              >
                旅プランナー
              </span>
              <span className="h-3.5 w-px bg-[#C9A959]" aria-hidden="true" />
              <span
                className={`font-mono text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors duration-500 ${
                  isNight ? "text-[#F59E0B]" : "text-[#C53D43]"
                }`}
              >
                TABI PLANNER
              </span>
            </div>
            <span
              className={`mt-1 text-[11px] font-mono tracking-wider transition-colors duration-500 ${
                isNight ? "text-[#94A3B8]" : "text-[#475569]"
              }`}
            >
              {t("landing.variant6.brandSubtitle")}
            </span>
          </div>
        </header>

        {/* Main Headline & Subtitle */}
        <h1
          className={`mt-8 sm:mt-10 text-[2.15rem] sm:text-[2.75rem] lg:text-[3.1rem] font-semibold tracking-[-0.025em] leading-[1.12] transition-colors duration-500 animate-in fade-in slide-in-from-bottom-3 duration-700 ${
            isNight ? "text-[#F8FAFC]" : "text-[#0F172A]"
          }`}
        >
          {t("landing.variant6.heroTitle")}
        </h1>

        <p
          className={`mt-4 sm:mt-5 text-[15px] sm:text-base leading-[1.65] max-w-md font-normal transition-colors duration-500 animate-in fade-in slide-in-from-bottom-3 duration-700 ${
            isNight ? "text-[#94A3B8]" : "text-[#475569]"
          }`}
        >
          {t("landing.variant6.heroSubtitle")}
        </p>

        {/* Geographic Hierarchy Reminder */}
        <nav
          aria-label={t("landing.variant6.hierarchyNavAria")}
          className={`mt-6 sm:mt-7 pt-5 border-t transition-colors duration-500 ${
            isNight ? "border-white/15" : "border-[#334155]/15"
          }`}
        >
          <div
            className={`flex flex-wrap items-center gap-x-2 gap-y-1.5 font-mono text-[11.5px] sm:text-xs leading-relaxed transition-colors duration-500 ${
              isNight ? "text-[#94A3B8]" : "text-[#475569]"
            }`}
          >
            {heroHierarchySteps.map((step, index) => (
              <React.Fragment key={step.label}>
                {index > 0 && (
                  <span
                    aria-hidden="true"
                    className="text-[#C9A959] font-semibold select-none"
                  >
                    →
                  </span>
                )}
                <span
                  className={
                    step.accent
                      ? isNight
                        ? "font-medium text-[#F8FAFC]"
                        : "font-medium text-[#0F172A]"
                      : isNight
                        ? "text-[#CBD5E1]"
                        : "text-[#334155]"
                  }
                >
                  {step.label}
                  {step.detail && (
                    <span
                      className={`ml-1 font-medium ${
                        isNight ? "text-[#F59E0B]" : "text-[#C53D43]"
                      }`}
                    >
                      ({step.detail})
                    </span>
                  )}
                </span>
              </React.Fragment>
            ))}
          </div>
        </nav>

        {/* Primary Vermilion CTA */}
        <div className="mt-8 sm:mt-9 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => onNavigate("tree")}
            style={{ WebkitTapHighlightColor: "transparent" }}
            className="group inline-flex items-center gap-3 rounded-lg bg-[#C53D43] px-6 py-3.5 text-sm font-medium text-white shadow-sm hover:bg-[#9E2F34] active:bg-[#88262B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43] transition-[background-color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer touch-manipulation"
          >
            <span>{t("landing.variant6.primaryCta")}</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1" />
          </button>
        </div>

        {/* Direct Secondary Access to the 3 Application Tabs */}
        <div
          aria-label={t("landing.variant6.directTabsAria")}
          className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"
        >
          {directTabs.map(({ tab, label, kanji, icon: Icon }) => (
            <button
              key={tab}
              type="button"
              onClick={() => onNavigate(tab)}
              style={{ WebkitTapHighlightColor: "transparent" }}
              className={`group relative inline-flex items-center gap-2 py-1.5 text-xs sm:text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C53D43] rounded-xs transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer touch-manipulation ${
                isNight
                  ? "text-[#E2E8F0] hover:text-white"
                  : "text-[#1E293B] hover:text-[#0F172A]"
              }`}
            >
              <Icon
                className={`h-3.5 w-3.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110 ${
                  isNight ? "text-[#F59E0B]" : "text-[#C53D43]"
                }`}
              />
              <span>{label}</span>
              <span
                className={`font-mono text-[10px] transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isNight
                    ? "text-[#94A3B8] group-hover:text-[#F59E0B]"
                    : "text-[#475569] group-hover:text-[#C53D43]"
                }`}
              >
                {kanji}
              </span>
              <span
                aria-hidden="true"
                className={`absolute inset-x-0 bottom-0 h-[1.5px] origin-left scale-x-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100 group-focus-visible:scale-x-100 ${
                  isNight ? "bg-[#F59E0B]" : "bg-[#C53D43]"
                }`}
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
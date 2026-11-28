"use client";

import React from "react";
import { ArrowRight } from "lucide-react";
import type { NavTab } from "@/components/layout/Navigation";
import { useTranslation } from "@/hooks/useTranslation";

export interface HeroSectionProps {
  isNight: boolean;
  onEnterApp: (targetTab?: NavTab) => void;
}

export function HeroSection({ isNight, onEnterApp }: HeroSectionProps) {
  const { t } = useTranslation();

  return (
    <section
      aria-labelledby="hero-title"
      className="mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-start pt-18 sm:pt-24 lg:pt-[15vh]"
    >
      {/* Typographie directe sur le ciel */}
      <div
        className={`pointer-events-auto max-w-xl lg:max-w-[36rem] transition-all duration-700 ${
          isNight
            ? "[text-shadow:0_2px_20px_rgba(2,6,23,0.72)]"
            : "[text-shadow:0_2px_18px_rgba(3,105,161,0.42)]"
        }`}
      >
        {/* Grand titre japonais */}
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">
            旅プランナー
          </span>
          <span className="font-mono text-xs font-medium uppercase tracking-[0.28em] text-[#FEF9C3] sm:text-sm">
            TABI PLANNER
          </span>
        </div>

        {/* Surtitre géographique */}
        <p className="mt-4 font-mono text-xs uppercase tracking-[0.22em] text-white/85">
          {t("landing.variant7.heroOverline")}
        </p>

        {/* Accroche éditoriale */}
        <h1
          id="hero-title"
          className="mt-2.5 text-3xl font-semibold leading-[1.15] tracking-tight text-white sm:text-4xl lg:text-[2.85rem]"
        >
          {t("landing.variant7.heroTitleLine1")}{" "}
          <span className="font-normal text-[#FEF9C3]">
            {t("landing.variant7.heroTitleAccent")}
          </span>
        </h1>

        {/* Description */}
        <p className="mt-3.5 max-w-lg text-sm leading-relaxed text-white/95 sm:text-base">
          {t("landing.variant7.heroSubtitle")}
        </p>

        {/* Actions */}
        <div className="mt-6 flex flex-wrap items-center gap-6 [text-shadow:none]">
          <button
            type="button"
            onClick={() => onEnterApp("tree")}
            className="group inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-[#C53D43] px-6 py-3 text-sm font-medium text-white shadow-[0_8px_24px_-6px_rgba(15,23,42,0.35)] transition-colors duration-200 hover:bg-[#A63136] active:bg-[#8A262B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <span>{t("landing.variant7.primaryCta")}</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-200 ease-out group-hover:translate-x-1" />
          </button>

          <button
            type="button"
            onClick={() => onEnterApp("map")}
            className="cursor-pointer text-sm font-medium text-white underline decoration-white/65 underline-offset-4 [text-shadow:0_2px_14px_rgba(3,105,161,0.45)] transition-colors duration-200 hover:decoration-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            {t("landing.variant7.secondaryCta")}
          </button>
        </div>
      </div>
    </section>
  );
}
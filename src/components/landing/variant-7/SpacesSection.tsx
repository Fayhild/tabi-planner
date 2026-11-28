"use client";

import React, { useMemo } from "react";
import { ArrowRight } from "lucide-react";
import type { NavTab } from "@/components/layout/Navigation";
import { getWorkspaceSpaces } from "../shared/hierarchyData";
import { useTranslation } from "@/hooks/useTranslation";

export interface SpacesSectionProps {
  isNight: boolean;
  onEnterApp: (targetTab?: NavTab) => void;
}

export function SpacesSection({ isNight, onEnterApp }: SpacesSectionProps) {
  const { t } = useTranslation();
  const workspaceSpaces = useMemo(() => getWorkspaceSpaces(t), [t]);

  return (
    <section
      aria-labelledby="spaces-title"
      className="pointer-events-auto mx-auto w-full max-w-6xl pt-16 pb-12 sm:pt-24 sm:pb-16"
    >
      <div className="mb-10 max-w-xl">
        <p
          className={`font-mono text-xs font-medium uppercase tracking-[0.2em] transition-colors duration-500 ${
            isNight
              ? "text-[#F59E0B] [text-shadow:0_2px_14px_rgba(2,6,23,0.88)]"
              : "text-[#FEF9C3] [text-shadow:0_2px_14px_rgba(15,23,42,0.72)]"
          }`}
        >
          {t("landing.variant7.spacesOverline")}
        </p>
        <h2
          id="spaces-title"
          className={`mt-2 text-2xl font-semibold tracking-tight text-white transition-colors duration-500 sm:text-3xl ${
            isNight
              ? "[text-shadow:0_2px_20px_rgba(2,6,23,0.88)]"
              : "[text-shadow:0_2px_18px_rgba(15,23,42,0.68)]"
          }`}
        >
          {t("landing.variant7.spacesHeading")}
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {workspaceSpaces.map((space) => {
          const Icon = space.icon;
          return (
            <button
              key={space.tab}
              type="button"
              data-ui-card
              onClick={() => onEnterApp(space.tab)}
              style={{ WebkitTapHighlightColor: "transparent" }}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-7 text-left transition-all duration-300 cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43] ${
                isNight
                  ? "border-white/15 bg-[#0F172A]/80 hover:border-[#F59E0B]/45 hover:bg-[#0F172A]/92 shadow-[0_12px_34px_rgba(2,6,23,0.55)] backdrop-blur-md"
                  : "border-[#0F172A]/12 bg-[#FBF7F0] hover:border-[#C53D43]/40 hover:bg-[#FFFDF9] shadow-[0_10px_28px_rgba(15,23,42,0.12)]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -bottom-3 right-3 select-none text-7xl font-semibold tracking-tighter transition-colors duration-300 ${
                  isNight
                    ? "text-white/[0.05] group-hover:text-[#F59E0B]/[0.12]"
                    : "text-[#0F172A]/[0.05] group-hover:text-[#C53D43]/[0.09]"
                }`}
              >
                {space.kanji}
              </span>

              <div>
                <div className="flex items-center justify-between">
                  <span
                    className={`font-mono text-xs font-medium transition-colors duration-300 ${
                      isNight ? "text-[#F59E0B]" : "text-[#C53D43]"
                    }`}
                  >
                    {space.kanji}
                  </span>
                  <Icon
                    className={`h-4 w-4 transition-colors duration-200 ${
                      isNight
                        ? "text-slate-300/80 group-hover:text-[#F59E0B]"
                        : "text-[#334155]/75 group-hover:text-[#C53D43]"
                    }`}
                  />
                </div>

                <h3
                  className={`mt-5 text-lg font-semibold tracking-tight transition-colors ${
                    isNight
                      ? "text-[#F8FAFC] group-hover:text-[#F59E0B]"
                      : "text-[#0F172A] group-hover:text-[#C53D43]"
                  }`}
                >
                  {space.title}
                </h3>

                <p
                  className={`mt-2.5 text-sm leading-relaxed transition-colors duration-500 ${
                    isNight ? "text-slate-300" : "text-[#334155]"
                  }`}
                >
                  {space.description}
                </p>
              </div>

              <div className="mt-8 flex items-center justify-end">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
                    isNight
                      ? "text-[#F8FAFC] group-hover:text-[#F59E0B]"
                      : "text-[#0F172A] group-hover:text-[#C53D43]"
                  }`}
                >
                  <span>{t("landing.variant7.openSpace")}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 ease-out group-hover:translate-x-1" />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
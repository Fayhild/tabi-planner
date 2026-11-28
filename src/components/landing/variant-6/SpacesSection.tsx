"use client";

import React, { useMemo } from "react";
import { ArrowRight } from "lucide-react";
import type { NavTab } from "@/components/layout/Navigation";
import { getWorkspaceSpaces } from "../shared/hierarchyData";
import { useTranslation } from "@/hooks/useTranslation";

export interface SpacesSectionProps {
  isNight: boolean;
  onNavigate: (targetTab?: NavTab) => void;
}

export function SpacesSection({ isNight, onNavigate }: SpacesSectionProps) {
  const { t } = useTranslation();
  const workspaceSpaces = useMemo(() => getWorkspaceSpaces(t), [t]);

  return (
    <section
      aria-labelledby="spaces-title"
      className="pointer-events-auto pt-20 pb-12 sm:pt-20 sm:pb-16"
    >
      <div className="mb-10 max-w-xl">
        <p
          className={`font-mono text-xs font-medium uppercase tracking-[0.2em] transition-colors duration-500 ${
            isNight
              ? "text-[#F59E0B] [text-shadow:0_2px_14px_rgba(15,27,46,0.95)]"
              : "text-[#C53D43] [text-shadow:0_1px_14px_rgba(251,247,240,1),0_0_26px_rgba(251,247,240,0.95)]"
          }`}
        >
          {t("landing.variant6.spacesOverline")}
        </p>
        <h2
          id="spaces-title"
          className={`mt-2 text-2xl font-semibold tracking-tight transition-colors duration-500 sm:text-3xl ${
            isNight
              ? "text-[#F8FAFC] [text-shadow:0_2px_18px_rgba(15,27,46,0.95)]"
              : "text-[#0F172A] [text-shadow:0_1px_16px_rgba(251,247,240,1),0_0_30px_rgba(251,247,240,0.95)]"
          }`}
        >
          {t("landing.variant6.spacesHeading")}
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
              onClick={() => onNavigate(space.tab)}
              style={{ WebkitTapHighlightColor: "transparent" }}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-7 text-left transition-all duration-300 cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43] ${
                isNight
                  ? "border-[#24395B] bg-[#101D33] hover:border-[#F59E0B]/45 hover:bg-[#152642] shadow-[0_12px_34px_rgba(6,11,20,0.65)]"
                  : "border-[#DFD5C5] bg-[#FCF9F2] hover:border-[#C53D43]/45 hover:bg-[#FFFDF9] shadow-[0_10px_28px_rgba(28,25,23,0.08)]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -bottom-3 right-3 select-none text-7xl font-semibold tracking-tighter transition-colors duration-300 ${
                  isNight
                    ? "text-[#263C5E]/35 group-hover:text-[#F59E0B]/[0.12]"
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
                        ? "text-[#94A3B8] group-hover:text-[#F59E0B]"
                        : "text-[#475569] group-hover:text-[#C53D43]"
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
                    isNight ? "text-[#CBD5E1]" : "text-[#334155]"
                  }`}
                >
                  {space.description}
                </p>
              </div>

              <div className="mt-8 flex items-center justify-end">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
                    isNight
                      ? "text-[#E2E8F0] group-hover:text-[#F59E0B]"
                      : "text-[#0F172A] group-hover:text-[#C53D43]"
                  }`}
                >
                  <span>{t("landing.variant6.openSpace")}</span>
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
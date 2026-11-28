"use client";

import React from "react";
import { Compass } from "lucide-react";
import type { BreadcrumbLevel, HierarchyMode } from "../shared/types";
import { useTranslation } from "@/hooks/useTranslation";

export interface GranularitySectionProps {
  isNight: boolean;
  hierarchyMode: HierarchyMode;
  onChangeHierarchyMode: (mode: HierarchyMode) => void;
  activeLevels: BreadcrumbLevel[];
}

export function GranularitySection({
  isNight,
  hierarchyMode,
  onChangeHierarchyMode,
  activeLevels,
}: GranularitySectionProps) {
  const { t } = useTranslation();

  return (
    <section
      aria-labelledby="granularity-title"
      className="pointer-events-auto pt-8 pb-20 sm:pt-12 sm:pb-28"
    >
      <div
        data-ui-card
        className={`rounded-2xl border p-7 transition-all duration-500 sm:p-10 ${
          isNight
            ? "border-[#24395B] bg-[#101D33] shadow-[0_12px_36px_rgba(6,11,20,0.65)]"
            : "border-[#DFD5C5] bg-[#FCF9F2] shadow-[0_10px_28px_rgba(28,25,23,0.08)]"
        }`}
      >
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-xl">
            <p
              className={`font-mono text-xs font-medium uppercase tracking-[0.2em] transition-colors duration-500 ${
                isNight ? "text-[#F59E0B]" : "text-[#C53D43]"
              }`}
            >
              {t("landing.variant6.granularityOverline")}
            </p>
            <h2
              id="granularity-title"
              className={`mt-2 text-2xl font-semibold tracking-tight transition-colors duration-500 sm:text-3xl ${
                isNight ? "text-[#F8FAFC]" : "text-[#0F172A]"
              }`}
            >
              {t("landing.variant6.granularityHeading")}
            </h2>
            <p
              className={`mt-3 text-sm leading-relaxed transition-colors duration-500 ${
                isNight ? "text-[#CBD5E1]" : "text-[#334155]"
              }`}
            >
              {t("landing.variant6.granularityDesc")}
            </p>
          </div>

          {/* Basculeur Cas standard / Cas particulier de Tokyo */}
          <div
            role="group"
            aria-label={t("landing.variant6.hierarchyToggleAria")}
            className={`inline-flex self-start rounded-xl border p-1 transition-colors duration-500 lg:self-end ${
              isNight
                ? "border-[#24395B] bg-[#0B1424]"
                : "border-[#DFD5C5] bg-[#F2ECE1]"
            }`}
          >
            <button
              type="button"
              aria-pressed={hierarchyMode === "standard"}
              onClick={() => onChangeHierarchyMode("standard")}
              style={{ WebkitTapHighlightColor: "transparent" }}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors duration-200 cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43] ${
                hierarchyMode === "standard"
                  ? isNight
                    ? "bg-[#F8FAFC] text-[#0F172A]"
                    : "bg-[#0F172A] text-[#FBF7F0]"
                  : isNight
                    ? "text-[#94A3B8] hover:text-white"
                    : "text-[#475569] hover:text-[#0F172A]"
              }`}
            >
              {t("landing.variant6.standardCase")}
            </button>
            <button
              type="button"
              aria-pressed={hierarchyMode === "tokyo"}
              onClick={() => onChangeHierarchyMode("tokyo")}
              style={{ WebkitTapHighlightColor: "transparent" }}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors duration-200 cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43] ${
                hierarchyMode === "tokyo"
                  ? "bg-[#C53D43] text-white"
                  : isNight
                    ? "text-[#94A3B8] hover:text-white"
                    : "text-[#475569] hover:text-[#0F172A]"
              }`}
            >
              {t("landing.variant6.tokyoCase")}
            </button>
          </div>
        </div>

        {/* Fil d'Ariane visuel */}
        <div className="mt-9 overflow-x-auto pb-1">
          <ol className="flex min-w-max items-center gap-2.5 sm:gap-3">
            {activeLevels.map((step, index) => {
              const isLast = index === activeLevels.length - 1;
              return (
                <React.Fragment key={`${hierarchyMode}-${step.label}`}>
                  <li
                    className={`flex items-center gap-2.5 rounded-xl border px-4 py-2.5 transition-colors duration-300 ${
                      step.isSpecific
                        ? isNight
                          ? "border-[#F59E0B]/45 bg-[#262328] text-[#F8FAFC]"
                          : "border-[#C53D43]/35 bg-[#F9EAE8] text-[#0F172A]"
                        : isLast
                          ? isNight
                            ? "border-[#C9A959]/45 bg-[#232631] text-[#F8FAFC]"
                            : "border-[#C9A959]/50 bg-[#F7F1E1] text-[#0F172A]"
                          : isNight
                            ? "border-[#263C5E] bg-[#162744] text-[#F8FAFC]"
                            : "border-[#DFD5C5] bg-[#FFFDF9] text-[#0F172A]"
                    }`}
                  >
                    <span className="text-sm font-medium">{step.label}</span>
                    <span
                      className={`font-mono text-[11px] ${
                        step.isSpecific
                          ? isNight
                            ? "text-[#F59E0B]"
                            : "text-[#C53D43]"
                          : isNight
                            ? "text-[#94A3B8]"
                            : "text-[#475569]"
                      }`}
                    >
                      {step.ja}
                    </span>
                  </li>
                  {!isLast && (
                    <li
                      aria-hidden="true"
                      className="font-mono text-xs font-semibold text-[#C9A959] select-none"
                    >
                      →
                    </li>
                  )}
                </React.Fragment>
              );
            })}
          </ol>
        </div>

        {/* Exemple concret */}
        <div
          className={`mt-6 flex flex-wrap items-center justify-between gap-3 pt-2 text-xs transition-colors duration-500 ${
            isNight ? "text-[#94A3B8]" : "text-[#334155]"
          }`}
        >
          <div className="flex items-center gap-2">
            <Compass className="h-3.5 w-3.5 shrink-0 text-[#C9A959]" />
            {hierarchyMode === "standard" ? (
              <span>
                {t("landing.variant6.exampleLabel")}{" "}
                <span
                  className={`font-mono ${
                    isNight ? "text-[#F8FAFC]" : "text-[#0F172A]"
                  }`}
                >
                  {t("landing.variant6.standardExample")}
                </span>
              </span>
            ) : (
              <span>
                {t("landing.variant6.exampleLabel")}{" "}
                <span
                  className={`font-mono ${
                    isNight ? "text-[#F8FAFC]" : "text-[#0F172A]"
                  }`}
                >
                  {t("landing.variant6.tokyoExample")}
                </span>
              </span>
            )}
          </div>

          <span
            className={`font-mono text-[11px] ${
              isNight ? "text-[#CBD5E1]/80" : "text-[#334155]"
            }`}
          >
            {hierarchyMode === "standard"
              ? t("landing.variant6.standardLevelsCount")
              : t("landing.variant6.tokyoLevelsCount")}
          </span>
        </div>
      </div>
    </section>
  );
}
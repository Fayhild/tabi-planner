"use client";

import React, { useMemo, useState } from "react";
import { ArrowRight, ChevronRight, Moon, Sun } from "lucide-react";
import { CalligraphicSakura } from "./CalligraphicSakura";
import {
  getVariant1DirectTabs,
  getGranularityLevels,
  getVariant1Workspaces,
} from "./data";
import type { LandingPageProps } from "../shared/types";
import { LandingLanguageSwitcher } from "../shared/LandingLanguageSwitcher";
import { useThemeStore } from "@/store/useThemeStore";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/utils";

export type { LandingPageProps };

export function LandingPage({ onEnterApp }: LandingPageProps) {
  const isNightMode = useThemeStore((state) => state.isNightMode);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const { t } = useTranslation();
  const [activeLevelId, setActiveLevelId] = useState<string>("tokyo");

  const directTabs = useMemo(() => getVariant1DirectTabs(t), [t]);
  const granularityLevels = useMemo(() => getGranularityLevels(t), [t]);
  const workspaces = useMemo(() => getVariant1Workspaces(t), [t]);

  const activeLevel = useMemo(
    () =>
      granularityLevels.find((item) => item.id === activeLevelId) ||
      granularityLevels[0],
    [granularityLevels, activeLevelId]
  );

  return (
    <div
      className={cn(
        "relative min-h-screen w-full overflow-x-hidden transition-colors duration-500",
        isNightMode
          ? "bg-[#171C26] text-[#F3EFE6] selection:bg-[#E05258]/25 selection:text-[#F3EFE6]"
          : "bg-[#FBF7F0] text-stone-800 selection:bg-[#C53D43]/15 selection:text-[#C53D43]"
      )}
    >
      {/* Grain subtil de papier Washi */}
      <div
        aria-hidden="true"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          backgroundSize: "160px 160px",
        }}
        className={cn(
          "pointer-events-none fixed inset-0 z-0 transition-opacity duration-500",
          isNightMode ? "opacity-[0.02]" : "opacity-[0.032]"
        )}
      />

      {/* ================================================================
          HERO SECTION (100VH) : BOUTON NUIT + LANGUE + SAKURA + TITRE
      ================================================================ */}
      <section className="relative w-full min-h-screen overflow-hidden flex items-center">
        {/* Sélecteurs Jour / Nuit et Langue calés en haut à gauche */}
        <div className="absolute top-6 sm:top-8 inset-x-0 z-20 pointer-events-none">
          <div className="max-w-6xl mx-auto px-6 sm:px-10 flex flex-wrap items-center justify-start gap-2.5">
            <button
              type="button"
              role="switch"
              aria-checked={isNightMode}
              aria-label={
                isNightMode
                  ? t("landing.shared.enableDayMode")
                  : t("landing.shared.enableNightMode")
              }
              onClick={toggleTheme}
              className={cn(
                "pointer-events-auto group inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-mono tracking-wider backdrop-blur-xs transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2",
                isNightMode
                  ? "border-slate-700/90 bg-slate-800/75 text-[#F3EFE6]/85 hover:border-[#E05258]/60 hover:text-[#F3EFE6] focus-visible:outline-[#E05258]"
                  : "border-stone-300/80 bg-[#FBF7F0]/80 text-stone-600 hover:border-[#C53D43]/50 hover:text-stone-900 focus-visible:outline-[#C53D43]"
              )}
            >
              {isNightMode ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-[#E05258] transition-transform duration-300 group-hover:rotate-45" />
                  <span>{t("landing.shared.dayModeLabel")}</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-[#C53D43] transition-transform duration-300 group-hover:-rotate-12" />
                  <span>{t("landing.shared.nightModeLabel")}</span>
                </>
              )}
            </button>

            <LandingLanguageSwitcher isNightMode={isNightMode} />
          </div>
        </div>

        {/* Sakura calligraphique strictement contenu dans le Hero */}
        <div className="pointer-events-none absolute inset-x-0 -top-6 sm:-top-9 bottom-0 z-0">
          <CalligraphicSakura isNightMode={isNightMode} />
        </div>

        {/* Contenu éditorial placé sous l'arche des branches */}
        <main className="relative z-10 w-full max-w-6xl mx-auto px-6 sm:px-10 pt-24 sm:pt-32 lg:pt-36 pb-12">
          <div className="w-full lg:w-[55%] xl:w-[52%] space-y-5 landing-stagger-in py-2">
            {/* Nom du site */}
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1.5">
              <span
                className={cn(
                  "text-4xl sm:text-5xl lg:text-[3.15rem] font-bold tracking-tight leading-none transition-colors duration-500",
                  isNightMode ? "text-[#F3EFE6]" : "text-stone-900"
                )}
              >
                旅プランナー
              </span>
              <span
                className={cn(
                  "font-mono text-sm sm:text-base font-semibold uppercase tracking-[0.28em] transition-colors duration-500",
                  isNightMode ? "text-[#E05258]" : "text-[#C53D43]"
                )}
              >
                TABI PLANNER
              </span>
            </div>

            <p
              className={cn(
                "text-xs font-mono tracking-[0.2em] uppercase transition-colors duration-500",
                isNightMode ? "text-slate-400" : "text-stone-400"
              )}
            >
              {t("landing.variant1.heroOverline")}
            </p>

            <h1
              className={cn(
                "text-3xl sm:text-4xl lg:text-[3.15rem] font-semibold tracking-tight leading-[1.2] sm:leading-[1.2] lg:leading-[1.18] transition-colors duration-500",
                isNightMode ? "text-[#F3EFE6]" : "text-stone-900"
              )}
            >
              {t("landing.variant1.heroTitleLine1")}{" "}
              <span
                className={cn(
                  "block sm:inline font-normal transition-colors duration-500",
                  isNightMode ? "text-[#E05258]" : "text-[#C53D43]"
                )}
              >
                {t("landing.variant1.heroTitleAccent")}
              </span>
            </h1>

            <p
              className={cn(
                "text-sm sm:text-base leading-relaxed max-w-lg transition-colors duration-500",
                isNightMode ? "text-slate-300" : "text-stone-600"
              )}
            >
              {t("landing.variant1.heroSubtitle")}
            </p>

            {/* Actions principales */}
            <div className="pt-1 flex flex-wrap items-center gap-5 sm:gap-6">
              <button
                type="button"
                onClick={() => onEnterApp("tree")}
                className={cn(
                  "group inline-flex items-center gap-2.5 text-sm font-medium px-6 py-3 rounded-full shadow-sm transition-all active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 cursor-pointer",
                  isNightMode
                    ? "bg-[#E05258] hover:bg-[#C94349] text-[#F3EFE6] shadow-black/25 focus-visible:outline-[#E05258]"
                    : "bg-[#C53D43] hover:bg-[#9E2F34] text-white shadow-red-950/10 focus-visible:outline-[#C53D43]"
                )}
              >
                <span>{t("landing.variant1.primaryCta")}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>

              <button
                type="button"
                onClick={() => onEnterApp("map")}
                className={cn(
                  "text-sm font-medium underline underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 cursor-pointer",
                  isNightMode
                    ? "text-slate-300 hover:text-[#F3EFE6] decoration-slate-600 hover:decoration-[#E05258] focus-visible:outline-[#E05258]"
                    : "text-stone-600 hover:text-stone-900 decoration-stone-300 hover:decoration-[#C53D43] focus-visible:outline-[#C53D43]"
                )}
              >
                {t("landing.variant1.secondaryCta")}
              </button>
            </div>

            {/* Accès directs aux 3 vues de l'application */}
            <div
              aria-label={t("landing.shared.directTabsAria")}
              className={cn(
                "pt-5 border-t flex flex-wrap items-center gap-x-6 gap-y-2.5 transition-colors duration-500",
                isNightMode ? "border-slate-700/80" : "border-stone-200/80"
              )}
            >
              {directTabs.map(({ tab, label, kanji, icon: Icon }) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => onEnterApp(tab)}
                  style={{ WebkitTapHighlightColor: "transparent" }}
                  className={cn(
                    "group relative inline-flex items-center gap-2 py-1.5 text-xs sm:text-[13px] font-medium rounded-xs transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-4",
                    isNightMode
                      ? "text-slate-300 hover:text-[#F3EFE6] focus-visible:outline-[#E05258]"
                      : "text-stone-700 hover:text-stone-900 focus-visible:outline-[#C53D43]"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-3.5 w-3.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110",
                      isNightMode ? "text-[#E05258]" : "text-[#C53D43]"
                    )}
                  />
                  <span>{label}</span>
                  <span
                    className={cn(
                      "font-serif text-[11px] transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                      isNightMode
                        ? "text-slate-500 group-hover:text-[#E05258]"
                        : "text-stone-400 group-hover:text-[#C53D43]"
                    )}
                  >
                    {kanji}
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-x-0 bottom-0 h-[1.5px] origin-left scale-x-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100 group-focus-visible:scale-x-100",
                      isNightMode ? "bg-[#E05258]" : "bg-[#C53D43]"
                    )}
                  />
                </button>
              ))}
            </div>
          </div>
        </main>
      </section>

      {/* ================================================================
          SECTION 1 : LA GRANULARITÉ GÉOGRAPHIQUE (FIL D'ARIANE INTERACTIF)
      ================================================================ */}
      <section
        aria-labelledby="granularity-heading"
        className={cn(
          "relative z-10 border-t transition-colors duration-500",
          isNightMode
            ? "border-slate-700/80 bg-[#171C26]/95"
            : "border-stone-200/80 bg-[#FBF7F0]/90"
        )}
      >
        <div className="max-w-6xl mx-auto px-6 sm:px-10 py-14 sm:py-18 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p
                className={cn(
                  "text-[11px] font-mono uppercase tracking-[0.2em]",
                  isNightMode ? "text-[#E05258]" : "text-[#C53D43]"
                )}
              >
                {t("landing.variant1.granularityOverline")}
              </p>
              <h2
                id="granularity-heading"
                className={cn(
                  "text-xl sm:text-2xl font-semibold tracking-tight",
                  isNightMode ? "text-[#F3EFE6]" : "text-stone-900"
                )}
              >
                {t("landing.variant1.granularityHeading")}
              </h2>
            </div>
            <p
              className={cn(
                "text-xs max-w-sm",
                isNightMode ? "text-slate-400" : "text-stone-500"
              )}
            >
              {t("landing.variant1.granularityHelper")}
            </p>
          </div>

          <div
            role="tablist"
            aria-label={t("landing.variant1.granularityTablistAria")}
            className="flex flex-wrap items-center gap-2"
          >
            {granularityLevels.map((level, index) => {
              const isSelected = level.id === activeLevel.id;
              return (
                <React.Fragment key={level.id}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveLevelId(level.id)}
                    className={cn(
                      "group inline-flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs transition-all cursor-pointer",
                      isSelected
                        ? isNightMode
                          ? "bg-slate-700 text-[#F3EFE6] border-slate-600 shadow-xs"
                          : "bg-stone-900 text-[#FBF7F0] border-stone-900 shadow-xs"
                        : isNightMode
                          ? "bg-slate-800/60 text-slate-300 border-slate-700/90 hover:border-slate-500 hover:bg-slate-800"
                          : "bg-white/75 text-stone-700 border-stone-200/90 hover:border-stone-400 hover:bg-white"
                    )}
                  >
                    <span
                      className={cn(
                        "font-mono text-[10px]",
                        isSelected
                          ? "text-[#E8686D]"
                          : isNightMode
                            ? "text-slate-500"
                            : "text-stone-400"
                      )}
                    >
                      {level.step}
                    </span>
                    <span className="font-medium">{level.label}</span>
                    <span
                      className={cn(
                        "font-serif text-[11px] hidden sm:inline",
                        isSelected
                          ? isNightMode
                            ? "text-slate-300"
                            : "text-stone-300"
                          : isNightMode
                            ? "text-slate-500"
                            : "text-stone-400"
                      )}
                    >
                      {level.jpLabel}
                    </span>
                  </button>

                  {index < granularityLevels.length - 1 && (
                    <ChevronRight
                      aria-hidden="true"
                      className={cn(
                        "h-3.5 w-3.5 shrink-0 hidden md:inline",
                        isNightMode ? "text-slate-700" : "text-stone-300"
                      )}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          <div
            className={cn(
              "border-t border-b py-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-center transition-colors duration-500",
              isNightMode ? "border-slate-700/80" : "border-stone-200/80"
            )}
          >
            <div className="md:col-span-7 space-y-1.5">
              <div className="flex items-center gap-2.5">
                <span
                  className={cn(
                    "font-mono text-xs font-semibold",
                    isNightMode ? "text-[#E05258]" : "text-[#C53D43]"
                  )}
                >
                  {t("landing.variant1.tierLabel", { step: activeLevel.step })}
                </span>
                <span className={isNightMode ? "text-slate-600" : "text-stone-300"}>
                  ·
                </span>
                <span
                  className={cn(
                    "text-sm font-semibold",
                    isNightMode ? "text-[#F3EFE6]" : "text-stone-900"
                  )}
                >
                  {activeLevel.label}
                </span>
                <span
                  className={cn(
                    "font-serif text-xs",
                    isNightMode ? "text-slate-400" : "text-stone-400"
                  )}
                >
                  {activeLevel.jpLabel}
                </span>
              </div>
              <p
                className={cn(
                  "text-sm leading-relaxed",
                  isNightMode ? "text-slate-300" : "text-stone-600"
                )}
              >
                {activeLevel.summary}
              </p>
            </div>

            <div className="md:col-span-5 flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-end justify-between gap-3">
              <p
                className={cn(
                  "text-xs font-mono border px-3 py-1.5 rounded-lg transition-colors duration-500",
                  isNightMode
                    ? "text-slate-300 bg-slate-800/80 border-slate-700"
                    : "text-stone-500 bg-white/80 border-stone-200/80"
                )}
              >
                {activeLevel.example}
              </p>
              <button
                type="button"
                onClick={() => onEnterApp(activeLevel.targetTab)}
                className={cn(
                  "inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  isNightMode
                    ? "text-[#E05258] hover:text-[#F07A7F]"
                    : "text-[#C53D43] hover:text-[#9E2F34]"
                )}
              >
                <span>{t("landing.variant1.openInApp")}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          SECTION 2 : LES TROIS ONGLETS DE L'APPLICATION (INDEX ÉDITORIAL)
      ================================================================ */}
      <section
        aria-labelledby="workspaces-heading"
        className="relative z-10 max-w-6xl mx-auto px-6 sm:px-10 py-14 sm:py-18"
      >
        <div className="mb-8 space-y-1">
          <p
            className={cn(
              "text-[11px] font-mono uppercase tracking-[0.2em]",
              isNightMode ? "text-slate-400" : "text-stone-400"
            )}
          >
            {t("landing.variant1.workspacesOverline")}
          </p>
          <h2
            id="workspaces-heading"
            className={cn(
              "text-xl sm:text-2xl font-semibold tracking-tight",
              isNightMode ? "text-[#F3EFE6]" : "text-stone-900"
            )}
          >
            {t("landing.variant1.workspacesHeading")}
          </h2>
        </div>

        <div
          className={cn(
            "divide-y border-t border-b transition-colors duration-500",
            isNightMode
              ? "divide-slate-700/80 border-slate-700/80"
              : "divide-stone-200/90 border-stone-200/90"
          )}
        >
          {workspaces.map((ws) => {
            const Icon = ws.icon;
            return (
              <div
                key={ws.tab}
                onClick={() => onEnterApp(ws.tab)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onEnterApp(ws.tab);
                  }
                }}
                className={cn(
                  "group py-6 sm:py-7 flex flex-col md:flex-row md:items-center justify-between gap-4 px-2 sm:px-4 -mx-2 sm:-mx-4 rounded-xl transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2",
                  isNightMode
                    ? "hover:bg-slate-800/45 focus-visible:outline-[#E05258]"
                    : "hover:bg-white/50 focus-visible:outline-[#C53D43]"
                )}
              >
                <div className="flex items-start sm:items-center gap-4 sm:gap-6 md:w-5/12">
                  <span
                    className={cn(
                      "font-serif text-sm w-5 shrink-0",
                      isNightMode ? "text-slate-500" : "text-stone-400"
                    )}
                  >
                    {ws.index}.
                  </span>
                  <div className="flex items-center gap-2.5">
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        isNightMode ? "text-[#E05258]" : "text-[#C53D43]"
                      )}
                    />
                    <h3
                      className={cn(
                        "text-base sm:text-lg font-semibold transition-colors",
                        isNightMode
                          ? "text-[#F3EFE6] group-hover:text-[#E05258]"
                          : "text-stone-900 group-hover:text-[#C53D43]"
                      )}
                    >
                      {ws.title}
                    </h3>
                    <span
                      className={cn(
                        "font-serif text-xs",
                        isNightMode ? "text-slate-500" : "text-stone-400"
                      )}
                    >
                      {ws.jp}
                    </span>
                  </div>
                </div>

                <p
                  className={cn(
                    "text-xs sm:text-sm leading-relaxed md:w-5/12",
                    isNightMode ? "text-slate-300" : "text-stone-600"
                  )}
                >
                  {ws.description}
                </p>

                <div className="md:w-2/12 flex md:justify-end">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 text-xs font-medium transition-colors",
                      isNightMode
                        ? "text-slate-300 group-hover:text-[#E05258]"
                        : "text-stone-700 group-hover:text-[#C53D43]"
                    )}
                  >
                    <span>{ws.actionLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default LandingPage;
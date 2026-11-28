"use client";

import React, { useMemo, useState } from "react";
import { ArrowRight, Compass } from "lucide-react";
import { ToriiGateIcon } from "@/components/layout/Header";
import { ZenGardenCanvas } from "./ZenGardenCanvas";
import {
  getDirectTabs,
  getHeroHierarchySteps,
  getStandardHierarchy,
  getTokyoHierarchy,
  getWorkspaceSpaces,
} from "../shared/hierarchyData";
import type { HierarchyMode, LandingPageProps } from "../shared/types";
import { useThemeStore } from "@/store/useThemeStore";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/utils";

export type { LandingPageProps };

export function LandingPage({ onEnterApp }: LandingPageProps) {
  const [hierarchyMode, setHierarchyMode] = useState<HierarchyMode>("standard");
  const isNightMode = useThemeStore((state) => state.isNightMode);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const { t } = useTranslation();

  const directTabs = useMemo(() => getDirectTabs(t), [t]);
  const heroHierarchySteps = useMemo(() => getHeroHierarchySteps(t), [t]);
  const standardHierarchy = useMemo(() => getStandardHierarchy(t), [t]);
  const tokyoHierarchy = useMemo(() => getTokyoHierarchy(t), [t]);
  const workspaceSpaces = useMemo(() => getWorkspaceSpaces(t), [t]);

  const activeLevels =
    hierarchyMode === "standard" ? standardHierarchy : tokyoHierarchy;

  return (
    <div
      className={cn(
        "relative min-h-screen w-full overflow-x-hidden transition-colors duration-700 selection:bg-[#C53D43]/20",
        isNightMode
          ? "bg-[#15223B] text-[#E2E8F0] selection:text-white"
          : "bg-[#FBF7F0] text-[#334155] selection:text-[#0F172A]"
      )}
    >
      {/* Scène contemplative Three.js + contrôles Jour/Nuit, Langue et SFX en haut à droite */}
      <ZenGardenCanvas
        isNightMode={isNightMode}
        onToggleNightMode={toggleTheme}
      />

      {/* Dégradé latéral pour préserver la lisibilité à gauche */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none fixed inset-0 z-[1] transition-opacity duration-700 bg-gradient-to-r from-[#FBF7F0] via-[#FBF7F0]/86 to-[#FBF7F0]/18",
          isNightMode ? "opacity-0" : "opacity-100"
        )}
      />
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none fixed inset-0 z-[1] transition-opacity duration-700 bg-gradient-to-r from-[#15223B]/90 via-[#15223B]/65 to-[#15223B]/10",
          isNightMode ? "opacity-100" : "opacity-0"
        )}
      />

      {/* Contenu éditorial sans bordures */}
      <div className="relative z-10 flex min-h-screen flex-col pb-24">
        {/* Corps principal */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-6 sm:px-10">
          {/* 1. HERO PLEIN ÉCRAN ANCRÉ À GAUCHE AVEC MA (間) */}
          <section
            aria-labelledby="hero-title"
            className="flex min-h-svh flex-col justify-center py-14 pointer-events-none"
          >
            <div className="max-w-xl pointer-events-auto">
              {/* Identité de marque */}
              <header className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#C53D43] to-[#9E2F34] text-white shadow-xs">
                  <ToriiGateIcon className="h-5 w-5" />
                </div>

                <div className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      "text-lg font-bold tracking-tight leading-none transition-colors duration-500",
                      isNightMode ? "text-[#F8FAFC]" : "text-[#0F172A]"
                    )}
                  >
                    旅プランナー
                  </span>
                  <span
                    className="h-3.5 w-px bg-[#C9A959]"
                    aria-hidden="true"
                  />
                  <span
                    className={cn(
                      "font-mono text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors duration-500",
                      isNightMode ? "text-[#F07A7F]" : "text-[#C53D43]"
                    )}
                  >
                    TABI PLANNER
                  </span>
                </div>
              </header>

              {/* Titre principal & Sous-titre */}
              <h1
                id="hero-title"
                className={cn(
                  "mt-8 sm:mt-10 text-[2.2rem] sm:text-[2.75rem] lg:text-[3.1rem] font-semibold tracking-[-0.025em] leading-[1.12] transition-colors duration-500",
                  isNightMode ? "text-[#F8FAFC]" : "text-[#0F172A]"
                )}
              >
                {t("landing.variant3.heroTitleLine1")}{" "}
                <span
                  className={cn(
                    "transition-colors duration-500",
                    isNightMode ? "text-[#F07A7F]" : "text-[#C53D43]"
                  )}
                >
                  {t("landing.variant3.heroTitleAccent")}
                </span>
              </h1>

              <p
                className={cn(
                  "mt-4 sm:mt-5 max-w-md text-[15px] sm:text-base leading-[1.65] font-normal transition-colors duration-500",
                  isNightMode ? "text-[#CBD5E1]" : "text-[#475569]"
                )}
              >
                {t("landing.variant3.heroSubtitle")}
              </p>

              {/* Rappel de la structure géographique */}
              <nav
                aria-label={t("landing.variant3.geoStructureAria")}
                className={cn(
                  "mt-6 sm:mt-7 pt-5 border-t transition-colors duration-500",
                  isNightMode ? "border-white/12" : "border-[#0F172A]/10"
                )}
              >
                <div
                  className={cn(
                    "flex flex-wrap items-center gap-x-2 gap-y-1.5 font-mono text-[11.5px] sm:text-xs leading-relaxed transition-colors duration-500",
                    isNightMode ? "text-[#94A3B8]" : "text-[#475569]"
                  )}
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
                            ? isNightMode
                              ? "font-medium text-[#F8FAFC]"
                              : "font-medium text-[#0F172A]"
                            : undefined
                        }
                      >
                        {step.label}
                        {step.detail && (
                          <span
                            className={cn(
                              "ml-1.5 font-medium transition-colors duration-500",
                              isNightMode ? "text-[#F07A7F]" : "text-[#C53D43]"
                            )}
                          >
                            ({step.detail})
                          </span>
                        )}
                      </span>
                    </React.Fragment>
                  ))}
                </div>
              </nav>

              {/* Action principale */}
              <div className="mt-8 sm:mt-9 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onEnterApp("tree")}
                  style={{ WebkitTapHighlightColor: "transparent" }}
                  className="group inline-flex items-center gap-3 rounded-lg bg-[#C53D43] px-6 py-3.5 text-sm font-medium text-white shadow-sm hover:bg-[#9E2F34] active:bg-[#88262B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43] transition-[background-color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer touch-manipulation"
                >
                  <span>{t("landing.variant3.primaryCta")}</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1" />
                </button>
              </div>

              {/* Accès directs aux 3 onglets */}
              <div
                aria-label={t("landing.shared.directTabsAria")}
                className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"
              >
                {directTabs.map(({ tab, label, kanji, icon: Icon }) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => onEnterApp(tab)}
                    style={{ WebkitTapHighlightColor: "transparent" }}
                    className={cn(
                      "group relative inline-flex items-center gap-2 py-1.5 text-xs sm:text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C53D43] rounded-xs transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer touch-manipulation",
                      isNightMode
                        ? "text-[#E2E8F0] hover:text-white"
                        : "text-[#1E293B] hover:text-[#0F172A]"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-3.5 w-3.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110",
                        isNightMode ? "text-[#F07A7F]" : "text-[#C53D43]"
                      )}
                    />
                    <span>{label}</span>
                    <span
                      className={cn(
                        "font-mono text-[10px] transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                        isNightMode
                          ? "text-[#94A3B8] group-hover:text-[#F07A7F]"
                          : "text-[#475569] group-hover:text-[#C53D43]"
                      )}
                    >
                      {kanji}
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute inset-x-0 bottom-0 h-[1.5px] origin-left scale-x-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100 group-focus-visible:scale-x-100",
                        isNightMode ? "bg-[#F07A7F]" : "bg-[#C53D43]"
                      )}
                    />
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 2. LES 3 ESPACES CLÉS DE L'APPLICATION */}
          <section
            aria-labelledby="spaces-title"
            className="pt-16 pb-12 sm:pt-24 sm:pb-16"
          >
            <div className="mb-10 max-w-xl">
              <p
                className={cn(
                  "font-mono text-xs uppercase tracking-[0.2em] transition-colors duration-500",
                  isNightMode ? "text-[#F07A7F]" : "text-[#C53D43]"
                )}
              >
                {t("landing.variant3.spacesOverline")}
              </p>
              <h2
                id="spaces-title"
                className={cn(
                  "mt-2 text-2xl font-semibold tracking-tight transition-colors duration-500 sm:text-3xl",
                  isNightMode ? "text-[#F8FAFC]" : "text-[#0F172A]"
                )}
              >
                {t("landing.variant3.spacesHeading")}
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
                    className={cn(
                      "group relative flex flex-col justify-between overflow-hidden rounded-2xl p-7 text-left transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43]",
                      isNightMode
                        ? "bg-[#0F1B33]/85 hover:bg-[#162647]/90 shadow-[0_12px_32px_rgba(4,9,20,0.45)] backdrop-blur-md"
                        : "bg-[#FBF7F0]/90 hover:bg-white/95 backdrop-blur-sm"
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "pointer-events-none absolute -bottom-3 right-3 select-none text-7xl font-semibold tracking-tighter transition-colors duration-300",
                        isNightMode
                          ? "text-white/[0.05] group-hover:text-[#F07A7F]/[0.12]"
                          : "text-[#0F172A]/[0.045] group-hover:text-[#C53D43]/[0.08]"
                      )}
                    >
                      {space.kanji}
                    </span>

                    <div>
                      <div className="flex items-center justify-between">
                        <span
                          className={cn(
                            "font-mono text-xs transition-colors duration-300",
                            isNightMode ? "text-[#F07A7F]" : "text-[#C53D43]"
                          )}
                        >
                          {space.kanji}
                        </span>
                        <Icon
                          className={cn(
                            "h-4 w-4 transition-colors duration-200",
                            isNightMode
                              ? "text-[#E2E8F0]/75 group-hover:text-[#F07A7F]"
                              : "text-[#334155]/70 group-hover:text-[#C53D43]"
                          )}
                        />
                      </div>

                      <h3
                        className={cn(
                          "mt-5 text-lg font-semibold tracking-tight transition-colors",
                          isNightMode
                            ? "text-[#F8FAFC] group-hover:text-[#F07A7F]"
                            : "text-[#0F172A] group-hover:text-[#C53D43]"
                        )}
                      >
                        {space.title}
                      </h3>

                      <p
                        className={cn(
                          "mt-2.5 text-sm leading-relaxed transition-colors duration-500",
                          isNightMode ? "text-[#CBD5E1]" : "text-[#334155]"
                        )}
                      >
                        {space.description}
                      </p>
                    </div>

                    <div className="mt-8 flex items-center justify-end">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 text-xs font-medium transition-colors",
                          isNightMode
                            ? "text-[#F8FAFC] group-hover:text-[#F07A7F]"
                            : "text-[#0F172A] group-hover:text-[#C53D43]"
                        )}
                      >
                        <span>{t("landing.variant3.openSpace")}</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 ease-out group-hover:translate-x-1" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. GRANULARITÉ GÉOGRAPHIQUE */}
          <section
            aria-labelledby="granularity-title"
            className="pt-10 sm:pt-14"
          >
            <div
              data-ui-card
              className={cn(
                "rounded-2xl p-7 transition-all duration-500 sm:p-10",
                isNightMode
                  ? "bg-[#0F1B33]/85 shadow-[0_12px_36px_rgba(4,9,20,0.5)] backdrop-blur-md"
                  : "bg-[#FBF7F0]/90 backdrop-blur-sm"
              )}
            >
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                <div className="max-w-xl">
                  <p
                    className={cn(
                      "font-mono text-xs uppercase tracking-[0.2em] transition-colors duration-500",
                      isNightMode ? "text-[#F07A7F]" : "text-[#C53D43]"
                    )}
                  >
                    {t("landing.variant3.granularityOverline")}
                  </p>
                  <h2
                    id="granularity-title"
                    className={cn(
                      "mt-2 text-2xl font-semibold tracking-tight transition-colors duration-500 sm:text-3xl",
                      isNightMode ? "text-[#F8FAFC]" : "text-[#0F172A]"
                    )}
                  >
                    {t("landing.variant3.granularityHeading")}
                  </h2>
                  <p
                    className={cn(
                      "mt-3 text-sm leading-relaxed transition-colors duration-500",
                      isNightMode ? "text-[#CBD5E1]" : "text-[#334155]"
                    )}
                  >
                    {t("landing.variant3.granularityDesc")}
                  </p>
                </div>

                {/* Basculeur Cas standard / Cas particulier de Tokyo */}
                <div
                  role="group"
                  aria-label={t("landing.variant3.hierarchyToggleAria")}
                  className={cn(
                    "inline-flex self-start rounded-xl p-1 transition-colors duration-500 lg:self-end",
                    isNightMode ? "bg-[#131F36]/90" : "bg-[#F3ECE0]"
                  )}
                >
                  <button
                    type="button"
                    aria-pressed={hierarchyMode === "standard"}
                    onClick={() => setHierarchyMode("standard")}
                    className={cn(
                      "rounded-lg px-3.5 py-2 text-xs font-medium transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43]",
                      hierarchyMode === "standard"
                        ? isNightMode
                          ? "bg-[#F8FAFC] text-[#0F172A]"
                          : "bg-[#0F172A] text-white"
                        : isNightMode
                        ? "text-[#CBD5E1] hover:text-white"
                        : "text-[#334155] hover:text-[#0F172A]"
                    )}
                  >
                    {t("landing.variant3.standardCase")}
                  </button>
                  <button
                    type="button"
                    aria-pressed={hierarchyMode === "tokyo"}
                    onClick={() => setHierarchyMode("tokyo")}
                    className={cn(
                      "rounded-lg px-3.5 py-2 text-xs font-medium transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43]",
                      hierarchyMode === "tokyo"
                        ? "bg-[#C53D43] text-white"
                        : isNightMode
                        ? "text-[#CBD5E1] hover:text-white"
                        : "text-[#334155] hover:text-[#0F172A]"
                    )}
                  >
                    {t("landing.variant3.tokyoCase")}
                  </button>
                </div>
              </div>

              {/* Fil d'Ariane visuel sans bordure */}
              <div className="mt-9 overflow-x-auto pb-1">
                <ol className="flex min-w-max items-center gap-2.5 sm:gap-3">
                  {activeLevels.map((step, index) => {
                    const isLast = index === activeLevels.length - 1;
                    return (
                      <React.Fragment key={`${hierarchyMode}-${step.label}`}>
                        <li
                          className={cn(
                            "flex items-center gap-2.5 rounded-xl px-4 py-2.5 transition-colors duration-300",
                            step.isSpecific
                              ? isNightMode
                                ? "bg-[#C53D43]/25 text-[#F8FAFC]"
                                : "bg-[#C53D43]/10 text-[#0F172A]"
                              : isLast
                              ? isNightMode
                                ? "bg-[#C9A959]/25 text-[#F8FAFC]"
                                : "bg-[#C9A959]/15 text-[#0F172A]"
                              : isNightMode
                              ? "bg-[#1C2E52]/90 text-[#F8FAFC]"
                              : "bg-white/85 text-[#0F172A]"
                          )}
                        >
                          <span className="text-sm font-medium">
                            {step.label}
                          </span>
                          <span
                            className={cn(
                              "font-mono text-[11px]",
                              step.isSpecific
                                ? isNightMode
                                  ? "text-[#F07A7F]"
                                  : "text-[#C53D43]"
                                : isNightMode
                                ? "text-[#E2E8F0]/75"
                                : "text-[#334155]/70"
                            )}
                          >
                            {step.ja}
                          </span>
                        </li>
                        {!isLast && (
                          <li
                            aria-hidden="true"
                            className={cn(
                              "font-mono text-xs select-none",
                              isNightMode
                                ? "text-[#E2E8F0]/50"
                                : "text-[#334155]/50"
                            )}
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
                className={cn(
                  "mt-6 flex flex-wrap items-center justify-between gap-3 pt-2 text-xs transition-colors duration-500",
                  isNightMode ? "text-[#CBD5E1]" : "text-[#334155]"
                )}
              >
                <div className="flex items-center gap-2">
                  <Compass className="h-3.5 w-3.5 text-[#C9A959] shrink-0" />
                  {hierarchyMode === "standard" ? (
                    <span>
                      {t("landing.variant3.exampleLabel")}{" "}
                      <span
                        className={cn(
                          "font-mono",
                          isNightMode ? "text-[#F8FAFC]" : "text-[#0F172A]"
                        )}
                      >
                        {t("landing.variant3.standardExample")}
                      </span>
                    </span>
                  ) : (
                    <span>
                      {t("landing.variant3.exampleLabel")}{" "}
                      <span
                        className={cn(
                          "font-mono",
                          isNightMode ? "text-[#F8FAFC]" : "text-[#0F172A]"
                        )}
                      >
                        {t("landing.variant3.tokyoExample")}
                      </span>
                    </span>
                  )}
                </div>

                <span
                  className={cn(
                    "font-mono text-[11px]",
                    isNightMode ? "text-[#E2E8F0]/80" : "text-[#334155]/75"
                  )}
                >
                  {hierarchyMode === "standard"
                    ? t("landing.variant3.standardLevelsCount")
                    : t("landing.variant3.tokyoLevelsCount")}
                </span>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

export default LandingPage;
"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { ToriiGateIcon } from "@/components/layout/Header";
import { cn } from "@/lib/utils";
import { ArrowRight, Compass, Loader2, Moon, Sun } from "lucide-react";
import {
  getStandardHierarchy,
  getTokyoHierarchy,
  getWorkspaceSpaces,
} from "../shared/hierarchyData";
import type { HierarchyMode, LandingPageProps } from "../shared/types";
import { LandingLanguageSwitcher } from "../shared/LandingLanguageSwitcher";
import { useThemeStore } from "@/store/useThemeStore";
import { useTranslation } from "@/hooks/useTranslation";

export type { LandingPageProps };

const ChureitoHeroCanvas = dynamic(() => import("./ChureitoHeroCanvas"), {
  ssr: false,
});

export function LandingPage({ onEnterApp }: LandingPageProps) {
  const [hierarchyMode, setHierarchyMode] = useState<HierarchyMode>("standard");
  const isNightMode = useThemeStore((state) => state.isNightMode);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const { t } = useTranslation();
  const [isSceneReady, setIsSceneReady] = useState<boolean>(false);

  const standardHierarchy = useMemo(() => getStandardHierarchy(t), [t]);
  const tokyoHierarchy = useMemo(() => getTokyoHierarchy(t), [t]);
  const workspaceSpaces = useMemo(() => getWorkspaceSpaces(t), [t]);

  const activeLevels =
    hierarchyMode === "standard" ? standardHierarchy : tokyoHierarchy;

  const handleSceneReady = useCallback(() => {
    setIsSceneReady(true);
  }, []);

  // Sécurité : libérer l'écran si WebGL est bloqué ou met trop de temps
  useEffect(() => {
    if (isSceneReady) return;
    const fallbackTimer = window.setTimeout(() => {
      setIsSceneReady(true);
    }, 8000);
    return () => window.clearTimeout(fallbackTimer);
  }, [isSceneReady]);

  return (
    <>
      {/* Animation de chargement identique à page.tsx tant que le rendu 3D n'est pas prêt */}
      {!isSceneReady && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-50 flex min-h-screen w-full flex-col items-center justify-center bg-[#FBF7F0] dark:bg-[#0B1528]"
        >
          <div className="flex flex-col items-center gap-4 p-8 text-center animate-in fade-in">
            <div className="relative flex items-center justify-center">
              <Loader2 className="h-12 w-12 text-[#C53D43] dark:text-[#F07A7F] animate-spin" />
              <span className="absolute text-sm font-bold text-[#C53D43] dark:text-[#F07A7F]">
                日本
              </span>
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800 dark:text-[#F8FAFC] tracking-tight">
                旅プランナー
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {t("landing.variant5.loadingTerrain")}
              </p>
            </div>
          </div>
        </div>
      )}

      <div
        aria-hidden={!isSceneReady}
        className={cn(
          "relative w-full transition-opacity duration-500 selection:bg-[#C53D43]/15 selection:text-[#C53D43]",
          isNightMode
            ? "bg-[#0B1528] text-[#E2E8F0]"
            : "bg-[#FBF7F0] text-[#334155]",
          isSceneReady
            ? "min-h-screen opacity-100"
            : "h-screen overflow-hidden opacity-0 pointer-events-none"
        )}
      >
        {/* Arrière-plan 3D fixe plein écran : Pagode Chureito, Sakura, Fujiyoshida & Mont Fuji */}
        <div
          className={cn(
            "fixed inset-0 z-0 overflow-hidden transition-colors duration-500",
            isNightMode ? "bg-[#0B1528]" : "bg-[#FBF7F0]"
          )}
        >
          <ChureitoHeroCanvas
            isNightMode={isNightMode}
            onReady={handleSceneReady}
          />

          {/* Voile atmosphérique directionnel à gauche pour garantir le contraste typographique */}
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 z-[1] transition-opacity duration-700",
              isNightMode ? "opacity-0" : "opacity-100"
            )}
            style={{
              background:
                "linear-gradient(90deg, rgba(251,247,240,0.86) 0%, rgba(251,247,240,0.52) 34%, rgba(251,247,240,0.0) 64%)",
            }}
          />
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 z-[1] transition-opacity duration-700",
              isNightMode ? "opacity-100" : "opacity-0"
            )}
            style={{
              background:
                "linear-gradient(90deg, rgba(11,21,40,0.82) 0%, rgba(11,21,40,0.46) 34%, rgba(11,21,40,0.0) 64%)",
            }}
          />
        </div>

        {/* Contenu superposé défilant */}
        <div className="relative z-10 flex min-h-screen w-full flex-col">
          {/* Navigation supérieure minimaliste */}
          <header className="mx-auto flex min-h-20 w-full max-w-6xl shrink-0 flex-wrap items-center justify-between gap-3 px-6 py-4 sm:px-10 sm:py-0">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#C53D43] text-white shadow-xs">
                <ToriiGateIcon className="h-5 w-5" />
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "text-base font-bold tracking-tight transition-colors duration-500",
                    isNightMode ? "text-[#F8FAFC]" : "text-[#0F172A]"
                  )}
                >
                  旅プランナー
                </span>
                <span
                  className={cn(
                    "rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors duration-500",
                    isNightMode
                      ? "border-[#F07A7F]/35 bg-[#0B1528]/60 text-[#F07A7F]"
                      : "border-[#C53D43]/25 bg-[#FBF7F0]/80 text-[#C53D43]"
                  )}
                >
                  Tabi Planner
                </span>
              </div>
            </div>

            <nav
              aria-label={t("landing.variant5.mainNavAria")}
              className="flex flex-wrap items-center gap-2.5 sm:gap-3"
            >
              {/* Commutateur Jour / Nuit */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-pressed={isNightMode}
                aria-label={
                  isNightMode
                    ? t("landing.variant5.switchToDay")
                    : t("landing.variant5.switchToNight")
                }
                className={cn(
                  "inline-flex min-h-[38px] items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium backdrop-blur-xs transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43]",
                  isNightMode
                    ? "border-[#B8D4F5]/30 bg-[#0B1528]/75 text-[#F8FAFC] hover:border-[#B8D4F5]/60"
                    : "border-slate-300/80 bg-[#FBF7F0]/85 text-[#0F172A] hover:border-slate-400"
                )}
              >
                {isNightMode ? (
                  <>
                    <Moon className="h-3.5 w-3.5 text-[#B8D4F5]" />
                    <span>{t("landing.variant5.nightLabel")}</span>
                  </>
                ) : (
                  <>
                    <Sun className="h-3.5 w-3.5 text-[#C9A959]" />
                    <span>{t("landing.variant5.dayLabel")}</span>
                  </>
                )}
              </button>

              {/* Sélecteur de langue à droite du commutateur Jour / Nuit */}
              <LandingLanguageSwitcher
                isNightMode={isNightMode}
                variant="chureito"
                align="right"
              />

              <button
                type="button"
                onClick={() => onEnterApp("tree")}
                className="inline-flex min-h-[38px] items-center rounded-full bg-[#C53D43] px-4 py-1.5 text-xs font-medium text-white transition-colors duration-200 hover:bg-[#9E2F34] active:bg-[#8A262B] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43]"
              >
                {t("landing.variant5.openApp")}
              </button>
            </nav>
          </header>

          {/* Corps principal */}
          <main className="mx-auto w-full max-w-6xl flex-1 px-6 sm:px-10">
            {/* 1. HERO PLEIN ÉCRAN */}
            <section
              aria-labelledby="hero-title"
              className="flex min-h-[calc(100svh-5rem)] flex-col justify-center pb-10 pt-4"
            >
              <div className="flex items-start justify-between gap-8">
                <div className="max-w-xl">
                  {/* Grand titre japonais conservé */}
                  <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                    <span
                      className={cn(
                        "text-4xl font-semibold tracking-tight transition-colors duration-500 sm:text-6xl",
                        isNightMode ? "text-[#F8FAFC]" : "text-[#0F172A]"
                      )}
                    >
                      旅プランナー
                    </span>
                    <span
                      className={cn(
                        "font-mono text-xs font-medium uppercase tracking-[0.28em] transition-colors duration-500 sm:text-sm",
                        isNightMode ? "text-[#F07A7F]" : "text-[#C53D43]"
                      )}
                    >
                      TABI PLANNER
                    </span>
                  </div>

                  {/* Surtitre géographique */}
                  <p
                    className={cn(
                      "mt-6 font-mono text-xs uppercase tracking-[0.2em] transition-colors duration-500",
                      isNightMode ? "text-[#CBD5E1]/75" : "text-[#334155]/75"
                    )}
                  >
                    {t("landing.variant5.heroOverline")}
                  </p>

                  {/* Accroche éditoriale */}
                  <h1
                    id="hero-title"
                    className={cn(
                      "mt-3 text-3xl font-semibold leading-[1.15] tracking-tight transition-colors duration-500 sm:text-5xl",
                      isNightMode ? "text-[#F8FAFC]" : "text-[#0F172A]"
                    )}
                  >
                    {t("landing.variant5.heroTitleLine1")}{" "}
                    <span
                      className={cn(
                        "font-normal transition-colors duration-500",
                        isNightMode ? "text-[#F07A7F]" : "text-[#C53D43]"
                      )}
                    >
                      {t("landing.variant5.heroTitleAccent")}
                    </span>
                  </h1>

                  {/* Description */}
                  <p
                    className={cn(
                      "mt-5 max-w-lg text-sm leading-relaxed transition-colors duration-500 sm:text-base",
                      isNightMode ? "text-[#E2E8F0]" : "text-[#334155]"
                    )}
                  >
                    {t("landing.variant5.heroSubtitle")}
                  </p>

                  {/* Actions */}
                  <div className="mt-8 flex flex-wrap items-center gap-6">
                    <button
                      type="button"
                      onClick={() => onEnterApp("tree")}
                      className="group inline-flex items-center gap-2.5 rounded-full bg-[#C53D43] px-6 py-3.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-[#A63136] active:bg-[#8A262B] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43]"
                    >
                      <span>{t("landing.variant5.primaryCta")}</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-200 ease-out group-hover:translate-x-1" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onEnterApp("map")}
                      className={cn(
                        "text-sm font-medium underline underline-offset-4 transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C53D43]",
                        isNightMode
                          ? "text-[#CBD5E1] decoration-[#CBD5E1]/35 hover:text-white hover:decoration-white/80"
                          : "text-[#334155] decoration-[#334155]/35 hover:text-[#0F172A] hover:decoration-[#0F172A]/80"
                      )}
                    >
                      {t("landing.variant5.secondaryCta")}
                    </button>
                  </div>
                </div>

                {/* Calligraphie verticale discrète (Tategaki) */}
                <div
                  aria-hidden="true"
                  className="hidden select-none flex-col items-center gap-3 pt-2 lg:flex"
                />
              </div>
            </section>

            {/* 2. LES 3 ESPACES CLÉS DE L'APPLICATION */}
            <section
              aria-labelledby="spaces-title"
              className="pointer-events-auto pt-12 pb-12 sm:pt-20 sm:pb-16"
            >
              <div className="mb-10 max-w-xl">
                <p
                  className={cn(
                    "font-mono text-xs font-medium uppercase tracking-[0.2em] transition-colors duration-500",
                    isNightMode
                      ? "text-[#F07A7F] [text-shadow:0_2px_14px_rgba(11,19,36,0.98)]"
                      : "text-[#C53D43] [text-shadow:0_1px_14px_rgba(251,247,240,1),0_0_26px_rgba(251,247,240,0.95)]"
                  )}
                >
                  {t("landing.variant5.spacesOverline")}
                </p>
                <h2
                  id="spaces-title"
                  className={cn(
                    "mt-2 text-2xl font-semibold tracking-tight transition-colors duration-500 sm:text-3xl",
                    isNightMode
                      ? "text-[#F8FAFC] [text-shadow:0_2px_18px_rgba(11,19,36,0.98)]"
                      : "text-[#0F172A] [text-shadow:0_1px_16px_rgba(251,247,240,1),0_0_30px_rgba(251,247,240,0.95)]"
                  )}
                >
                  {t("landing.variant5.spacesHeading")}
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
                      className={cn(
                        "group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-7 text-left transition-all duration-300 cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43]",
                        isNightMode
                          ? "border-transparent bg-[#13223D]/86 hover:bg-[#192C4E]/92 shadow-[0_12px_34px_rgba(7,13,26,0.55)] backdrop-blur-md"
                          : "border-[#0F172A]/10 bg-[#FBF7F0]/90 hover:border-[#C53D43]/35 hover:bg-[#FFFDF9]/96 shadow-[0_10px_30px_rgba(28,25,23,0.08)] backdrop-blur-md"
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "pointer-events-none absolute -bottom-3 right-3 select-none text-7xl font-semibold tracking-tighter transition-colors duration-300",
                          isNightMode
                            ? "text-white/[0.05] group-hover:text-[#F07A7F]/[0.12]"
                            : "text-[#0F172A]/[0.05] group-hover:text-[#C53D43]/[0.09]"
                        )}
                      >
                        {space.kanji}
                      </span>

                      <div>
                        <div className="flex items-center justify-between">
                          <span
                            className={cn(
                              "font-mono text-xs font-medium transition-colors duration-300",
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
                                : "text-[#334155]/75 group-hover:text-[#C53D43]"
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
                          <span>{t("landing.variant5.openSpace")}</span>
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
              className="pointer-events-auto pt-8 pb-20 sm:pt-12 sm:pb-28"
            >
              <div
                data-ui-card
                className={cn(
                  "rounded-2xl border p-7 transition-all duration-500 sm:p-10",
                  isNightMode
                    ? "border-transparent bg-[#13223D]/86 shadow-[0_12px_36px_rgba(7,13,26,0.55)] backdrop-blur-md"
                    : "border-[#0F172A]/10 bg-[#FBF7F0]/90 shadow-[0_10px_30px_rgba(28,25,23,0.08)] backdrop-blur-md"
                )}
              >
                <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                  <div className="max-w-xl">
                    <p
                      className={cn(
                        "font-mono text-xs font-medium uppercase tracking-[0.2em] transition-colors duration-500",
                        isNightMode ? "text-[#F07A7F]" : "text-[#C53D43]"
                      )}
                    >
                      {t("landing.variant5.granularityOverline")}
                    </p>
                    <h2
                      id="granularity-title"
                      className={cn(
                        "mt-2 text-2xl font-semibold tracking-tight transition-colors duration-500 sm:text-3xl",
                        isNightMode ? "text-[#F8FAFC]" : "text-[#0F172A]"
                      )}
                    >
                      {t("landing.variant5.granularityHeading")}
                    </h2>
                    <p
                      className={cn(
                        "mt-3 text-sm leading-relaxed transition-colors duration-500",
                        isNightMode ? "text-[#CBD5E1]" : "text-[#334155]"
                      )}
                    >
                      {t("landing.variant5.granularityDesc")}
                    </p>
                  </div>

                  {/* Basculeur Cas standard / Cas particulier de Tokyo */}
                  <div
                    role="group"
                    aria-label={t("landing.variant5.hierarchyToggleAria")}
                    className={cn(
                      "inline-flex self-start rounded-xl border p-1 transition-colors duration-500 lg:self-end",
                      isNightMode
                        ? "border-transparent bg-[#0B1426]/85"
                        : "border-[#0F172A]/10 bg-[#F2EAE0]/90"
                    )}
                  >
                    <button
                      type="button"
                      aria-pressed={hierarchyMode === "standard"}
                      onClick={() => setHierarchyMode("standard")}
                      style={{ WebkitTapHighlightColor: "transparent" }}
                      className={cn(
                        "rounded-lg px-3.5 py-2 text-xs font-medium transition-colors duration-200 cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43]",
                        hierarchyMode === "standard"
                          ? isNightMode
                            ? "bg-[#F8FAFC] text-[#0F172A]"
                            : "bg-[#0F172A] text-[#FFFDF9]"
                          : isNightMode
                          ? "text-[#CBD5E1] hover:text-white"
                          : "text-[#334155] hover:text-[#0F172A]"
                      )}
                    >
                      {t("landing.variant5.standardCase")}
                    </button>
                    <button
                      type="button"
                      aria-pressed={hierarchyMode === "tokyo"}
                      onClick={() => setHierarchyMode("tokyo")}
                      style={{ WebkitTapHighlightColor: "transparent" }}
                      className={cn(
                        "rounded-lg px-3.5 py-2 text-xs font-medium transition-colors duration-200 cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43]",
                        hierarchyMode === "tokyo"
                          ? "bg-[#C53D43] text-[#FFFDF9]"
                          : isNightMode
                          ? "text-[#CBD5E1] hover:text-white"
                          : "text-[#334155] hover:text-[#0F172A]"
                      )}
                    >
                      {t("landing.variant5.tokyoCase")}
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
                            className={cn(
                              "flex items-center gap-2.5 rounded-xl border px-4 py-2.5 transition-colors duration-300",
                              step.isSpecific
                                ? isNightMode
                                  ? "border-[#F07A7F]/35 bg-[#C53D43]/25 text-[#F8FAFC]"
                                  : "border-[#C53D43]/25 bg-[#C53D43]/10 text-[#0F172A]"
                                : isLast
                                ? isNightMode
                                  ? "border-[#D4A84F]/40 bg-[#D4A84F]/20 text-[#F8FAFC]"
                                  : "border-[#C9A959]/40 bg-[#C9A959]/16 text-[#0F172A]"
                                : isNightMode
                                ? "border-transparent bg-[#1A2D4F]/88 text-[#F8FAFC]"
                                : "border-[#0F172A]/10 bg-[#FFFDF9]/92 text-[#0F172A]"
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
                    <Compass
                      className={cn(
                        "h-3.5 w-3.5 shrink-0",
                        isNightMode ? "text-[#D4A84F]" : "text-[#C9A959]"
                      )}
                    />
                    {hierarchyMode === "standard" ? (
                      <span>
                        {t("landing.variant5.exampleLabel")}{" "}
                        <span
                          className={cn(
                            "font-mono",
                            isNightMode ? "text-[#F8FAFC]" : "text-[#0F172A]"
                          )}
                        >
                          {t("landing.variant5.standardExample")}
                        </span>
                      </span>
                    ) : (
                      <span>
                        {t("landing.variant5.exampleLabel")}{" "}
                        <span
                          className={cn(
                            "font-mono",
                            isNightMode ? "text-[#F8FAFC]" : "text-[#0F172A]"
                          )}
                        >
                          {t("landing.variant5.tokyoExample")}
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
                      ? t("landing.variant5.standardLevelsCount")
                      : t("landing.variant5.tokyoLevelsCount")}
                  </span>
                </div>
              </div>
            </section>
          </main>
        </div>
      </div>
    </>
  );
}

export default LandingPage;
"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Compass,
  Moon,
  Sun,
  Volume2,
  VolumeX,
} from "lucide-react";
import { ToriiGateIcon } from "@/components/layout/Header";
import { MeguroRiverCanvas } from "./MeguroRiverCanvas";
import {
  getStandardHierarchy,
  getTokyoHierarchy,
  getWorkspaceSpaces,
} from "../shared/hierarchyData";
import type { HierarchyMode, LandingPageProps } from "../shared/types";
import { LandingLanguageSwitcher } from "../shared/LandingLanguageSwitcher";
import { useThemeStore } from "@/store/useThemeStore";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/utils";

export interface MeguroLandingPageProps extends LandingPageProps {
  showSoundButton?: boolean;
}

export function LandingPage({
  onEnterApp,
  showSoundButton = true,
}: MeguroLandingPageProps) {
  const [hierarchyMode, setHierarchyMode] = useState<HierarchyMode>("standard");
  const isNightMode = useThemeStore((state) => state.isNightMode);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const { t } = useTranslation();
  const [effectiveSoundEnabled, setEffectiveSoundEnabled] =
    useState<boolean>(false);
  const [sfxVolume, setSfxVolume] = useState<number>(0.35);

  const standardHierarchy = useMemo(() => getStandardHierarchy(t), [t]);
  const tokyoHierarchy = useMemo(() => getTokyoHierarchy(t), [t]);
  const workspaceSpaces = useMemo(() => getWorkspaceSpaces(t), [t]);

  const activeLevels =
    hierarchyMode === "standard" ? standardHierarchy : tokyoHierarchy;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.landingTheme = isNightMode ? "night" : "day";
    return () => {
      delete root.dataset.landingTheme;
    };
  }, [isNightMode]);

  const onToggleNightMode = useCallback(() => {
    toggleTheme();
  }, [toggleTheme]);

  const handleToggleSound = useCallback(() => {
    setEffectiveSoundEnabled((prev) => !prev);
  }, []);

  const handleVolumeChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setSfxVolume(Number(event.target.value));
    },
    []
  );

  const sfxContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = sfxContainerRef.current;
    if (!el || !effectiveSoundEnabled) return;

    const handleWheel = (event: WheelEvent) => {
      if (event.deltaY === 0) return;
      event.preventDefault();

      const step = 0.05;
      const direction = event.deltaY < 0 ? 1 : -1;

      setSfxVolume((prev) => {
        const next = Math.round((prev + direction * step) * 100) / 100;
        return Math.min(1, Math.max(0.05, next));
      });
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", handleWheel);
    };
  }, [effectiveSoundEnabled]);

  return (
    <div
      className={cn(
        "relative min-h-[100dvh] w-full overflow-x-hidden font-sans transition-colors duration-500 motion-reduce:transition-none selection:bg-[#C53D43]/20",
        isNightMode
          ? "bg-[#111D33] text-stone-100 selection:text-white"
          : "bg-[#FBF7F0] text-stone-900 selection:text-stone-900"
      )}
    >
      {/* Arrière-plan 3D plein écran de la rivière Meguro */}
      <MeguroRiverCanvas
        isNightMode={isNightMode}
        isSfxEnabled={effectiveSoundEnabled}
        sfxVolume={sfxVolume}
        showSfxButton={false}
      />

      {/* Voile directionnel pour la lisibilité sur la rive gauche */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none fixed inset-0 z-[1] bg-[linear-gradient(90deg,rgba(251,247,240,0.92)_0%,rgba(251,247,240,0.76)_42%,rgba(251,247,240,0.18)_66%,transparent_82%)] transition-opacity duration-500 motion-reduce:transition-none",
          isNightMode ? "opacity-0" : "opacity-100"
        )}
      />
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none fixed inset-0 z-[1] bg-[linear-gradient(90deg,rgba(11,19,36,0.90)_0%,rgba(11,19,36,0.74)_42%,rgba(11,19,36,0.18)_66%,transparent_82%)] transition-opacity duration-500 motion-reduce:transition-none",
          isNightMode ? "opacity-100" : "opacity-0"
        )}
      />

      {/* Contrôles flottants mats en haut à droite */}
      <div className="absolute top-6 right-6 sm:top-8 sm:right-12 z-30 flex items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleNightMode}
          aria-pressed={isNightMode}
          aria-label={
            isNightMode
              ? t("landing.variant4.switchToDay")
              : t("landing.variant4.switchToNight")
          }
          style={{ WebkitTapHighlightColor: "transparent" }}
          className={cn(
            "group inline-flex items-center justify-center rounded-full border p-2.5 shadow-xs active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43] transition-colors duration-200 cursor-pointer touch-manipulation",
            isNightMode
              ? "border-transparent bg-[#111D33] text-[#F8FAFC] hover:bg-[#182847] hover:text-[#F07A7F]"
              : "border-[#0F172A]/12 bg-[#FBF7F0] text-[#0F172A] hover:bg-[#FFFDF9] hover:text-[#C53D43]"
          )}
        >
          {isNightMode ? (
            <Sun className="h-4 w-4 text-[#EAB308] group-hover:text-[#F07A7F] transition-colors duration-200" />
          ) : (
            <Moon className="h-4 w-4 text-[#475569] group-hover:text-[#C53D43] transition-colors duration-200" />
          )}
        </button>

        <LandingLanguageSwitcher
          isNightMode={isNightMode}
          variant="meguro"
          align="right"
        />

        {showSoundButton && (
          <div
            ref={sfxContainerRef}
            className={cn(
              "flex items-center gap-2 rounded-full border px-4 py-2 shadow-xs transition-colors duration-200",
              isNightMode
                ? "border-transparent bg-[#111D33]"
                : "border-[#0F172A]/12 bg-[#FBF7F0]"
            )}
          >
            <button
              type="button"
              onClick={handleToggleSound}
              aria-pressed={effectiveSoundEnabled}
              aria-label={
                effectiveSoundEnabled
                  ? t("landing.variant4.muteSoundAria")
                  : t("landing.variant4.unmuteSoundAria")
              }
              style={{ WebkitTapHighlightColor: "transparent" }}
              className={cn(
                "inline-flex items-center gap-2 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43] rounded-full transition-colors duration-200 cursor-pointer touch-manipulation",
                isNightMode
                  ? "text-[#F8FAFC] hover:text-[#F07A7F]"
                  : "text-[#0F172A] hover:text-[#C53D43]"
              )}
            >
              {effectiveSoundEnabled ? (
                <Volume2
                  className={cn(
                    "h-4 w-4",
                    isNightMode ? "text-[#F07A7F]" : "text-[#C53D43]"
                  )}
                />
              ) : (
                <VolumeX
                  className={cn(
                    "h-4 w-4",
                    isNightMode ? "text-[#94A3B8]" : "text-[#475569]"
                  )}
                />
              )}
              <span className="font-mono text-xs tracking-wider">
                庭音 · SFX
              </span>
              <span
                className={cn(
                  "inline-block h-1.5 w-1.5 rounded-full transition-colors duration-300",
                  effectiveSoundEnabled
                    ? isNightMode
                      ? "bg-[#F07A7F]"
                      : "bg-[#C53D43]"
                    : isNightMode
                    ? "bg-[#475569]"
                    : "bg-[#94A3B8]"
                )}
                aria-hidden="true"
              />
            </button>

            {effectiveSoundEnabled && (
              <label
                className={cn(
                  "flex items-center pl-2 border-l",
                  isNightMode ? "border-[#23375E]" : "border-[#0F172A]/12"
                )}
              >
                <span className="sr-only">
                  {t("landing.variant4.soundVolumeLabel")}
                </span>
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.01}
                  value={sfxVolume}
                  onChange={handleVolumeChange}
                  className={cn(
                    "w-16 sm:w-20 h-1 rounded-lg cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43]",
                    isNightMode
                      ? "accent-[#F07A7F] bg-[#23375E]"
                      : "accent-[#C53D43] bg-[#0F172A]/15"
                  )}
                />
              </label>
            )}
          </div>
        )}
      </div>

      {/* Corps principal */}
      <main className="relative z-10 mx-auto w-full max-w-7xl px-8 sm:px-14 lg:px-20 pointer-events-none">
        {/* 1. HERO */}
        <section
          aria-labelledby="hero-title"
          className="flex min-h-[100dvh] flex-col justify-center py-12"
        >
          <div className="max-w-2xl pointer-events-auto">
            {/* Grand logo Torii + Titre japonais */}
            <div className="flex flex-wrap items-center gap-4 sm:gap-6">
              <div className="flex h-12 w-12 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#C53D43] to-[#9E2F34] text-white shadow-sm">
                <ToriiGateIcon className="h-6 w-6 sm:h-8 sm:w-8" />
              </div>

              <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1.5">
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
            </div>

            {/* Surtitre géographique */}
            <p
              className={cn(
                "mt-8 font-mono text-xs uppercase tracking-[0.22em] transition-colors duration-500",
                isNightMode ? "text-[#CBD5E1]/80" : "text-[#334155]/80"
              )}
            >
              {t("landing.variant4.heroOverline")}
            </p>

            {/* Accroche éditoriale */}
            <h1
              id="hero-title"
              className={cn(
                "mt-3.5 text-3xl font-semibold leading-[1.15] tracking-tight text-balance transition-colors duration-500 sm:text-5xl",
                isNightMode ? "text-[#F8FAFC]" : "text-[#0F172A]"
              )}
            >
              {t("landing.variant4.heroTitleLine1")}{" "}
              <span
                className={cn(
                  "font-normal transition-colors duration-500",
                  isNightMode ? "text-[#F07A7F]" : "text-[#C53D43]"
                )}
              >
                {t("landing.variant4.heroTitleAccent")}
              </span>
            </h1>

            {/* Description */}
            <p
              className={cn(
                "mt-5 max-w-xl text-sm leading-relaxed text-pretty transition-colors duration-500 sm:text-base",
                isNightMode ? "text-[#E2E8F0]" : "text-[#334155]"
              )}
            >
              {t("landing.variant4.heroSubtitle")}
            </p>

            {/* Actions */}
            <div className="mt-9 flex flex-wrap items-center gap-7">
              <button
                type="button"
                onClick={() => onEnterApp("tree")}
                style={{ WebkitTapHighlightColor: "transparent" }}
                className="group inline-flex items-center gap-3 rounded-full bg-[#C53D43] px-7 py-3.5 text-sm font-medium text-white shadow-xs transition-[background-color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#A63136] active:bg-[#8A262B] active:scale-[0.98] cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43]"
              >
                <span>{t("landing.variant4.primaryCta")}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1" />
              </button>

              <button
                type="button"
                onClick={() => onEnterApp("map")}
                style={{ WebkitTapHighlightColor: "transparent" }}
                className={cn(
                  "text-sm font-medium underline underline-offset-4 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C53D43]",
                  isNightMode
                    ? "text-[#CBD5E1] decoration-[#CBD5E1]/35 hover:text-white hover:decoration-white/80"
                    : "text-[#334155] decoration-[#334155]/35 hover:text-[#0F172A] hover:decoration-[#0F172A]/80"
                )}
              >
                {t("landing.variant4.secondaryCta")}
              </button>
            </div>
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
                  ? "text-[#F07A7F] [text-shadow:0_1px_12px_rgba(11,19,36,0.95)]"
                  : "text-[#C53D43] [text-shadow:0_1px_12px_rgba(251,247,240,0.98)]"
              )}
            >
              {t("landing.variant4.spacesOverline")}
            </p>
            <h2
              id="spaces-title"
              className={cn(
                "mt-2 text-2xl font-semibold tracking-tight transition-colors duration-500 sm:text-3xl",
                isNightMode
                  ? "text-[#F8FAFC] [text-shadow:0_2px_16px_rgba(11,19,36,0.95)]"
                  : "text-[#0F172A] [text-shadow:0_2px_16px_rgba(251,247,240,0.98)]"
              )}
            >
              {t("landing.variant4.spacesHeading")}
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
                      ? "border-transparent bg-[#111D33] hover:bg-[#172744] shadow-[0_12px_32px_rgba(5,10,22,0.55)]"
                      : "border-[#0F172A]/10 bg-[#FBF7F0] hover:border-[#C53D43]/35 hover:bg-[#FFFDF9] shadow-[0_8px_24px_rgba(15,23,42,0.06)]"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute -bottom-3 right-3 select-none text-7xl font-semibold tracking-tighter transition-colors duration-300",
                      isNightMode
                        ? "text-white/[0.04] group-hover:text-[#F07A7F]/[0.11]"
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
                      <span>{t("landing.variant4.openSpace")}</span>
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
                ? "border-transparent bg-[#111D33] shadow-[0_12px_36px_rgba(5,10,22,0.55)]"
                : "border-[#0F172A]/10 bg-[#FBF7F0] shadow-[0_8px_24px_rgba(15,23,42,0.06)]"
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
                  {t("landing.variant4.granularityOverline")}
                </p>
                <h2
                  id="granularity-title"
                  className={cn(
                    "mt-2 text-2xl font-semibold tracking-tight transition-colors duration-500 sm:text-3xl",
                    isNightMode ? "text-[#F8FAFC]" : "text-[#0F172A]"
                  )}
                >
                  {t("landing.variant4.granularityHeading")}
                </h2>
                <p
                  className={cn(
                    "mt-3 text-sm leading-relaxed transition-colors duration-500",
                    isNightMode ? "text-[#CBD5E1]" : "text-[#334155]"
                  )}
                >
                  {t("landing.variant4.granularityDesc")}
                </p>
              </div>

              {/* Basculeur Cas standard / Cas particulier de Tokyo */}
              <div
                role="group"
                aria-label={t("landing.variant4.hierarchyToggleAria")}
                className={cn(
                  "inline-flex self-start rounded-xl border p-1 transition-colors duration-500 lg:self-end",
                  isNightMode
                    ? "border-transparent bg-[#0B1324]"
                    : "border-[#0F172A]/10 bg-[#F3ECE0]"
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
                        : "bg-[#0F172A] text-white"
                      : isNightMode
                      ? "text-[#CBD5E1] hover:text-white"
                      : "text-[#334155] hover:text-[#0F172A]"
                  )}
                >
                  {t("landing.variant4.standardCase")}
                </button>
                <button
                  type="button"
                  aria-pressed={hierarchyMode === "tokyo"}
                  onClick={() => setHierarchyMode("tokyo")}
                  style={{ WebkitTapHighlightColor: "transparent" }}
                  className={cn(
                    "rounded-lg px-3.5 py-2 text-xs font-medium transition-colors duration-200 cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43]",
                    hierarchyMode === "tokyo"
                      ? "bg-[#C53D43] text-white"
                      : isNightMode
                      ? "text-[#CBD5E1] hover:text-white"
                      : "text-[#334155] hover:text-[#0F172A]"
                  )}
                >
                  {t("landing.variant4.tokyoCase")}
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
                              ? "border-transparent bg-[#2E1E2E] text-[#F8FAFC]"
                              : "border-[#C53D43]/25 bg-[#F7E6E4] text-[#0F172A]"
                            : isLast
                            ? isNightMode
                              ? "border-transparent bg-[#26252B] text-[#F8FAFC]"
                              : "border-[#C9A959]/35 bg-[#F6EFE0] text-[#0F172A]"
                            : isNightMode
                            ? "border-transparent bg-[#182847] text-[#F8FAFC]"
                            : "border-[#0F172A]/10 bg-[#FFFDF9] text-[#0F172A]"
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
                <Compass className="h-3.5 w-3.5 shrink-0 text-[#C9A959]" />
                {hierarchyMode === "standard" ? (
                  <span>
                    {t("landing.variant4.exampleLabel")}{" "}
                    <span
                      className={cn(
                        "font-mono",
                        isNightMode ? "text-[#F8FAFC]" : "text-[#0F172A]"
                      )}
                    >
                      {t("landing.variant4.standardExample")}
                    </span>
                  </span>
                ) : (
                  <span>
                    {t("landing.variant4.exampleLabel")}{" "}
                    <span
                      className={cn(
                        "font-mono",
                        isNightMode ? "text-[#F8FAFC]" : "text-[#0F172A]"
                      )}
                    >
                      {t("landing.variant4.tokyoExample")}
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
                  ? t("landing.variant4.standardLevelsCount")
                  : t("landing.variant4.tokyoLevelsCount")}
              </span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default LandingPage;
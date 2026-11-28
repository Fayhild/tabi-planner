"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Moon, Sun, Volume2, VolumeX } from "lucide-react";
import { ToriiGateIcon } from "@/components/layout/Header";
import { NavTab } from "@/components/layout/Navigation";
import { JapaneseGardenScene } from "./JapaneseGardenScene";
import { JapaneseSoundscape } from "./japaneseSoundscape";
import type { LandingPageProps } from "../shared/types";
import { LandingLanguageSwitcher } from "../shared/LandingLanguageSwitcher";
import { useThemeStore } from "@/store/useThemeStore";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/utils";

export type { LandingPageProps };

export function LandingPage({ onEnterApp }: LandingPageProps) {
  const [soundEnabled, setSoundEnabled] = useState(false);
  const isNightMode = useThemeStore((state) => state.isNightMode);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const { t } = useTranslation();
  const soundscapeRef = useRef<JapaneseSoundscape | null>(null);

  const viewsIndex = useMemo<
    {
      id: NavTab;
      num: string;
      kanji: string;
      title: string;
      summary: string;
    }[]
  >(
    () => [
      {
        id: "tree",
        num: "01",
        kanji: "階層",
        title: t("landing.shared.tabs.treeShort"),
        summary: t("landing.variant2.views.treeSummary"),
      },
      {
        id: "map",
        num: "02",
        kanji: "地図",
        title: t("landing.shared.tabs.mapShort"),
        summary: t("landing.variant2.views.mapSummary"),
      },
      {
        id: "itinerary",
        num: "03",
        kanji: "旅程",
        title: t("landing.shared.tabs.itineraryFull"),
        summary: t("landing.variant2.views.itinerarySummary"),
      },
    ],
    [t]
  );

  useEffect(() => {
    const engine = new JapaneseSoundscape();
    soundscapeRef.current = engine;

    return () => {
      engine.dispose();
      soundscapeRef.current = null;
    };
  }, []);

  const toggleSound = () => {
    const engine = soundscapeRef.current;
    if (!engine) return;

    if (soundEnabled) {
      engine.stop();
      setSoundEnabled(false);
    } else {
      engine.start();
      setSoundEnabled(true);
    }
  };

  const handleShishiOdoshiHit = useCallback(() => {
    soundscapeRef.current?.playShishiOdoshiHit();
  }, []);

  const handleFurinClick = useCallback(() => {
    soundscapeRef.current?.playFurinChime();
  }, []);

  return (
    <div
      className={cn(
        "min-h-screen w-full flex flex-col justify-between transition-colors duration-500 selection:bg-[#C53D43]/15 selection:text-[#C53D43]",
        isNightMode
          ? "bg-[#171C26] text-[#F3EFE6]"
          : "bg-[#FBF7F0] text-stone-900"
      )}
    >
      {/* Barre supérieure épurée */}
      <header className="w-full max-w-5xl mx-auto px-6 sm:px-10 pt-7 pb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ToriiGateIcon
            className={cn(
              "h-6 w-6 transition-colors",
              isNightMode ? "text-[#E05258]" : "text-[#C53D43]"
            )}
          />
          <div className="flex items-baseline gap-2.5">
            <span
              className={cn(
                "font-bold text-base tracking-tight transition-colors",
                isNightMode ? "text-[#F3EFE6]" : "text-stone-900"
              )}
            >
              旅プランナー
            </span>
            <span
              className={cn(
                "text-xs font-medium transition-colors",
                isNightMode ? "text-slate-400" : "text-stone-400"
              )}
            >
              Tabi Planner
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {/* Bouton Mode Nuit — minimaliste à gauche du sélecteur de langue */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-pressed={isNightMode}
            className={cn(
              "inline-flex items-center gap-2 text-xs font-medium transition-colors cursor-pointer py-1.5 px-2.5 rounded-full border",
              isNightMode
                ? "border-amber-200/35 bg-amber-200/10 text-amber-100 hover:border-amber-200/60"
                : "border-stone-300/80 text-stone-500 hover:text-stone-800 hover:border-stone-400"
            )}
            title={
              isNightMode
                ? t("landing.variant2.dayModeTitle")
                : t("landing.variant2.nightModeTitle")
            }
          >
            {isNightMode ? (
              <Sun className="h-3.5 w-3.5" />
            ) : (
              <Moon className="h-3.5 w-3.5" />
            )}
            <span>
              {isNightMode
                ? t("landing.variant2.dayMode")
                : t("landing.variant2.nightMode")}
            </span>
          </button>

          {/* Sélecteur de langue — même style pilule que les autres boutons */}
          <LandingLanguageSwitcher
            isNightMode={isNightMode}
            variant="minimal"
            align="right"
          />

          {/* Bouton Ambiance sonore */}
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={soundEnabled}
            className={cn(
              "inline-flex items-center gap-2 text-xs font-medium transition-colors cursor-pointer py-1.5 px-2.5 rounded-full border",
              soundEnabled
                ? isNightMode
                  ? "border-[#E05258]/50 bg-[#E05258]/15 text-[#F48A8F]"
                  : "border-[#C53D43]/40 bg-[#C53D43]/5 text-[#C53D43]"
                : isNightMode
                  ? "border-slate-700 text-slate-400 hover:text-slate-200 hover:border-slate-500"
                  : "border-stone-300/80 text-stone-500 hover:text-stone-800 hover:border-stone-400"
            )}
            title={t("landing.variant2.soundTitle")}
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            <span>
              {soundEnabled
                ? t("landing.variant2.soundOn")
                : t("landing.variant2.soundOff")}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onEnterApp("tree")}
            className={cn(
              "inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ml-1",
              isNightMode
                ? "text-slate-200 hover:text-[#E05258]"
                : "text-stone-800 hover:text-[#C53D43]"
            )}
          >
            <span>{t("landing.variant2.headerExplore")}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Centre éditorial avec espace négatif (Ma) */}
      <main className="w-full max-w-5xl mx-auto px-6 sm:px-10 pt-8 sm:pt-12 pb-2 flex-1 flex flex-col justify-center">
        <div className="flex items-start justify-between gap-8">
          <div className="max-w-xl space-y-5">
            <p
              className={cn(
                "text-xs font-mono tracking-widest uppercase transition-colors",
                isNightMode ? "text-slate-400" : "text-stone-400"
              )}
            >
              {t("landing.variant2.heroOverline")}
            </p>

            <h1
              className={cn(
                "text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.15] transition-colors",
                isNightMode ? "text-[#F3EFE6]" : "text-stone-900"
              )}
            >
              {t("landing.variant2.heroTitleLine1")}{" "}
              <span
                className={cn(
                  "font-normal transition-colors",
                  isNightMode ? "text-[#E05258]" : "text-[#C53D43]"
                )}
              >
                {t("landing.variant2.heroTitleAccent")}
              </span>
            </h1>

            <p
              className={cn(
                "text-sm sm:text-base leading-relaxed max-w-lg transition-colors",
                isNightMode ? "text-slate-300" : "text-stone-600"
              )}
            >
              {t("landing.variant2.heroSubtitle")}
            </p>

            <div className="pt-2 flex items-center gap-6">
              <button
                type="button"
                onClick={() => onEnterApp("tree")}
                className="inline-flex items-center gap-2.5 bg-[#C53D43] hover:bg-[#A63136] text-white text-sm font-medium px-6 py-3 rounded-full transition-colors cursor-pointer"
              >
                <span>{t("landing.variant2.primaryCta")}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onEnterApp("map")}
                className={cn(
                  "text-sm font-medium underline underline-offset-4 transition-colors cursor-pointer",
                  isNightMode
                    ? "text-slate-300 hover:text-[#F3EFE6] decoration-slate-600 hover:decoration-slate-300"
                    : "text-stone-600 hover:text-stone-900 decoration-stone-300 hover:decoration-stone-700"
                )}
              >
                {t("landing.variant2.secondaryCta")}
              </button>
            </div>
          </div>

          {/* Calligraphie verticale discrète (Tategaki) */}
          <div
            aria-hidden="true"
            className="hidden md:flex flex-col items-center gap-3 pt-1 select-none"
          >
            <span
              className={cn(
                "text-xs tracking-[0.35em] font-serif transition-colors",
                isNightMode ? "text-slate-400" : "text-stone-500"
              )}
              style={{ writingMode: "vertical-rl" }}
            >
              静寂と旅程の記録
            </span>
            <span
              className={cn(
                "h-10 w-px transition-colors",
                isNightMode ? "bg-slate-700" : "bg-stone-300/80"
              )}
            />
          </div>
        </div>

        {/* Scène du jardin japonais animé */}
        <div className="mt-6 sm:mt-8">
          <JapaneseGardenScene
            soundEnabled={soundEnabled}
            isNightMode={isNightMode}
            onShishiOdoshiHit={handleShishiOdoshiHit}
            onFurinClick={handleFurinClick}
          />
        </div>
      </main>

      {/* Index minimaliste des 3 vues (sans boîtes ni icônes) */}
      <footer className="w-full max-w-5xl mx-auto px-6 sm:px-10 pb-8 pt-4">
        <div
          className={cn(
            "border-t pt-6 grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 transition-colors",
            isNightMode ? "border-slate-700/70" : "border-stone-300/70"
          )}
        >
          {viewsIndex.map((view) => (
            <button
              key={view.id}
              type="button"
              onClick={() => onEnterApp(view.id)}
              className="group text-left space-y-1.5 cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs">
                <span
                  className={cn(
                    "font-mono transition-colors",
                    isNightMode
                      ? "text-slate-400 group-hover:text-[#E05258]"
                      : "text-stone-400 group-hover:text-[#C53D43]"
                  )}
                >
                  {view.num} · {view.kanji}
                </span>
                <ArrowRight
                  className={cn(
                    "h-3.5 w-3.5 group-hover:translate-x-0.5 transition-all",
                    isNightMode
                      ? "text-slate-600 group-hover:text-[#E05258]"
                      : "text-stone-300 group-hover:text-[#C53D43]"
                  )}
                />
              </div>
              <p
                className={cn(
                  "text-sm font-semibold transition-colors",
                  isNightMode
                    ? "text-[#F3EFE6] group-hover:text-[#E05258]"
                    : "text-stone-800 group-hover:text-[#C53D43]"
                )}
              >
                {view.title}
              </p>
              <p
                className={cn(
                  "text-xs leading-relaxed transition-colors",
                  isNightMode ? "text-slate-400" : "text-stone-500"
                )}
              >
                {view.summary}
              </p>
            </button>
          ))}
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
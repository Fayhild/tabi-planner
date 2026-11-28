"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Moon, Sun, Volume2, VolumeX } from "lucide-react";
import type { NavTab } from "@/components/layout/Navigation";
import { CoastalSoundscapeEngine } from "./CoastalSoundscapeEngine";
import { useShirahigeScene } from "./useShirahigeScene";
import { HeroSection } from "./HeroSection";
import { SpacesSection } from "./SpacesSection";
import { GranularitySection } from "./GranularitySection";
import {
  getStandardHierarchy,
  getTokyoHierarchy,
} from "../shared/hierarchyData";
import type { HierarchyMode, LandingPageProps } from "../shared/types";
import { LandingLanguageSwitcher } from "../shared/LandingLanguageSwitcher";
import { useThemeStore } from "@/store/useThemeStore";
import { useTranslation } from "@/hooks/useTranslation";

export type { LandingPageProps };

export function LandingPage({ onEnterApp }: LandingPageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const soundEngineRef = useRef<CoastalSoundscapeEngine | null>(null);

  const isNight = useThemeStore((state) => state.isNightMode);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const { t } = useTranslation();
  const isNightRef = useRef(isNight);
  const forceSceneSyncRef = useRef<(() => void) | null>(null);

  const [sfxEnabled, setSfxEnabled] = useState(false);
  const [sfxVolume, setSfxVolume] = useState(0.72);
  const sfxControlRef = useRef<HTMLDivElement | null>(null);

  const [hierarchyMode, setHierarchyMode] = useState<HierarchyMode>("standard");
  const standardHierarchy = useMemo(() => getStandardHierarchy(t), [t]);
  const tokyoHierarchy = useMemo(() => getTokyoHierarchy(t), [t]);
  const activeLevels =
    hierarchyMode === "standard" ? standardHierarchy : tokyoHierarchy;

  useEffect(() => {
    isNightRef.current = isNight;
    soundEngineRef.current?.setNightMode(isNight);
    forceSceneSyncRef.current?.();
  }, [isNight]);

  useEffect(() => {
    const engine = new CoastalSoundscapeEngine();
    engine.setNightMode(isNightRef.current);
    soundEngineRef.current = engine;
    return () => {
      engine.dispose();
      soundEngineRef.current = null;
    };
  }, []);

  const handleToggleNight = useCallback(() => {
    toggleTheme();
  }, [toggleTheme]);

  const handleToggleSfx = useCallback(async () => {
    const engine = soundEngineRef.current;
    if (!engine) return;

    if (sfxEnabled) {
      engine.disable();
      setSfxEnabled(false);
    } else {
      engine.setNightMode(isNightRef.current);
      engine.setVolume(sfxVolume);
      await engine.enable();
      setSfxEnabled(true);
    }
  }, [sfxEnabled, sfxVolume]);

  const handleVolumeChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const next = Number(e.target.value);
      setSfxVolume(next);
      soundEngineRef.current?.setVolume(next);
    },
    []
  );

  useEffect(() => {
    const el = sfxControlRef.current;
    if (!el || !sfxEnabled) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const step = 0.05;
      const delta = e.deltaY < 0 ? step : -step;

      setSfxVolume((prev) => {
        const next = Math.min(
          1,
          Math.max(0.05, Number((prev + delta).toFixed(2)))
        );
        soundEngineRef.current?.setVolume(next);
        return next;
      });
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", handleWheel);
    };
  }, [sfxEnabled]);

  const handleNavigate = useCallback(
    (targetTab?: NavTab) => {
      soundEngineRef.current?.disable();
      setSfxEnabled(false);
      onEnterApp(targetTab);
    },
    [onEnterApp]
  );

  useShirahigeScene({
    containerRef,
    canvasHostRef,
    isNightRef,
    forceSceneSyncRef,
  });

  return (
    <main
      className={`min-h-screen w-full overflow-x-hidden relative select-none font-sans transition-colors duration-700 ${
        isNight
          ? "bg-[#0F1B2E] text-[#CBD5E1]"
          : "bg-[#FBF7F0] text-[#334155]"
      }`}
    >
      {/* Fullscreen Three.js / WebGL Lake Biwa & Shirahige-jinja Scene (fixe au scroll) */}
      <div
        ref={containerRef}
        aria-hidden="true"
        className="fixed inset-0 w-screen h-screen pointer-events-none"
      >
        <div ref={canvasHostRef} className="w-full h-full" />
      </div>

      {/* Nappe de brume matinale / nocturne (asagiri / yogiri) côté gauche */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none transition-opacity duration-700"
        style={{
          background: isNight
            ? [
                "radial-gradient(ellipse 46% 42% at 17% 68%, rgba(15, 27, 46, 0.88) 0%, rgba(15, 27, 46, 0.56) 52%, rgba(15, 27, 46, 0) 100%)",
                "radial-gradient(ellipse 56% 58% at 12% 56%, rgba(15, 27, 46, 0.72) 0%, rgba(15, 27, 46, 0.28) 60%, rgba(15, 27, 46, 0) 100%)",
              ].join(", ")
            : [
                "radial-gradient(ellipse 46% 42% at 17% 68%, rgba(251, 247, 240, 0.88) 0%, rgba(251, 247, 240, 0.56) 52%, rgba(251, 247, 240, 0) 100%)",
                "radial-gradient(ellipse 56% 58% at 12% 56%, rgba(251, 247, 240, 0.68) 0%, rgba(251, 247, 240, 0.24) 60%, rgba(251, 247, 240, 0) 100%)",
              ].join(", "),
        }}
      />

      {/* Contrôles flottants : Mode Nuit, Langue & Ambiance Sonore (SFX) */}
      <div className="absolute top-6 right-6 sm:top-8 sm:right-12 z-20 flex flex-wrap items-center justify-end gap-2.5">
        {/* Sélecteur Jour / Nuit */}
        <div
          className={`flex items-center rounded-full backdrop-blur-sm border px-3.5 py-2 shadow-xs transition-colors duration-500 ${
            isNight
              ? "bg-[#0F172A]/75 border-white/15"
              : "bg-[#FBF7F0]/80 border-[#0F172A]/12"
          }`}
        >
          <button
            type="button"
            onClick={handleToggleNight}
            aria-pressed={isNight}
            aria-label={
              isNight
                ? t("landing.variant6.switchToDay")
                : t("landing.variant6.switchToNight")
            }
            style={{ WebkitTapHighlightColor: "transparent" }}
            className={`inline-flex items-center gap-2 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43] rounded-full transition-colors duration-200 cursor-pointer touch-manipulation ${
              isNight
                ? "text-[#F8FAFC] hover:text-[#F59E0B]"
                : "text-[#0F172A] hover:text-[#C53D43]"
            }`}
          >
            {isNight ? (
              <Moon className="h-4 w-4 text-[#F59E0B]" />
            ) : (
              <Sun className="h-4 w-4 text-[#C53D43]" />
            )}
            <span className="font-mono text-[11px] tracking-wider">
              {isNight
                ? t("landing.variant6.nightLabel")
                : t("landing.variant6.dayLabel")}
            </span>
          </button>
        </div>

        {/* Sélecteur de langue */}
        <LandingLanguageSwitcher
          isNightMode={isNight}
          variant="shirahige"
          align="right"
        />

        {/* Contrôle Ambiance Sonore */}
        <div
          ref={sfxControlRef}
          className={`flex items-center gap-2 rounded-full backdrop-blur-sm border px-3.5 py-2 shadow-xs transition-colors duration-500 ${
            isNight
              ? "bg-[#0F172A]/75 border-white/15"
              : "bg-[#FBF7F0]/80 border-[#0F172A]/12"
          }`}
        >
          <button
            type="button"
            onClick={handleToggleSfx}
            aria-pressed={sfxEnabled}
            aria-label={
              sfxEnabled
                ? isNight
                  ? t("landing.variant6.muteNightSoundAria")
                  : t("landing.variant6.muteDaySoundAria")
                : isNight
                  ? t("landing.variant6.unmuteNightSoundAria")
                  : t("landing.variant6.unmuteDaySoundAria")
            }
            style={{ WebkitTapHighlightColor: "transparent" }}
            className={`inline-flex items-center gap-2 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43] rounded-full transition-colors duration-200 cursor-pointer touch-manipulation ${
              isNight
                ? "text-[#F8FAFC] hover:text-[#F59E0B]"
                : "text-[#0F172A] hover:text-[#C53D43]"
            }`}
          >
            {sfxEnabled ? (
              <Volume2
                className={`h-4 w-4 ${
                  isNight ? "text-[#F59E0B]" : "text-[#C53D43]"
                }`}
              />
            ) : (
              <VolumeX
                className={`h-4 w-4 ${
                  isNight ? "text-[#94A3B8]" : "text-[#475569]"
                }`}
              />
            )}
            <span className="font-mono text-[11px] tracking-wider">
              波音 · SFX
            </span>
            <span
              className={`inline-block h-1.5 w-1.5 rounded-full transition-colors duration-300 ${
                sfxEnabled
                  ? isNight
                    ? "bg-[#F59E0B]"
                    : "bg-[#C53D43]"
                  : isNight
                    ? "bg-[#64748B]"
                    : "bg-[#94A3B8]"
              }`}
              aria-hidden="true"
            />
          </button>

          {sfxEnabled && (
            <label
              className={`flex items-center pl-1.5 border-l ${
                isNight ? "border-white/15" : "border-[#0F172A]/12"
              }`}
            >
              <span className="sr-only">
                {t("landing.variant6.soundVolumeLabel")}
              </span>
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.01}
                value={sfxVolume}
                onChange={handleVolumeChange}
                className={`w-16 sm:w-20 h-1 rounded-lg cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43] ${
                  isNight
                    ? "accent-[#F59E0B] bg-white/20"
                    : "accent-[#C53D43] bg-[#0F172A]/15"
                }`}
              />
            </label>
          )}
        </div>
      </div>

      {/* 1. HERO SECTION */}
      <HeroSection isNight={isNight} onNavigate={handleNavigate} />

      {/* CONTENEUR DES SECTIONS ÉDITORIALES */}
      <div className="relative z-10 mx-auto max-w-6xl px-6 sm:px-10 pointer-events-none">
        {/* 2. LES 3 ESPACES CLÉS DE L'APPLICATION */}
        <SpacesSection isNight={isNight} onNavigate={handleNavigate} />

        {/* 3. GRANULARITÉ GÉOGRAPHIQUE */}
        <GranularitySection
          isNight={isNight}
          hierarchyMode={hierarchyMode}
          onChangeHierarchyMode={setHierarchyMode}
          activeLevels={activeLevels}
        />
      </div>
    </main>
  );
}

export default LandingPage;
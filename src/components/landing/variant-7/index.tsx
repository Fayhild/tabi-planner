"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Moon, Sun, Volume2, VolumeX } from "lucide-react";
import { TabiSoundscapeEngine } from "./TabiSoundscapeEngine";
import { useFumikiriScene } from "./useFumikiriScene";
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

export interface TrainLandingPageProps extends LandingPageProps {
  isNightMode?: boolean;
}

export function LandingPage({
  onEnterApp,
  isNightMode,
}: TrainLandingPageProps) {
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const soundEngineRef = useRef<TabiSoundscapeEngine | null>(null);
  const storeIsNight = useThemeStore((state) => state.isNightMode);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const { t } = useTranslation();
  const isNight = isNightMode ?? storeIsNight;
  const isNightRef = useRef(isNight);
  const [sfxEnabled, setSfxEnabled] = useState(false);
  const [sfxVolume, setSfxVolume] = useState(0.75);
  const sfxControlRef = useRef<HTMLDivElement | null>(null);
  const [hierarchyMode, setHierarchyMode] = useState<HierarchyMode>("standard");

  const standardHierarchy = useMemo(() => getStandardHierarchy(t), [t]);
  const tokyoHierarchy = useMemo(() => getTokyoHierarchy(t), [t]);
  const activeLevels =
    hierarchyMode === "standard" ? standardHierarchy : tokyoHierarchy;

  useEffect(() => {
    isNightRef.current = isNight;
    soundEngineRef.current?.setNightMode(isNight);
  }, [isNight]);

  useEffect(() => {
    const engine = new TabiSoundscapeEngine();
    engine.setNightMode(isNightRef.current);
    soundEngineRef.current = engine;

    return () => {
      engine.dispose();
      soundEngineRef.current = null;
    };
  }, []);

  useFumikiriScene(canvasContainerRef, soundEngineRef, isNightRef);

  const handleToggleNight = useCallback(() => {
    toggleTheme();
  }, [toggleTheme]);

  const handleToggleSfx = useCallback(async () => {
    if (!soundEngineRef.current) {
      soundEngineRef.current = new TabiSoundscapeEngine();
    }
    soundEngineRef.current.setNightMode(isNightRef.current);
    const nextState = !sfxEnabled;
    const active = await soundEngineRef.current.setEnabled(nextState, sfxVolume);
    setSfxEnabled(active);
  }, [sfxEnabled, sfxVolume]);

  const handleVolumeChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const nextVolume = parseFloat(e.target.value);
      setSfxVolume(nextVolume);
      soundEngineRef.current?.setVolume(nextVolume);
    },
    []
  );

  useEffect(() => {
    const el = sfxControlRef.current;
    if (!el || !sfxEnabled) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.deltaY === 0) return;
      e.preventDefault();

      const step = 0.05;
      const delta = e.deltaY < 0 ? step : -step;

      setSfxVolume((prev) => {
        const nextVolume = Math.min(
          1,
          Math.max(0.05, Math.round((prev + delta) * 100) / 100)
        );
        soundEngineRef.current?.setVolume(nextVolume);
        return nextVolume;
      });
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [sfxEnabled]);

  return (
    <div
      className={`relative min-h-screen w-full overflow-x-hidden font-sans text-white transition-colors duration-700 ${
        isNight ? "bg-[#0A162C]" : "bg-[#0369A1]"
      }`}
    >
      {/* Arrière-plan WebGL / Three.js fixé plein écran au défilement */}
      <div
        ref={canvasContainerRef}
        aria-hidden="true"
        className="fixed inset-0 h-screen w-screen"
      />

      {/* Contrôles supérieurs droits : Sélecteur Jour / Nuit, Langue puis Ambiance Sonore */}
      <div className="absolute top-6 right-6 sm:top-8 sm:right-12 z-30 flex flex-wrap items-center justify-end gap-2.5">
        {/* Sélecteur Jour / Nuit */}
        <div
          className={`flex items-center rounded-full border px-3.5 py-2 transition-colors duration-500 ${
            isNight
              ? "bg-[#0F172A]/75 border-white/15 backdrop-blur-sm shadow-xs"
              : "bg-[#FBF7F0] border-[#0F172A]/12 shadow-[0_6px_18px_rgba(15,23,42,0.10)]"
          }`}
        >
          <button
            type="button"
            onClick={handleToggleNight}
            aria-pressed={isNight}
            aria-label={
              isNight
                ? t("landing.variant7.switchToDay")
                : t("landing.variant7.switchToNight")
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
                ? t("landing.variant7.nightLabel")
                : t("landing.variant7.dayLabel")}
            </span>
          </button>
        </div>

        {/* Sélecteur de langue */}
        <LandingLanguageSwitcher
          isNightMode={isNight}
          variant="fumikiri"
          align="right"
        />

        {/* Contrôle Ambiance Sonore (SFX) */}
        <div
          ref={sfxControlRef}
          className={`flex items-center gap-2 rounded-full border px-3.5 py-2 transition-colors duration-500 ${
            isNight
              ? "bg-[#0F172A]/75 border-white/15 backdrop-blur-sm shadow-xs"
              : "bg-[#FBF7F0] border-[#0F172A]/12 shadow-[0_6px_18px_rgba(15,23,42,0.10)]"
          }`}
        >
          <button
            type="button"
            onClick={handleToggleSfx}
            aria-pressed={sfxEnabled}
            aria-label={
              sfxEnabled
                ? t("landing.variant7.muteSoundAria")
                : t("landing.variant7.unmuteSoundAria")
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
                  isNight ? "text-slate-300" : "text-[#475569]"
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
                {t("landing.variant7.soundVolumeLabel")}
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

      {/* Corps principal */}
      <main className="pointer-events-none relative z-10 flex w-full flex-col px-6 sm:px-10 lg:px-14">
        {/* 1. HERO (100vh plein écran pour éviter tout débordement) */}
        <HeroSection isNight={isNight} onEnterApp={onEnterApp} />

        {/* 2. LES 3 ESPACES CLÉS DE L'APPLICATION */}
        <SpacesSection isNight={isNight} onEnterApp={onEnterApp} />

        {/* 3. GRANULARITÉ GÉOGRAPHIQUE */}
        <GranularitySection
          isNight={isNight}
          hierarchyMode={hierarchyMode}
          onChangeHierarchyMode={setHierarchyMode}
          activeLevels={activeLevels}
        />
      </main>
    </div>
  );
}

export default LandingPage;
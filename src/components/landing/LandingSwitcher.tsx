"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/hooks/useTranslation";
import type { LandingPageProps } from "./shared/types";
import Variant1Landing from "./variant-1";
import Variant2Landing from "./variant-2";
import Variant3Landing from "./variant-3";
import Variant4Landing from "./variant-4";
import Variant5Landing from "./variant-5";
import Variant6Landing from "./variant-6";
import Variant7Landing from "./variant-7";

type VariantId =
  | "variant-1"
  | "variant-2"
  | "variant-3"
  | "variant-4"
  | "variant-5"
  | "variant-6"
  | "variant-7";

type VariantTier = "primary" | "secondary" | "last";

interface LandingVariantEntry {
  id: VariantId;
  label: string;
  tier: VariantTier;
  weight: number;
  Component: React.ComponentType<LandingPageProps>;
}

/**
 * Règles de tirage sur un cycle de 7 variantes (réinitialisé à chaque chargement de page) :
 * 1. 1er tirage : obligatoirement parmi variant-2 | variant-1 | variant-6
 * 2. Ensuite : probabilité plus haute (poids 6) pour les variantes restantes de ce trio
 * 3. Ensuite : probabilité intermédiaire (poids 2) pour variant-3 | variant-5 | variant-7
 * 4. Toujours en dernier (7e) : variant-4
 */
const LANDING_VARIANTS: LandingVariantEntry[] = [
  { id: "variant-1", label: "Sakura calligraphique", tier: "primary", weight: 6, Component: Variant1Landing },
  { id: "variant-2", label: "Jardin japonais 2D", tier: "primary", weight: 6, Component: Variant2Landing },
  { id: "variant-3", label: "Jardin zen 3D", tier: "secondary", weight: 2, Component: Variant3Landing },
  { id: "variant-4", label: "Rivière Meguro", tier: "last", weight: 1, Component: Variant4Landing },
  { id: "variant-5", label: "Pagode Chureito", tier: "secondary", weight: 2, Component: Variant5Landing },
  { id: "variant-6", label: "Shirahige-jinja", tier: "primary", weight: 6, Component: Variant6Landing },
  { id: "variant-7", label: "Passage côtier Enoden", tier: "secondary", weight: 2, Component: Variant7Landing },
];

const ALL_VARIANT_INDICES = LANDING_VARIANTS.map((_, index) => index);

function pickWeightedVariantIndex(candidateIndices: number[]): number {
  const totalWeight = candidateIndices.reduce(
    (sum, index) => sum + LANDING_VARIANTS[index].weight,
    0
  );

  let threshold = Math.random() * totalWeight;
  for (const index of candidateIndices) {
    threshold -= LANDING_VARIANTS[index].weight;
    if (threshold < 0) {
      return index;
    }
  }

  return candidateIndices[candidateIndices.length - 1];
}

interface SwitcherState {
  activeIndex: number;
  seenIndices: number[];
}

function computeNextSwitcherState(
  previousSeenIndices: number[],
  excludeIndex?: number
): SwitcherState {
  const seenSet = new Set(previousSeenIndices);
  const unseenIndices = ALL_VARIANT_INDICES.filter(
    (index) => !seenSet.has(index)
  );

  // Si les 7 variantes ont déjà été vues dans cette session, on démarre un nouveau cycle
  const isNewCycle = unseenIndices.length === 0;
  const activePool = isNewCycle ? ALL_VARIANT_INDICES : unseenIndices;

  // Étape 1 (chargement/actualisation ou nouveau cycle) : uniquement variant-2 | variant-1 | variant-6
  if (isNewCycle || previousSeenIndices.length === 0) {
    const primaryCandidates = activePool.filter(
      (index) =>
        LANDING_VARIANTS[index].tier === "primary" && index !== excludeIndex
    );
    const firstIndex = pickWeightedVariantIndex(primaryCandidates);
    return {
      activeIndex: firstIndex,
      seenIndices: [firstIndex],
    };
  }

  // Étapes 2 à 7 : on exclut variant-4 tant qu'il reste d'autres variantes non vues
  const nonLastUnseen = activePool.filter(
    (index) => LANDING_VARIANTS[index].tier !== "last"
  );
  const candidates = nonLastUnseen.length > 0 ? nonLastUnseen : activePool;
  const nextIndex = pickWeightedVariantIndex(candidates);

  return {
    activeIndex: nextIndex,
    seenIndices: [...previousSeenIndices, nextIndex],
  };
}

function ModernDiceIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="3.25"
        y="3.25"
        width="17.5"
        height="17.5"
        rx="4.5"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M6.5 6.25H17.5"
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx="8.25" cy="8.25" r="1.35" fill="currentColor" />
      <circle cx="15.75" cy="8.25" r="1.35" fill="currentColor" />
      <circle cx="8.25" cy="15.75" r="1.35" fill="currentColor" />
      <circle cx="15.75" cy="15.75" r="1.35" fill="currentColor" />
      <circle cx="12" cy="12" r="1.55" fill="#C53D43" />
    </svg>
  );
}

export type LandingSwitcherProps = LandingPageProps;

export function LandingSwitcher({ onEnterApp }: LandingSwitcherProps) {
  const { t } = useTranslation();
  const [state, setState] = useState<SwitcherState | null>(null);
  const [isRolling, setIsRolling] = useState(false);
  const [isTooltipVisible, setIsTooltipVisible] = useState(false);
  const rollTimeoutRef = useRef<number | null>(null);
  const hasInitializedRef = useRef(false);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      if (hasInitializedRef.current) return;
      hasInitializedRef.current = true;

      setState(computeNextSwitcherState([]));
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      if (rollTimeoutRef.current !== null) {
        window.clearTimeout(rollTimeoutRef.current);
      }
    };
  }, []);

  const handleRollDice = useCallback(() => {
    setIsTooltipVisible(false);
    setIsRolling(true);

    if (rollTimeoutRef.current !== null) {
      window.clearTimeout(rollTimeoutRef.current);
    }
    rollTimeoutRef.current = window.setTimeout(() => {
      setIsRolling(false);
    }, 320);

    setState((prev) =>
      computeNextSwitcherState(prev?.seenIndices ?? [], prev?.activeIndex)
    );
  }, []);

  if (state === null) {
    return (
      <div
        className="min-h-screen w-full bg-[#FBF7F0] dark:bg-[#121721]"
        aria-busy="true"
        aria-label={t("landing.shared.selectingLandingAria")}
      />
    );
  }

  const currentVariant = LANDING_VARIANTS[state.activeIndex];
  const ActiveLanding = currentVariant.Component;

  return (
    <>
      <div key={currentVariant.id} data-landing={currentVariant.id}>
        <ActiveLanding onEnterApp={onEnterApp} />
      </div>

      <div className="fixed bottom-5 left-5 z-50 flex items-center">
        <button
          type="button"
          onClick={handleRollDice}
          onMouseEnter={() => setIsTooltipVisible(true)}
          onMouseLeave={() => setIsTooltipVisible(false)}
          onFocus={(e) => {
            if (e.currentTarget.matches(":focus-visible")) {
              setIsTooltipVisible(true);
            }
          }}
          onBlur={() => setIsTooltipVisible(false)}
          aria-label={t("landing.shared.shuffleLandingAria")}
          aria-describedby="landing-dice-tooltip"
          style={{ WebkitTapHighlightColor: "transparent" }}
          className="group relative inline-flex h-10 w-10 cursor-pointer touch-manipulation items-center justify-center rounded-2xl border border-[#0F172A]/15 bg-[#FBF7F0]/95 text-[#1E293B] shadow-[0_8px_24px_rgba(15,23,42,0.12)] backdrop-blur-md transition-all duration-200 hover:border-[#C53D43]/40 hover:bg-[#FFFDF9] hover:text-[#C53D43] hover:shadow-[0_10px_28px_rgba(197,61,67,0.18)] dark:border-white/15 dark:bg-[#151D2B]/90 dark:text-[#F3EFE6] dark:shadow-[0_8px_24px_rgba(2,6,23,0.45)] dark:hover:border-[#F07A7F]/50 dark:hover:bg-[#1D283B] dark:hover:text-[#F07A7F] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43] motion-reduce:transition-none"
        >
          <ModernDiceIcon
            className={cn(
              "h-[18px] w-[18px] transition-transform duration-300 ease-out group-hover:rotate-12 group-hover:scale-105 motion-reduce:transition-none",
              isRolling && "rotate-180 scale-90"
            )}
          />
        </button>

        <span
          id="landing-dice-tooltip"
          role="tooltip"
          className={cn(
            "pointer-events-none absolute left-full ml-2.5 whitespace-nowrap rounded-lg border border-[#0F172A]/10 bg-[#0F172A]/95 px-2.5 py-1 text-xs font-medium tracking-tight text-[#FBF7F0] shadow-md backdrop-blur-md transition-all duration-200 dark:border-white/15 dark:bg-[#1E293B]/95 dark:text-[#F3EFE6] motion-reduce:transition-none",
            isTooltipVisible
              ? "translate-x-0 opacity-100"
              : "-translate-x-1 opacity-0"
          )}
        >
          {t("landing.shared.shuffleLandingTooltip")}
        </span>
      </div>
    </>
  );
}

export default LandingSwitcher;
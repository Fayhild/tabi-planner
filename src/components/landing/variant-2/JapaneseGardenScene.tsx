"use client";

import React, { useEffect, useRef, useState } from "react";

export interface JapaneseGardenSceneProps {
  soundEnabled: boolean;
  isNightMode?: boolean;
  onShishiOdoshiHit: () => void;
  onFurinClick: () => void;
}

interface CatVisit {
  id: number;
  side: "left" | "right";
  action: "groom" | "drink";
  phase: "entering" | "acting" | "leaving";
}

const SHISHI_CYCLE_MS = 8000;
const SHISHI_STRIKE_OFFSET_MS = 5760; // 72% du cycle de 8s : instant exact du choc sur la pierre

export function JapaneseGardenScene({
  soundEnabled,
  isNightMode = false,
  onShishiOdoshiHit,
  onFurinClick,
}: JapaneseGardenSceneProps) {
  const [furinBurst, setFurinBurst] = useState(false);
  const [kakonFlash, setKakonFlash] = useState(false);
  const [catVisit, setCatVisit] = useState<CatVisit | null>(null);

  const soundEnabledRef = useRef(soundEnabled);
  const onShishiOdoshiHitRef = useRef(onShishiOdoshiHit);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    onShishiOdoshiHitRef.current = onShishiOdoshiHit;
  }, [soundEnabled, onShishiOdoshiHit]);

  // Synchronisation verrouillée sur le cycle CSS de 8s du Shishi-odoshi
  useEffect(() => {
    let strikeTimeout: number | null = null;
    let flashTimeout: number | null = null;

    const scheduleStrike = () => {
      strikeTimeout = window.setTimeout(() => {
        setKakonFlash(true);
        flashTimeout = window.setTimeout(() => setKakonFlash(false), 1100);
        if (soundEnabledRef.current) {
          onShishiOdoshiHitRef.current();
        }
      }, SHISHI_STRIKE_OFFSET_MS);
    };

    scheduleStrike();
    const loopInterval = window.setInterval(scheduleStrike, SHISHI_CYCLE_MS);

    return () => {
      if (strikeTimeout !== null) clearTimeout(strikeTimeout);
      if (flashTimeout !== null) clearTimeout(flashTimeout);
      clearInterval(loopInterval);
    };
  }, []);

  // Chorégraphie aléatoire du petit chat au premier plan (toilette ou boisson à l'étang)
  useEffect(() => {
    let isMounted = true;
    const timers: number[] = [];

    const registerTimer = (fn: () => void, delay: number) => {
      const id = window.setTimeout(fn, delay);
      timers.push(id);
      return id;
    };

    const launchVisit = () => {
      if (!isMounted) return;

      const side: "left" | "right" = Math.random() < 0.5 ? "left" : "right";
      const action: "groom" | "drink" = Math.random() < 0.5 ? "groom" : "drink";

      const walkDuration =
        action === "groom"
          ? side === "left"
            ? 3600
            : 3500
          : side === "left"
            ? 6000
            : 3900;

      const actionDuration = action === "groom" ? 4800 : 4600;
      const visitId = Date.now();

      setCatVisit({ id: visitId, side, action, phase: "entering" });

      // Arrivée à destination -> toilette ou boisson au bord de l'étang
      registerTimer(() => {
        if (!isMounted) return;
        setCatVisit({ id: visitId, side, action, phase: "acting" });
      }, walkDuration);

      // Fin de l'action -> demi-tour et sortie
      registerTimer(() => {
        if (!isMounted) return;
        setCatVisit({ id: visitId, side, action, phase: "leaving" });
      }, walkDuration + actionDuration);

      // Sortie hors champ -> programmation de la prochaine apparition (2,5s à 6s)
      registerTimer(() => {
        if (!isMounted) return;
        setCatVisit(null);
        const nextDelay = 2500 + Math.random() * 3500;
        registerTimer(launchVisit, nextDelay);
      }, walkDuration * 2 + actionDuration + 100);
    };

    // Première apparition rapide (entre 0,4s et 1s après le chargement)
    const initialDelay = 400 + Math.random() * 600;
    registerTimer(launchVisit, initialDelay);

    return () => {
      isMounted = false;
      timers.forEach((id) => clearTimeout(id));
    };
  }, []);

  const handleFurinInteract = () => {
    setFurinBurst(true);
    onFurinClick();
    window.setTimeout(() => setFurinBurst(false), 1600);
  };

  // Palette adaptative Jour / Nuit éclairée par la pleine lune
  const palette = isNightMode
    ? {
        cloudFill: "url(#cloudGradNight)",
        cloudStroke: "#5E7191",
        mountainFill: "#253044",
        pagodaStroke: "#8395B2",
        pagodaSpire: "#9FB0CC",
        pagodaRoofFill: "#2D394F",
        pagodaBaseFill: "#242E40",
        toriiMain: "#C8464C",
        toriiBrace: "#9A3036",
        toriiBase: "#151922",
        branchStroke: "#464D5E",
        cicadaBody: "#7C8496",
        cicadaWing: "#A8B2C4",
        furinGlass: "#9BC0D4",
        furinGlassStroke: "#88A6B8",
        tanzakuFill: "#EAE4D5",
        bankLeft: "#232C3C",
        bankRight: "#263042",
        pondFill: "url(#pondSurfaceNight)",
        pondHorizon: "#4C647A",
        toroStone: "#7E8796",
        toroStoneLight: "#939CAA",
        toroStroke: "#4D5563",
        toroChamber: "#FCE3A6",
        toroFlame: "#FFB838",
        bambooMain: "#4C634B",
        bambooTube: "#566F55",
        bambooStroke: "#324231",
        waterStream: "#8BB5C9",
        rippleStroke: "#6B8CA3",
        catFur: "#EAE6DC",
        catFurBack: "#D4CFC4",
        catStroke: "#8B93A1",
        catShadow: "#141923",
      }
    : {
        cloudFill: "url(#cloudGrad)",
        cloudStroke: "#DFD7C8",
        mountainFill: "#EFE9DC",
        pagodaStroke: "#57534E",
        pagodaSpire: "#44403C",
        pagodaRoofFill: "#FBF7F0",
        pagodaBaseFill: "#E7E0D2",
        toriiMain: "#C53D43",
        toriiBrace: "#9E2F34",
        toriiBase: "#292524",
        branchStroke: "#5C5346",
        cicadaBody: "#6B6257",
        cicadaWing: "#D6CFC2",
        furinGlass: "#E6F0F2",
        furinGlassStroke: "#64748B",
        tanzakuFill: "#FFFDF9",
        bankLeft: "#EAE4D7",
        bankRight: "#EAE4D7",
        pondFill: "url(#pondSurface)",
        pondHorizon: "#A8B8B5",
        toroStone: "#8C857B",
        toroStoneLight: "#9C958B",
        toroStroke: "#6E675F",
        toroChamber: "#F5E6C8",
        toroFlame: "#E69D2E",
        bambooMain: "#6E825E",
        bambooTube: "#7A9167",
        bambooStroke: "#4B5B3F",
        waterStream: "#8FB3B8",
        rippleStroke: "#9DB0AD",
        catFur: "#FFFFFF",
        catFurBack: "#F3EFE6",
        catStroke: "#B8B2A6",
        catShadow: "#D5CEC0",
      };

  return (
    <div className="relative w-full select-none overflow-hidden">
      <style>{`
        @keyframes shishiPivot {
          0%, 12% { transform: rotate(-16deg); }
          64% { transform: rotate(4deg); }
          72% { transform: rotate(23deg); }
          77% { transform: rotate(-20deg); }
          83%, 100% { transform: rotate(-16deg); }
        }

        @keyframes shishiWaterStream {
          0%, 12% { clip-path: inset(0 0 44% 0); }
          64% { clip-path: inset(0 0 66% 0); }
          68%, 75% { clip-path: inset(0 0 0% 0); }
          77% { clip-path: inset(0 0 41% 0); }
          83%, 100% { clip-path: inset(0 0 44% 0); }
        }

        @keyframes shishiWaterSplash {
          0%, 69% { opacity: 0; transform: scale(0.4); }
          74% { opacity: 0.65; transform: scale(1); }
          92%, 100% { opacity: 0; transform: scale(1.65); }
        }

        @keyframes furinSway {
          0%, 100% { transform: rotate(-3.5deg); }
          50% { transform: rotate(4deg); }
        }

        @keyframes furinRing {
          0% { transform: rotate(0deg); }
          20% { transform: rotate(11deg); }
          45% { transform: rotate(-9deg); }
          70% { transform: rotate(5deg); }
          100% { transform: rotate(0deg); }
        }

        @keyframes cloudDrift {
          0%, 100% { transform: translateX(0px); }
          50% { transform: translateX(14px); }
        }

        @keyframes koiSwimA {
          0% { transform: translate(0px, 0px) rotate(0deg); }
          25% { transform: translate(34px, -6px) rotate(-6deg); }
          50% { transform: translate(68px, 2px) rotate(4deg); }
          75% { transform: translate(32px, 8px) rotate(172deg); }
          100% { transform: translate(0px, 0px) rotate(360deg); }
        }

        @keyframes koiSwimB {
          0% { transform: translate(0px, 0px) rotate(180deg); }
          50% { transform: translate(-54px, 7px) rotate(172deg); }
          100% { transform: translate(0px, 0px) rotate(180deg); }
        }

        @keyframes petalDriftA {
          0% { transform: translate(0px, -12px) rotate(0deg); opacity: 0; }
          15% { opacity: 0.85; }
          85% { opacity: 0.75; }
          100% { transform: translate(95px, 185px) rotate(220deg); opacity: 0; }
        }

        @keyframes petalDriftB {
          0% { transform: translate(0px, -10px) rotate(20deg); opacity: 0; }
          18% { opacity: 0.8; }
          85% { opacity: 0.7; }
          100% { transform: translate(-75px, 195px) rotate(-190deg); opacity: 0; }
        }

        @keyframes toroGlow {
          0%, 100% { opacity: 0.45; }
          50% { opacity: 0.85; }
        }

        @keyframes toroNightGlow {
          0%, 100% { opacity: 0.78; transform: scale(0.98); }
          50% { opacity: 1; transform: scale(1.03); }
        }

        @keyframes pondLanternShimmer {
          0%, 100% { opacity: 0.62; transform: scaleX(0.96); }
          50% { opacity: 0.92; transform: scaleX(1.04); }
        }

        @keyframes moonBreath {
          0%, 100% { opacity: 0.82; }
          50% { opacity: 0.96; }
        }

        @keyframes cicadaWave {
          0% { opacity: 0.55; transform: scale(0.85); }
          100% { opacity: 0; transform: scale(1.65); }
        }

        /* Trajets du chat — Toilette */
        @keyframes catGroomEnterLeft {
          from { transform: translate(-45px, 304px); }
          to { transform: translate(152px, 304px); }
        }

        @keyframes catGroomLeaveLeft {
          from { transform: translate(152px, 304px); }
          to { transform: translate(-45px, 304px); }
        }

        @keyframes catGroomEnterRight {
          from { transform: translate(1005px, 304px); }
          to { transform: translate(812px, 304px); }
        }

        @keyframes catGroomLeaveRight {
          from { transform: translate(812px, 304px); }
          to { transform: translate(1005px, 304px); }
        }

        /* Trajets du chat — Point d'eau (étang) */
        @keyframes catDrinkEnterLeft {
          from { transform: translate(-45px, 304px); }
          to { transform: translate(374px, 304px); }
        }

        @keyframes catDrinkLeaveLeft {
          from { transform: translate(374px, 304px); }
          to { transform: translate(-45px, 304px); }
        }

        @keyframes catDrinkEnterRight {
          from { transform: translate(1005px, 304px); }
          to { transform: translate(751px, 304px); }
        }

        @keyframes catDrinkLeaveRight {
          from { transform: translate(751px, 304px); }
          to { transform: translate(1005px, 304px); }
        }

        /* Micro-animations du chat */
        @keyframes catWalkBob {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-1.4px); }
        }

        @keyframes catLegSwingA {
          0%, 100% { transform: rotate(-18deg); }
          50% { transform: rotate(18deg); }
        }

        @keyframes catLegSwingB {
          0%, 100% { transform: rotate(18deg); }
          50% { transform: rotate(-18deg); }
        }

        @keyframes catTailSway {
          0%, 100% { transform: rotate(-6deg); }
          50% { transform: rotate(9deg); }
        }

        @keyframes catTurnFront {
          0% { transform: scaleX(0.75) scaleY(0.96); }
          100% { transform: scaleX(1) scaleY(1); }
        }

        @keyframes catPawLick {
          0%, 100% { transform: rotate(0deg) translate(0px, 0px); }
          25% { transform: rotate(-15deg) translate(-0.8px, -3.5px); }
          50% { transform: rotate(5deg) translate(0.4px, 0.8px); }
          75% { transform: rotate(-17deg) translate(-0.8px, -4px); }
        }

        @keyframes catHeadGroom {
          0%, 100% { transform: rotate(0deg); }
          25%, 75% { transform: rotate(-7deg); }
          50% { transform: rotate(3.5deg); }
        }

        @keyframes catHeadDrink {
          0%, 100% { transform: rotate(0deg) translateY(0px); }
          45% { transform: rotate(12deg) translateY(1.3px); }
          70% { transform: rotate(5deg) translateY(0.4px); }
        }

        @keyframes catTongueLap {
          0%, 25%, 75%, 100% { opacity: 0; transform: scaleY(0.3); }
          45%, 55% { opacity: 1; transform: scaleY(1); }
        }

        @keyframes catDrinkRipple {
          0% { opacity: 0; transform: scale(0.4); }
          35% { opacity: 0.65; }
          100% { opacity: 0; transform: scale(1.65); }
        }

        .shishi-tube {
          transform-origin: 256px 236px;
          animation: shishiPivot 8s ease-in-out infinite;
        }

        .shishi-water-stream {
          animation: shishiWaterStream 8s ease-in-out infinite;
        }

        .shishi-splash {
          transform-origin: 214px 274px;
          animation: shishiWaterSplash 8s ease-out infinite;
        }

        .furin-assembly {
          transform-origin: 836px 26px;
          animation: furinSway 5.6s ease-in-out infinite;
        }

        .furin-assembly-burst {
          transform-origin: 836px 26px;
          animation: furinRing 1.4s ease-out;
        }

        .cloud-slow {
          animation: cloudDrift 22s ease-in-out infinite;
        }

        .koi-a {
          transform-origin: 515px 276px;
          animation: koiSwimA 19s ease-in-out infinite;
        }

        .koi-b {
          transform-origin: 645px 292px;
          animation: koiSwimB 15s ease-in-out infinite;
        }

        .toro-light {
          animation: toroGlow 3.8s ease-in-out infinite;
        }

        .toro-light-night {
          transform-origin: 22px 34px;
          animation: toroNightGlow 3.4s ease-in-out infinite;
        }

        .pond-lantern-shimmer {
          transform-origin: 665px 282px;
          animation: pondLanternShimmer 3.4s ease-in-out infinite;
        }

        .moon-halo-pulse {
          animation: moonBreath 6s ease-in-out infinite;
        }

        .drift-1 { animation: petalDriftA 14s linear infinite; }
        .drift-2 { animation: petalDriftB 17s linear 3s infinite; }
        .drift-3 { animation: petalDriftA 16s linear 6s infinite; }
        .drift-4 { animation: petalDriftB 15s linear 9s infinite; }
        .drift-5 { animation: petalDriftA 18s linear 11s infinite; }

        .cicada-pulse {
          transform-origin: 774px 48px;
          animation: cicadaWave 2.4s ease-out infinite;
        }

        .cat-groom-enter-left { animation: catGroomEnterLeft 3.6s linear forwards; }
        .cat-groom-leave-left { animation: catGroomLeaveLeft 3.6s linear forwards; }
        .cat-groom-enter-right { animation: catGroomEnterRight 3.5s linear forwards; }
        .cat-groom-leave-right { animation: catGroomLeaveRight 3.5s linear forwards; }

        .cat-drink-enter-left { animation: catDrinkEnterLeft 6s linear forwards; }
        .cat-drink-leave-left { animation: catDrinkLeaveLeft 6s linear forwards; }
        .cat-drink-enter-right { animation: catDrinkEnterRight 3.9s linear forwards; }
        .cat-drink-leave-right { animation: catDrinkLeaveRight 3.9s linear forwards; }

        .cat-walk-bob {
          animation: catWalkBob 0.42s ease-in-out infinite;
        }

        .cat-leg-a {
          animation: catLegSwingA 0.42s ease-in-out infinite;
        }

        .cat-leg-b {
          animation: catLegSwingB 0.42s ease-in-out infinite;
        }

        .cat-tail {
          transform-origin: -13px -11px;
          animation: catTailSway 1.6s ease-in-out infinite;
        }

        .cat-tail-idle {
          transform-origin: -6px -4px;
          animation: catTailSway 2.4s ease-in-out infinite;
        }

        .cat-turn-front {
          animation: catTurnFront 0.28s ease-out forwards;
        }

        .cat-paw-lick {
          transform-origin: 3.5px -10px;
          animation: catPawLick 1.5s ease-in-out infinite;
        }

        .cat-head-groom {
          transform-origin: 0px -19px;
          animation: catHeadGroom 1.5s ease-in-out infinite;
        }

        .cat-head-drink {
          transform-origin: 10px -10px;
          animation: catHeadDrink 0.95s ease-in-out infinite;
        }

        .cat-tongue-lap {
          transform-origin: 19px -5.5px;
          animation: catTongueLap 0.95s ease-in-out infinite;
        }

        .cat-drink-ripple-1 {
          transform-origin: 21px -3px;
          animation: catDrinkRipple 1.9s ease-out infinite;
        }

        .cat-drink-ripple-2 {
          transform-origin: 21px -3px;
          animation: catDrinkRipple 1.9s ease-out 0.95s infinite;
        }
      `}</style>

      <svg
        viewBox="0 0 960 330"
        className="w-full h-auto max-h-[340px] block"
        role="img"
        aria-label={
          isNightMode
            ? "Jardin japonais nocturne éclairé par la pleine lune et la lanterne tōrō se reflétant sur l'étang"
            : "Jardin japonais minimaliste animé avec torii, pagode, shishi-odoshi, fūrin, cigale, tōrō, carpes koï, nuages nyūdōgumo, sakura, momiji et petit chat"
        }
      >
        <defs>
          {/* Dégradés Jour */}
          <radialGradient id="toroWarmGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#E6A93B" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#E6A93B" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="pondSurface" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E4ECEA" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#CFDCD9" stopOpacity="0.35" />
          </linearGradient>

          <linearGradient id="cloudGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#EDE6D8" stopOpacity="0.6" />
          </linearGradient>

          {/* Dégradés Nuit & Pleine Lune */}
          <radialGradient id="moonAmbientSky" cx="35%" cy="22%" r="68%">
            <stop offset="0%" stopColor="#7C9AC4" stopOpacity="0.24" />
            <stop offset="52%" stopColor="#465D82" stopOpacity="0.11" />
            <stop offset="100%" stopColor="#171C26" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="moonHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F5F3E7" stopOpacity="0.55" />
            <stop offset="35%" stopColor="#C9D8EC" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#C9D8EC" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="moonDisc" cx="42%" cy="38%" r="58%">
            <stop offset="0%" stopColor="#FFFDF7" />
            <stop offset="70%" stopColor="#F4EFE0" />
            <stop offset="100%" stopColor="#DFD8C5" />
          </radialGradient>

          <linearGradient id="cloudGradNight" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#526585" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#2B374C" stopOpacity="0.65" />
          </linearGradient>

          <linearGradient id="pondSurfaceNight" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#23374B" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#192837" stopOpacity="0.96" />
          </linearGradient>

          {/* Halo intensifié du Tōrō et faisceau lumineux vers l'étang */}
          <radialGradient id="toroNightHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFD269" stopOpacity="0.85" />
            <stop offset="40%" stopColor="#F5A623" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#F5A623" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="toroPondReflection" cx="76%" cy="34%" r="64%">
            <stop offset="0%" stopColor="#FFD778" stopOpacity="0.68" />
            <stop offset="32%" stopColor="#F3A833" stopOpacity="0.36" />
            <stop offset="68%" stopColor="#C97E24" stopOpacity="0.13" />
            <stop offset="100%" stopColor="#23374B" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="moonPondReflection" cx="26%" cy="38%" r="48%">
            <stop offset="0%" stopColor="#D6E6F7" stopOpacity="0.24" />
            <stop offset="65%" stopColor="#94B2D1" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#23374B" stopOpacity="0" />
          </radialGradient>

          <clipPath id="pondClip">
            <rect x="390" y="248" width="345" height="82" />
          </clipPath>
        </defs>

        {/* ============================================================
0. CLARTÉ NOCTURNE & PLEINE LUNE (満月 — Mangetsu)
        ============================================================ */}
        {isNightMode && (
          <g>
            {/* Voile lumineux diffus de la pleine lune sur le paysage */}
            <rect x="0" y="0" width="960" height="270" fill="url(#moonAmbientSky)" />

            {/* Quelques étoiles discrètes */}
            <circle cx="88" cy="42" r="1" fill="#E8EEF7" opacity="0.55" />
            <circle cx="248" cy="34" r="1.2" fill="#FFFDF5" opacity="0.65" />
            <circle cx="486" cy="48" r="1" fill="#E8EEF7" opacity="0.5" />
            <circle cx="662" cy="30" r="1.1" fill="#FFFDF5" opacity="0.6" />
            <circle cx="912" cy="64" r="0.9" fill="#E8EEF7" opacity="0.45" />

            {/* Pleine lune et son halo argenté */}
            <g className="moon-halo-pulse">
              <circle cx="338" cy="68" r="96" fill="url(#moonHalo)" />
              <circle cx="338" cy="68" r="22" fill="url(#moonDisc)" />
              {/* Légers reliefs lunaires (mers de la lune) */}
              <circle cx="332" cy="63" r="4.5" fill="#D5CEBA" opacity="0.35" />
              <circle cx="344" cy="72" r="3.2" fill="#D5CEBA" opacity="0.28" />
              <circle cx="336" cy="75" r="2.2" fill="#D5CEBA" opacity="0.25" />
            </g>
          </g>
        )}

        {/* ============================================================
1. NYŪDŌGUMO (入道雲 — Nuages cumulonimbus)
        ============================================================ */}
        <g className="cloud-slow">
          <path
            d="M 110 148 C 110 132, 126 122, 142 126 C 148 104, 174 94, 194 106 C 204 82, 238 78, 254 98 C 272 94, 290 108, 288 126 C 304 128, 314 140, 310 148 Z"
            fill={palette.cloudFill}
            stroke={palette.cloudStroke}
            strokeWidth="1"
          />
          <path
            d="M 555 138 C 555 124, 570 116, 584 120 C 592 98, 622 92, 638 108 C 652 96, 676 102, 682 120 C 696 122, 704 132, 700 138 Z"
            fill={palette.cloudFill}
            stroke={palette.cloudStroke}
            strokeWidth="1"
          />
        </g>

        {/* Ligne de crête lointaine (Montagnes estompées) */}
        <path
          d="M 0 198 Q 160 156, 340 188 T 690 176 T 960 194 L 960 265 L 0 265 Z"
          fill={palette.mountainFill}
        />

        {/* ============================================================
2. PAGODE À CINQ ÉTAGES (五重塔)
        ============================================================ */}
        <g
          transform="translate(132, 72)"
          stroke={palette.pagodaStroke}
          strokeWidth="1.2"
          fill="none"
        >
          {/* Flèche faîtière (Sōrin) */}
          <line
            x1="24"
            y1="0"
            x2="24"
            y2="22"
            stroke={palette.pagodaSpire}
            strokeWidth="1.3"
          />
          <line x1="20" y1="7" x2="28" y2="7" strokeWidth="0.9" />
          <line x1="19" y1="11" x2="29" y2="11" strokeWidth="0.9" />
          <line x1="20" y1="15" x2="28" y2="15" strokeWidth="0.9" />
          {/* 5 toits superposés */}
          <path d="M 10 26 Q 24 23 38 26 L 34 30 L 14 30 Z" fill={palette.pagodaRoofFill} />
          <path d="M 8 42 Q 24 39 40 42 L 35 46 L 13 46 Z" fill={palette.pagodaRoofFill} />
          <path d="M 6 58 Q 24 55 42 58 L 36 62 L 12 62 Z" fill={palette.pagodaRoofFill} />
          <path d="M 4 74 Q 24 71 44 74 L 37 78 L 11 78 Z" fill={palette.pagodaRoofFill} />
          <path d="M 2 90 Q 24 87 46 90 L 38 95 L 10 95 Z" fill={palette.pagodaRoofFill} />
          {/* Corps central */}
          <line x1="16" y1="30" x2="16" y2="95" />
          <line x1="32" y1="30" x2="32" y2="95" />
          <rect x="13" y="95" width="22" height="10" fill={palette.pagodaBaseFill} />
        </g>

        {/* ============================================================
3. TORII VERMILLON (鳥居) — Ancré sur la crête
        ============================================================ */}
        <g transform="translate(440, 140)">
          {/* Kasagi (linteau supérieur courbé) */}
          <path
            d="M 0 6 Q 34 11 68 6 L 65 12 Q 34 16 3 12 Z"
            fill={palette.toriiMain}
          />
          {/* Reflet lunaire sur l'arête du linteau la nuit */}
          {isNightMode && (
            <path
              d="M 2 6.5 Q 34 11.2 66 6.5"
              stroke="#E67A7F"
              strokeWidth="0.9"
              fill="none"
              opacity="0.7"
            />
          )}
          {/* Nuki (traverse inférieure) */}
          <rect x="8" y="21" width="52" height="3.5" fill={palette.toriiMain} />
          {/* Gakuzuka (entretoise centrale) */}
          <rect x="32.2" y="12" width="3.6" height="9" fill={palette.toriiBrace} />
          {/* Hashira (piliers) */}
          <rect x="15" y="12" width="4.5" height="50" fill={palette.toriiMain} />
          <rect x="48.5" y="12" width="4.5" height="50" fill={palette.toriiMain} />
          {/* Kamebara (bases posées sur la colline) */}
          <rect x="13.5" y="58" width="7.5" height="4" fill={palette.toriiBase} />
          <rect x="47" y="58" width="7.5" height="4" fill={palette.toriiBase} />
        </g>

        {/* ============================================================
4. RAMEAU, CIGALE (蝉) & FŪRIN INTERACTIF (風鈴)
        ============================================================ */}
        <g>
          {/* Rameau d'érable minimaliste en haut à droite */}
          <path
            d="M 960 18 Q 865 24, 755 54"
            stroke={palette.branchStroke}
            strokeWidth="1.8"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M 815 38 Q 792 32, 772 39"
            stroke={palette.branchStroke}
            strokeWidth="1.2"
            fill="none"
            strokeLinecap="round"
          />

          {/* Cigale (蝉 / Semi) posée sur le rameau */}
          <g transform="translate(768, 42)">
            {soundEnabled && (
              <circle
                cx="6"
                cy="6"
                r="10"
                fill="none"
                stroke={isNightMode ? "#A3B5CC" : "#8C7A5B"}
                strokeWidth="0.8"
                className="cicada-pulse"
              />
            )}
            <ellipse
              cx="6"
              cy="6"
              rx="6.5"
              ry="3"
              transform="rotate(-18 6 6)"
              fill={palette.cicadaBody}
            />
            <path
              d="M 3 5 L 14 1 L 12 7 Z"
              fill={palette.cicadaWing}
              fillOpacity="0.85"
              stroke={palette.cicadaBody}
              strokeWidth="0.6"
            />
          </g>

          {/* Fūrin (風鈴 - Clochette en verre + Tanzaku) */}
          <g
            onClick={handleFurinInteract}
            className={cnFurin(furinBurst)}
            style={{ cursor: "pointer" }}
          >
            {/* Fil de suspension */}
            <line
              x1="836"
              y1="26"
              x2="836"
              y2="42"
              stroke={palette.pagodaStroke}
              strokeWidth="1"
            />
            {/* Dôme en verre */}
            <path
              d="M 824 56 C 824 44, 848 44, 848 56 L 846 61 L 826 61 Z"
              fill={palette.furinGlass}
              fillOpacity={isNightMode ? "0.45" : "0.72"}
              stroke={palette.furinGlassStroke}
              strokeWidth="1.1"
            />
            {/* Vague rouge peinte sur le verre */}
            <path
              d="M 827 55 Q 832 52 836 55 T 845 55"
              stroke="#C53D43"
              strokeWidth="1.1"
              fill="none"
            />
            {/* Battant & Fil du Tanzaku */}
            <line
              x1="836"
              y1="56"
              x2="836"
              y2="74"
              stroke={palette.pagodaStroke}
              strokeWidth="0.9"
            />
            {/* Tanzaku (bande de papier poétique) */}
            <rect
              x="830"
              y="74"
              width="12"
              height="34"
              rx="1"
              fill={palette.tanzakuFill}
              stroke="#C53D43"
              strokeWidth="0.8"
            />
            <text
              x="836"
              y="88"
              textAnchor="middle"
              fontSize="7"
              fill="#C53D43"
              fontFamily="serif"
            >
              風
            </text>
            <text
              x="836"
              y="99"
              textAnchor="middle"
              fontSize="7"
              fill="#C53D43"
              fontFamily="serif"
            >
              鈴
            </text>
          </g>
        </g>

        {/* ============================================================
5. BERGE DU JARDIN, TŌRŌ (燈籠) & ÉTANG AUX KOÏ (錦鯉)
        ============================================================ */}
        {/* Sol / Berge en pierre et mousse */}
        <path
          d="M 0 232 Q 210 222, 390 245 L 390 330 L 0 330 Z"
          fill={palette.bankLeft}
        />
        <path
          d="M 735 238 Q 845 224, 960 235 L 960 330 L 735 330 Z"
          fill={palette.bankRight}
        />

        {/* Étang calme (rectangle ajusté dans le creux x=390..735) */}
        <rect
          x="390"
          y="248"
          width="345"
          height="82"
          fill={palette.pondFill}
        />

        {/* Éclairage nocturne de l'étang : reflet de la lune + lumière chaude du Tōrō */}
        {isNightMode && (
          <g clipPath="url(#pondClip)">
            {/* Doux reflet argenté de la pleine lune à gauche de l'étang */}
            <ellipse
              cx="475"
              cy="280"
              rx="135"
              ry="34"
              fill="url(#moonPondReflection)"
            />

            {/* Halo chaud projeté par la lanterne tōrō sur la surface de l'étang */}
            <ellipse
              cx="665"
              cy="282"
              rx="225"
              ry="46"
              fill="url(#toroPondReflection)"
              className="pond-lantern-shimmer"
            />

            {/* Faisceau de lumière doux reliant le tōrō à l'eau */}
            <polygon
              points="735,248 615,330 735,330"
              fill="url(#toroLightBeam)"
            />

            {/* Miroitements dorés dansants sur l'eau éclairée par le tōrō */}
            <line
              x1="645"
              y1="262"
              x2="722"
              y2="262"
              stroke="#FFE08C"
              strokeWidth="1.2"
              strokeLinecap="round"
              opacity="0.55"
            />
            <line
              x1="615"
              y1="274"
              x2="705"
              y2="274"
              stroke="#FFD066"
              strokeWidth="1.1"
              strokeLinecap="round"
              opacity="0.45"
            />
            <line
              x1="635"
              y1="288"
              x2="718"
              y2="288"
              stroke="#F7B742"
              strokeWidth="1"
              strokeLinecap="round"
              opacity="0.38"
            />
            <line
              x1="590"
              y1="303"
              x2="682"
              y2="303"
              stroke="#E69D2E"
              strokeWidth="0.9"
              strokeLinecap="round"
              opacity="0.28"
            />
          </g>
        )}

        <line
          x1="390"
          y1="248"
          x2="735"
          y2="248"
          stroke={palette.pondHorizon}
          strokeWidth="1"
        />

        {/* Tōrō (燈籠 - Lanterne de pierre sur la berge droite) */}
        <g transform="translate(778, 172)">
          {/* Faisceau atmosphérique nocturne entre la lanterne et le bord de l'étang */}
          {isNightMode && (
            <polygon
              points="14,32 -43,76 -43,128 22,52"
              fill="url(#toroLightBeam)"
            />
          )}

          {/* Halo chaleureux */}
          <circle
            cx="22"
            cy="34"
            r={isNightMode ? 48 : 24}
            fill={isNightMode ? "url(#toroNightHalo)" : "url(#toroWarmGlow)"}
            className={isNightMode ? "toro-light-night" : "toro-light"}
          />
          {/* Hōju (joyau sommet) */}
          <path d="M 22 4 L 26 11 L 18 11 Z" fill={palette.toroStone} />
          {/* Kasa (toit hexagonal) */}
          <path
            d="M 5 22 Q 22 12 39 22 L 35 25 L 9 25 Z"
            fill={palette.toroStoneLight}
            stroke={palette.toroStroke}
            strokeWidth="0.9"
          />
          {/* Hibukuro (chambre à feu) */}
          <rect
            x="13"
            y="25"
            width="18"
            height="14"
            fill={palette.toroChamber}
            stroke={palette.toroStroke}
            strokeWidth="0.9"
          />
          <rect x="18" y="28" width="8" height="8" rx="1" fill={palette.toroFlame} />
          {/* Chūdai & Sao (fût) */}
          <rect x="11" y="39" width="22" height="4" fill={palette.toroStone} />
          <rect x="17" y="43" width="10" height="20" fill={palette.toroStoneLight} />
          {/* Kiso (socle) */}
          <path d="M 10 63 L 34 63 L 38 70 L 6 70 Z" fill={palette.toroStone} />
        </g>

        {/* ============================================================
6. SHISHI-ODOSHI ANIMÉ (鹿威し)
        ============================================================ */}
        <g>
          {/* Conduit d'arrivée d'eau en bambou */}
          <rect
            x="198"
            y="194"
            width="6"
            height="58"
            rx="2"
            fill={palette.bambooMain}
            stroke={palette.bambooStroke}
            strokeWidth="0.9"
          />
          {/* Bec verseur raccourci aligné avec l'embouchure du bambou */}
          <rect
            x="196"
            y="202"
            width="20"
            height="5"
            rx="2"
            fill={palette.bambooMain}
            stroke={palette.bambooStroke}
            strokeWidth="0.9"
          />
          {/* Filet d'eau continu synchronisé avec le basculement */}
          <line
            x1="214"
            y1="207"
            x2="214"
            y2="273"
            stroke={palette.waterStream}
            strokeWidth="1.4"
            strokeDasharray="3 2"
            className="shishi-water-stream"
          />

          {/* Pierre de frappe (Tsukubai / pierre) */}
          <ellipse
            cx="288"
            cy="264"
            rx="16"
            ry="9"
            fill={palette.toroStoneLight}
            stroke={palette.toroStroke}
            strokeWidth="1"
          />

          {/* Éclaboussure d'eau quand le tube bascule */}
          <ellipse
            cx="214"
            cy="274"
            rx="14"
            ry="4"
            fill="none"
            stroke={palette.waterStream}
            strokeWidth="1.2"
            className="shishi-splash"
          />

          {/* Tube de bambou basculant (pivot en 256, 236) */}
          <g
            className="shishi-tube"
          >
            <rect
              x="212"
              y="231"
              width="82"
              height="10"
              rx="3"
              fill={palette.bambooTube}
              stroke={palette.bambooStroke}
              strokeWidth="1"
            />
            {/* Nœuds du bambou */}
            <line
              x1="238"
              y1="231"
              x2="238"
              y2="241"
              stroke={palette.bambooStroke}
              strokeWidth="1.2"
            />
            <line
              x1="268"
              y1="231"
              x2="268"
              y2="241"
              stroke={palette.bambooStroke}
              strokeWidth="1.2"
            />
            {/* Biseau d'ouverture */}
            <path d="M 212 231 L 220 231 L 212 241 Z" fill={palette.bambooStroke} />
          </g>

          {/* Montant vertical de support (devant le pivot) */}
          <rect
            x="253"
            y="224"
            width="6"
            height="44"
            rx="2"
            fill={palette.bambooMain}
            stroke={palette.bambooStroke}
            strokeWidth="0.9"
          />
          <circle cx="256" cy="236" r="2.2" fill="#1C1917" />

          {/* Onomatopée poétique discrète au moment de l'impact */}
          <text
            x="294"
            y="246"
            fontSize="11"
            fontFamily="serif"
            fill={isNightMode ? "#F28B82" : "#C53D43"}
            style={{
              opacity: kakonFlash ? 0.92 : 0,
              transform: kakonFlash ? "translateY(-4px)" : "translateY(2px)",
              transition: "opacity 0.25s ease, transform 0.35s ease",
            }}
          >
            カコン
          </text>
        </g>

        {/* ============================================================
7. CARPES KOÏ DANS L'ÉTANG (錦鯉)
        ============================================================ */}
        {/* Ondes calmes à la surface */}
        <ellipse
          cx="520"
          cy="282"
          rx="36"
          ry="6"
          fill="none"
          stroke={palette.rippleStroke}
          strokeWidth="0.8"
          strokeOpacity="0.6"
        />
        <ellipse
          cx="640"
          cy="296"
          rx="28"
          ry="5"
          fill="none"
          stroke={isNightMode ? "#E6B450" : palette.rippleStroke}
          strokeWidth="0.85"
          strokeOpacity={isNightMode ? "0.55" : "0.5"}
        />

        {/* Koï Kohaku 1 (Blanc & Vermillon) */}
        <g className="koi-a">
          <path
            d="M 500 276 Q 515 269 530 276 Q 515 283 500 276 Z"
            fill={isNightMode ? "#DCE4EE" : "#FFFFFF"}
            stroke={isNightMode ? "#7B90A8" : "#B8B2A6"}
            strokeWidth="0.7"
          />
          {/* Taches rouges Hi */}
          <ellipse cx="520" cy="275.5" rx="4.5" ry="2.2" fill="#C53D43" />
          <ellipse cx="511" cy="276.5" rx="3" ry="1.8" fill="#C53D43" />
          {/* Queue */}
          <path
            d="M 500 276 L 492 271 L 494 276 L 492 281 Z"
            fill={isNightMode ? "#DCE4EE" : "#FFFFFF"}
          />
        </g>

        {/* Koï 2 (Or & Vermillon — baignée par la lumière du tōrō la nuit) */}
        <g className="koi-b">
          <path
            d="M 632 292 Q 645 286 658 292 Q 645 298 632 292 Z"
            fill={isNightMode ? "#EB9447" : "#D97736"}
          />
          <ellipse cx="648" cy="292" rx="4" ry="2" fill="#C53D43" />
          <path
            d="M 632 292 L 625 288 L 627 292 L 625 296 Z"
            fill={isNightMode ? "#F5B36E" : "#E89B5A"}
          />
        </g>

        {/* ============================================================
8. PÉTALES DE SAKURA (桜) & FEUILLES DE MOMIJI (紅葉)
        ============================================================ */}
        {/* Sakura 1 */}
        <path
          d="M 280 40 C 284 36, 290 38, 288 44 C 284 46, 279 44, 280 40 Z"
          fill="#E8B4B8"
          className="drift-1"
        />
        {/* Momiji 1 (Feuille d'érable rouge) */}
        <path
          d="M 620 35 L 623 40 L 628 39 L 624 43 L 626 48 L 621 45 L 617 48 L 618 43 L 614 39 L 619 40 Z"
          fill="#C53D43"
          className="drift-2"
        />
        {/* Sakura 2 */}
        <path
          d="M 450 28 C 454 24, 460 26, 458 32 C 454 34, 449 32, 450 28 Z"
          fill="#F0C7CA"
          className="drift-3"
        />
        {/* Momiji 2 */}
        <path
          d="M 710 52 L 713 57 L 718 56 L 714 60 L 716 65 L 711 62 L 707 65 L 708 60 L 704 56 L 709 57 Z"
          fill="#B83B35"
          className="drift-4"
        />
        {/* Sakura 3 */}
        <path
          d="M 190 54 C 194 50, 200 52, 198 58 C 194 60, 189 58, 190 54 Z"
          fill="#E8B4B8"
          className="drift-5"
        />

        {/* ============================================================
9. PETIT CHAT DU JARDIN AU PREMIER PLAN (三毛猫 — Mike-neko)
        ============================================================ */}
        {catVisit && (
          <g
            key={catVisit.id}
            className={getCatMotionClass(catVisit)}
            style={
              catVisit.phase === "acting"
                ? { transform: getCatActingTransform(catVisit) }
                : undefined
            }
          >
            {/* Ombre douce au sol */}
            <ellipse
              cx="0"
              cy="0"
              rx="14"
              ry="2.5"
              fill={palette.catShadow}
              opacity="0.65"
            />

            {catVisit.phase === "acting" && catVisit.action === "groom" ? (
              /* POSE 1 : ASSIS FACE CAMÉRA + TOILETTE DE LA PATTE */
              <g className="cat-turn-front">
                {/* Queue enroulée sur le côté */}
                <path
                  d="M -6 -3 C -14 -3, -17 -9, -13 -14 C -11.5 -15.5, -10 -14, -11.5 -12 C -13.5 -9, -11 -5.5, -5 -5.5 Z"
                  fill={palette.catFur}
                  stroke={palette.catStroke}
                  strokeWidth="0.8"
                  className="cat-tail-idle"
                />

                {/* Corps assis */}
                <path
                  d="M -7.5 -2 C -8.5 -9, -5.5 -16, 0 -16 C 5.5 -16, 8.5 -9, 7.5 -2 C 7 0, -7 0, -7.5 -2 Z"
                  fill={palette.catFur}
                  stroke={palette.catStroke}
                  strokeWidth="0.8"
                />
                {/* Tache vermillon sur le flanc */}
                <path
                  d="M -7.4 -5 C -5 -6, -3.5 -3.5, -5.5 -1.2 L -7.3 -1.5 Z"
                  fill="#C53D43"
                />

                {/* Pattes arrière repliées */}
                <ellipse
                  cx="-4.8"
                  cy="-1"
                  rx="2.6"
                  ry="1.4"
                  fill={palette.catFur}
                  stroke={palette.catStroke}
                  strokeWidth="0.75"
                />
                <ellipse
                  cx="4.8"
                  cy="-1"
                  rx="2.6"
                  ry="1.4"
                  fill={palette.catFur}
                  stroke={palette.catStroke}
                  strokeWidth="0.75"
                />

                {/* Patte avant gauche posée au sol */}
                <rect
                  x="-4"
                  y="-9"
                  width="2.8"
                  height="8.5"
                  rx="1.4"
                  fill={palette.catFur}
                  stroke={palette.catStroke}
                  strokeWidth="0.75"
                />

                {/* Tête penchée pendant la toilette */}
                <g className="cat-head-groom">
                  {/* Oreilles bicolores (vermillon & encre) */}
                  <path d="M -6.2 -22.5 L -6.8 -29.5 L -1.8 -24.5 Z" fill="#C53D43" />
                  <path d="M 6.2 -22.5 L 6.8 -29.5 L 1.8 -24.5 Z" fill="#3F3A36" />

                  {/* Visage */}
                  <ellipse
                    cx="0"
                    cy="-19.5"
                    rx="7.2"
                    ry="6"
                    fill={palette.catFur}
                    stroke={palette.catStroke}
                    strokeWidth="0.8"
                  />

                  {/* Yeux fermés apaisés */}
                  <path
                    d="M -4.2 -19.8 Q -2.8 -21.2 -1.4 -19.8"
                    fill="none"
                    stroke="#292524"
                    strokeWidth="0.9"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 1.4 -19.8 Q 2.8 -21.2 4.2 -19.8"
                    fill="none"
                    stroke="#292524"
                    strokeWidth="0.9"
                    strokeLinecap="round"
                  />

                  {/* Truffe rose & petit museau */}
                  <polygon points="-0.9,-18 0.9,-18 0,-17" fill="#E07A7A" />
                  <path
                    d="M -1.6 -16.3 Q -0.8 -15.6 0 -16.4 Q 0.8 -15.6 1.6 -16.3"
                    fill="none"
                    stroke="#57534E"
                    strokeWidth="0.65"
                    strokeLinecap="round"
                  />

                  {/* Moustaches fines */}
                  <line
                    x1="-5.5"
                    y1="-18"
                    x2="-9.5"
                    y2="-18.6"
                    stroke="#A8A29E"
                    strokeWidth="0.5"
                  />
                  <line
                    x1="-5.5"
                    y1="-17"
                    x2="-9.2"
                    y2="-16.4"
                    stroke="#A8A29E"
                    strokeWidth="0.5"
                  />
                  <line
                    x1="5.5"
                    y1="-18"
                    x2="9.5"
                    y2="-18.6"
                    stroke="#A8A29E"
                    strokeWidth="0.5"
                  />
                  <line
                    x1="5.5"
                    y1="-17"
                    x2="9.2"
                    y2="-16.4"
                    stroke="#A8A29E"
                    strokeWidth="0.5"
                  />
                </g>

                {/* Patte avant droite levée qui nettoie la joue et l'oreille */}
                <g className="cat-paw-lick">
                  <path
                    d="M 2.2 -9 C 4.5 -12, 6 -16, 4.6 -19.5 C 4 -21, 1.8 -20.5, 2.1 -18.5 C 2.4 -16, 1.8 -12.5, 1.2 -9 Z"
                    fill={palette.catFur}
                    stroke={palette.catStroke}
                    strokeWidth="0.8"
                  />
                </g>
              </g>
            ) : catVisit.phase === "acting" && catVisit.action === "drink" ? (
              /* POSE 2 : ACCROUPI AU BORD DE L'ÉTANG EN TRAIN DE BOIRE */
              <g transform={`scale(${catVisit.side === "left" ? 1 : -1}, 1)`}>
                {/* Petites ondes concentriques dans l'eau sous le museau */}
                <ellipse
                  cx="21"
                  cy="-3"
                  rx="7"
                  ry="2.2"
                  fill="none"
                  stroke={palette.rippleStroke}
                  strokeWidth="0.75"
                  className="cat-drink-ripple-1"
                />
                <ellipse
                  cx="21"
                  cy="-3"
                  rx="7"
                  ry="2.2"
                  fill="none"
                  stroke={palette.rippleStroke}
                  strokeWidth="0.75"
                  className="cat-drink-ripple-2"
                />

                {/* Queue dressée qui ondule doucement */}
                <path
                  d="M -13 -12 C -21 -14, -24 -22, -19 -26 C -17.5 -27, -16 -25.5, -17.5 -24 C -20.5 -21, -18 -15.5, -12 -13.5 Z"
                  fill={palette.catFur}
                  stroke={palette.catStroke}
                  strokeWidth="0.8"
                  className="cat-tail"
                />

                {/* Patte arrière d'arrière-plan repliée */}
                <path
                  d="M -10 -8 C -12.5 -4, -12 -1, -7.5 -1 L -6.5 -3.5 C -9 -3.5, -9 -6, -7.5 -8 Z"
                  fill={palette.catFurBack}
                  stroke={palette.catStroke}
                  strokeWidth="0.7"
                />

                {/* Patte avant d'arrière-plan penchée vers le bord */}
                <path
                  d="M 6 -7.5 L 11 -1 L 13.5 -1 L 8.8 -7.5 Z"
                  fill={palette.catFurBack}
                  stroke={palette.catStroke}
                  strokeWidth="0.7"
                />

                {/* Corps accroupi incliné vers l'eau */}
                <path
                  d="M -14 -10 C -14 -16.5, -5 -17.5, 3 -14.5 C 8.5 -12.5, 11.5 -9.5, 10.5 -6 C 9.5 -4, -11.5 -4.5, -14 -10 Z"
                  fill={palette.catFur}
                  stroke={palette.catStroke}
                  strokeWidth="0.8"
                />
                {/* Taches tricolores sur le dos */}
                <ellipse cx="-4.5" cy="-14.6" rx="4.2" ry="2.1" fill="#C53D43" />
                <ellipse cx="1.5" cy="-13.6" rx="2.8" ry="1.6" fill="#3F3A36" />

                {/* Patte arrière premier plan repliée */}
                <path
                  d="M -8.5 -7.5 C -11 -3.5, -10.5 -0.5, -5.5 -0.5 L -4.8 -3 C -7.5 -3, -7.5 -5.5, -6 -7.5 Z"
                  fill={palette.catFur}
                  stroke={palette.catStroke}
                  strokeWidth="0.75"
                />

                {/* Patte avant premier plan posée au bord de la berge */}
                <path
                  d="M 4.5 -7 L 9.5 -0.5 L 12.2 -0.5 L 7.5 -7 Z"
                  fill={palette.catFur}
                  stroke={palette.catStroke}
                  strokeWidth="0.75"
                />

                {/* Tête baissée qui lappe l'eau */}
                <g className="cat-head-drink">
                  {/* Petite langue rose qui touche l'eau */}
                  <path
                    d="M 18.2 -6.5 Q 19.6 -4.2 20.6 -3.2 Q 19.2 -3.2 17.6 -5.8 Z"
                    fill="#E88D92"
                    className="cat-tongue-lap"
                  />

                  {/* Oreilles bicolores */}
                  <path d="M 11.5 -12.5 L 11 -19 L 15 -14.2 Z" fill="#3F3A36" />
                  <path d="M 15 -13.5 L 16.2 -19.5 L 18.8 -13 Z" fill="#C53D43" />

                  {/* Tête inclinée vers l'eau */}
                  <ellipse
                    cx="16"
                    cy="-9.5"
                    rx="6"
                    ry="5"
                    transform="rotate(24 16 -9.5)"
                    fill={palette.catFur}
                    stroke={palette.catStroke}
                    strokeWidth="0.8"
                  />

                  {/* Oeil fermé apaisé */}
                  <path
                    d="M 16.5 -10.8 Q 18 -11.6 19.2 -10.2"
                    fill="none"
                    stroke="#292524"
                    strokeWidth="0.85"
                    strokeLinecap="round"
                  />

                  {/* Truffe rose */}
                  <circle cx="20.6" cy="-7.2" r="0.75" fill="#E07A7A" />

                  {/* Moustaches fines */}
                  <line
                    x1="17.8"
                    y1="-8"
                    x2="22.4"
                    y2="-7.8"
                    stroke="#A8A29E"
                    strokeWidth="0.5"
                  />
                  <line
                    x1="17.5"
                    y1="-7.2"
                    x2="21.8"
                    y2="-6"
                    stroke="#A8A29E"
                    strokeWidth="0.5"
                  />
                </g>
              </g>
            ) : (
              /* POSE 3 : DE PROFIL EN MARCHE (orientée selon entrée/sortie) */
              <g
                transform={`scale(${
                  (catVisit.side === "left" && catVisit.phase === "entering") ||
                  (catVisit.side === "right" && catVisit.phase === "leaving")
                    ? 1
                    : -1
                }, 1)`}
              >
                <g className="cat-walk-bob">
                  {/* Queue dressée courbée */}
                  <path
                    d="M -13 -11 C -21 -13, -24 -22, -19 -26 C -17.5 -27, -16 -25.5, -17.5 -24 C -20.5 -21, -18 -14.5, -12 -12.5 Z"
                    fill={palette.catFur}
                    stroke={palette.catStroke}
                    strokeWidth="0.8"
                    className="cat-tail"
                  />

                  {/* Pattes arrière-plan (légèrement ombrées) */}
                  <rect
                    x="-11"
                    y="-8"
                    width="3"
                    height="8"
                    rx="1.5"
                    fill={palette.catFurBack}
                    stroke={palette.catStroke}
                    strokeWidth="0.7"
                    className="cat-leg-b"
                    style={{ transformOrigin: "-9.5px -8px" }}
                  />
                  <rect
                    x="7"
                    y="-8"
                    width="3"
                    height="8"
                    rx="1.5"
                    fill={palette.catFurBack}
                    stroke={palette.catStroke}
                    strokeWidth="0.7"
                    className="cat-leg-a"
                    style={{ transformOrigin: "8.5px -8px" }}
                  />

                  {/* Corps élancé */}
                  <path
                    d="M -14 -10 C -14 -16, -4 -17, 4 -15 C 10 -14, 13 -11, 12 -7 C 11 -5, -12 -5, -14 -10 Z"
                    fill={palette.catFur}
                    stroke={palette.catStroke}
                    strokeWidth="0.8"
                  />
                  {/* Taches tricolores sur le dos */}
                  <ellipse cx="-4" cy="-14.2" rx="4.2" ry="2.1" fill="#C53D43" />
                  <ellipse cx="2" cy="-13.6" rx="2.8" ry="1.6" fill="#3F3A36" />

                  {/* Pattes premier plan */}
                  <rect
                    x="-9"
                    y="-8"
                    width="3.2"
                    height="8"
                    rx="1.6"
                    fill={palette.catFur}
                    stroke={palette.catStroke}
                    strokeWidth="0.75"
                    className="cat-leg-a"
                    style={{ transformOrigin: "-7.4px -8px" }}
                  />
                  <rect
                    x="9"
                    y="-8"
                    width="3.2"
                    height="8"
                    rx="1.6"
                    fill={palette.catFur}
                    stroke={palette.catStroke}
                    strokeWidth="0.75"
                    className="cat-leg-b"
                    style={{ transformOrigin: "10.6px -8px" }}
                  />

                  {/* Tête de profil */}
                  <path d="M 8 -20 L 9.5 -26.5 L 13 -21 Z" fill="#3F3A36" />
                  <path d="M 12.5 -20.5 L 15.5 -26.5 L 17.5 -19.5 Z" fill="#C53D43" />
                  <ellipse
                    cx="13"
                    cy="-16.5"
                    rx="6.2"
                    ry="5.4"
                    fill={palette.catFur}
                    stroke={palette.catStroke}
                    strokeWidth="0.8"
                  />
                  <circle cx="15.5" cy="-17" r="0.95" fill="#292524" />
                  <circle cx="18.8" cy="-15.8" r="0.75" fill="#E07A7A" />
                  <line
                    x1="16.5"
                    y1="-15.2"
                    x2="21.5"
                    y2="-15.8"
                    stroke="#A8A29E"
                    strokeWidth="0.5"
                  />
                  <line
                    x1="16.5"
                    y1="-14.4"
                    x2="21.2"
                    y2="-13.8"
                    stroke="#A8A29E"
                    strokeWidth="0.5"
                  />
                </g>
              </g>
            )}
          </g>
        )}
      </svg>
    </div>
  );
}

function cnFurin(burst: boolean): string {
  return burst ? "furin-assembly-burst" : "furin-assembly";
}

function getCatMotionClass(visit: CatVisit): string | undefined {
  if (visit.phase === "acting") return undefined;
  return `cat-${visit.action}-${visit.phase === "entering" ? "enter" : "leave"}-${visit.side}`;
}

function getCatActingTransform(visit: CatVisit): string {
  if (visit.action === "groom") {
    return visit.side === "left"
      ? "translate(152px, 304px)"
      : "translate(812px, 304px)";
  }
  return visit.side === "left"
    ? "translate(374px, 304px)"
    : "translate(751px, 304px)";
}
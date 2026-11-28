"use client";

import React from "react";

export interface CalligraphicSakuraProps {
  isNightMode?: boolean;
}

interface BlossomSpec {
  id: string;
  x: number;
  y: number;
  scale: number;
  rotate: number;
  tone: "pale" | "blush" | "rose" | "crimson";
}

interface BudSpec {
  id: string;
  x: number;
  y: number;
  rotate: number;
  scale: number;
}

interface FallingPetalSpec {
  id: string;
  startX: number;
  startY: number;
  size: number;
  duration: number;
  delay: number;
  driftX: number;
  fallY: number;
  spin: number;
  opacity: number;
  tone: "pale" | "blush" | "rose";
}

// === Fleurs portées directement par la branche maîtresse ===
const MAIN_BLOSSOMS: BlossomSpec[] = [
  { id: "b1", x: 175, y: 146, scale: 0.92, rotate: -18, tone: "pale" },
  { id: "b2", x: 222, y: 137, scale: 1.08, rotate: 22, tone: "blush" },
  { id: "b3", x: 268, y: 129, scale: 0.96, rotate: -12, tone: "rose" },
  { id: "b4", x: 318, y: 121, scale: 1.18, rotate: 34, tone: "pale" },
  { id: "b5", x: 368, y: 114, scale: 1.04, rotate: -26, tone: "blush" },
  { id: "b6", x: 422, y: 109, scale: 1.24, rotate: 14, tone: "blush" },
  { id: "b7", x: 476, y: 104, scale: 1.02, rotate: -35, tone: "rose" },
  { id: "b8", x: 530, y: 101, scale: 1.28, rotate: 19, tone: "pale" },
  { id: "b22", x: 588, y: 99, scale: 1.16, rotate: -21, tone: "rose" },
  { id: "b23", x: 646, y: 97, scale: 1.34, rotate: 16, tone: "blush" },
  { id: "b24", x: 706, y: 96, scale: 1.12, rotate: 42, tone: "pale" },
  { id: "b25", x: 766, y: 97, scale: 1.38, rotate: -15, tone: "blush" },
  { id: "b26", x: 828, y: 98, scale: 1.18, rotate: 29, tone: "crimson" },
  { id: "b27", x: 890, y: 100, scale: 1.4, rotate: -24, tone: "pale" },
  { id: "b28", x: 952, y: 98, scale: 1.22, rotate: 18, tone: "blush" },
  { id: "b29", x: 1014, y: 95, scale: 1.36, rotate: -32, tone: "rose" },
  { id: "b30", x: 1080, y: 89, scale: 1.45, rotate: 12, tone: "blush" },
  { id: "b31", x: 1146, y: 81, scale: 1.3, rotate: -19, tone: "pale" },
  { id: "b32", x: 1212, y: 72, scale: 1.42, rotate: 25, tone: "blush" },
  { id: "b33", x: 1278, y: 61, scale: 1.28, rotate: -14, tone: "rose" },
  { id: "b34", x: 1344, y: 49, scale: 1.35, rotate: 31, tone: "pale" },
  { id: "b35", x: 1402, y: 37, scale: 1.2, rotate: -22, tone: "blush" },
];

// === Arc supérieur (couronne haute, rattaché en (1062, 91)) ===
const CROWN_BLOSSOMS: BlossomSpec[] = [
  { id: "b14", x: 598, y: 67, scale: 0.96, rotate: -14, tone: "blush" },
  { id: "b15", x: 656, y: 58, scale: 1.14, rotate: 24, tone: "pale" },
  { id: "b16", x: 716, y: 52, scale: 1.04, rotate: -29, tone: "rose" },
  { id: "b17", x: 778, y: 50, scale: 1.22, rotate: 11, tone: "blush" },
  { id: "b18", x: 842, y: 54, scale: 1.08, rotate: 36, tone: "pale" },
  { id: "b19", x: 906, y: 60, scale: 1.26, rotate: -19, tone: "blush" },
  { id: "b20", x: 972, y: 69, scale: 1.12, rotate: 27, tone: "rose" },
  { id: "b21", x: 1032, y: 81, scale: 1.26, rotate: -8, tone: "pale" },
];

// === Rameau retombant au-dessus du H1 (rattaché en (510, 103)) ===
const LEFT_TWIG_BLOSSOMS: BlossomSpec[] = [
  { id: "b9", x: 452, y: 132, scale: 0.95, rotate: 28, tone: "pale" },
  { id: "b10", x: 406, y: 155, scale: 1.1, rotate: -16, tone: "blush" },
  { id: "b11", x: 356, y: 176, scale: 0.94, rotate: 40, tone: "rose" },
  { id: "b12", x: 308, y: 192, scale: 1.02, rotate: -22, tone: "pale" },
  { id: "b13", x: 266, y: 204, scale: 0.86, rotate: 15, tone: "blush" },
];

// === Rameau central plongeant (rattaché en (856, 98)) ===
const CENTER_TWIG_BLOSSOMS: BlossomSpec[] = [
  { id: "b36", x: 812, y: 126, scale: 1.06, rotate: 20, tone: "pale" },
  { id: "b37", x: 774, y: 152, scale: 1.18, rotate: -27, tone: "blush" },
  { id: "b38", x: 734, y: 174, scale: 1.0, rotate: 14, tone: "rose" },
  { id: "b39", x: 696, y: 192, scale: 0.9, rotate: -18, tone: "pale" },
];

// === Grande branche tombante droite (rattachée en (1160, 82)) ===
const RIGHT_SHIDARE_BLOSSOMS: BlossomSpec[] = [
  { id: "b40", x: 1134, y: 118, scale: 1.28, rotate: -16, tone: "rose" },
  { id: "b41", x: 1104, y: 158, scale: 1.44, rotate: 22, tone: "blush" },
  { id: "b42", x: 1072, y: 198, scale: 1.24, rotate: -31, tone: "pale" },
  { id: "b43", x: 1040, y: 238, scale: 1.48, rotate: 9, tone: "blush" },
  { id: "b44", x: 1008, y: 278, scale: 1.22, rotate: 37, tone: "rose" },
  { id: "b45", x: 974, y: 318, scale: 1.38, rotate: -20, tone: "pale" },
  { id: "b46", x: 942, y: 358, scale: 1.16, rotate: 26, tone: "blush" },
  { id: "b47", x: 910, y: 398, scale: 1.28, rotate: -14, tone: "crimson" },
  { id: "b48", x: 880, y: 438, scale: 1.08, rotate: 33, tone: "blush" },
  { id: "b49", x: 852, y: 474, scale: 0.92, rotate: -25, tone: "pale" },
];

// === Sous-rameau intérieur droit (rattaché à la grande branche tombante en (1068, 194)) ===
const INNER_RIGHT_SUBTWIG_BLOSSOMS: BlossomSpec[] = [
  { id: "b50", x: 1018, y: 209, scale: 1.12, rotate: -22, tone: "pale" },
  { id: "b51", x: 972, y: 228, scale: 1.24, rotate: 18, tone: "blush" },
  { id: "b52", x: 926, y: 248, scale: 1.04, rotate: -34, tone: "rose" },
  { id: "b53", x: 884, y: 266, scale: 0.92, rotate: 15, tone: "pale" },
];

// === Branche secondaire droite inférieure (rattachée en (1285, 65)) ===
const LOWER_RIGHT_BLOSSOMS: BlossomSpec[] = [
  { id: "b54", x: 1274, y: 106, scale: 1.32, rotate: 19, tone: "pale" },
  { id: "b55", x: 1263, y: 154, scale: 1.46, rotate: -14, tone: "blush" },
  { id: "b56", x: 1249, y: 204, scale: 1.26, rotate: 31, tone: "rose" },
  { id: "b57", x: 1232, y: 254, scale: 1.42, rotate: -23, tone: "pale" },
  { id: "b58", x: 1212, y: 304, scale: 1.24, rotate: 14, tone: "blush" },
  { id: "b59", x: 1188, y: 354, scale: 1.36, rotate: -29, tone: "blush" },
  { id: "b60", x: 1162, y: 404, scale: 1.18, rotate: 24, tone: "rose" },
  { id: "b61", x: 1134, y: 452, scale: 1.28, rotate: -17, tone: "pale" },
  { id: "b62", x: 1104, y: 498, scale: 1.1, rotate: 35, tone: "blush" },
  { id: "b63", x: 1074, y: 540, scale: 0.94, rotate: -12, tone: "pale" },
];

// === Rameau vers la bordure droite (rattaché à la branche secondaire en (1252, 198)) ===
const OUTER_RIGHT_SUBTWIG_BLOSSOMS: BlossomSpec[] = [
  { id: "b64", x: 1296, y: 236, scale: 1.14, rotate: 21, tone: "blush" },
  { id: "b65", x: 1338, y: 274, scale: 1.26, rotate: -19, tone: "pale" },
  { id: "b66", x: 1376, y: 314, scale: 1.08, rotate: 28, tone: "rose" },
  { id: "b67", x: 1408, y: 352, scale: 0.94, rotate: -15, tone: "blush" },
];

// === Boutons de cerisier (Tsubomi) aux extrémités des rameaux ===
const BUDS: Record<string, BudSpec> = {
  mainTip: { id: "bud1", x: 144, y: 152, rotate: -102, scale: 1.05 },
  leftTwig: { id: "bud2", x: 242, y: 214, rotate: -116, scale: 0.98 },
  crownTip: { id: "bud3", x: 566, y: 72, rotate: -72, scale: 0.96 },
  centerTwig: { id: "bud4", x: 674, y: 204, rotate: -124, scale: 0.95 },
  innerSubtwig: { id: "bud5", x: 862, y: 276, rotate: -114, scale: 0.96 },
  rightShidare: { id: "bud6", x: 834, y: 498, rotate: -136, scale: 1.02 },
  lowerRight: { id: "bud7", x: 1056, y: 566, rotate: -134, scale: 1.0 },
  outerSubtwig: { id: "bud8", x: 1424, y: 374, rotate: 132, scale: 0.96 },
};

// 32 pétales qui tombent sur toute la largeur du hero sous les branches
const FALLING_PETALS: FallingPetalSpec[] = [
  { id: "p1", startX: 190, startY: 155, size: 13, duration: 14.5, delay: -1.8, driftX: -75, fallY: 460, spin: 230, opacity: 0.78, tone: "blush" },
  { id: "p2", startX: 255, startY: 145, size: 11, duration: 16.2, delay: -7.4, driftX: -95, fallY: 480, spin: -280, opacity: 0.65, tone: "pale" },
  { id: "p3", startX: 315, startY: 195, size: 14, duration: 13.8, delay: -4.1, driftX: -85, fallY: 430, spin: 210, opacity: 0.82, tone: "rose" },
  { id: "p4", startX: 380, startY: 125, size: 12, duration: 15.6, delay: -10.5, driftX: -110, fallY: 500, spin: -245, opacity: 0.72, tone: "blush" },
  { id: "p5", startX: 440, startY: 145, size: 10, duration: 17.0, delay: -2.9, driftX: -90, fallY: 470, spin: 265, opacity: 0.62, tone: "pale" },
  { id: "p6", startX: 495, startY: 115, size: 13, duration: 14.2, delay: -12.1, driftX: -120, fallY: 510, spin: -195, opacity: 0.76, tone: "rose" },
  { id: "p7", startX: 555, startY: 105, size: 11, duration: 15.9, delay: -6.2, driftX: -100, fallY: 520, spin: 240, opacity: 0.68, tone: "blush" },
  { id: "p8", startX: 615, startY: 98, size: 14, duration: 13.4, delay: -8.7, driftX: -130, fallY: 530, spin: -270, opacity: 0.84, tone: "pale" },
  { id: "p9", startX: 675, startY: 102, size: 12, duration: 16.4, delay: -3.5, driftX: -115, fallY: 525, spin: 215, opacity: 0.74, tone: "blush" },
  { id: "p10", startX: 725, startY: 185, size: 13, duration: 12.9, delay: -11.0, driftX: -95, fallY: 450, spin: -235, opacity: 0.86, tone: "rose" },
  { id: "p11", startX: 780, startY: 105, size: 11, duration: 15.1, delay: -5.4, driftX: -140, fallY: 535, spin: 290, opacity: 0.7, tone: "pale" },
  { id: "p12", startX: 835, startY: 110, size: 14, duration: 13.7, delay: -1.2, driftX: -125, fallY: 530, spin: -210, opacity: 0.85, tone: "blush" },
  { id: "p13", startX: 885, startY: 265, size: 12, duration: 12.4, delay: -9.3, driftX: -105, fallY: 390, spin: 255, opacity: 0.8, tone: "rose" },
  { id: "p14", startX: 930, startY: 105, size: 11, duration: 16.8, delay: -13.6, driftX: -150, fallY: 540, spin: -260, opacity: 0.68, tone: "pale" },
  { id: "p15", startX: 970, startY: 235, size: 15, duration: 12.2, delay: -4.6, driftX: -115, fallY: 420, spin: 225, opacity: 0.9, tone: "blush" },
  { id: "p16", startX: 1005, startY: 325, size: 13, duration: 11.6, delay: -7.9, driftX: -95, fallY: 340, spin: -245, opacity: 0.86, tone: "pale" },
  { id: "p17", startX: 1040, startY: 165, size: 12, duration: 14.8, delay: -2.3, driftX: -135, fallY: 490, spin: 275, opacity: 0.78, tone: "rose" },
  { id: "p18", startX: 1075, startY: 210, size: 14, duration: 13.1, delay: -10.8, driftX: -120, fallY: 455, spin: -200, opacity: 0.88, tone: "blush" },
  { id: "p19", startX: 1110, startY: 120, size: 11, duration: 16.0, delay: -6.7, driftX: -155, fallY: 540, spin: 240, opacity: 0.72, tone: "pale" },
  { id: "p20", startX: 1140, startY: 395, size: 13, duration: 11.2, delay: -3.1, driftX: -90, fallY: 280, spin: -230, opacity: 0.84, tone: "rose" },
  { id: "p21", startX: 1175, startY: 155, size: 15, duration: 13.5, delay: -12.4, driftX: -140, fallY: 505, spin: 215, opacity: 0.9, tone: "blush" },
  { id: "p22", startX: 1205, startY: 315, size: 12, duration: 12.0, delay: -5.8, driftX: -110, fallY: 360, spin: -270, opacity: 0.82, tone: "pale" },
  { id: "p23", startX: 1235, startY: 210, size: 14, duration: 13.9, delay: -8.2, driftX: -130, fallY: 460, spin: 250, opacity: 0.86, tone: "rose" },
  { id: "p24", startX: 1265, startY: 115, size: 11, duration: 15.7, delay: -1.5, driftX: -160, fallY: 550, spin: -220, opacity: 0.74, tone: "blush" },
  { id: "p25", startX: 1295, startY: 255, size: 13, duration: 12.6, delay: -11.6, driftX: -115, fallY: 415, spin: 285, opacity: 0.85, tone: "pale" },
  { id: "p26", startX: 1330, startY: 165, size: 14, duration: 14.3, delay: -4.9, driftX: -145, fallY: 500, spin: -240, opacity: 0.88, tone: "blush" },
  { id: "p27", startX: 1365, startY: 305, size: 12, duration: 11.8, delay: -9.7, driftX: -105, fallY: 365, spin: 205, opacity: 0.8, tone: "rose" },
  { id: "p28", startX: 1395, startY: 95, size: 13, duration: 15.4, delay: -7.1, driftX: -165, fallY: 565, spin: -265, opacity: 0.78, tone: "pale" },
  { id: "p29", startX: 230, startY: 165, size: 12, duration: 15.0, delay: -11.8, driftX: -80, fallY: 450, spin: 220, opacity: 0.72, tone: "pale" },
  { id: "p30", startX: 345, startY: 140, size: 13, duration: 14.1, delay: -5.6, driftX: -100, fallY: 485, spin: -250, opacity: 0.78, tone: "blush" },
  { id: "p31", startX: 465, startY: 125, size: 11, duration: 16.3, delay: -8.9, driftX: -95, fallY: 500, spin: 235, opacity: 0.68, tone: "rose" },
  { id: "p32", startX: 915, startY: 405, size: 12, duration: 11.4, delay: -2.6, driftX: -85, fallY: 275, spin: -210, opacity: 0.82, tone: "blush" },
];

const BLOSSOM_TONES: BlossomSpec["tone"][] = ["pale", "blush", "rose", "crimson"];

const BLOSSOM_PALETTE: Record<
  BlossomSpec["tone"],
  { outer: string; inner: string; core: string }
> = {
  pale: { outer: "#FDECEF", inner: "#FAD4DC", core: "#C53D43" },
  blush: { outer: "#FAD4DF", inner: "#F4A6B8", core: "#B83238" },
  rose: { outer: "#F6B4C4", inner: "#EA7E97", core: "#9E2F34" },
  crimson: { outer: "#F299AE", inner: "#D95B73", core: "#8A2227" },
};

const PETAL_PALETTE: Record<FallingPetalSpec["tone"], string> = {
  pale: "#FCE3E8",
  blush: "#F7B9C8",
  rose: "#EE8FA6",
};

const PETAL_ANGLES = [0, 72, 144, 216, 288];

function BlossomTemplate({ tone }: { tone: BlossomSpec["tone"] }) {
  const palette = BLOSSOM_PALETTE[tone];

  return (
    <g id={`sakura-flower-${tone}`}>
      {PETAL_ANGLES.map((angle) => (
        <g key={angle} transform={`rotate(${angle})`}>
          <path
            d="M 0 0 C -4.2 -4.5, -6.5 -11.5, -2.6 -15.6 L 0 -13.1 L 2.6 -15.6 C 6.5 -11.5, 4.2 -4.5, 0 0 Z"
            fill={palette.outer}
            stroke={palette.inner}
            strokeWidth="0.45"
          />
          <path
            d="M 0 -1.5 L 0 -9.5"
            stroke={palette.inner}
            strokeWidth="0.5"
            strokeLinecap="round"
            opacity="0.7"
          />
        </g>
      ))}
      <circle cx="0" cy="0" r="2.5" fill={palette.core} opacity="0.88" />
      {PETAL_ANGLES.map((angle) => (
        <g key={`stamen-${angle}`} transform={`rotate(${angle + 36})`}>
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="-5.4"
            stroke={palette.core}
            strokeWidth="0.45"
            opacity="0.75"
          />
          <circle cx="0" cy="-5.8" r="0.65" fill="#C9A959" />
        </g>
      ))}
    </g>
  );
}

function SakuraBlossom({ spec }: { spec: BlossomSpec }) {
  return (
    <use
      href={`#sakura-flower-${spec.tone}`}
      transform={`translate(${spec.x}, ${spec.y}) rotate(${spec.rotate}) scale(${spec.scale})`}
    />
  );
}

function SakuraBud({
  spec,
  isNightMode = false,
}: {
  spec: BudSpec;
  isNightMode?: boolean;
}) {
  return (
    <g
      transform={`translate(${spec.x}, ${spec.y}) rotate(${spec.rotate}) scale(${spec.scale})`}
    >
      <path
        d="M -2.2 0 L 0 -3.5 L 2.2 0 Z"
        fill={isNightMode ? "#94A3B8" : "#57534E"}
      />
      <path
        d="M -2.4 -2.2 C -3.4 -6.5, -1.6 -10.5, 0 -12 C 1.6 -10.5, 3.4 -6.5, 2.4 -2.2 Z"
        fill="#E87A90"
        stroke="#C53D43"
        strokeWidth="0.45"
      />
    </g>
  );
}

function NotchedPetalPath({ fill }: { fill: string }) {
  return (
    <path
      d="M 0 -7 C 3.4 -5.5, 4.8 -1.2, 2.4 4.2 L 0 2.5 L -2.4 4.2 C -4.8 -1.2, -3.4 -5.5, 0 -7 Z"
      fill={fill}
    />
  );
}

export function CalligraphicSakura({
  isNightMode = false,
}: CalligraphicSakuraProps) {
  const branchStrokeProps = isNightMode
    ? {
        stroke: "#CBD5E1",
        strokeWidth: 0.75,
        strokeOpacity: 0.42,
      }
    : {};

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none w-full h-full overflow-hidden"
    >
      <svg
        viewBox="0 0 1440 720"
        className="w-[145%] -ml-[45%] sm:w-[120%] sm:-ml-[20%] lg:w-full lg:ml-0 h-full overflow-visible"
        preserveAspectRatio="xMaxYMin slice"
      >
        <defs>
          {/* Dégradé du bois : encre Sumi-e le jour, bois cendré au clair de lune la nuit */}
          <linearGradient id="sumi-branch-grad" x1="100%" y1="0%" x2="8%" y2="75%">
            {isNightMode ? (
              <>
                <stop offset="0%" stopColor="#433E49" />
                <stop offset="45%" stopColor="#5B5463" />
                <stop offset="82%" stopColor="#756D7E" />
                <stop offset="100%" stopColor="#8E8696" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#1C1917" />
                <stop offset="45%" stopColor="#2B211E" />
                <stop offset="82%" stopColor="#443530" />
                <stop offset="100%" stopColor="#574640" />
              </>
            )}
          </linearGradient>

          {/* Halo diffus derrière la canopée */}
          <radialGradient id="sakura-wash-halo" cx="76%" cy="28%" r="46%">
            {isNightMode ? (
              <>
                <stop offset="0%" stopColor="#94A3B8" stopOpacity="0.16" />
                <stop offset="55%" stopColor="#F9C6D0" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#171C26" stopOpacity="0" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#F9C6D0" stopOpacity="0.22" />
                <stop offset="55%" stopColor="#FDE8EC" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#FBF7F0" stopOpacity="0" />
              </>
            )}
          </radialGradient>

          {/* 4 gabarits de fleurs réutilisés par <use> pour éviter la surcharge DOM */}
          {BLOSSOM_TONES.map((tone) => (
            <BlossomTemplate key={tone} tone={tone} />
          ))}
        </defs>

        {/* Lavis doux */}
        <ellipse cx="1080" cy="210" rx="540" ry="260" fill="url(#sakura-wash-halo)" />

        {/* Calligraphie verticale discrète (Tategaki) sur la marge droite */}
        <g transform="translate(1396, 405)" opacity={isNightMode ? 0.68 : 0.58}>
          <text
            x="0"
            y="0"
            fill={isNightMode ? "#94A3B8" : "#78716C"}
            fontSize="13"
            fontFamily="serif"
            letterSpacing="0.35em"
            style={{ writingMode: "vertical-rl" }}
          >
            静寂と旅程の記録
          </text>
          <line
            x1="-4"
            y1="156"
            x2="-4"
            y2="204"
            stroke={isNightMode ? "#64748B" : "#78716C"}
            strokeWidth="1"
            opacity="0.55"
          />
        </g>

        {/* ============================================================
            CHARPENTE PRINCIPALE DU SAKURA (balancement doux dans le vent)
        ============================================================ */}
        <g
          className="sakura-wind-main"
          style={{ transformOrigin: "1440px 30px" }}
        >
          {/* Sous-branche A : Arc supérieur (couronne haute), pivot en (1062, 91) */}
          <g
            className="sakura-wind-tip"
            style={{ transformOrigin: "1062px 91px" }}
          >
            <path
              d="M 1072 90 C 974 58, 860 44, 735 48 C 668 50, 612 58, 568 71 C 565 72, 566 74, 569 73 C 614 63, 670 57, 737 56 C 858 54, 968 68, 1062 96 Z"
              fill="url(#sumi-branch-grad)"
              {...branchStrokeProps}
            />
            <SakuraBud spec={BUDS.crownTip} isNightMode={isNightMode} />
            {CROWN_BLOSSOMS.map((blossom) => (
              <SakuraBlossom key={blossom.id} spec={blossom} />
            ))}
          </g>

          {/* Sous-branche B : Rameau retombant au-dessus du H1, pivot en (510, 103) */}
          <g
            className="sakura-wind-tip sakura-wind-tip--delay-1"
            style={{ transformOrigin: "510px 103px" }}
          >
            <path
              d="M 522 102 C 464 128, 396 159, 322 186 C 292 197, 265 206, 243 213 C 240 214, 241 216, 244 215 C 268 209, 296 201, 327 191 C 402 166, 470 135, 526 106 Z"
              fill="url(#sumi-branch-grad)"
              {...branchStrokeProps}
            />
            <SakuraBud spec={BUDS.leftTwig} isNightMode={isNightMode} />
            {LEFT_TWIG_BLOSSOMS.map((blossom) => (
              <SakuraBlossom key={blossom.id} spec={blossom} />
            ))}
          </g>

          {/* Sous-branche C : Rameau central plongeant, pivot en (856, 98) */}
          <g
            className="sakura-wind-tip sakura-wind-tip--delay-2"
            style={{ transformOrigin: "856px 98px" }}
          >
            <path
              d="M 866 96 C 818 128, 764 160, 706 188 C 693 195, 682 200, 674 204 C 672 205, 673 207, 675 206 C 685 202, 697 197, 710 191 C 768 164, 824 133, 870 101 Z"
              fill="url(#sumi-branch-grad)"
              {...branchStrokeProps}
            />
            <SakuraBud spec={BUDS.centerTwig} isNightMode={isNightMode} />
            {CENTER_TWIG_BLOSSOMS.map((blossom) => (
              <SakuraBlossom key={blossom.id} spec={blossom} />
            ))}
          </g>

          {/* Sous-branche D : Grande branche tombante droite (Shidare), pivot en (1160, 82) */}
          <g
            className="sakura-wind-tip sakura-wind-tip--delay-1"
            style={{ transformOrigin: "1160px 82px" }}
          >
            {/* Sous-rameau D1 imbriqué dans D : rattaché à D en (1068, 194) */}
            <g
              className="sakura-wind-tip sakura-wind-tip--delay-2"
              style={{ transformOrigin: "1068px 194px" }}
            >
              <path
                d="M 1076 190 C 1022 211, 962 235, 902 258 C 886 264, 872 270, 862 275 C 860 276, 861 278, 863 277 C 875 273, 890 268, 906 262 C 966 241, 1026 218, 1080 197 Z"
                fill="url(#sumi-branch-grad)"
                {...branchStrokeProps}
              />
              <SakuraBud spec={BUDS.innerSubtwig} isNightMode={isNightMode} />
              {INNER_RIGHT_SUBTWIG_BLOSSOMS.map((blossom) => (
                <SakuraBlossom key={blossom.id} spec={blossom} />
              ))}
            </g>

            {/* Bois de la branche tombante D */}
            <path
              d="M 1166 78 C 1116 140, 1058 212, 998 288 C 942 362, 886 434, 835 496 C 833 498, 836 500, 838 498 C 892 438, 950 368, 1008 296 C 1070 218, 1126 146, 1172 86 Z"
              fill="url(#sumi-branch-grad)"
              {...branchStrokeProps}
            />
            <SakuraBud spec={BUDS.rightShidare} isNightMode={isNightMode} />
            {RIGHT_SHIDARE_BLOSSOMS.map((blossom) => (
              <SakuraBlossom key={blossom.id} spec={blossom} />
            ))}
          </g>

          {/* Sous-branche E : Branche secondaire droite inférieure, pivot en (1285, 65) */}
          <g
            className="sakura-wind-tip"
            style={{ transformOrigin: "1285px 65px" }}
          >
            {/* Sous-rameau E1 imbriqué dans E : rattaché à E en (1252, 198) */}
            <g
              className="sakura-wind-tip sakura-wind-tip--delay-1"
              style={{ transformOrigin: "1252px 198px" }}
            >
              <path
                d="M 1248 194 C 1298 232, 1345 278, 1388 332 C 1403 350, 1415 364, 1423 373 C 1425 375, 1427 373, 1425 371 C 1417 361, 1406 346, 1392 328 C 1351 272, 1304 224, 1254 188 Z"
                fill="url(#sumi-branch-grad)"
                {...branchStrokeProps}
              />
              <SakuraBud spec={BUDS.outerSubtwig} isNightMode={isNightMode} />
              {OUTER_RIGHT_SUBTWIG_BLOSSOMS.map((blossom) => (
                <SakuraBlossom key={blossom.id} spec={blossom} />
              ))}
            </g>

            {/* Bois de la branche secondaire E */}
            <path
              d="M 1282 60 C 1272 152, 1247 252, 1204 348 C 1166 432, 1114 504, 1057 564 C 1055 566, 1058 568, 1060 566 C 1120 508, 1174 438, 1214 354 C 1259 258, 1286 158, 1294 66 Z"
              fill="url(#sumi-branch-grad)"
              {...branchStrokeProps}
            />
            <SakuraBud spec={BUDS.lowerRight} isNightMode={isNightMode} />
            {LOWER_RIGHT_BLOSSOMS.map((blossom) => (
              <SakuraBlossom key={blossom.id} spec={blossom} />
            ))}
          </g>

          {/* BRANCHE MAÎTRESSE */}
          <path
            d="M 1455 16 C 1340 42, 1210 68, 1065 82 C 910 96, 745 86, 580 94 C 430 101, 285 122, 146 150 C 143 151, 144 154, 147 153 C 288 128, 434 111, 584 106 C 748 100, 914 112, 1070 100 C 1216 88, 1344 64, 1460 40 Z"
            fill="url(#sumi-branch-grad)"
            {...branchStrokeProps}
          />

          <SakuraBud spec={BUDS.mainTip} isNightMode={isNightMode} />

          {MAIN_BLOSSOMS.map((blossom) => (
            <SakuraBlossom key={blossom.id} spec={blossom} />
          ))}
        </g>

        {/* ============================================================
            PÉTALES TOMBANT PARTOUT SOUS LES BRANCHES
        ============================================================ */}
        <g>
          {FALLING_PETALS.map((petal) => (
            <g
              key={petal.id}
              transform={`translate(${petal.startX}, ${petal.startY})`}
            >
              <g
                className="sakura-falling-petal"
                style={
                  {
                    "--drift-x": `${petal.driftX}px`,
                    "--fall-y": `${petal.fallY}px`,
                    "--spin": `${petal.spin}deg`,
                    "--petal-opacity": petal.opacity,
                    animationDuration: `${petal.duration}s`,
                    animationDelay: `${petal.delay}s`,
                  } as React.CSSProperties
                }
              >
                <g transform={`scale(${petal.size / 11})`}>
                  <NotchedPetalPath fill={PETAL_PALETTE[petal.tone]} />
                </g>
              </g>
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
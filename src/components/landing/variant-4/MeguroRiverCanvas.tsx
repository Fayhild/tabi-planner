"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";

export interface MeguroRiverCanvasProps {
  isNightMode?: boolean;
  isSfxEnabled?: boolean;
  onToggleSfx?: () => void;
  showSfxButton?: boolean;
  sfxSrc?: string;
  nightSfxSrc?: string;
  sfxVolume?: number;
}

interface BlossomSprayMeta {
  basePos: THREE.Vector3;
  baseRot: THREE.Euler;
  baseScale: THREE.Vector3;
  phase: number;
  swayAmp: number;
}

interface FallingPetalEntity {
  mesh: THREE.Mesh<THREE.ShapeGeometry, THREE.MeshBasicMaterial>;
  speedX: number;
  speedY: number;
  speedZ: number;
  rotSpeed: THREE.Vector3;
  swayOffset: number;
}

interface FloatingPetalMeta {
  baseX: number;
  z: number;
  rotY: number;
  scale: number;
  speedZ: number;
  phase: number;
}

interface BoatmanRig {
  torsoGroup: THREE.Group;
  paddlePivot: THREE.Group;
  leftHandGrip: THREE.Vector3;
  rightHandBase: THREE.Vector3;
  rightForearmMesh: THREE.Mesh;
  rightHandMesh: THREE.Mesh;
  rightElbowPos: THREE.Vector3;
}

interface RiverBoatEntity {
  root: THREE.Group;
  wakeMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  flameCore: THREE.Mesh<THREE.ConeGeometry, THREE.MeshBasicMaterial>;
  flameOuter: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  kagariHalo: THREE.Sprite;
  kagariLight: THREE.PointLight;
  cabinLanternMats: THREE.MeshBasicMaterial[];
  boatman?: BoatmanRig;
  zPos: number;
  baseX: number;
  speed: number;
  direction: 1 | -1;
  phase: number;
}

interface BonboriLanternEntity {
  paperMat: THREE.MeshBasicMaterial;
  haloMat: THREE.SpriteMaterial;
  phase: number;
}

interface ToroNagashiEntity {
  root: THREE.Group;
  paperMat: THREE.MeshBasicMaterial;
  haloMat: THREE.SpriteMaterial;
  zPos: number;
  baseX: number;
  speed: number;
  phase: number;
}

interface SakuraAudioEngine {
  ctx: AudioContext;
  masterGain: GainNode;
  dayBirdGain: GainNode;
  nightCricketGain: GainNode;
  stop: () => void;
}

const LANTERN_KANJI_LIST: [string, string, string][] = [
  ["目", "黒", "川"],
  ["中", "目", "黒"],
  ["夜", "桜", "祭"],
  ["春", "風", "灯"],
  ["花", "見", "舟"],
  ["旅", "記", "録"],
];

const UP_AXIS = new THREE.Vector3(0, 1, 0);
const DOWN_AXIS = new THREE.Vector3(0, -1, 0);

function createSeededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function alignSegmentBetweenPoints(
  mesh: THREE.Object3D,
  start: THREE.Vector3,
  end: THREE.Vector3
) {
  const dir = new THREE.Vector3().subVectors(end, start);
  const len = dir.length();
  mesh.position.copy(start).addScaledVector(dir, 0.5);
  if (len > 1e-5) {
    mesh.quaternion.setFromUnitVectors(UP_AXIS, dir.normalize());
  }
}

function buildTaperedBranchGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  radiusStart: number,
  radiusEnd: number,
  radialSegments = 7
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const vertex = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const point = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const radius = THREE.MathUtils.lerp(
      radiusStart,
      radiusEnd,
      Math.pow(t, 0.8)
    );

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      normal.x = cos * N.x + sin * B.x;
      normal.y = cos * N.y + sin * B.y;
      normal.z = cos * N.z + sin * B.z;
      normal.normalize();

      const barkRipple = 1 + 0.05 * Math.sin(v * 3 + t * 11);
      vertex.x = point.x + radius * barkRipple * normal.x;
      vertex.y = point.y + radius * barkRipple * normal.y;
      vertex.z = point.z + radius * barkRipple * normal.z;

      positions.push(vertex.x, vertex.y, vertex.z);
      normals.push(normal.x, normal.y, normal.z);
      uvs.push(j / radialSegments, t);
    }
  }

  for (let j = 1; j <= tubularSegments; j++) {
    for (let i = 1; i <= radialSegments; i++) {
      const a = (radialSegments + 1) * (j - 1) + (i - 1);
      const b = (radialSegments + 1) * j + (i - 1);
      const c = (radialSegments + 1) * j + i;
      const d = (radialSegments + 1) * (j - 1) + i;

      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3)
  );
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  return geometry;
}

function mergeIndexedGeometries(
  geometries: THREE.BufferGeometry[]
): THREE.BufferGeometry {
  let totalVertices = 0;
  let totalIndices = 0;

  for (const geo of geometries) {
    const pos = geo.getAttribute("position");
    const idx = geo.getIndex();
    totalVertices += pos.count;
    totalIndices += idx ? idx.count : pos.count;
  }

  const mergedPositions = new Float32Array(totalVertices * 3);
  const mergedNormals = new Float32Array(totalVertices * 3);
  const mergedUvs = new Float32Array(totalVertices * 2);
  const mergedIndices = new Uint32Array(totalIndices);

  let vertexOffset = 0;
  let indexOffset = 0;

  for (const geo of geometries) {
    const pos = geo.getAttribute("position") as THREE.BufferAttribute;
    const norm = geo.getAttribute("normal") as THREE.BufferAttribute;
    const uv = geo.getAttribute("uv") as THREE.BufferAttribute;
    const idx = geo.getIndex();

    mergedPositions.set(pos.array as Float32Array, vertexOffset * 3);
    if (norm) {
      mergedNormals.set(norm.array as Float32Array, vertexOffset * 3);
    }
    if (uv) {
      mergedUvs.set(uv.array as Float32Array, vertexOffset * 2);
    }

    if (idx) {
      const idxArr = idx.array;
      for (let i = 0; i < idxArr.length; i++) {
        mergedIndices[indexOffset + i] = idxArr[i] + vertexOffset;
      }
      indexOffset += idxArr.length;
    } else {
      for (let i = 0; i < pos.count; i++) {
        mergedIndices[indexOffset + i] = i + vertexOffset;
      }
      indexOffset += pos.count;
    }

    vertexOffset += pos.count;
    geo.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute(
    "position",
    new THREE.BufferAttribute(mergedPositions, 3)
  );
  merged.setAttribute("normal", new THREE.BufferAttribute(mergedNormals, 3));
  merged.setAttribute("uv", new THREE.BufferAttribute(mergedUvs, 2));
  merged.setIndex(new THREE.BufferAttribute(mergedIndices, 1));
  return merged;
}

export interface MeguroRiverCanvasProps {
  isNightMode?: boolean;
  isSfxEnabled?: boolean;
  onToggleSfx?: () => void;
  showSfxButton?: boolean;
  sfxSrc?: string;
  nightSfxSrc?: string;
  sfxVolume?: number;
}

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function MeguroRiverCanvas({
  isNightMode = false,
  isSfxEnabled,
  onToggleSfx,
  showSfxButton = true,
  sfxSrc = `${basePath}/sounds/meguro-river-sfx.mp3`,
  nightSfxSrc = `${basePath}/sounds/meguro-river-night-sfx.mp3`,
  sfxVolume = 0.35,
}: MeguroRiverCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isNightRef = useRef<boolean>(isNightMode);
  const [internalSfxEnabled, setInternalSfxEnabled] = useState<boolean>(false);

  const dayAudioRef = useRef<HTMLAudioElement | null>(null);
  const nightAudioRef = useRef<HTMLAudioElement | null>(null);
  const fadeRafRef = useRef<number | null>(null);
  const prevNightModeRef = useRef<boolean>(isNightMode);
  const prevActiveSfxRef = useRef<boolean>(false);

  const activeSfx =
    typeof isSfxEnabled === "boolean" ? isSfxEnabled : internalSfxEnabled;

  useEffect(() => {
    isNightRef.current = isNightMode;
  }, [isNightMode]);

  // Initialisation des deux pistes en boucle (Jour & Nuit)
  useEffect(() => {
    const dayAudio = new Audio(sfxSrc);
    dayAudio.loop = true;
    dayAudio.preload = "none";
    dayAudio.volume = 0;
    dayAudioRef.current = dayAudio;

    const nightAudio = new Audio(nightSfxSrc);
    nightAudio.loop = true;
    nightAudio.preload = "none";
    nightAudio.volume = 0;
    nightAudioRef.current = nightAudio;

    return () => {
      if (fadeRafRef.current !== null) {
        window.cancelAnimationFrame(fadeRafRef.current);
        fadeRafRef.current = null;
      }
      dayAudio.pause();
      dayAudio.src = "";
      dayAudioRef.current = null;

      nightAudio.pause();
      nightAudio.src = "";
      nightAudioRef.current = null;
    };
  }, [sfxSrc, nightSfxSrc]);

  // Fondu enchaîné (crossfade) Jour / Nuit et fondu d'activation / volume
  useEffect(() => {
    const dayAudio = dayAudioRef.current;
    const nightAudio = nightAudioRef.current;
    if (!dayAudio || !nightAudio) return;

    if (fadeRafRef.current !== null) {
      window.cancelAnimationFrame(fadeRafRef.current);
      fadeRafRef.current = null;
    }

    const clampedVolume = Math.min(1, Math.max(0, sfxVolume));
    const dayTarget = activeSfx && !isNightMode ? clampedVolume : 0;
    const nightTarget = activeSfx && isNightMode ? clampedVolume : 0;

    const nightModeChanged = prevNightModeRef.current !== isNightMode;
    const activeSfxChanged = prevActiveSfxRef.current !== activeSfx;
    prevNightModeRef.current = isNightMode;
    prevActiveSfxRef.current = activeSfx;

    // 1.6s pour le passage Jour <-> Nuit, 0.7s pour on/off, 0.15s pour le curseur de volume
    const fadeDurationSec =
      nightModeChanged && activeSfx
        ? 1.6
        : activeSfxChanged
          ? 0.7
          : 0.15;

    if (dayTarget > 0 && dayAudio.paused) {
      dayAudio.play().catch(() => {});
    }
    if (nightTarget > 0 && nightAudio.paused) {
      nightAudio.play().catch(() => {});
    }

    const maxStepPerSec = Math.max(clampedVolume, 0.35) / fadeDurationSec;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      const maxDelta = maxStepPerSec * dt;

      const updateTrack = (audio: HTMLAudioElement, target: number): boolean => {
        const diff = target - audio.volume;
        if (Math.abs(diff) <= maxDelta) {
          audio.volume = target;
          if (target === 0 && !audio.paused) {
            audio.pause();
          }
          return true;
        }
        audio.volume = Math.min(
          1,
          Math.max(0, audio.volume + Math.sign(diff) * maxDelta)
        );
        return false;
      };

      const dayDone = updateTrack(dayAudio, dayTarget);
      const nightDone = updateTrack(nightAudio, nightTarget);

      if (!dayDone || !nightDone) {
        fadeRafRef.current = window.requestAnimationFrame(step);
      } else {
        fadeRafRef.current = null;
      }
    };

    fadeRafRef.current = window.requestAnimationFrame(step);
  }, [activeSfx, isNightMode, sfxVolume]);

  const handleSfxButtonClick = useCallback(() => {
    if (onToggleSfx) {
      onToggleSfx();
    } else {
      setInternalSfxEnabled((prev) => !prev);
    }
  }, [onToggleSfx]);

  // <-- Conserve le useEffect Three.js à partir d'ici

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let prefersReducedMotion = motionQuery.matches;
    const handleMotionChange = (event: MediaQueryListEvent) => {
      prefersReducedMotion = event.matches;
    };
    motionQuery.addEventListener("change", handleMotionChange);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      motionQuery.removeEventListener("change", handleMotionChange);
      return;
    }

    const getSize = () => ({
      width: container.clientWidth || window.innerWidth,
      height: container.clientHeight || window.innerHeight,
    });

    const { width: initW, height: initH } = getSize();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.03;
    container.appendChild(renderer.domElement);

    // ------------------------------------------------------------------
    // 1. Scène, Caméra à hauteur de pont & Brume atmosphérique
    // ------------------------------------------------------------------
    const dayFogColor = new THREE.Color(0xf4ede3);
    const nightFogColor = new THREE.Color(0x111d33);

    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2(dayFogColor.getHex(), 0.0165);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(44, initW / initH, 0.1, 140);
    const baseCameraPos = new THREE.Vector3(1.65, 3.25, 10.4);
    const baseLookAt = new THREE.Vector3(-0.2, 1.05, -14.5);
    camera.position.copy(baseCameraPos);
    camera.lookAt(baseLookAt);

    const hemiSkyDay = new THREE.Color(0xfffdf9);
    const hemiSkyNight = new THREE.Color(0x4b6ca3);
    const hemiGroundDay = new THREE.Color(0xd6cfc4);
    const hemiGroundNight = new THREE.Color(0x152238);

    const hemiLight = new THREE.HemisphereLight(
      hemiSkyDay.getHex(),
      hemiGroundDay.getHex(),
      1.3
    );
    scene.add(hemiLight);

    const sunColorDay = new THREE.Color(0xfff5e6);
    const sunColorNight = new THREE.Color(0x96b8eb);
    const sunLight = new THREE.DirectionalLight(sunColorDay.getHex(), 1.2);
    sunLight.position.set(10, 19, 8);
    scene.add(sunLight);

    const rimColorDay = new THREE.Color(0xe1ecf5);
    const rimColorNight = new THREE.Color(0x4d73b0);
    const rimLight = new THREE.DirectionalLight(rimColorDay.getHex(), 0.5);
    rimLight.position.set(-12, 10, -14);
    scene.add(rimLight);

    // ------------------------------------------------------------------
    // 2. Textures procédurales (Ciel, Sakura, Sugegasa, Happi, Bois, Eau, Bâtiments)
    // ------------------------------------------------------------------
    const buildGradientTexture = (stops: [number, string][]) => {
      const canvas = document.createElement("canvas");
      canvas.width = 32;
      canvas.height = 256;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        const grad = ctx.createLinearGradient(0, 0, 0, 256);
        for (const [offset, color] of stops) {
          grad.addColorStop(offset, color);
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 32, 256);
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const daySkyTexture = buildGradientTexture([
      [0.0, "#C7DBE9"],
      [0.45, "#E3EDF4"],
      [0.82, "#F5EFE6"],
      [1.0, "#FBF7F0"],
    ]);

    const nightSkyTexture = buildGradientTexture([
      [0.0, "#0C1526"],
      [0.48, "#132340"],
      [0.84, "#192B4D"],
      [1.0, "#1F355C"],
    ]);

    const buildSakuraSprayTexture = (seed: number) => {
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, 256, 256);

        ctx.strokeStyle = "#2E1E19";
        ctx.lineCap = "round";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(128, 244);
        ctx.quadraticCurveTo(118 + (seed - 1) * 18, 148, 128, 58);
        ctx.stroke();

        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(126, 170);
        ctx.lineTo(64, 104);
        ctx.moveTo(128, 144);
        ctx.lineTo(192, 88);
        ctx.moveTo(127, 102);
        ctx.lineTo(80, 48);
        ctx.stroke();

        const drawBlossom = (
          cx: number,
          cy: number,
          radius: number,
          rot: number,
          tintIdx: number
        ) => {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(rot);

          const petalColors = [
            ["#F8BFD0", "#E67F9B", "#FDE0E9"],
            ["#F3AEC3", "#DF6F8E", "#FAD0DD"],
            ["#F6B7C9", "#E37895", "#FCE4EC"],
          ];
          const [midCol, baseCol, tipCol] =
            petalColors[tintIdx % petalColors.length];

          for (let p = 0; p < 5; p++) {
            ctx.save();
            ctx.rotate((p * Math.PI * 2) / 5);

            const grad = ctx.createRadialGradient(0, 0, 1, 0, -radius, radius);
            grad.addColorStop(0, baseCol);
            grad.addColorStop(0.58, midCol);
            grad.addColorStop(1, tipCol);

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.bezierCurveTo(
              -radius * 0.48,
              -radius * 0.35,
              -radius * 0.44,
              -radius * 0.92,
              -radius * 0.1,
              -radius
            );
            ctx.lineTo(0, -radius * 0.84);
            ctx.lineTo(radius * 0.1, -radius);
            ctx.bezierCurveTo(
              radius * 0.44,
              -radius * 0.92,
              radius * 0.48,
              -radius * 0.35,
              0,
              0
            );
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          ctx.fillStyle = "#B33652";
          ctx.beginPath();
          ctx.arc(0, 0, radius * 0.15, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = "#C94B66";
          ctx.lineWidth = 0.9;
          for (let s = 0; s < 6; s++) {
            const sa = (s * Math.PI * 2) / 6 + 0.3;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(
              Math.cos(sa) * radius * 0.33,
              Math.sin(sa) * radius * 0.33
            );
            ctx.stroke();
          }

          ctx.restore();
        };

        const blossoms: [number, number, number, number][] = [
          [128, 50, 23, 0.2],
          [78, 54, 21, 0.9],
          [176, 58, 21, 1.5],
          [54, 108, 23, 2.1],
          [112, 94, 24, 0.5],
          [154, 104, 23, 1.8],
          [198, 102, 21, 2.7],
          [74, 156, 22, 1.1],
          [132, 146, 24, 2.4],
          [182, 152, 22, 0.7],
          [116, 196, 20, 1.6],
        ];

        blossoms.forEach(([bx, by, br, brot], idx) => {
          const jitterX = ((idx * 17 + seed * 13) % 9) - 4;
          const jitterY = ((idx * 23 + seed * 7) % 9) - 4;
          drawBlossom(
            bx + jitterX,
            by + jitterY,
            br,
            brot + seed * 0.6,
            idx + seed
          );
        });
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const sakuraSprayTextures = [
      buildSakuraSprayTexture(0),
      buildSakuraSprayTexture(1),
      buildSakuraSprayTexture(2),
    ];

    const sugegasaCanvas = document.createElement("canvas");
    sugegasaCanvas.width = 256;
    sugegasaCanvas.height = 128;
    const sgCtx = sugegasaCanvas.getContext("2d");
    if (sgCtx) {
      sgCtx.fillStyle = "#D7BA82";
      sgCtx.fillRect(0, 0, 256, 128);

      for (let x = 0; x < 256; x += 4) {
        sgCtx.fillStyle =
          (x / 4) % 2 === 0
            ? "rgba(176, 141, 82, 0.42)"
            : "rgba(244, 226, 184, 0.35)";
        sgCtx.fillRect(x, 0, 2, 128);
      }

      sgCtx.strokeStyle = "rgba(138, 106, 54, 0.55)";
      sgCtx.lineWidth = 1.5;
      for (let y = 14; y < 116; y += 16) {
        sgCtx.beginPath();
        sgCtx.moveTo(0, y);
        sgCtx.lineTo(256, y);
        sgCtx.stroke();
      }
      sgCtx.fillStyle = "#EFE3C6";
      sgCtx.fillRect(0, 116, 256, 12);
    }
    const sugegasaTexture = new THREE.CanvasTexture(sugegasaCanvas);
    sugegasaTexture.colorSpace = THREE.SRGBColorSpace;
    sugegasaTexture.wrapS = THREE.RepeatWrapping;
    sugegasaTexture.repeat.set(3, 1);

    const happiCanvas = document.createElement("canvas");
    happiCanvas.width = 128;
    happiCanvas.height = 128;
    const hpCtx = happiCanvas.getContext("2d");
    if (hpCtx) {
      hpCtx.fillStyle = "#4A696E";
      hpCtx.fillRect(0, 0, 128, 128);

      hpCtx.fillStyle = "#EAE4D7";
      hpCtx.beginPath();
      hpCtx.moveTo(0, 32);
      hpCtx.lineTo(42, 0);
      hpCtx.lineTo(64, 0);
      hpCtx.lineTo(0, 56);
      hpCtx.closePath();
      hpCtx.fill();

      hpCtx.beginPath();
      hpCtx.moveTo(128, 72);
      hpCtx.lineTo(74, 128);
      hpCtx.lineTo(98, 128);
      hpCtx.lineTo(128, 96);
      hpCtx.closePath();
      hpCtx.fill();

      hpCtx.fillStyle = "#2E464A";
      hpCtx.fillRect(52, 0, 24, 128);
      hpCtx.fillStyle = "#F5F0E6";
      hpCtx.fillRect(58, 28, 12, 10);
      hpCtx.fillRect(58, 46, 12, 10);
      hpCtx.fillRect(58, 64, 12, 10);
    }
    const happiTexture = new THREE.CanvasTexture(happiCanvas);
    happiTexture.colorSpace = THREE.SRGBColorSpace;

    const paddleWoodCanvas = document.createElement("canvas");
    paddleWoodCanvas.width = 64;
    paddleWoodCanvas.height = 256;
    const pwCtx = paddleWoodCanvas.getContext("2d");
    if (pwCtx) {
      pwCtx.fillStyle = "#C39B62";
      pwCtx.fillRect(0, 0, 64, 256);

      const grainColors = [
        "rgba(148, 104, 52, 0.35)",
        "rgba(222, 187, 132, 0.32)",
        "rgba(126, 86, 40, 0.28)",
      ];
      for (let i = 0; i < 28; i++) {
        pwCtx.strokeStyle = grainColors[i % grainColors.length];
        pwCtx.lineWidth = 1.2 + (i % 3) * 0.7;
        pwCtx.beginPath();
        const baseGx = (i * 2.4) % 64;
        pwCtx.moveTo(baseGx, 0);
        pwCtx.bezierCurveTo(
          baseGx + Math.sin(i) * 4,
          85,
          baseGx - Math.cos(i) * 4,
          170,
          baseGx + Math.sin(i * 0.5) * 3,
          256
        );
        pwCtx.stroke();
      }
    }
    const paddleWoodTexture = new THREE.CanvasTexture(paddleWoodCanvas);
    paddleWoodTexture.colorSpace = THREE.SRGBColorSpace;
    paddleWoodTexture.wrapS = THREE.RepeatWrapping;
    paddleWoodTexture.wrapT = THREE.RepeatWrapping;

    // Texture de sillage en V sans bords rectangulaires (alpha = 0 sur tout le contour)
    const wakeCanvas = document.createElement("canvas");
    wakeCanvas.width = 128;
    wakeCanvas.height = 256;
    const wkCtx = wakeCanvas.getContext("2d");
    if (wkCtx) {
      wkCtx.clearRect(0, 0, 128, 256);
      wkCtx.save();
      wkCtx.lineCap = "round";

      for (let layer = 0; layer < 4; layer++) {
        const spread = 16 + layer * 11;
        const alpha = 0.24 - layer * 0.045;
        const lineW = 10 - layer * 1.5;

        const grad = wkCtx.createLinearGradient(0, 8, 0, 235);
        grad.addColorStop(0.0, "rgba(255, 255, 255, 0)");
        grad.addColorStop(0.12, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
        grad.addColorStop(
          0.55,
          `rgba(240, 248, 255, ${(alpha * 0.55).toFixed(3)})`
        );
        grad.addColorStop(1.0, "rgba(255, 255, 255, 0)");

        wkCtx.strokeStyle = grad;
        wkCtx.lineWidth = lineW;

        wkCtx.beginPath();
        wkCtx.moveTo(64 - 6, 12);
        wkCtx.quadraticCurveTo(64 - spread * 0.65, 115, 64 - spread, 232);
        wkCtx.stroke();

        wkCtx.beginPath();
        wkCtx.moveTo(64 + 6, 12);
        wkCtx.quadraticCurveTo(64 + spread * 0.65, 115, 64 + spread, 232);
        wkCtx.stroke();
      }

      const centerGrad = wkCtx.createRadialGradient(64, 48, 2, 64, 72, 46);
      centerGrad.addColorStop(0, "rgba(255, 255, 255, 0.22)");
      centerGrad.addColorStop(0.55, "rgba(240, 248, 255, 0.08)");
      centerGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
      wkCtx.fillStyle = centerGrad;
      wkCtx.fillRect(14, 8, 100, 140);

      wkCtx.globalCompositeOperation = "destination-in";
      const maskGrad = wkCtx.createRadialGradient(64, 120, 12, 64, 128, 62);
      maskGrad.addColorStop(0, "rgba(0, 0, 0, 1)");
      maskGrad.addColorStop(0.68, "rgba(0, 0, 0, 0.75)");
      maskGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      wkCtx.fillStyle = maskGrad;
      wkCtx.fillRect(0, 0, 128, 256);
      wkCtx.restore();
    }
    const wakeTexture = new THREE.CanvasTexture(wakeCanvas);
    wakeTexture.colorSpace = THREE.SRGBColorSpace;

    const buildFacadeTexturePair = (variant: number) => {
      const rand = createSeededRandom(88421 + variant * 997);
      const dayCanvas = document.createElement("canvas");
      dayCanvas.width = 256;
      dayCanvas.height = 512;
      const dCtx = dayCanvas.getContext("2d");

      const nightCanvas = document.createElement("canvas");
      nightCanvas.width = 256;
      nightCanvas.height = 512;
      const nCtx = nightCanvas.getContext("2d");

      if (dCtx && nCtx) {
        const wallPalettes = ["#E3DDD3", "#D8D2C7", "#EAE4DA"];
        const trimPalettes = ["#C5BEB2", "#B8B1A5", "#CEC7BA"];
        dCtx.fillStyle = wallPalettes[variant % wallPalettes.length];
        dCtx.fillRect(0, 0, 256, 512);

        nCtx.fillStyle = "#000000";
        nCtx.fillRect(0, 0, 256, 512);

        dCtx.strokeStyle = "rgba(95, 88, 78, 0.14)";
        dCtx.lineWidth = 1;
        for (let y = 0; y < 512; y += 24) {
          dCtx.beginPath();
          dCtx.moveTo(0, y);
          dCtx.lineTo(256, y);
          dCtx.stroke();
        }
        for (let x = 0; x < 256; x += 32) {
          dCtx.beginPath();
          dCtx.moveTo(x, 0);
          dCtx.lineTo(x, 512);
          dCtx.stroke();
        }

        const floors = 4;
        const cols = 3;
        const floorH = 512 / floors;
        const colW = 256 / cols;

        for (let f = 0; f < floors; f++) {
          const fy = f * floorH;
          dCtx.fillStyle = trimPalettes[variant % trimPalettes.length];
          dCtx.fillRect(0, fy, 256, 8);

          if (f === floors - 1) {
            dCtx.fillStyle = "#4B382C";
            dCtx.fillRect(10, fy + 16, 236, floorH - 20);

            for (let c = 0; c < cols; c++) {
              const wx = c * colW + 16;
              const wy = fy + 24;
              const ww = colW - 28;
              const wh = floorH - 34;

              dCtx.fillStyle = "#6C7D87";
              dCtx.fillRect(wx, wy, ww, wh);
              dCtx.fillStyle = "rgba(247, 224, 182, 0.42)";
              dCtx.fillRect(wx + 3, wy + 3, ww - 6, wh - 6);

              dCtx.fillStyle = "#3A2A20";
              dCtx.fillRect(wx + ww * 0.5 - 1.5, wy, 3, wh);

              nCtx.fillStyle = c === 1 ? "#FFE0A3" : "#F5BE6C";
              nCtx.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
            }
          } else {
            for (let c = 0; c < cols; c++) {
              const wx = c * colW + 16;
              const wy = fy + 24;
              const ww = colW - 32;
              const wh = floorH - 42;

              dCtx.fillStyle = "#393D42";
              dCtx.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);

              const glassGrad = dCtx.createLinearGradient(
                wx,
                wy,
                wx + ww,
                wy + wh
              );
              glassGrad.addColorStop(0, "#5B7285");
              glassGrad.addColorStop(0.55, "#485C6E");
              glassGrad.addColorStop(1, "#6C8496");
              dCtx.fillStyle = glassGrad;
              dCtx.fillRect(wx, wy, ww, wh);

              if (rand() > 0.35) {
                dCtx.fillStyle = "rgba(242, 236, 226, 0.28)";
                dCtx.fillRect(wx + 2, wy + 2, ww * 0.45, wh - 4);
              }

              dCtx.fillStyle = "#2E3236";
              dCtx.fillRect(wx + ww * 0.5 - 1.5, wy, 3, wh);
              dCtx.fillRect(wx, wy + wh * 0.32, ww, 2);

              dCtx.fillStyle = "#8C857B";
              dCtx.fillRect(wx - 4, wy + wh + 2, ww + 8, 4);

              const litRoll = rand();
              if (litRoll > 0.38) {
                nCtx.fillStyle = litRoll > 0.65 ? "#FFD78C" : "#B88B4A";
                nCtx.fillRect(wx + 1, wy + 1, ww - 2, wh - 2);
                nCtx.fillStyle = "#1F1810";
                nCtx.fillRect(wx + ww * 0.5 - 1.5, wy, 3, wh);
              }
            }
          }
        }
      }

      const map = new THREE.CanvasTexture(dayCanvas);
      map.colorSpace = THREE.SRGBColorSpace;
      const emissiveMap = new THREE.CanvasTexture(nightCanvas);
      emissiveMap.colorSpace = THREE.SRGBColorSpace;

      return { map, emissiveMap };
    };

    const buildingTextureSets = [
      buildFacadeTexturePair(0),
      buildFacadeTexturePair(1),
      buildFacadeTexturePair(2),
    ];

    const haloCanvas = document.createElement("canvas");
    haloCanvas.width = 128;
    haloCanvas.height = 128;
    const haloCtx = haloCanvas.getContext("2d");
    if (haloCtx) {
      const rad = haloCtx.createRadialGradient(64, 64, 4, 64, 64, 60);
      rad.addColorStop(0.0, "rgba(255, 240, 192, 0.9)");
      rad.addColorStop(0.32, "rgba(255, 198, 108, 0.42)");
      rad.addColorStop(0.7, "rgba(235, 148, 62, 0.12)");
      rad.addColorStop(1.0, "rgba(217, 130, 43, 0)");
      haloCtx.fillStyle = rad;
      haloCtx.fillRect(0, 0, 128, 128);
    }
    const haloTexture = new THREE.CanvasTexture(haloCanvas);
    haloTexture.colorSpace = THREE.SRGBColorSpace;

    const buildKanjiLanternTexture = (kanjiChars: [string, string, string]) => {
      const canvas = document.createElement("canvas");
      canvas.width = 128;
      canvas.height = 192;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#FFF7EA";
        ctx.fillRect(0, 0, 128, 192);

        ctx.fillStyle = "#F2B8C6";
        ctx.fillRect(0, 0, 128, 22);
        ctx.fillRect(0, 170, 128, 22);

        ctx.fillStyle = "#C53D43";
        ctx.fillRect(0, 22, 128, 4);
        ctx.fillRect(0, 166, 128, 4);

        ctx.fillStyle = "#2A1E1B";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "bold 28px serif";
        ctx.fillText(kanjiChars[0], 64, 58);
        ctx.fillText(kanjiChars[1], 64, 96);
        ctx.fillText(kanjiChars[2], 64, 134);
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const lanternKanjiTextures = LANTERN_KANJI_LIST.map((chars) =>
      buildKanjiLanternTexture(chars)
    );

    const buildRichWaterTextures = () => {
      const size = 512;
      const colorCanvas = document.createElement("canvas");
      colorCanvas.width = size;
      colorCanvas.height = size;
      const cCtx = colorCanvas.getContext("2d");

      const normalCanvas = document.createElement("canvas");
      normalCanvas.width = size;
      normalCanvas.height = size;
      const nCtx = normalCanvas.getContext("2d");

      const heightGrid = new Float32Array(size * size);

      for (let y = 0; y < size; y++) {
        const v = (y / size) * Math.PI * 2;
        for (let x = 0; x < size; x++) {
          const u = (x / size) * Math.PI * 2;
          const h =
            Math.sin(u * 2 + v * 3) * 0.28 +
            Math.cos(u * 3 - v * 2) * 0.24 +
            Math.sin(u * 5 + v * 6 + Math.cos(u * 2) * 0.8) * 0.18 +
            Math.cos(u * 8 - v * 7) * 0.11 +
            Math.sin(u * 13 + v * 11) * 0.06;
          heightGrid[y * size + x] = h;
        }
      }

      if (cCtx && nCtx) {
        const colorImg = cCtx.createImageData(size, size);
        const normalImg = nCtx.createImageData(size, size);
        const cData = colorImg.data;
        const nData = normalImg.data;

        for (let y = 0; y < size; y++) {
          const yPrev = (y - 1 + size) % size;
          const yNext = (y + 1) % size;

          for (let x = 0; x < size; x++) {
            const xPrev = (x - 1 + size) % size;
            const xNext = (x + 1) % size;
            const idx = (y * size + x) * 4;

            const h = heightGrid[y * size + x];
            const hL = heightGrid[y * size + xPrev];
            const hR = heightGrid[y * size + xNext];
            const hU = heightGrid[yPrev * size + x];
            const hD = heightGrid[yNext * size + x];

            const nxCoord = x / size;
            const bankProximity = Math.pow(Math.abs(nxCoord - 0.5) * 2, 1.8);
            const centerSheen = 1 - bankProximity;
            const caustic = Math.pow(Math.max(0, h + 0.35), 2.1);

            const r = THREE.MathUtils.clamp(
              104 + centerSheen * 24 + caustic * 36 - bankProximity * 14,
              0,
              255
            );
            const g = THREE.MathUtils.clamp(
              148 + centerSheen * 26 + caustic * 38 - bankProximity * 12,
              0,
              255
            );
            const b = THREE.MathUtils.clamp(
              168 + centerSheen * 24 + caustic * 34 - bankProximity * 8,
              0,
              255
            );

            cData[idx] = r;
            cData[idx + 1] = g;
            cData[idx + 2] = b;
            cData[idx + 3] = 255;

            const dX = (hL - hR) * 2.4;
            const dY = (hU - hD) * 2.4;
            const dZ = 1.0;
            const invLen = 1 / Math.hypot(dX, dY, dZ);

            nData[idx] = Math.round((dX * invLen * 0.5 + 0.5) * 255);
            nData[idx + 1] = Math.round((dY * invLen * 0.5 + 0.5) * 255);
            nData[idx + 2] = Math.round((dZ * invLen * 0.5 + 0.5) * 255);
            nData[idx + 3] = 255;
          }
        }

        cCtx.putImageData(colorImg, 0, 0);
        nCtx.putImageData(normalImg, 0, 0);
      }

      const colorTex = new THREE.CanvasTexture(colorCanvas);
      colorTex.colorSpace = THREE.SRGBColorSpace;
      colorTex.wrapS = THREE.ClampToEdgeWrapping;
      colorTex.wrapT = THREE.RepeatWrapping;
      colorTex.repeat.set(1, 14);

      const normalTex = new THREE.CanvasTexture(normalCanvas);
      normalTex.wrapS = THREE.RepeatWrapping;
      normalTex.wrapT = THREE.RepeatWrapping;
      normalTex.repeat.set(2, 18);

      return { colorTex, normalTex };
    };

    const { colorTex: waterTexture, normalTex: waterNormalTexture } =
      buildRichWaterTextures();

    const nightShimmerCanvas = document.createElement("canvas");
    nightShimmerCanvas.width = 256;
    nightShimmerCanvas.height = 512;
    const nsCtx = nightShimmerCanvas.getContext("2d");
    if (nsCtx) {
      nsCtx.clearRect(0, 0, 256, 512);
      const rand = createSeededRandom(40219);
      for (let i = 0; i < 165; i++) {
        const sidePick = i % 3;
        let rx = 128;
        if (sidePick === 0) {
          rx = 22 + rand() * 54;
        } else if (sidePick === 1) {
          rx = 180 + rand() * 54;
        } else {
          rx = 88 + rand() * 80;
        }
        const ry = rand() * 512;
        const rw = 10 + rand() * 18;
        const alpha = 0.08 + rand() * 0.12;

        const grad = nsCtx.createRadialGradient(rx, ry, 1, rx, ry, rw);
        grad.addColorStop(0, `rgba(255, 198, 114, ${alpha.toFixed(3)})`);
        grad.addColorStop(1, "rgba(255, 178, 86, 0)");
        nsCtx.fillStyle = grad;
        nsCtx.beginPath();
        nsCtx.ellipse(rx, ry, rw, 2.6, 0, 0, Math.PI * 2);
        nsCtx.fill();
      }
    }
    const nightShimmerTexture = new THREE.CanvasTexture(nightShimmerCanvas);
    nightShimmerTexture.colorSpace = THREE.SRGBColorSpace;
    nightShimmerTexture.wrapS = THREE.RepeatWrapping;
    nightShimmerTexture.wrapT = THREE.RepeatWrapping;
    nightShimmerTexture.repeat.set(1, 6);

    const stoneCanvas = document.createElement("canvas");
    stoneCanvas.width = 256;
    stoneCanvas.height = 128;
    const sCtx = stoneCanvas.getContext("2d");
    if (sCtx) {
      sCtx.fillStyle = "#6F7880";
      sCtx.fillRect(0, 0, 256, 128);
      const rows = 5;
      const cols = 4;
      const rowH = 128 / rows;
      const colW = 256 / cols;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (colW * 0.5);
        for (let c = -1; c <= cols; c++) {
          const shade = 114 + ((r * 11 + c * 17) % 24);
          sCtx.fillStyle = `rgb(${shade}, ${shade + 3}, ${shade + 6})`;
          sCtx.fillRect(
            c * colW + offset + 2,
            r * rowH + 2,
            colW - 4,
            rowH - 4
          );
        }
      }
    }
    const stoneWallTexture = new THREE.CanvasTexture(stoneCanvas);
    stoneWallTexture.colorSpace = THREE.SRGBColorSpace;
    stoneWallTexture.wrapS = THREE.RepeatWrapping;
    stoneWallTexture.wrapT = THREE.RepeatWrapping;
    stoneWallTexture.repeat.set(28, 2);

    // ------------------------------------------------------------------
    // 3. Ciel dégradé, Étoiles & Architecture riveraine détaillée de Nakameguro
    // ------------------------------------------------------------------
    const daySkyBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 62),
      new THREE.MeshBasicMaterial({
        map: daySkyTexture,
        fog: false,
        depthWrite: false,
      })
    );
    daySkyBackdrop.position.set(0, 14, -54);
    scene.add(daySkyBackdrop);

    const nightSkyMaterial = new THREE.MeshBasicMaterial({
      map: nightSkyTexture,
      fog: false,
      depthWrite: false,
      transparent: true,
      opacity: 0,
    });
    const nightSkyBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 62),
      nightSkyMaterial
    );
    nightSkyBackdrop.position.set(0, 14, -53.8);
    scene.add(nightSkyBackdrop);

    const starCount = 110;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 90;
      starPositions[i * 3 + 1] = 5.0 + Math.random() * 20;
      starPositions[i * 3 + 2] = -52.5;
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(starPositions, 3)
    );
    const starMaterial = new THREE.PointsMaterial({
      color: 0xf8fafc,
      size: 0.16,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    });
    const starField = new THREE.Points(starGeometry, starMaterial);
    scene.add(starField);

    const buildingWallDayColor = new THREE.Color(0xf7f3ec);
    const buildingWallNightColor = new THREE.Color(0x283854);
    const buildingMaterials = buildingTextureSets.map(
      (texSet) =>
        new THREE.MeshStandardMaterial({
          color: buildingWallDayColor.getHex(),
          map: texSet.map,
          emissive: new THREE.Color(0xffca72),
          emissiveMap: texSet.emissiveMap,
          emissiveIntensity: 0,
          roughness: 0.82,
        })
    );

    const roofTrimMat = new THREE.MeshStandardMaterial({
      color: 0x3b4048,
      roughness: 0.65,
    });
    const balconySlabMat = new THREE.MeshStandardMaterial({
      color: 0xc9c2b8,
      roughness: 0.78,
    });
    const balconyRailMat = new THREE.MeshStandardMaterial({
      color: 0x2c3036,
      roughness: 0.5,
      metalness: 0.4,
    });
    const shopWoodMat = new THREE.MeshStandardMaterial({
      color: 0x4f3524,
      roughness: 0.72,
    });
    const awningFabricMats = [
      new THREE.MeshStandardMaterial({ color: 0x354b5e, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ color: 0x7c3638, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ color: 0x45594b, roughness: 0.85 }),
    ];
    const signBoardMat = new THREE.MeshBasicMaterial({
      color: 0xf6ebd6,
    });

    const bankTopY = 1.65;

    const riversideBuildings: [number, number, number, number, number, number][] =
      [
        [-9.8, 3.2, 5.0, 5.8, 4.6, 2],
        [-9.6, -3.2, 5.2, 6.4, 5.0, 0],
        [-10.2, -10.5, 5.8, 7.2, 5.4, 1],
        [-9.8, -21.5, 5.5, 6.6, 5.2, 2],
        [-10.1, -30.5, 5.4, 6.8, 5.0, 0],
        [9.8, 2.8, 5.0, 6.0, 4.6, 1],
        [9.6, -4.5, 5.2, 6.6, 5.2, 0],
        [10.4, -15.5, 5.6, 7.4, 5.6, 2],
        [9.8, -25.8, 5.4, 6.4, 5.0, 1],
        [-4.2, -38.5, 4.6, 7.8, 4.6, 0],
        [3.8, -40.5, 5.0, 8.4, 4.8, 1],
      ];

    for (let idx = 0; idx < riversideBuildings.length; idx++) {
      const [bx, bz, bw, bh, bd, variant] = riversideBuildings[idx];
      const bGroup = new THREE.Group();
      const baseY = bankTopY - 0.05;
      bGroup.position.set(bx, baseY, bz);
      scene.add(bGroup);

      const mainBody = new THREE.Mesh(
        new THREE.BoxGeometry(bw, bh, bd),
        buildingMaterials[variant % buildingMaterials.length]
      );
      mainBody.position.y = bh / 2;
      bGroup.add(mainBody);

      const roofParapet = new THREE.Mesh(
        new THREE.BoxGeometry(bw + 0.24, 0.22, bd + 0.24),
        roofTrimMat
      );
      roofParapet.position.y = bh + 0.08;
      bGroup.add(roofParapet);

      if (bh >= 6.8) {
        const penthouse = new THREE.Mesh(
          new THREE.BoxGeometry(bw * 0.42, 0.72, bd * 0.44),
          balconySlabMat
        );
        penthouse.position.set(0, bh + 0.48, 0);
        bGroup.add(penthouse);
      }

      if (Math.abs(bx) > 6.5) {
        const riverFaceSign = bx < 0 ? 1 : -1;
        const faceX = riverFaceSign * (bw / 2);

        const balconyLevels = bh >= 7.0 ? [2.85, 4.45, 6.0] : [2.75, 4.3];
        for (const by of balconyLevels) {
          if (by < bh - 0.6) {
            const slab = new THREE.Mesh(
              new THREE.BoxGeometry(0.36, 0.1, bd * 0.88),
              balconySlabMat
            );
            slab.position.set(faceX + riverFaceSign * 0.16, by, 0);
            bGroup.add(slab);

            const topRail = new THREE.Mesh(
              new THREE.BoxGeometry(0.05, 0.05, bd * 0.88),
              balconyRailMat
            );
            topRail.position.set(faceX + riverFaceSign * 0.31, by + 0.34, 0);
            bGroup.add(topRail);

            const glassGuard = new THREE.Mesh(
              new THREE.BoxGeometry(0.025, 0.26, bd * 0.86),
              balconyRailMat
            );
            glassGuard.position.set(faceX + riverFaceSign * 0.31, by + 0.18, 0);
            bGroup.add(glassGuard);
          }
        }

        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.12, bd * 0.76),
          awningFabricMats[idx % awningFabricMats.length]
        );
        awning.position.set(faceX + riverFaceSign * 0.24, 1.56, 0);
        awning.rotation.z = -riverFaceSign * 0.22;
        bGroup.add(awning);

        for (const pz of [-bd * 0.36, 0, bd * 0.36]) {
          const timberPost = new THREE.Mesh(
            new THREE.BoxGeometry(0.12, 1.55, 0.12),
            shopWoodMat
          );
          timberPost.position.set(faceX + riverFaceSign * 0.04, 0.78, pz);
          bGroup.add(timberPost);
        }

        const kanban = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.68, 0.07),
          signBoardMat
        );
        kanban.position.set(faceX + riverFaceSign * 0.18, 2.05, bd * 0.38);
        bGroup.add(kanban);
      }
    }

    // ------------------------------------------------------------------
    // 4. Rivière Meguro, Berges maçonnées (Gogan) & Garde-corps
    // ------------------------------------------------------------------
    const canalCenterX = 0;
    const canalWidth = 6.4;
    const leftBankX = -canalWidth / 2;
    const rightBankX = canalWidth / 2;
    const waterY = 0.0;

    const waterDayColor = new THREE.Color(0xd2e4ec);
    const waterNightColor = new THREE.Color(0x1f3654);
    const waterMaterial = new THREE.MeshStandardMaterial({
      color: waterDayColor.getHex(),
      map: waterTexture,
      normalMap: waterNormalTexture,
      normalScale: new THREE.Vector2(0.38, 0.38),
      roughness: 0.18,
      metalness: 0.16,
    });

    const waterGeo = new THREE.PlaneGeometry(canalWidth, 72, 36, 144);
    const waterBasePositions = new Float32Array(
      waterGeo.attributes.position.array
    );
    const waterMesh = new THREE.Mesh(waterGeo, waterMaterial);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(canalCenterX, waterY, -18);
    scene.add(waterMesh);

    const waterShimmerMat = new THREE.MeshBasicMaterial({
      map: nightShimmerTexture,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const waterShimmerMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(canalWidth - 0.2, 72),
      waterShimmerMat
    );
    waterShimmerMesh.rotation.x = -Math.PI / 2;
    waterShimmerMesh.position.set(canalCenterX, waterY + 0.005, -18);
    scene.add(waterShimmerMesh);

    const goganDayColor = new THREE.Color(0x889199);
    const goganNightColor = new THREE.Color(0x253347);
    const goganMat = new THREE.MeshStandardMaterial({
      color: goganDayColor.getHex(),
      map: stoneWallTexture,
      roughness: 0.86,
    });

    const promenadeDayColor = new THREE.Color(0xe3dbd0);
    const promenadeNightColor = new THREE.Color(0x1e2c42);
    const promenadeMat = new THREE.MeshLambertMaterial({
      color: promenadeDayColor.getHex(),
    });

    const copingDayColor = new THREE.Color(0xadb4ba);
    const copingNightColor = new THREE.Color(0x324259);
    const copingMat = new THREE.MeshStandardMaterial({
      color: copingDayColor.getHex(),
      roughness: 0.72,
    });

    const railingIronMat = new THREE.MeshStandardMaterial({
      color: 0x2b2421,
      roughness: 0.55,
      metalness: 0.35,
    });
    const railingWoodMat = new THREE.MeshStandardMaterial({
      color: 0x593d2e,
      roughness: 0.65,
    });

    const wallHeight = bankTopY + 0.45;
    const wallCenterY = -0.45 + wallHeight / 2;

    for (const side of [-1, 1]) {
      const edgeX = side === -1 ? leftBankX : rightBankX;

      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, wallHeight, 72),
        goganMat
      );
      wall.position.set(edgeX + side * 0.22, wallCenterY, -18);
      wall.rotation.z = -side * 0.1;
      scene.add(wall);

      const coping = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.14, 72),
        copingMat
      );
      coping.position.set(edgeX + side * 0.25, bankTopY, -18);
      scene.add(coping);

      const walkWidth = 14;
      const walk = new THREE.Mesh(
        new THREE.PlaneGeometry(walkWidth, 72),
        promenadeMat
      );
      walk.rotation.x = -Math.PI / 2;
      walk.position.set(
        edgeX + side * (0.4 + walkWidth / 2),
        bankTopY + 0.01,
        -18
      );
      scene.add(walk);

      const railX = edgeX + side * 0.14;
      const topRail = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.065, 72),
        railingWoodMat
      );
      topRail.position.set(railX, bankTopY + 0.76, -18);
      scene.add(topRail);

      const lowerRail = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.04, 72),
        railingIronMat
      );
      lowerRail.position.set(railX, bankTopY + 0.12, -18);
      scene.add(lowerRail);

      const balusterGeo = new THREE.CylinderGeometry(0.018, 0.02, 0.66, 8);
      for (let z = 14; z >= -48; z -= 0.48) {
        const baluster = new THREE.Mesh(balusterGeo, railingIronMat);
        baluster.position.set(railX, bankTopY + 0.44, z);
        scene.add(baluster);
      }
    }

    // ------------------------------------------------------------------
    // 5. Pont piétonnier japonais sans piliers dans la rivière
    // ------------------------------------------------------------------
    const bridgeZ = -14.5;
    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set(canalCenterX, bankTopY + 0.06, bridgeZ);
    scene.add(bridgeGroup);

    const bridgeStoneMat = new THREE.MeshStandardMaterial({
      color: 0x9aa2aa,
      roughness: 0.74,
    });
    const bridgeTimberMat = new THREE.MeshStandardMaterial({
      color: 0x3b2c25,
      roughness: 0.7,
    });
    const bridgeVermilionMat = new THREE.MeshStandardMaterial({
      color: 0xc53d43,
      roughness: 0.5,
    });
    const bridgeBrassMat = new THREE.MeshStandardMaterial({
      color: 0xc9a959,
      roughness: 0.35,
      metalness: 0.45,
    });

    const bridgeSpan = canalWidth + 1.1;
    const archHeight = 0.36;
    const deckSegments = 22;

    for (let i = 0; i < deckSegments; i++) {
      const t0 = i / deckSegments;
      const t1 = (i + 1) / deckSegments;
      const tm = (t0 + t1) * 0.5;
      const xPos = (tm - 0.5) * bridgeSpan;
      const yArch = Math.sin(tm * Math.PI) * archHeight;
      const nextY = Math.sin(t1 * Math.PI) * archHeight;
      const prevY = Math.sin(t0 * Math.PI) * archHeight;
      const segW = bridgeSpan / deckSegments + 0.02;
      const slope = Math.atan2(nextY - prevY, bridgeSpan / deckSegments);

      const deckBeam = new THREE.Mesh(
        new THREE.BoxGeometry(segW, 0.24, 1.9),
        bridgeStoneMat
      );
      deckBeam.position.set(xPos, yArch, 0);
      deckBeam.rotation.z = slope;
      bridgeGroup.add(deckBeam);

      for (const zSide of [-0.86, 0.86]) {
        const topRailSeg = new THREE.Mesh(
          new THREE.BoxGeometry(segW + 0.02, 0.065, 0.08),
          bridgeTimberMat
        );
        topRailSeg.position.set(xPos, yArch + 0.78, zSide);
        topRailSeg.rotation.z = slope;
        bridgeGroup.add(topRailSeg);

        const vermilionRailSeg = new THREE.Mesh(
          new THREE.BoxGeometry(segW + 0.01, 0.038, 0.05),
          bridgeVermilionMat
        );
        vermilionRailSeg.position.set(xPos, yArch + 0.56, zSide);
        vermilionRailSeg.rotation.z = slope;
        bridgeGroup.add(vermilionRailSeg);

        if (i % 2 === 0) {
          const baluster = new THREE.Mesh(
            new THREE.CylinderGeometry(0.022, 0.025, 0.72, 8),
            bridgeTimberMat
          );
          baluster.position.set(xPos, yArch + 0.42, zSide);
          bridgeGroup.add(baluster);
        }
      }
    }

    for (const endSide of [-1, 1]) {
      for (const zSide of [-0.86, 0.86]) {
        const postX = endSide * (bridgeSpan * 0.5 - 0.08);
        const newel = new THREE.Mesh(
          new THREE.BoxGeometry(0.15, 0.94, 0.15),
          bridgeTimberMat
        );
        newel.position.set(postX, 0.46, zSide);
        bridgeGroup.add(newel);

        const collar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.085, 0.085, 0.08, 12),
          bridgeVermilionMat
        );
        collar.position.set(postX, 0.94, zSide);
        bridgeGroup.add(collar);

        const giboshi = new THREE.Mesh(
          new THREE.SphereGeometry(0.072, 12, 10),
          bridgeBrassMat
        );
        giboshi.scale.set(1, 1.35, 1);
        giboshi.position.set(postX, 1.03, zSide);
        bridgeGroup.add(giboshi);
      }
    }

    const farBridge = new THREE.Mesh(
      new THREE.BoxGeometry(canalWidth + 1.0, 0.34, 1.4),
      bridgeStoneMat
    );
    farBridge.position.set(canalCenterX, bankTopY + 0.16, -34);
    scene.add(farBridge);

    // ------------------------------------------------------------------
    // 6. Cerisiers (Sakura)
    // ------------------------------------------------------------------
    const barkMat = new THREE.MeshStandardMaterial({
      color: 0x2c1d18,
      roughness: 0.92,
    });

    const sprayCardGeo = new THREE.PlaneGeometry(0.82, 0.82);
    const sprayMaterials = sakuraSprayTextures.map(
      (tex) =>
        new THREE.MeshLambertMaterial({
          map: tex,
          color: 0xffe2eb,
          alphaTest: 0.38,
          side: THREE.DoubleSide,
          emissive: new THREE.Color(0x521d36),
          emissiveIntensity: 0,
        })
    );

    const sprayPinkTints = [
      new THREE.Color(0xffcfe0),
      new THREE.Color(0xffb8cf),
      new THREE.Color(0xf7a4be),
      new THREE.Color(0xffdce7),
      new THREE.Color(0xee92b0),
    ];

    const sprayBuckets: { meta: BlossomSprayMeta; color: THREE.Color }[][] = [
      [],
      [],
      [],
    ];

    const barkGeometries: THREE.BufferGeometry[] = [];

    const addWorldBranchSegment = (
      points: THREE.Vector3[],
      rStart: number,
      rEnd: number,
      tubularSegs: number,
      radialSegs: number
    ) => {
      const curve = new THREE.CatmullRomCurve3(points);
      barkGeometries.push(
        buildTaperedBranchGeometry(
          curve,
          tubularSegs,
          rStart,
          rEnd,
          radialSegs
        )
      );
      return curve;
    };

    const populateBlossomClusters = (
      curve: THREE.CatmullRomCurve3,
      tStart: number,
      tEnd: number,
      clusterCount: number,
      sprayScale: number,
      phase: number,
      rand: () => number
    ) => {
      for (let i = 0; i < clusterCount; i++) {
        const u = clusterCount === 1 ? 0.5 : i / (clusterCount - 1);
        const t = THREE.MathUtils.lerp(tStart, tEnd, u);
        const anchor = curve.getPointAt(t);
        const bucketIdx = Math.floor(rand() * 3);

        const crossCount = rand() > 0.48 ? 3 : 2;
        for (let c = 0; c < crossCount; c++) {
          const offset = new THREE.Vector3(
            (rand() - 0.5) * 0.36,
            (rand() - 0.5) * 0.26,
            (rand() - 0.5) * 0.36
          );
          const sc = sprayScale * (0.76 + rand() * 0.38);
          const tintPoolIndex =
            anchor.y > 4.2 && rand() > 0.45
              ? 3
              : Math.floor(rand() * sprayPinkTints.length);
          sprayBuckets[bucketIdx].push({
            meta: {
              basePos: anchor.clone().add(offset),
              baseRot: new THREE.Euler(
                (rand() - 0.5) * 1.2,
                rand() * Math.PI * 2,
                (rand() - 0.5) * 1.1
              ),
              baseScale: new THREE.Vector3(sc, sc, sc),
              phase: phase + rand() * 3.0,
              swayAmp: 0.02 + u * 0.025,
            },
            color: sprayPinkTints[tintPoolIndex],
          });
        }
      }
    };

    const growBranchHierarchy = (
      origin: THREE.Vector3,
      direction: THREE.Vector3,
      length: number,
      rStart: number,
      depth: number,
      maxDepth: number,
      radialBias: THREE.Vector3,
      droopBias: number,
      minClearanceY: number,
      phase: number,
      rand: () => number,
      sprayScaleFactor = 1.0
    ) => {
      const steps = depth === 1 ? 4 : 3;
      const pts: THREE.Vector3[] = [origin.clone()];
      const dir = direction.clone().normalize();

      for (let s = 1; s <= steps; s++) {
        const frac = s / steps;
        dir.x += radialBias.x * (0.045 + rand() * 0.06);
        dir.z += radialBias.z * (0.045 + rand() * 0.06) + (rand() - 0.5) * 0.2;
        dir.y +=
          (droopBias * frac * 0.24 + (rand() - 0.44) * 0.16) *
          (depth === 1 ? 0.75 : 0.95);
        dir.normalize();

        const stepLen = (length / steps) * (0.86 + rand() * 0.28);
        const nextPt = pts[pts.length - 1].clone().addScaledVector(dir, stepLen);

        const localFloorY =
          Math.abs(nextPt.x) < 3.4 ? minClearanceY : bankTopY + 1.05;
        if (nextPt.y < localFloorY) {
          nextPt.y = localFloorY + rand() * 0.14;
          if (dir.y < 0.04) {
            dir.y = 0.08;
            dir.normalize();
          }
        }

        pts.push(nextPt);
      }

      const rEnd = rStart * (depth === maxDepth ? 0.34 : 0.46);
      const curve = addWorldBranchSegment(
        pts,
        rStart,
        rEnd,
        depth === 1 ? 10 : 7,
        depth === 1 ? 7 : 5
      );

      if (depth >= 2) {
        populateBlossomClusters(
          curve,
          depth === 2 ? 0.34 : 0.16,
          1.0,
          depth === 2 ? 4 : 5,
          (depth === 2 ? 0.88 : 0.82) * sprayScaleFactor,
          phase + depth * 0.9,
          rand
        );
      } else if (depth === 1) {
        populateBlossomClusters(
          curve,
          0.7,
          1.0,
          2,
          0.82 * sprayScaleFactor,
          phase,
          rand
        );
      }

      if (depth < maxDepth) {
        const childCount = depth === 1 ? 3 : 2 + (rand() > 0.5 ? 1 : 0);
        for (let c = 0; c < childCount; c++) {
          const forkT = 0.4 + (c / Math.max(childCount - 1, 1)) * 0.52;
          const forkPt = curve.getPointAt(
            Math.min(0.95, Math.max(0.35, forkT + (rand() - 0.5) * 0.1))
          );
          const tangent = curve.getTangentAt(forkT);
          const perpXZ = new THREE.Vector3(-tangent.z, 0, tangent.x);
          if (perpXZ.lengthSq() < 1e-4) {
            perpXZ.set(0, 0, 1);
          } else {
            perpXZ.normalize();
          }

          const lateralSign =
            c === 0 ? -1 : c === 1 ? 1 : rand() > 0.5 ? 1 : -1;
          const lateralSpread = 0.34 + rand() * 0.38;
          const childDir = tangent
            .clone()
            .addScaledVector(perpXZ, lateralSign * lateralSpread)
            .add(
              new THREE.Vector3(
                radialBias.x * (0.12 + rand() * 0.18),
                (rand() - 0.36) * 0.38 + droopBias * 0.16,
                radialBias.z * (0.12 + rand() * 0.18)
              )
            )
            .normalize();

          growBranchHierarchy(
            forkPt,
            childDir,
            length * (0.6 + rand() * 0.16),
            THREE.MathUtils.lerp(rStart, rEnd, forkT) * 0.74,
            depth + 1,
            maxDepth,
            radialBias.clone().multiplyScalar(0.85),
            droopBias - 0.05,
            minClearanceY,
            phase + c * 1.1,
            rand,
            sprayScaleFactor
          );
        }
      }
    };

    const buildDistinctSakuraTree = (
      x: number,
      z: number,
      riverDir: number,
      archetype: number,
      seedIndex: number,
      addAlleyDiagonalTwig = false
    ) => {
      const rand = createSeededRandom(314159 + seedIndex * 6151);
      const phase = rand() * Math.PI * 2;
      const baseOrigin = new THREE.Vector3(x, bankTopY, z);
      const streetDir = -riverDir;
      const trunkZDrift = (rand() - 0.5) * 0.55;

      if (archetype === 0) {
        const trunkPts = [
          baseOrigin.clone(),
          new THREE.Vector3(
            x + riverDir * (0.24 + rand() * 0.16),
            bankTopY + 1.15,
            z + trunkZDrift * 0.35
          ),
          new THREE.Vector3(
            x + riverDir * (0.72 + rand() * 0.22),
            bankTopY + 2.15,
            z + trunkZDrift * 0.75
          ),
          new THREE.Vector3(
            x + riverDir * (1.42 + rand() * 0.25),
            bankTopY + 2.85,
            z + trunkZDrift
          ),
        ];
        const trunkCurve = addWorldBranchSegment(
          trunkPts,
          0.125,
          0.058,
          13,
          8
        );

        for (let b = 0; b < 2; b++) {
          const t = 0.68 + b * 0.28;
          const start = trunkCurve.getPointAt(t);
          const dir = new THREE.Vector3(
            riverDir * 0.86,
            0.28 + (rand() - 0.3) * 0.2,
            (b === 0 ? -1 : 1) * 0.32
          ).normalize();
          growBranchHierarchy(
            start,
            dir,
            2.15 + rand() * 0.4,
            0.052,
            1,
            3,
            new THREE.Vector3(riverDir, 0, (b === 0 ? -1 : 1) * 0.25),
            -0.08,
            2.75,
            phase + b,
            rand
          );
        }

        for (const zDir of [1, -1]) {
          const t = 0.62 + (zDir === 1 ? 0.14 : 0.24);
          const start = trunkCurve.getPointAt(t);
          const dir = new THREE.Vector3(
            riverDir * 0.28,
            0.34 + rand() * 0.16,
            zDir * 0.88
          ).normalize();
          growBranchHierarchy(
            start,
            dir,
            2.1 + rand() * 0.35,
            0.05,
            1,
            3,
            new THREE.Vector3(riverDir * 0.2, 0, zDir * 0.9),
            -0.08,
            2.7,
            phase + zDir * 1.9,
            rand
          );
        }

        for (let s = 0; s < 2; s++) {
          const start = trunkCurve.getPointAt(0.54 + s * 0.22);
          const dir = new THREE.Vector3(
            streetDir * 0.78,
            0.46 + rand() * 0.2,
            (s === 0 ? -1 : 1) * 0.44
          ).normalize();
          growBranchHierarchy(
            start,
            dir,
            1.85 + rand() * 0.35,
            0.048,
            1,
            3,
            new THREE.Vector3(streetDir * 0.8, 0, (s === 0 ? -1 : 1) * 0.35),
            -0.06,
            2.75,
            phase + s + 3.2,
            rand
          );
        }
      } else if (archetype === 1) {
        const forkPt = new THREE.Vector3(
          x + riverDir * (0.18 + rand() * 0.14),
          bankTopY + 1.18 + rand() * 0.18,
          z + trunkZDrift * 0.4
        );
        addWorldBranchSegment(
          [
            baseOrigin.clone(),
            new THREE.Vector3(x + riverDir * 0.08, bankTopY + 0.58, z),
            forkPt,
          ],
          0.13,
          0.082,
          8,
          8
        );

        for (const zSign of [1, -1]) {
          const riverBoughDir = new THREE.Vector3(
            riverDir * 0.62,
            0.46 + rand() * 0.16,
            zSign * 0.72
          ).normalize();
          growBranchHierarchy(
            forkPt,
            riverBoughDir,
            2.25 + rand() * 0.4,
            0.056,
            1,
            3,
            new THREE.Vector3(riverDir * 0.6, 0, zSign * 0.75),
            -0.08,
            2.75,
            phase + zSign,
            rand
          );
        }

        for (const zSign of [1, -1]) {
          const streetBoughDir = new THREE.Vector3(
            streetDir * 0.66,
            0.52 + rand() * 0.16,
            zSign * 0.64
          ).normalize();
          growBranchHierarchy(
            forkPt,
            streetBoughDir,
            1.95 + rand() * 0.35,
            0.052,
            1,
            3,
            new THREE.Vector3(streetDir * 0.65, 0, zSign * 0.65),
            -0.06,
            2.75,
            phase + zSign * 2.3,
            rand
          );
        }
      } else if (archetype === 2) {
        const trunkPts = [
          baseOrigin.clone(),
          new THREE.Vector3(
            x + riverDir * 0.22,
            bankTopY + 1.15,
            z + trunkZDrift * 0.5
          ),
          new THREE.Vector3(
            x + riverDir * 0.7,
            bankTopY + 2.15,
            z + trunkZDrift
          ),
        ];
        const trunkCurve = addWorldBranchSegment(
          trunkPts,
          0.115,
          0.06,
          10,
          8
        );

        const lowOrigin = trunkCurve.getPointAt(0.62);
        const lowDir = new THREE.Vector3(
          riverDir * 0.86,
          0.08,
          (rand() - 0.5) * 0.45
        ).normalize();
        growBranchHierarchy(
          lowOrigin,
          lowDir,
          1.75 + rand() * 0.3,
          0.046,
          1,
          3,
          new THREE.Vector3(riverDir, 0, 0),
          -0.12,
          2.5,
          phase + 0.3,
          rand
        );

        for (const zDir of [1, -1]) {
          const zOrigin = trunkCurve.getPointAt(0.76 + (zDir === 1 ? 0.12 : 0));
          const zBranchDir = new THREE.Vector3(
            riverDir * 0.18,
            0.3 + rand() * 0.16,
            zDir * 0.92
          ).normalize();
          growBranchHierarchy(
            zOrigin,
            zBranchDir,
            2.05 + rand() * 0.35,
            0.048,
            1,
            3,
            new THREE.Vector3(riverDir * 0.15, 0, zDir * 0.95),
            -0.09,
            2.6,
            phase + zDir * 1.4,
            rand
          );
        }

        for (const s of [-1, 1]) {
          const streetOrigin = trunkCurve.getPointAt(0.78 + s * 0.1);
          const streetDirVec = new THREE.Vector3(
            streetDir * 0.76,
            0.44 + rand() * 0.18,
            s * 0.48
          ).normalize();
          growBranchHierarchy(
            streetOrigin,
            streetDirVec,
            1.8 + rand() * 0.35,
            0.048,
            1,
            3,
            new THREE.Vector3(streetDir * 0.8, 0, s * 0.4),
            -0.08,
            2.75,
            phase + s * 2.2,
            rand
          );
        }
      } else if (archetype === 3) {
        const trunkPts = [
          baseOrigin.clone(),
          new THREE.Vector3(
            x + riverDir * 0.18,
            bankTopY + 1.45,
            z + trunkZDrift * 0.3
          ),
          new THREE.Vector3(
            x + riverDir * 0.6,
            bankTopY + 2.65,
            z + trunkZDrift * 0.65
          ),
          new THREE.Vector3(
            x + riverDir * 1.22,
            bankTopY + 3.45,
            z + trunkZDrift
          ),
        ];
        const trunkCurve = addWorldBranchSegment(
          trunkPts,
          0.12,
          0.055,
          12,
          8
        );

        if (addAlleyDiagonalTwig) {
          const twigOrigin = trunkCurve.getPointAt(0.37);
          const twigDir = new THREE.Vector3(
            streetDir * 0.68,
            0.68,
            -0.27
          ).normalize();
          growBranchHierarchy(
            twigOrigin,
            twigDir,
            1.28,
            0.034,
            1,
            2,
            new THREE.Vector3(streetDir * 0.45, 0, -0.2),
            -0.04,
            2.75,
            phase + 4.1,
            rand,
            0.72
          );
        }

        const crownDirections: THREE.Vector3[] = [
          new THREE.Vector3(riverDir * 0.92, 0.28, 0.12),
          new THREE.Vector3(riverDir * 0.35, 0.32, 0.88),
          new THREE.Vector3(riverDir * 0.35, 0.32, -0.88),
          new THREE.Vector3(streetDir * 0.82, 0.4, 0.42),
          new THREE.Vector3(streetDir * 0.82, 0.4, -0.42),
        ];

        crownDirections.forEach((rawDir, idx) => {
          const origin = trunkCurve.getPointAt(0.64 + (idx % 3) * 0.15);
          const dir = rawDir.clone().normalize();
          growBranchHierarchy(
            origin,
            dir,
            2.1 + rand() * 0.35,
            0.049,
            1,
            3,
            new THREE.Vector3(dir.x * 0.85, 0, dir.z * 0.85),
            -0.05,
            2.95,
            phase + idx * 0.95,
            rand
          );
        });
      } else {
        const trunkPts = [
          baseOrigin.clone(),
          new THREE.Vector3(
            x + riverDir * 0.3,
            bankTopY + 0.98,
            z - 0.38
          ),
          new THREE.Vector3(
            x + riverDir * 0.8,
            bankTopY + 1.88,
            z + 0.42
          ),
          new THREE.Vector3(
            x + riverDir * 1.38,
            bankTopY + 2.55,
            z - 0.14
          ),
        ];
        const trunkCurve = addWorldBranchSegment(
          trunkPts,
          0.125,
          0.056,
          13,
          8
        );

        const boughConfigs: { t: number; dir: THREE.Vector3 }[] = [
          { t: 0.56, dir: new THREE.Vector3(riverDir * 0.86, 0.26, 0.28) },
          { t: 0.84, dir: new THREE.Vector3(riverDir * 0.78, 0.34, -0.42) },
          { t: 0.68, dir: new THREE.Vector3(riverDir * 0.2, 0.28, 0.92) },
          { t: 0.74, dir: new THREE.Vector3(riverDir * 0.2, 0.3, -0.92) },
          { t: 0.52, dir: new THREE.Vector3(streetDir * 0.8, 0.4, 0.42) },
          { t: 0.78, dir: new THREE.Vector3(streetDir * 0.8, 0.42, -0.42) },
        ];

        boughConfigs.forEach((cfg, idx) => {
          const origin = trunkCurve.getPointAt(cfg.t);
          const dir = cfg.dir.clone().normalize();
          growBranchHierarchy(
            origin,
            dir,
            1.95 + rand() * 0.35,
            0.047,
            1,
            3,
            new THREE.Vector3(dir.x * 0.85, 0, dir.z * 0.85),
            -0.08,
            2.68,
            phase + idx * 1.15,
            rand
          );
        });
      }
    };

    const leftTrees: { z: number; archetype: number }[] = [
      { z: 4.0, archetype: 0 },
      { z: -0.8, archetype: 2 },
      { z: -5.6, archetype: 1 },
      { z: -10.4, archetype: 3 },
      { z: -17.6, archetype: 4 },
      { z: -22.6, archetype: 0 },
      { z: -27.8, archetype: 2 },
      { z: -33.0, archetype: 1 },
    ];

    const rightTrees: { z: number; archetype: number }[] = [
      { z: 2.4, archetype: 3 },
      { z: -2.6, archetype: 0 },
      { z: -7.6, archetype: 4 },
      { z: -12.2, archetype: 1 },
      { z: -17.2, archetype: 2 },
      { z: -22.2, archetype: 0 },
      { z: -27.2, archetype: 3 },
      { z: -32.2, archetype: 4 },
    ];

    leftTrees.forEach((t, i) => {
      buildDistinctSakuraTree(leftBankX - 0.45, t.z, 1, t.archetype, i + 1);
    });
    rightTrees.forEach((t, i) => {
      buildDistinctSakuraTree(
        rightBankX + 0.45,
        t.z,
        -1,
        t.archetype,
        i + 41,
        i === 0
      );
    });

    const mergedBarkGeometry = mergeIndexedGeometries(barkGeometries);
    const allTreesBarkMesh = new THREE.Mesh(mergedBarkGeometry, barkMat);
    scene.add(allTreesBarkMesh);

    const dummyObj = new THREE.Object3D();
    const sprayInstancedMeshes = sprayBuckets.map((bucket, bucketIdx) => {
      const inst = new THREE.InstancedMesh(
        sprayCardGeo,
        sprayMaterials[bucketIdx],
        bucket.length
      );
      bucket.forEach((entry, idx) => {
        dummyObj.position.copy(entry.meta.basePos);
        dummyObj.rotation.copy(entry.meta.baseRot);
        dummyObj.scale.copy(entry.meta.baseScale);
        dummyObj.updateMatrix();
        inst.setMatrixAt(idx, dummyObj.matrix);
        inst.setColorAt(idx, entry.color);
      });
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) {
        inst.instanceColor.needsUpdate = true;
      }
      scene.add(inst);
      return inst;
    });

    const petalShape = new THREE.Shape();
    petalShape.moveTo(0, 0);
    petalShape.bezierCurveTo(0.042, 0.042, 0.052, 0.11, 0, 0.145);
    petalShape.bezierCurveTo(-0.052, 0.11, -0.042, 0.042, 0, 0);
    const petalGeometry = new THREE.ShapeGeometry(petalShape);

    const petalHexColors = [0xf8c2d2, 0xf2abc0, 0xfcd5e1];
    const blossomPalette = [
      new THREE.Color(0xf8c2d2),
      new THREE.Color(0xf3afc3),
      new THREE.Color(0xed9bb4),
      new THREE.Color(0xfbd4e0),
    ];

    const fallingPetals: FallingPetalEntity[] = [];
    for (let i = 0; i < 85; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: petalHexColors[i % petalHexColors.length],
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(petalGeometry, mat);
      mesh.position.set(
        canalCenterX + (Math.random() - 0.5) * 7.8,
        0.4 + Math.random() * 4.8,
        -28 + Math.random() * 38
      );
      mesh.scale.setScalar(0.58 + Math.random() * 0.42);
      scene.add(mesh);

      fallingPetals.push({
        mesh,
        speedX: 0.14 + Math.random() * 0.18,
        speedY: 0.22 + Math.random() * 0.18,
        speedZ: 0.1 + Math.random() * 0.15,
        rotSpeed: new THREE.Vector3(
          (Math.random() - 0.5) * 1.9,
          (Math.random() - 0.5) * 1.9,
          (Math.random() - 0.5) * 1.5
        ),
        swayOffset: Math.random() * Math.PI * 2,
      });
    }

    const floatingPetalCount = 460;
    const floatingPetalMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
    });
    const floatingPetalInstanced = new THREE.InstancedMesh(
      petalGeometry,
      floatingPetalMat,
      floatingPetalCount
    );

    const floatingPetalsMeta: FloatingPetalMeta[] = [];
    for (let i = 0; i < floatingPetalCount; i++) {
      const lane = i % 5;
      let baseX = 0;
      if (lane === 0 || lane === 1) {
        baseX = leftBankX + 0.35 + Math.random() * 1.15;
      } else if (lane === 2 || lane === 3) {
        baseX = rightBankX - 0.35 - Math.random() * 1.15;
      } else {
        baseX = (Math.random() - 0.5) * 2.4;
      }
      const z = -34 + Math.random() * 45;
      const rotY = Math.random() * Math.PI * 2;
      const scale = 0.65 + Math.random() * 0.5;

      floatingPetalsMeta.push({
        baseX,
        z,
        rotY,
        scale,
        speedZ: 0.42 + (i % 4) * 0.06,
        phase: Math.random() * Math.PI * 2,
      });

      dummyObj.position.set(baseX, waterY + 0.012, z);
      dummyObj.rotation.set(-Math.PI / 2, 0, rotY);
      dummyObj.scale.setScalar(scale);
      dummyObj.updateMatrix();
      floatingPetalInstanced.setMatrixAt(i, dummyObj.matrix);
      floatingPetalInstanced.setColorAt(
        i,
        blossomPalette[i % blossomPalette.length]
      );
    }
    floatingPetalInstanced.instanceMatrix.needsUpdate = true;
    if (floatingPetalInstanced.instanceColor) {
      floatingPetalInstanced.instanceColor.needsUpdate = true;
    }
    scene.add(floatingPetalInstanced);

    // ------------------------------------------------------------------
    // 7. Flotte de Barques japonaises (Wasen + Batelier Sugegasa & Yakatabune)
    // ------------------------------------------------------------------
    const boats: RiverBoatEntity[] = [];
    const hullDarkMat = new THREE.MeshStandardMaterial({
      color: 0x3b281d,
      roughness: 0.72,
    });
    const hullCedarMat = new THREE.MeshStandardMaterial({
      color: 0x9c724c,
      roughness: 0.6,
    });
    const hullHinokiMat = new THREE.MeshStandardMaterial({
      color: 0xc2986c,
      roughness: 0.58,
    });
    const roofSlateMat = new THREE.MeshStandardMaterial({
      color: 0x262930,
      roughness: 0.68,
    });
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x1d2229,
      roughness: 0.48,
      metalness: 0.65,
    });
    const ropeMat = new THREE.MeshStandardMaterial({
      color: 0xc4a878,
      roughness: 0.85,
    });

    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xd9a684,
      roughness: 0.65,
    });
    const happiMat = new THREE.MeshStandardMaterial({
      map: happiTexture,
      roughness: 0.78,
    });
    const undershirtMat = new THREE.MeshStandardMaterial({
      color: 0x1e2226,
      roughness: 0.82,
    });
    const trousersMat = new THREE.MeshStandardMaterial({
      color: 0x24313d,
      roughness: 0.82,
    });
    const sugegasaMat = new THREE.MeshStandardMaterial({
      map: sugegasaTexture,
      roughness: 0.72,
      side: THREE.DoubleSide,
    });
    const chinStrapMat = new THREE.MeshStandardMaterial({
      color: 0xf4efe6,
      roughness: 0.7,
    });
    const paddleWoodMat = new THREE.MeshStandardMaterial({
      map: paddleWoodTexture,
      color: 0xd8b174,
      roughness: 0.45,
      metalness: 0.05,
    });

    const buildSculptedWoodenPaddle = (): THREE.Group => {
      const paddleGroup = new THREE.Group();

      const pommel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.017, 0.036, 12),
        paddleWoodMat
      );
      pommel.scale.set(1.35, 1, 0.85);
      pommel.position.y = 0.055;
      paddleGroup.add(pommel);

      const pommelCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.028, 12, 8),
        paddleWoodMat
      );
      pommelCap.scale.set(1.35, 0.45, 0.85);
      pommelCap.position.y = 0.073;
      paddleGroup.add(pommelCap);

      const shaftLength = 1.84;
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0155, 0.0175, shaftLength, 12),
        paddleWoodMat
      );
      shaft.position.y = 0.04 - shaftLength / 2;
      paddleGroup.add(shaft);

      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(0, 0);
      bladeShape.bezierCurveTo(0.022, -0.05, 0.064, -0.14, 0.066, -0.24);
      bladeShape.lineTo(0.068, -0.47);
      bladeShape.bezierCurveTo(0.068, -0.535, 0.038, -0.56, 0, -0.56);
      bladeShape.bezierCurveTo(-0.038, -0.56, -0.068, -0.535, -0.068, -0.47);
      bladeShape.lineTo(-0.066, -0.24);
      bladeShape.bezierCurveTo(-0.064, -0.14, -0.022, -0.05, 0, 0);

      const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.011,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: 0.003,
        bevelThickness: 0.003,
      });
      bladeGeo.translate(0, 0, -0.0055);

      const bladeMesh = new THREE.Mesh(bladeGeo, paddleWoodMat);
      bladeMesh.position.y = -1.78;
      bladeMesh.rotation.y = 0.25;
      paddleGroup.add(bladeMesh);

      return paddleGroup;
    };

    const buildJapaneseBoatman = (): {
      group: THREE.Group;
      rig: BoatmanRig;
    } => {
      const group = new THREE.Group();

      for (const side of [-1, 1]) {
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.062, 0.052, 0.68, 8),
          trousersMat
        );
        leg.position.set(side * 0.1, 0.34, side * 0.04);
        leg.rotation.z = -side * 0.06;
        group.add(leg);

        const tabi = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.05, 0.16),
          chinStrapMat
        );
        tabi.position.set(side * 0.11, 0.025, side * 0.04 + 0.03);
        group.add(tabi);
      }

      const torsoGroup = new THREE.Group();
      torsoGroup.position.set(0, 0.66, 0);
      group.add(torsoGroup);

      const jacket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.165, 0.56, 10),
        happiMat
      );
      jacket.scale.set(1.15, 1, 0.78);
      jacket.position.y = 0.28;
      torsoGroup.add(jacket);

      const obi = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.162, 0.11, 10),
        undershirtMat
      );
      obi.scale.set(1.16, 1, 0.8);
      obi.position.y = 0.08;
      torsoGroup.add(obi);

      const neck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048, 0.055, 0.09, 8),
        skinMat
      );
      neck.position.y = 0.58;
      torsoGroup.add(neck);

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.105, 12, 10),
        skinMat
      );
      head.scale.set(0.94, 1.08, 1.0);
      head.position.set(0, 0.69, 0.01);
      torsoGroup.add(head);

      const hatGroup = new THREE.Group();
      hatGroup.position.set(0, 0.78, 0.01);
      hatGroup.rotation.x = 0.06;
      torsoGroup.add(hatGroup);

      const hatCone = new THREE.Mesh(
        new THREE.ConeGeometry(0.35, 0.16, 20, 1, true),
        sugegasaMat
      );
      hatCone.position.y = 0.05;
      hatGroup.add(hatCone);

      const hatRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.348, 0.012, 6, 24),
        sugegasaMat
      );
      hatRim.rotation.x = Math.PI / 2;
      hatRim.position.y = -0.028;
      hatGroup.add(hatRim);

      const hatApex = new THREE.Mesh(
        new THREE.ConeGeometry(0.045, 0.028, 10),
        ropeMat
      );
      hatApex.position.y = 0.135;
      hatGroup.add(hatApex);

      const chinStrap = new THREE.Mesh(
        new THREE.TorusGeometry(0.105, 0.008, 6, 14, Math.PI),
        chinStrapMat
      );
      chinStrap.rotation.x = Math.PI * 0.68;
      chinStrap.position.set(0, -0.1, 0.03);
      hatGroup.add(chinStrap);

      const leftShoulderPos = new THREE.Vector3(-0.17, 0.49, 0.01);
      const leftElbowPos = new THREE.Vector3(-0.21, 0.34, 0.13);
      const leftHandGrip = new THREE.Vector3(-0.02, 0.37, 0.22);

      const rightShoulderPos = new THREE.Vector3(0.17, 0.49, 0.01);
      const rightElbowPos = new THREE.Vector3(0.24, 0.29, 0.14);
      const rightHandBase = new THREE.Vector3(0.17, 0.14, 0.25);

      const leftSleeveLen = leftShoulderPos.distanceTo(leftElbowPos);
      const leftSleeveMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.054, 0.066, leftSleeveLen, 8),
        happiMat
      );
      alignSegmentBetweenPoints(leftSleeveMesh, leftShoulderPos, leftElbowPos);
      torsoGroup.add(leftSleeveMesh);

      const leftForearmLen = leftElbowPos.distanceTo(leftHandGrip);
      const leftForearmMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.034, 0.041, leftForearmLen, 8),
        skinMat
      );
      alignSegmentBetweenPoints(leftForearmMesh, leftElbowPos, leftHandGrip);
      torsoGroup.add(leftForearmMesh);

      const leftHandMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.038, 10, 8),
        skinMat
      );
      leftHandMesh.scale.set(1.1, 0.95, 1.15);
      leftHandMesh.position.copy(leftHandGrip);
      torsoGroup.add(leftHandMesh);

      const rightSleeveLen = rightShoulderPos.distanceTo(rightElbowPos);
      const rightSleeveMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.054, 0.066, rightSleeveLen, 8),
        happiMat
      );
      alignSegmentBetweenPoints(
        rightSleeveMesh,
        rightShoulderPos,
        rightElbowPos
      );
      torsoGroup.add(rightSleeveMesh);

      const rightForearmLen = rightElbowPos.distanceTo(rightHandBase);
      const rightForearmMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.034, 0.041, rightForearmLen, 8),
        skinMat
      );
      alignSegmentBetweenPoints(
        rightForearmMesh,
        rightElbowPos,
        rightHandBase
      );
      torsoGroup.add(rightForearmMesh);

      const rightHandMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.038, 10, 8),
        skinMat
      );
      rightHandMesh.scale.set(1.1, 0.95, 1.15);
      rightHandMesh.position.copy(rightHandBase);
      torsoGroup.add(rightHandMesh);

      const paddlePivot = buildSculptedWoodenPaddle();
      paddlePivot.position.copy(leftHandGrip);
      const initShaftDir = new THREE.Vector3()
        .subVectors(rightHandBase, leftHandGrip)
        .normalize();
      paddlePivot.quaternion.setFromUnitVectors(DOWN_AXIS, initShaftDir);
      torsoGroup.add(paddlePivot);

      return {
        group,
        rig: {
          torsoGroup,
          paddlePivot,
          leftHandGrip,
          rightHandBase,
          rightForearmMesh,
          rightHandMesh,
          rightElbowPos,
        },
      };
    };

    const buildRiverBoat = (options: {
      baseX: number;
      startZ: number;
      speed: number;
      direction: 1 | -1;
      phase: number;
      covered: boolean;
      scale: number;
    }) => {
      const { baseX, startZ, speed, direction, phase, covered, scale } =
        options;
      const root = new THREE.Group();
      root.position.set(baseX, waterY + 0.04, startZ);
      root.scale.setScalar(scale);
      root.rotation.y = direction === 1 ? 0 : Math.PI;
      scene.add(root);

      const hullLength = covered ? 3.8 : 3.15;
      const hullWidth = covered ? 1.12 : 0.96;

      const mainHull = new THREE.Mesh(
        new THREE.CylinderGeometry(
          hullWidth * 0.48,
          hullWidth * 0.34,
          hullLength,
          10
        ),
        hullDarkMat
      );
      mainHull.rotation.x = Math.PI / 2;
      mainHull.scale.set(1.12, 1, 0.38);
      mainHull.position.y = 0.09;
      root.add(mainHull);

      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(hullWidth * 0.88, 0.05, hullLength * 0.9),
        hullCedarMat
      );
      deck.position.y = 0.22;
      root.add(deck);

      for (const side of [-1, 1]) {
        const gunwale = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.09, hullLength * 0.96),
          hullCedarMat
        );
        gunwale.position.set(side * (hullWidth * 0.47), 0.25, 0);
        root.add(gunwale);
      }

      const bowProw = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.4, 0.58),
        hullDarkMat
      );
      bowProw.position.set(0, 0.29, hullLength * 0.48);
      bowProw.rotation.x = -0.45;
      root.add(bowProw);

      const prowCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.19, 0.06, 0.14),
        ironMat
      );
      prowCap.position.set(0, 0.45, hullLength * 0.55);
      prowCap.rotation.x = -0.45;
      root.add(prowCap);

      const cabinLanternMats: THREE.MeshBasicMaterial[] = [];
      let boatman: BoatmanRig | undefined;

      if (covered) {
        const cabinLength = hullLength * 0.58;
        const cabinWidth = hullWidth * 0.84;

        for (const side of [-1, 1]) {
          for (const pz of [-cabinLength * 0.42, 0, cabinLength * 0.42]) {
            const pillar = new THREE.Mesh(
              new THREE.BoxGeometry(0.055, 0.56, 0.055),
              hullDarkMat
            );
            pillar.position.set(side * (cabinWidth * 0.46), 0.5, pz);
            root.add(pillar);
          }

          const bench = new THREE.Mesh(
            new THREE.BoxGeometry(0.22, 0.14, cabinLength * 0.92),
            hullCedarMat
          );
          bench.position.set(side * (cabinWidth * 0.3), 0.3, 0);
          root.add(bench);

          for (let l = 0; l < 4; l++) {
            const lz = -cabinLength * 0.38 + (l / 3) * (cabinLength * 0.76);
            const lMat = new THREE.MeshBasicMaterial({
              color: 0xf6ebd8,
            });
            cabinLanternMats.push(lMat);
            const miniLantern = new THREE.Mesh(
              new THREE.CylinderGeometry(0.052, 0.048, 0.12, 8),
              lMat
            );
            miniLantern.position.set(side * (cabinWidth * 0.54), 0.71, lz);
            root.add(miniLantern);
          }
        }

        const roof = new THREE.Mesh(
          new THREE.BoxGeometry(cabinWidth + 0.24, 0.08, cabinLength + 0.28),
          roofSlateMat
        );
        roof.position.set(0, 0.82, 0);
        root.add(roof);

        const roofRidge = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.06, cabinLength + 0.32),
          hullCedarMat
        );
        roofRidge.position.set(0, 0.88, 0);
        root.add(roofRidge);
      } else {
        for (let sl = -5; sl <= 4; sl++) {
          const slat = new THREE.Mesh(
            new THREE.BoxGeometry(hullWidth * 0.74, 0.02, 0.14),
            hullHinokiMat
          );
          slat.position.set(0, 0.25, sl * 0.22);
          root.add(slat);
        }

        for (const tz of [-0.45, 0.35]) {
          const thwart = new THREE.Mesh(
            new THREE.BoxGeometry(hullWidth * 0.88, 0.05, 0.22),
            hullCedarMat
          );
          thwart.position.set(0, 0.29, tz);
          root.add(thwart);
        }

        const ropeCoil = new THREE.Mesh(
          new THREE.TorusGeometry(0.13, 0.028, 7, 14),
          ropeMat
        );
        ropeCoil.rotation.x = Math.PI / 2;
        ropeCoil.position.set(-0.14, 0.28, 0.88);
        root.add(ropeCoil);

        const cask = new THREE.Mesh(
          new THREE.CylinderGeometry(0.15, 0.14, 0.26, 12),
          ropeMat
        );
        cask.position.set(0.16, 0.38, 0.76);
        root.add(cask);

        const caskBand = new THREE.Mesh(
          new THREE.CylinderGeometry(0.155, 0.155, 0.04, 12),
          hullDarkMat
        );
        caskBand.position.set(0.16, 0.38, 0.76);
        root.add(caskBand);

        const sternDeck = new THREE.Mesh(
          new THREE.BoxGeometry(hullWidth * 0.8, 0.05, 0.65),
          hullCedarMat
        );
        sternDeck.position.set(0, 0.28, -0.98);
        root.add(sternDeck);

        const builtBoatman = buildJapaneseBoatman();
        builtBoatman.group.position.set(-0.04, 0.3, -0.96);
        builtBoatman.group.rotation.y = -0.18;
        root.add(builtBoatman.group);
        boatman = builtBoatman.rig;
      }

      const poleCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.24, hullLength * 0.42),
        new THREE.Vector3(0, 0.72, hullLength * 0.55),
        new THREE.Vector3(0, 0.86, hullLength * 0.74),
      ]);
      const poleMesh = new THREE.Mesh(
        new THREE.TubeGeometry(poleCurve, 10, 0.028, 6, false),
        ironMat
      );
      root.add(poleMesh);

      const basketY = 0.68;
      const basketZ = hullLength * 0.74;

      const basketCage = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.085, 0.22, 8, 1, true),
        ironMat
      );
      basketCage.position.set(0, basketY, basketZ);
      root.add(basketCage);

      const basketRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.15, 0.014, 6, 12),
        ironMat
      );
      basketRim.rotation.x = Math.PI / 2;
      basketRim.position.set(0, basketY + 0.11, basketZ);
      root.add(basketRim);

      const flameCore = new THREE.Mesh(
        new THREE.ConeGeometry(0.095, 0.26, 8),
        new THREE.MeshBasicMaterial({
          color: 0xfff2bd,
          transparent: true,
          opacity: 0,
        })
      );
      flameCore.position.set(0, basketY + 0.13, basketZ);
      root.add(flameCore);

      const flameOuter = new THREE.Mesh(
        new THREE.SphereGeometry(0.125, 10, 8),
        new THREE.MeshBasicMaterial({
          color: 0xff8c24,
          transparent: true,
          opacity: 0,
        })
      );
      flameOuter.position.set(0, basketY + 0.08, basketZ);
      root.add(flameOuter);

      const kagariHaloMat = new THREE.SpriteMaterial({
        map: haloTexture,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const kagariHalo = new THREE.Sprite(kagariHaloMat);
      kagariHalo.position.set(0, basketY + 0.12, basketZ);
      kagariHalo.scale.set(1.85, 1.85, 1);
      root.add(kagariHalo);

      const kagariLight = new THREE.PointLight(0xffa438, 0, 8.5, 1.5);
      kagariLight.position.set(0, basketY + 0.2, basketZ + 0.15);
      root.add(kagariLight);

      const wakeMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(hullWidth * 1.45, 3.0),
        new THREE.MeshBasicMaterial({
          map: wakeTexture,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      );
      wakeMesh.rotation.x = -Math.PI / 2;
      wakeMesh.position.set(0, -0.025, -hullLength * 0.78);
      root.add(wakeMesh);

      boats.push({
        root,
        wakeMesh,
        flameCore,
        flameOuter,
        kagariHalo,
        kagariLight,
        cabinLanternMats,
        boatman,
        zPos: startZ,
        baseX,
        speed,
        direction,
        phase,
      });
    };

    buildRiverBoat({
      baseX: -0.82,
      startZ: 2.4,
      speed: 0.52,
      direction: 1,
      phase: 0.2,
      covered: true,
      scale: 1.06,
    });
    buildRiverBoat({
      baseX: -0.84,
      startZ: -13.6,
      speed: 0.52,
      direction: 1,
      phase: 2.6,
      covered: false,
      scale: 1.02,
    });
    buildRiverBoat({
      baseX: -0.8,
      startZ: -29.6,
      speed: 0.52,
      direction: 1,
      phase: 5.0,
      covered: false,
      scale: 1.0,
    });

    buildRiverBoat({
      baseX: 0.88,
      startZ: -2.4,
      speed: 0.48,
      direction: -1,
      phase: 1.4,
      covered: false,
      scale: 1.02,
    });
    buildRiverBoat({
      baseX: 0.86,
      startZ: -24.4,
      speed: 0.48,
      direction: -1,
      phase: 3.8,
      covered: true,
      scale: 1.04,
    });

    // ------------------------------------------------------------------
    // 8. Lanternes festival Bonbori & Tōrō nagashi
    // ------------------------------------------------------------------
    const bonboriLanterns: BonboriLanternEntity[] = [];
    const bonboriPostMat = new THREE.MeshStandardMaterial({
      color: 0x26201e,
      roughness: 0.75,
    });
    const bonboriCapMat = new THREE.MeshStandardMaterial({
      color: 0x2b221e,
      roughness: 0.7,
    });

    const paperDayTint = new THREE.Color(0xffffff);
    const paperNightTint = new THREE.Color(0xffdfa0);

    const buildFestivalLantern = (x: number, z: number, idx: number) => {
      const group = new THREE.Group();
      group.position.set(x, bankTopY, z);
      scene.add(group);

      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.032, 1.52, 8),
        bonboriPostMat
      );
      post.position.y = 0.76;
      group.add(post);

      const paperMat = new THREE.MeshBasicMaterial({
        map: lanternKanjiTextures[idx % lanternKanjiTextures.length],
        color: paperDayTint.getHex(),
      });

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.36, 0.24),
        paperMat
      );
      body.position.y = 1.46;
      body.rotation.y = ((idx % 3) - 1) * 0.08;
      group.add(body);

      const topCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.03, 0.28),
        bonboriCapMat
      );
      topCap.position.y = 1.65;
      group.add(topCap);

      const bottomCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.27, 0.03, 0.27),
        bonboriCapMat
      );
      bottomCap.position.y = 1.27;
      group.add(bottomCap);

      const haloMat = new THREE.SpriteMaterial({
        map: haloTexture,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const halo = new THREE.Sprite(haloMat);
      halo.position.y = 1.46;
      halo.scale.set(1.45, 1.45, 1);
      group.add(halo);

      bonboriLanterns.push({
        paperMat,
        haloMat,
        phase: idx * 0.75,
      });
    };

    let lanternIdx = 0;
    for (let z = 8.4; z >= -32; z -= 2.45) {
      if (Math.abs(z - bridgeZ) > 1.2) {
        buildFestivalLantern(leftBankX - 0.18, z, lanternIdx++);
        buildFestivalLantern(rightBankX + 0.18, z - 0.8, lanternIdx++);
      }
    }

    const yozakuraLight1 = new THREE.PointLight(0xffbe78, 0, 18, 1.35);
    yozakuraLight1.position.set(0, 3.6, -2.0);
    scene.add(yozakuraLight1);

    const yozakuraLight2 = new THREE.PointLight(0xffb870, 0, 20, 1.35);
    yozakuraLight2.position.set(0, 3.6, -14.5);
    scene.add(yozakuraLight2);

    const toroNagashiList: ToroNagashiEntity[] = [];
    const floatWoodMat = new THREE.MeshStandardMaterial({
      color: 0x3b281e,
      roughness: 0.75,
    });

    for (let i = 0; i < 8; i++) {
      const root = new THREE.Group();
      const side = i % 2 === 0 ? -1 : 1;
      const baseX = side * (2.3 + (i % 3) * 0.14);
      const zPos = -28 + i * 4.8;
      root.position.set(baseX, waterY + 0.015, zPos);
      scene.add(root);

      const raft = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.028, 0.28),
        floatWoodMat
      );
      root.add(raft);

      const paperMat = new THREE.MeshBasicMaterial({
        color: 0xfbf5e8,
      });
      const paperBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.2, 0.18),
        paperMat
      );
      paperBody.position.y = 0.11;
      root.add(paperBody);

      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(0.21, 0.022, 0.21),
        floatWoodMat
      );
      cap.position.y = 0.22;
      root.add(cap);

      const haloMat = new THREE.SpriteMaterial({
        map: haloTexture,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const halo = new THREE.Sprite(haloMat);
      halo.position.y = 0.12;
      halo.scale.set(0.95, 0.95, 1);
      root.add(halo);

      toroNagashiList.push({
        root,
        paperMat,
        haloMat,
        zPos,
        baseX,
        speed: 0.4 + (i % 3) * 0.04,
        phase: i * 1.15,
      });
    }

    // ------------------------------------------------------------------
    // 9. Parallaxe caméra, ResizeObserver & Boucle d'animation
    // ------------------------------------------------------------------
    const pointerTarget = { x: 0, y: 0 };
    const pointerCurrent = { x: 0, y: 0 };
    let scrollProgress = 0;

    const handlePointerMove = (event: PointerEvent) => {
      if (prefersReducedMotion) return;
      pointerTarget.x =
        (event.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      pointerTarget.y =
        (event.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    };

    const handleScroll = () => {
      if (prefersReducedMotion) return;
      scrollProgress = Math.min(window.scrollY / 900, 1.2);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("scroll", handleScroll, { passive: true });

    const handleResize = () => {
      if (!container) return;
      const { width, height } = getSize();
      if (width === 0 || height === 0) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    let themeProgress = isNightRef.current ? 1 : 0;
    let simTime = 2.0;
    let rafId: number | null = null;
    let lastFrameTime = performance.now();
    const dynamicRightHandPos = new THREE.Vector3();
    const dynamicShaftDir = new THREE.Vector3();

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);

      if (document.visibilityState === "hidden") {
        lastFrameTime = now;
        return;
      }

      const rawDt = Math.min((now - lastFrameTime) / 1000, 0.05);
      lastFrameTime = now;
      const dt = prefersReducedMotion ? 0 : rawDt;
      simTime += dt;

      const targetTheme = isNightRef.current ? 1 : 0;
      const themeStep = prefersReducedMotion ? 1 : Math.min(rawDt * 2.8, 1);
      themeProgress += (targetTheme - themeProgress) * themeStep;

      renderer.toneMappingExposure = THREE.MathUtils.lerp(
        1.03,
        1.08,
        themeProgress
      );
      fog.color.copy(dayFogColor).lerp(nightFogColor, themeProgress);
      nightSkyMaterial.opacity = themeProgress;
      starMaterial.opacity =
        Math.max(0, (themeProgress - 0.35) / 0.65) * 0.82;

      hemiLight.color.copy(hemiSkyDay).lerp(hemiSkyNight, themeProgress);
      hemiLight.groundColor
        .copy(hemiGroundDay)
        .lerp(hemiGroundNight, themeProgress);
      hemiLight.intensity = THREE.MathUtils.lerp(1.3, 0.56, themeProgress);

      sunLight.color.copy(sunColorDay).lerp(sunColorNight, themeProgress);
      sunLight.intensity = THREE.MathUtils.lerp(1.2, 0.54, themeProgress);

      rimLight.color.copy(rimColorDay).lerp(rimColorNight, themeProgress);
      rimLight.intensity = THREE.MathUtils.lerp(0.5, 0.4, themeProgress);

      for (const bMat of buildingMaterials) {
        bMat.color
          .copy(buildingWallDayColor)
          .lerp(buildingWallNightColor, themeProgress);
        bMat.emissiveIntensity = themeProgress * 1.25;
      }

      waterMaterial.color
        .copy(waterDayColor)
        .lerp(waterNightColor, themeProgress);
      waterMaterial.roughness = THREE.MathUtils.lerp(0.18, 0.14, themeProgress);
      goganMat.color.copy(goganDayColor).lerp(goganNightColor, themeProgress);
      promenadeMat.color
        .copy(promenadeDayColor)
        .lerp(promenadeNightColor, themeProgress);
      copingMat.color
        .copy(copingDayColor)
        .lerp(copingNightColor, themeProgress);

      waterShimmerMat.opacity = themeProgress * 0.42;
      nightShimmerTexture.offset.y -= dt * 0.13;

      for (const sMat of sprayMaterials) {
        sMat.emissiveIntensity = themeProgress * 0.28;
      }
      yozakuraLight1.intensity = themeProgress * 7.5;
      yozakuraLight2.intensity = themeProgress * 8.0;

      pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * 0.04;
      pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * 0.04;

      if (!prefersReducedMotion) {
        camera.position.x = baseCameraPos.x + pointerCurrent.x * 0.32;
        camera.position.y =
          baseCameraPos.y - pointerCurrent.y * 0.18 - scrollProgress * 0.42;
        camera.lookAt(
          baseLookAt.x + pointerCurrent.x * 0.22,
          baseLookAt.y - scrollProgress * 0.32,
          baseLookAt.z
        );
      }

      waterTexture.offset.y -= dt * 0.11;
      waterNormalTexture.offset.y -= dt * 0.17;
      waterNormalTexture.offset.x = Math.sin(simTime * 0.22) * 0.08;

      if (!prefersReducedMotion) {
        const posAttr = waterGeo.attributes.position as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < arr.length; i += 3) {
          const vx = waterBasePositions[i];
          const vy = waterBasePositions[i + 1];
          arr[i + 2] =
            Math.sin(vy * 0.55 + simTime * 1.6) * 0.015 +
            Math.cos(vx * 1.6 + vy * 0.35 - simTime * 1.2) * 0.011;
        }
        posAttr.needsUpdate = true;
      }

      if (!prefersReducedMotion) {
        sprayBuckets.forEach((bucket, bIdx) => {
          const inst = sprayInstancedMeshes[bIdx];
          for (let i = 0; i < bucket.length; i++) {
            const item = bucket[i].meta;
            const dx = Math.sin(simTime * 1.2 + item.phase) * item.swayAmp;
            const dy =
              Math.cos(simTime * 0.95 + item.phase) * (item.swayAmp * 0.45);
            dummyObj.position.set(
              item.basePos.x + dx,
              item.basePos.y + dy,
              item.basePos.z
            );
            dummyObj.rotation.set(
              item.baseRot.x,
              item.baseRot.y + dx * 0.6,
              item.baseRot.z + dx * 0.8
            );
            dummyObj.scale.copy(item.baseScale);
            dummyObj.updateMatrix();
            inst.setMatrixAt(i, dummyObj.matrix);
          }
          inst.instanceMatrix.needsUpdate = true;
        });
      }

      for (const p of fallingPetals) {
        p.mesh.position.x +=
          (p.speedX * 0.3 + Math.sin(simTime * 0.9 + p.swayOffset) * 0.14) *
          dt;
        p.mesh.position.y -= p.speedY * dt;
        p.mesh.position.z +=
          (p.speedZ + Math.cos(simTime * 0.8 + p.swayOffset) * 0.1) * dt;

        p.mesh.rotation.x += p.rotSpeed.x * dt;
        p.mesh.rotation.y += p.rotSpeed.y * dt;
        p.mesh.rotation.z += p.rotSpeed.z * dt;

        p.mesh.material.opacity = THREE.MathUtils.lerp(
          0.88,
          0.6,
          themeProgress
        );

        if (p.mesh.position.y < waterY + 0.04 || p.mesh.position.z > 11.0) {
          p.mesh.position.x = canalCenterX + (Math.random() - 0.5) * 7.2;
          p.mesh.position.y = 3.8 + Math.random() * 2.2;
          p.mesh.position.z = -28 + Math.random() * 32;
        }
      }

      floatingPetalMat.opacity = THREE.MathUtils.lerp(
        0.86,
        0.64,
        themeProgress
      );
      if (!prefersReducedMotion) {
        for (let i = 0; i < floatingPetalsMeta.length; i++) {
          const fp = floatingPetalsMeta[i];
          fp.z += fp.speedZ * dt;
          if (fp.z > 12.0) {
            fp.z = -34.0;
          }
          dummyObj.position.set(
            fp.baseX + Math.sin(simTime * 0.7 + fp.phase) * 0.1,
            waterY + 0.012,
            fp.z
          );
          dummyObj.rotation.set(
            -Math.PI / 2,
            0,
            fp.rotY + simTime * 0.12
          );
          dummyObj.scale.setScalar(fp.scale);
          dummyObj.updateMatrix();
          floatingPetalInstanced.setMatrixAt(i, dummyObj.matrix);
        }
        floatingPetalInstanced.instanceMatrix.needsUpdate = true;
      }

      const cabinDayCol = new THREE.Color(0xf6ebd8);
      const cabinNightCol = new THREE.Color(0xffdfa0);
      for (const boat of boats) {
        boat.zPos += boat.speed * boat.direction * dt;
        if (boat.direction === 1 && boat.zPos > 14.0) {
          boat.zPos = -34.0;
        } else if (boat.direction === -1 && boat.zPos < -34.0) {
          boat.zPos = 14.0;
        }

        const bobY = Math.sin(simTime * 1.9 + boat.phase) * 0.015;
        const rollZ = Math.sin(simTime * 1.5 + boat.phase) * 0.022;
        const pitchX = Math.cos(simTime * 1.7 + boat.phase) * 0.014;

        boat.root.position.set(
          boat.baseX + Math.sin(simTime * 0.45 + boat.phase) * 0.04,
          waterY + 0.04 + bobY,
          boat.zPos
        );
        boat.root.rotation.set(
          pitchX,
          boat.direction === 1 ? 0 : Math.PI,
          rollZ
        );

        if (boat.boatman && !prefersReducedMotion) {
          const stroke = Math.sin(simTime * 2.0 + boat.phase);
          const sweep = Math.cos(simTime * 2.0 + boat.phase);

          boat.boatman.torsoGroup.rotation.y = stroke * 0.12;
          boat.boatman.torsoGroup.rotation.x = 0.06 + sweep * 0.035;

          dynamicRightHandPos.set(
            boat.boatman.rightHandBase.x + sweep * 0.012,
            boat.boatman.rightHandBase.y,
            boat.boatman.rightHandBase.z + stroke * 0.032
          );

          boat.boatman.rightHandMesh.position.copy(dynamicRightHandPos);
          alignSegmentBetweenPoints(
            boat.boatman.rightForearmMesh,
            boat.boatman.rightElbowPos,
            dynamicRightHandPos
          );

          dynamicShaftDir
            .subVectors(dynamicRightHandPos, boat.boatman.leftHandGrip)
            .normalize();
          boat.boatman.paddlePivot.quaternion.setFromUnitVectors(
            DOWN_AXIS,
            dynamicShaftDir
          );
        }

        boat.wakeMesh.material.opacity =
          THREE.MathUtils.lerp(0.76, 0.36, themeProgress) +
          Math.sin(simTime * 3 + boat.phase) * 0.08;

        for (const cMat of boat.cabinLanternMats) {
          cMat.color.copy(cabinDayCol).lerp(cabinNightCol, themeProgress);
        }

        const flicker = prefersReducedMotion
          ? 0
          : Math.sin(simTime * 9.5 + boat.phase) * 0.14 +
            Math.cos(simTime * 15.2 + boat.phase) * 0.08;

        boat.flameCore.material.opacity = themeProgress * 0.96;
        boat.flameOuter.material.opacity = themeProgress * 0.72;
        boat.kagariHalo.material.opacity =
          themeProgress * (0.62 + flicker * 0.18);

        const flameScale = 1 + flicker * 0.3;
        boat.flameCore.scale.set(1, flameScale, 1);
        boat.flameOuter.scale.setScalar(1 + flicker * 0.2);
        boat.kagariLight.intensity = themeProgress * (3.2 + flicker * 1.6);
      }

      for (const b of bonboriLanterns) {
        const pulse = prefersReducedMotion
          ? 0
          : Math.sin(simTime * 3.0 + b.phase) * 0.03;
        b.paperMat.color
          .copy(paperDayTint)
          .lerp(paperNightTint, themeProgress);
        b.haloMat.opacity = themeProgress * (0.44 + pulse);
      }

      const toroDayCol = new THREE.Color(0xf7f0e2);
      const toroNightCol = new THREE.Color(0xffe6a3);
      for (const tn of toroNagashiList) {
        tn.zPos += tn.speed * dt;
        if (tn.zPos > 12.5) {
          tn.zPos = -30.0;
        }
        tn.root.position.set(
          tn.baseX + Math.sin(simTime * 0.65 + tn.phase) * 0.08,
          waterY + 0.015 + Math.sin(simTime * 2.1 + tn.phase) * 0.008,
          tn.zPos
        );
        tn.root.rotation.y = Math.sin(simTime * 0.5 + tn.phase) * 0.18;

        const glowFlicker = prefersReducedMotion
          ? 0
          : Math.sin(simTime * 5.2 + tn.phase) * 0.04;
        tn.paperMat.color.copy(toroDayCol).lerp(toroNightCol, themeProgress);
        tn.haloMat.opacity = themeProgress * (0.48 + glowFlicker);
      }

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      motionQuery.removeEventListener("change", handleMotionChange);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("scroll", handleScroll);
      resizeObserver.disconnect();

      daySkyTexture.dispose();
      nightSkyTexture.dispose();
      haloTexture.dispose();
      sugegasaTexture.dispose();
      happiTexture.dispose();
      paddleWoodTexture.dispose();
      wakeTexture.dispose();
      buildingTextureSets.forEach((set) => {
        set.map.dispose();
        set.emissiveMap.dispose();
      });
      sakuraSprayTextures.forEach((t) => t.dispose());
      lanternKanjiTextures.forEach((t) => t.dispose());
      waterTexture.dispose();
      waterNormalTexture.dispose();
      nightShimmerTexture.dispose();
      stoneWallTexture.dispose();

      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (mesh.geometry) {
          mesh.geometry.dispose();
        }
        if (mesh.material) {
          const materials = Array.isArray(mesh.material)
            ? mesh.material
            : [mesh.material];
          for (const mat of materials) {
            mat.dispose();
          }
        }
      });

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <>
      <div
        ref={containerRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      />
      {showSfxButton && (
        <button
          type="button"
          onClick={handleSfxButtonClick}
          aria-pressed={activeSfx}
          aria-label={
            activeSfx
              ? "Désactiver l'ambiance sonore Sakura"
              : "Activer l'ambiance sonore Sakura"
          }
          className={`pointer-events-auto fixed bottom-5 right-5 z-20 inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium tracking-wide shadow-sm backdrop-blur-md transition-all duration-300 ${
            isNightMode
              ? activeSfx
                ? "border-amber-200/40 bg-[#182c4e]/85 text-amber-100 hover:bg-[#1f3761]"
                : "border-white/15 bg-[#111d33]/75 text-slate-200 hover:bg-[#182947]/85"
              : activeSfx
                ? "border-rose-300/70 bg-[#fff5f7]/90 text-[#592634] hover:bg-[#ffe9ee]"
                : "border-[#2c1d18]/15 bg-[#fbf7f0]/80 text-[#2c1d18] hover:bg-[#fbf7f0]"
          }`}
        >
          <span className="relative flex h-2 w-2">
            {activeSfx && (
              <span
                className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${
                  isNightMode ? "bg-amber-300" : "bg-rose-400"
                }`}
              />
            )}
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${
                activeSfx
                  ? isNightMode
                    ? "bg-amber-300"
                    : "bg-rose-500"
                  : isNightMode
                    ? "bg-slate-400"
                    : "bg-[#2c1d18]/40"
              }`}
            />
          </span>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {activeSfx ? (
              <>
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </>
            ) : (
              <>
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </>
            )}
          </svg>
          <span>SFX Sakura</span>
        </button>
      )}
    </>
  );
}
"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Moon, Sun, Volume2, VolumeX } from "lucide-react";
import { JapaneseSoundscape } from "./japaneseSoundscape";
import { LandingLanguageSwitcher } from "../shared/LandingLanguageSwitcher";
import { useTranslation } from "@/hooks/useTranslation";

export interface ZenGardenCanvasProps {
  isNightMode?: boolean;
  onToggleNightMode?: () => void;
  isSoundEnabled?: boolean;
  onToggleSound?: (enabled: boolean) => void;
  showSoundButton?: boolean;
}

interface WaterRipple {
  mesh: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  age: number;
  maxAge: number;
  maxScale: number;
}

interface FallingDrop {
  mesh: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  velocity: THREE.Vector3;
  age: number;
  maxAge: number;
}

interface KakonOnomatopoeia {
  sprite: THREE.Sprite;
  material: THREE.SpriteMaterial;
  texture: THREE.CanvasTexture;
  startPos: THREE.Vector3;
  age: number;
  maxAge: number;
}

interface KoiEntity {
  root: THREE.Group;
  midBody: THREE.Group;
  tailGroup: THREE.Group;
  curve: THREE.CatmullRomCurve3;
  progress: number;
  speed: number;
  swimPhase: number;
  curiosityBlend: number;
  orbitAngle: number;
  orbitRadius: number;
  curiousPos: THREE.Vector3;
}

interface PetalEntity {
  mesh: THREE.Mesh<THREE.ShapeGeometry, THREE.MeshBasicMaterial>;
  speedX: number;
  speedY: number;
  speedZ: number;
  rotSpeed: THREE.Vector3;
  swayOffset: number;
}

interface FireflyEntity {
  mesh: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  basePos: THREE.Vector3;
  phase: number;
  radiusX: number;
  radiusY: number;
  radiusZ: number;
}

interface RidgeEntity {
  material: THREE.MeshLambertMaterial;
  dayColor: THREE.Color;
  nightColor: THREE.Color;
}

function createKakonTexture(isNight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, 512, 256);
    ctx.save();

    ctx.translate(256, 132);
    ctx.rotate(-0.07);

    ctx.font =
      '700 94px "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", Georgia, serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.lineJoin = "round";
    ctx.lineWidth = 14;
    ctx.strokeStyle = isNight
      ? "rgba(15, 23, 42, 0.92)"
      : "rgba(251, 247, 240, 0.95)";
    ctx.strokeText("カコン", 0, 0);

    ctx.fillStyle = isNight ? "#F0545B" : "#C53D43";
    ctx.fillText("カコン", 0, 0);

    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function ZenGardenCanvas({
  isNightMode = false,
  onToggleNightMode,
  isSoundEnabled,
  onToggleSound,
  showSoundButton = true,
}: ZenGardenCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sfxControlRef = useRef<HTMLDivElement | null>(null);
  const [internalSoundEnabled, setInternalSoundEnabled] = useState<boolean>(
    Boolean(isSoundEnabled)
  );
  const [sfxVolume, setSfxVolume] = useState<number>(0.28);
  const { t } = useTranslation();

  const effectiveSoundEnabled =
    typeof isSoundEnabled === "boolean" ? isSoundEnabled : internalSoundEnabled;

  const isNightRef = useRef<boolean>(isNightMode);
  const isSoundRef = useRef<boolean>(effectiveSoundEnabled);
  const volumeRef = useRef<number>(sfxVolume);
  const soundscapeRef = useRef<JapaneseSoundscape | null>(null);

  const handleToggleSound = () => {
    const nextValue = !effectiveSoundEnabled;
    if (typeof isSoundEnabled !== "boolean") {
      setInternalSoundEnabled(nextValue);
    }
    onToggleSound?.(nextValue);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextVolume = parseFloat(e.target.value);
    setSfxVolume(nextVolume);
    volumeRef.current = nextVolume;
    soundscapeRef.current?.setVolume(nextVolume);
  };

  useEffect(() => {
    isNightRef.current = isNightMode;
    soundscapeRef.current?.setNightMode(isNightMode);
  }, [isNightMode]);

  useEffect(() => {
    isSoundRef.current = effectiveSoundEnabled;
    const scape = soundscapeRef.current;
    if (!scape) return;

    if (effectiveSoundEnabled) {
      scape.setNightMode(isNightRef.current);
      scape.start();
    } else {
      scape.stop();
    }
  }, [effectiveSoundEnabled]);

  useEffect(() => {
    const controlEl = sfxControlRef.current;
    if (!controlEl || !effectiveSoundEnabled) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const delta = e.deltaY < 0 ? 0.05 : -0.05;
      setSfxVolume((prev) => {
        const nextVolume =
          Math.round(Math.min(1, Math.max(0.05, prev + delta)) * 100) / 100;
        volumeRef.current = nextVolume;
        soundscapeRef.current?.setVolume(nextVolume);
        return nextVolume;
      });
    };

    controlEl.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      controlEl.removeEventListener("wheel", handleWheel);
    };
  }, [effectiveSoundEnabled]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let furinWindImpulse = 0;
    let furinSpinImpulse = 0;
    let furinShimmer = 0;

    const soundscape = new JapaneseSoundscape({
      onFurinGust: () => {
        furinWindImpulse = Math.max(furinWindImpulse, 0.24);
      },
    });
    soundscape.setNightMode(isNightRef.current);
    soundscape.setVolume(volumeRef.current);
    soundscapeRef.current = soundscape;

    if (isSoundRef.current) {
      soundscape.start();
    }

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let prefersReducedMotion = motionQuery.matches;
    const handleMotionChange = (e: MediaQueryListEvent) => {
      prefersReducedMotion = e.matches;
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
      soundscape.dispose();
      soundscapeRef.current = null;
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
    renderer.toneMappingExposure = 1.06;
    container.appendChild(renderer.domElement);

    // ------------------------------------------------------------------
    // 1. ScÃ¨ne, CamÃ©ra & Brume atmosphÃ©rique
    // ------------------------------------------------------------------
    const dayFogColor = new THREE.Color(0xf5efe6);
    const nightFogColor = new THREE.Color(0x1b2b48);

    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2(dayFogColor.getHex(), 0.02);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(38, initW / initH, 0.1, 120);
    const baseCameraPos = new THREE.Vector3(0.4, 2.55, 11.2);
    const baseLookAt = new THREE.Vector3(0.2, 1.15, -3.5);
    camera.position.copy(baseCameraPos);
    camera.lookAt(baseLookAt);

    const hemiSkyDay = new THREE.Color(0xfffdf8);
    const hemiSkyNight = new THREE.Color(0x5578ad);
    const hemiGroundDay = new THREE.Color(0xcbd5e1);
    const hemiGroundNight = new THREE.Color(0x1f2f4a);

    const hemiLight = new THREE.HemisphereLight(
      hemiSkyDay.getHex(),
      hemiGroundDay.getHex(),
      1.35
    );
    scene.add(hemiLight);

    const sunColorDay = new THREE.Color(0xfff5e4);
    const sunColorNight = new THREE.Color(0xa8c7f2);
    const sunLight = new THREE.DirectionalLight(sunColorDay.getHex(), 1.35);
    sunLight.position.set(12, 18, 10);
    scene.add(sunLight);

    const rimColorDay = new THREE.Color(0xdce8f2);
    const rimColorNight = new THREE.Color(0x6389c4);
    const rimLight = new THREE.DirectionalLight(rimColorDay.getHex(), 0.55);
    rimLight.position.set(-10, 8, -12);
    scene.add(rimLight);

    // ------------------------------------------------------------------
    // 2. Ciel jour/nuit, Ã‰toiles & NyÅ«dÅgumo (å…¥é“é›²)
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
      [0.0, "#C9DCEB"],
      [0.45, "#E3ECF2"],
      [0.82, "#F6F0E6"],
      [1.0, "#FBF7F0"],
    ]);

    const nightSkyTexture = buildGradientTexture([
      [0.0, "#101C33"],
      [0.45, "#192A4A"],
      [0.82, "#22375E"],
      [1.0, "#2B436E"],
    ]);

    const daySkyBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(130, 56),
      new THREE.MeshBasicMaterial({
        map: daySkyTexture,
        fog: false,
        depthWrite: false,
      })
    );
    daySkyBackdrop.position.set(0, 12, -46);
    scene.add(daySkyBackdrop);

    const nightSkyMaterial = new THREE.MeshBasicMaterial({
      map: nightSkyTexture,
      fog: false,
      depthWrite: false,
      transparent: true,
      opacity: 0,
    });
    const nightSkyBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(130, 56),
      nightSkyMaterial
    );
    nightSkyBackdrop.position.set(0, 12, -45.8);
    scene.add(nightSkyBackdrop);

    const starCount = 95;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 90;
      starPositions[i * 3 + 1] = 4.5 + Math.random() * 19;
      starPositions[i * 3 + 2] = -44.5;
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

    const cloudHighlightDay = new THREE.Color(0xfffdf9);
    const cloudHighlightNight = new THREE.Color(0x3f5882);
    const cloudEmissiveDay = new THREE.Color(0xfbf7f0);
    const cloudEmissiveNight = new THREE.Color(0x223452);

    const cloudHighlightMat = new THREE.MeshLambertMaterial({
      color: cloudHighlightDay.getHex(),
      emissive: cloudEmissiveDay.getHex(),
      emissiveIntensity: 0.28,
      fog: true,
    });

    const cloudShadowDay = new THREE.Color(0xd0deea);
    const cloudShadowNight = new THREE.Color(0x233552);
    const cloudShadowMat = new THREE.MeshLambertMaterial({
      color: cloudShadowDay.getHex(),
      fog: true,
    });

    interface CloudCluster {
      group: THREE.Group;
      speed: number;
      wrapLimit: number;
    }
    const cloudClusters: CloudCluster[] = [];

    const createNyudogumo = (
      x: number,
      y: number,
      z: number,
      scale: number,
      speed: number
    ) => {
      const group = new THREE.Group();
      group.position.set(x, y, z);
      group.scale.setScalar(scale);

      const basePuffs: [number, number, number, number][] = [
        [-2.8, 0.0, 0.0, 1.45],
        [-1.3, 0.25, 0.3, 1.75],
        [0.4, 0.15, -0.2, 1.85],
        [2.1, 0.05, 0.2, 1.55],
        [3.4, -0.15, -0.1, 1.2],
      ];
      for (const [px, py, pz, r] of basePuffs) {
        const puff = new THREE.Mesh(
          new THREE.IcosahedronGeometry(r, 2),
          cloudShadowMat
        );
        puff.scale.set(1.25, 0.72, 0.9);
        puff.position.set(px, py, pz);
        group.add(puff);
      }

      const towerPuffs: [number, number, number, number][] = [
        [-1.4, 1.45, 0.15, 1.55],
        [0.1, 1.75, 0.25, 1.8],
        [1.5, 1.35, 0.0, 1.4],
        [-0.7, 2.9, 0.1, 1.45],
        [0.65, 3.2, 0.2, 1.6],
        [0.0, 4.45, 0.12, 1.35],
        [-0.35, 5.4, 0.05, 0.95],
      ];
      for (const [px, py, pz, r] of towerPuffs) {
        const puff = new THREE.Mesh(
          new THREE.IcosahedronGeometry(r, 2),
          cloudHighlightMat
        );
        puff.position.set(px, py, pz);
        group.add(puff);
      }

      scene.add(group);
      cloudClusters.push({ group, speed, wrapLimit: 36 });
    };

    createNyudogumo(7.8, 4.6, -34, 1.25, 0.14);
    createNyudogumo(-12.5, 5.2, -38, 1.05, 0.1);
    createNyudogumo(22.0, 4.2, -36, 0.95, 0.12);

    // ------------------------------------------------------------------
    // 3. Relief lointain prolongÃ© Ã  gauche, Pagode (äº”é‡å¡”) & Torii (é³¥å±…)
    // ------------------------------------------------------------------
    const ridgeEntities: RidgeEntity[] = [];

    const createRidge = (
      x: number,
      y: number,
      z: number,
      rx: number,
      ry: number,
      dayHex: number,
      nightHex: number
    ) => {
      const material = new THREE.MeshLambertMaterial({ color: dayHex });
      const hill = new THREE.Mesh(
        new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
        material
      );
      hill.scale.set(rx, ry, 5.5);
      hill.position.set(x, y, z);
      scene.add(hill);
      ridgeEntities.push({
        material,
        dayColor: new THREE.Color(dayHex),
        nightColor: new THREE.Color(nightHex),
      });
    };

    // Colline principale de gauche (sommet en x = -6.0 pour la pagode)
    // + prolongements des deux crÃªtes vers l'extrÃªme gauche pour combler tout vide
    createRidge(-6.0, -1.6, -26, 17, 5.6, 0xb8c7c2, 0x243754);
    createRidge(-22.5, -1.65, -26.8, 22, 4.5, 0xb8c7c2, 0x243754);
    createRidge(11.5, -1.7, -24, 20, 4.9, 0xc3d0cb, 0x2a3f5e);

    createRidge(-3.5, -1.65, -15, 14, 3.3, 0x9eb0a9, 0x1e304a);
    createRidge(-17.5, -1.68, -15.6, 18, 2.75, 0x9eb0a9, 0x1e304a);
    createRidge(8.5, -1.7, -14, 13, 2.8, 0xa8b9b2, 0x223552);

    const pagodaGroup = new THREE.Group();
    pagodaGroup.position.set(-6.0, 4.12, -26);
    pagodaGroup.scale.setScalar(0.84);
    const pagodaMat = new THREE.MeshLambertMaterial({ color: 0x7b8c98 });
    const pagodaRoofMat = new THREE.MeshLambertMaterial({ color: 0x5d6e7a });

    const pagodaBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.6, 1.5),
      pagodaMat
    );
    pagodaGroup.add(pagodaBase);

    for (let tier = 0; tier < 5; tier++) {
      const ratio = 1 - tier * 0.11;
      const yOffset = 0.55 + tier * 0.68;

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.05 * ratio, 0.42, 1.05 * ratio),
        pagodaMat
      );
      body.position.y = yOffset;
      pagodaGroup.add(body);

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(1.38 * ratio, 0.34, 4),
        pagodaRoofMat
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.y = yOffset + 0.34;
      pagodaGroup.add(roof);
    }

    const sorin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.06, 1.25, 8),
      pagodaRoofMat
    );
    sorin.position.y = 4.35;
    pagodaGroup.add(sorin);
    scene.add(pagodaGroup);

    const toriiGroup = new THREE.Group();
    toriiGroup.position.set(1.5, 0.08, -10.6);
    toriiGroup.rotation.y = -0.08;
    toriiGroup.scale.setScalar(0.92);

    const vermilionMat = new THREE.MeshStandardMaterial({
      color: 0xc53d43,
      roughness: 0.55,
      metalness: 0.05,
    });
    const darkBaseMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.7,
    });

    const leftPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.13, 2.65, 14),
      vermilionMat
    );
    leftPillar.position.set(-0.92, 1.32, 0);
    leftPillar.rotation.z = -0.035;
    toriiGroup.add(leftPillar);

    const rightPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.13, 2.65, 14),
      vermilionMat
    );
    rightPillar.position.set(0.92, 1.32, 0);
    rightPillar.rotation.z = 0.035;
    toriiGroup.add(rightPillar);

    for (const px of [-0.95, 0.95]) {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.17, 0.34, 14),
        darkBaseMat
      );
      base.position.set(px, 0.17, 0);
      toriiGroup.add(base);
    }

    const shimaki = new THREE.Mesh(
      new THREE.BoxGeometry(2.75, 0.14, 0.22),
      vermilionMat
    );
    shimaki.position.set(0, 2.55, 0);
    toriiGroup.add(shimaki);

    const kasagiCenter = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.13, 0.28),
      darkBaseMat
    );
    kasagiCenter.position.set(0, 2.67, 0);
    toriiGroup.add(kasagiCenter);

    for (const dir of [-1, 1]) {
      const wing = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.12, 0.27),
        darkBaseMat
      );
      wing.position.set(dir * 1.32, 2.71, 0);
      wing.rotation.z = dir * 0.14;
      toriiGroup.add(wing);
    }

    const nuki = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 0.12, 0.14),
      vermilionMat
    );
    nuki.position.set(0, 2.02, 0);
    toriiGroup.add(nuki);

    const gakuzuka = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.45, 0.16),
      vermilionMat
    );
    gakuzuka.position.set(0, 2.28, 0);
    toriiGroup.add(gakuzuka);

    scene.add(toriiGroup);

    // ------------------------------------------------------------------
    // 4. Premier plan : Sol Ã©tendu, Bassin zen, Pierres, Lanterne & KoÃ¯
    // ------------------------------------------------------------------
    const groundDayColor = new THREE.Color(0xe9e2d4);
    const groundNightColor = new THREE.Color(0x23334c);
    const groundMaterial = new THREE.MeshLambertMaterial({
      color: groundDayColor.getHex(),
    });
    const groundPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 64),
      groundMaterial
    );
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.set(0, -1.52, -10);
    scene.add(groundPlane);

    const pondY = -1.46;
    const pondCenter = new THREE.Vector3(2.35, pondY, 1.6);
    const pondRadiusX = 4.35 * 1.25; // 5.4375
    const pondRadiusZ = 4.35 * 0.85; // 3.6975

    const pondDayColor = new THREE.Color(0xc2d8e2);
    const pondNightColor = new THREE.Color(0x1e3654);
    const pondMaterial = new THREE.MeshStandardMaterial({
      color: pondDayColor.getHex(),
      roughness: 0.2,
      metalness: 0.08,
      transparent: true,
      opacity: 0.9,
    });
    const pondWater = new THREE.Mesh(
      new THREE.CircleGeometry(4.35, 64),
      pondMaterial
    );
    pondWater.rotation.x = -Math.PI / 2;
    pondWater.scale.set(1.25, 0.85, 1);
    pondWater.position.copy(pondCenter);
    scene.add(pondWater);

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.78,
    });
    const darkStoneMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.85,
    });

    const rimStonesCount = 24;
    for (let i = 0; i < rimStonesCount; i++) {
      const angle = (i / rimStonesCount) * Math.PI * 2;
      const rx = pondCenter.x + Math.cos(angle) * 5.35;
      const rz = pondCenter.z + Math.sin(angle) * 3.62;
      const stone = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.28 + (i % 3) * 0.1, 1),
        i % 2 === 0 ? stoneMat : darkStoneMat
      );
      stone.scale.set(1.35, 0.58, 1.1);
      stone.position.set(rx, pondY + 0.04, rz);
      stone.rotation.y = angle * 1.7;
      scene.add(stone);
    }

    const toroGroup = new THREE.Group();
    toroGroup.position.set(5.45, pondY, -0.85);
    toroGroup.scale.setScalar(0.92);

    const toroStoneMat = new THREE.MeshStandardMaterial({
      color: 0x7c8794,
      roughness: 0.78,
    });
    const fireCoreDay = new THREE.Color(0xf3d58d);
    const fireCoreNight = new THREE.Color(0xfff1bf);
    const toroGlowMat = new THREE.MeshBasicMaterial({
      color: fireCoreDay.getHex(),
    });

    const toroFoot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.44, 0.24, 6),
      toroStoneMat
    );
    toroFoot.position.y = 0.12;
    toroGroup.add(toroFoot);

    const toroShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.21, 0.72, 8),
      toroStoneMat
    );
    toroShaft.position.y = 0.58;
    toroGroup.add(toroShaft);

    const toroPlatform = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.26, 0.16, 6),
      toroStoneMat
    );
    toroPlatform.position.y = 1.0;
    toroGroup.add(toroPlatform);

    const fireCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.17, 0.3, 6),
      toroGlowMat
    );
    fireCore.position.y = 1.22;
    toroGroup.add(fireCore);

    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      const strut = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.3, 0.05),
        toroStoneMat
      );
      strut.position.set(Math.cos(a) * 0.22, 1.22, Math.sin(a) * 0.22);
      toroGroup.add(strut);
    }

    const toroRoof = new THREE.Mesh(
      new THREE.ConeGeometry(0.56, 0.34, 6),
      toroStoneMat
    );
    toroRoof.position.y = 1.52;
    toroGroup.add(toroRoof);

    const toroFinial = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 10, 10),
      toroStoneMat
    );
    toroFinial.position.y = 1.72;
    toroGroup.add(toroFinial);

    const haloCanvas = document.createElement("canvas");
    haloCanvas.width = 128;
    haloCanvas.height = 128;
    const haloCtx = haloCanvas.getContext("2d");
    if (haloCtx) {
      const rad = haloCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
      rad.addColorStop(0.0, "rgba(255, 240, 184, 1)");
      rad.addColorStop(0.28, "rgba(255, 200, 96, 0.65)");
      rad.addColorStop(0.65, "rgba(245, 162, 54, 0.24)");
      rad.addColorStop(1.0, "rgba(217, 130, 43, 0)");
      haloCtx.fillStyle = rad;
      haloCtx.fillRect(0, 0, 128, 128);
    }
    const haloTexture = new THREE.CanvasTexture(haloCanvas);
    haloTexture.colorSpace = THREE.SRGBColorSpace;
    const lanternHaloMat = new THREE.SpriteMaterial({
      map: haloTexture,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const lanternHalo = new THREE.Sprite(lanternHaloMat);
    lanternHalo.position.set(0, 1.22, 0);
    lanternHalo.scale.set(4.5, 4.5, 1);
    toroGroup.add(lanternHalo);

    scene.add(toroGroup);

    const waterGlowMat = new THREE.MeshBasicMaterial({
      map: haloTexture,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const waterLanternGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 5.2),
      waterGlowMat
    );
    waterLanternGlow.rotation.x = -Math.PI / 2;
    waterLanternGlow.position.set(4.0, pondY + 0.008, 0.55);
    scene.add(waterLanternGlow);

    const lanternPointLight = new THREE.PointLight(0xffc466, 0, 34, 1.15);
    lanternPointLight.position.set(5.45, pondY + 1.35, -0.85);
    scene.add(lanternPointLight);

    const pondReflectionLight = new THREE.PointLight(0xffb84d, 0, 24, 1.2);
    pondReflectionLight.position.set(3.2, pondY + 0.95, 1.35);
    scene.add(pondReflectionLight);

    const gardenWarmFillLight = new THREE.PointLight(0xf6ad3c, 0, 20, 1.25);
    gardenWarmFillLight.position.set(0.8, pondY + 1.25, 2.4);
    scene.add(gardenWarmFillLight);

    // Carpes KoÃ¯ (boucle habituelle + attraction curieuse au survol statique)
    const koiEntities: KoiEntity[] = [];

    const buildKoi = (
      primaryHex: number,
      spotHex: number,
      points: THREE.Vector3[],
      speed: number,
      scale: number,
      phase: number,
      index: number
    ) => {
      const root = new THREE.Group();
      root.scale.setScalar(scale);

      const primaryMat = new THREE.MeshStandardMaterial({
        color: primaryHex,
        roughness: 0.35,
      });
      const spotMat = new THREE.MeshStandardMaterial({
        color: spotHex,
        roughness: 0.35,
      });
      const finMat = new THREE.MeshBasicMaterial({
        color: primaryHex,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      });

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 14, 10),
        primaryMat
      );
      head.scale.set(0.85, 0.55, 1.55);
      head.position.set(0, 0, 0.14);
      root.add(head);

      const dorsalSpot = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 12, 8),
        spotMat
      );
      dorsalSpot.scale.set(0.85, 0.45, 1.15);
      dorsalSpot.position.set(0, 0.04, 0.12);
      root.add(dorsalSpot);

      for (const side of [-1, 1]) {
        const pec = new THREE.Mesh(new THREE.CircleGeometry(0.12, 10), finMat);
        pec.rotation.x = -Math.PI / 2;
        pec.rotation.z = side * 0.45;
        pec.scale.set(1.3, 0.55, 1);
        pec.position.set(side * 0.15, -0.02, 0.08);
        root.add(pec);
      }

      const midBody = new THREE.Group();
      midBody.position.set(0, 0, -0.05);
      const midMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 12, 10),
        primaryMat
      );
      midMesh.scale.set(0.75, 0.5, 1.45);
      midMesh.position.set(0, 0, -0.1);
      midBody.add(midMesh);

      const midSpot = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 10, 8),
        spotMat
      );
      midSpot.scale.set(0.78, 0.42, 1.0);
      midSpot.position.set(0, 0.035, -0.09);
      midBody.add(midSpot);
      root.add(midBody);

      const tailGroup = new THREE.Group();
      tailGroup.position.set(0, 0, -0.24);
      const tailFin = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.26, 4),
        finMat
      );
      tailFin.rotation.x = -Math.PI / 2;
      tailFin.scale.set(0.35, 1, 1.2);
      tailFin.position.set(0, 0.01, -0.12);
      tailGroup.add(tailFin);
      midBody.add(tailGroup);

      const curve = new THREE.CatmullRomCurve3(points, true, "catmullrom", 0.5);
      const startPos = curve.getPointAt(phase % 1);
      root.position.copy(startPos);
      scene.add(root);

      koiEntities.push({
        root,
        midBody,
        tailGroup,
        curve,
        progress: phase % 1,
        speed,
        swimPhase: phase * Math.PI * 2,
        curiosityBlend: 0,
        orbitAngle: (index * Math.PI * 2) / 3,
        orbitRadius: 0.42 + index * 0.14,
        curiousPos: startPos.clone(),
      });
    };

    buildKoi(
      0xfaf8f5,
      0xc53d43,
      [
        new THREE.Vector3(0.8, pondY - 0.04, 1.2),
        new THREE.Vector3(2.4, pondY - 0.04, 0.3),
        new THREE.Vector3(4.3, pondY - 0.04, 1.1),
        new THREE.Vector3(3.6, pondY - 0.04, 2.7),
        new THREE.Vector3(1.5, pondY - 0.04, 2.6),
      ],
      0.036,
      1.05,
      0.1,
      0
    );

    buildKoi(
      0xc9a959,
      0xfaf8f5,
      [
        new THREE.Vector3(3.9, pondY - 0.05, 1.8),
        new THREE.Vector3(2.7, pondY - 0.05, 3.0),
        new THREE.Vector3(1.1, pondY - 0.05, 2.1),
        new THREE.Vector3(1.8, pondY - 0.05, 0.7),
        new THREE.Vector3(3.4, pondY - 0.05, 0.8),
      ],
      0.029,
      0.92,
      0.55,
      1
    );

    buildKoi(
      0xfaf8f5,
      0xc53d43,
      [
        new THREE.Vector3(2.0, pondY - 0.045, 1.9),
        new THREE.Vector3(3.2, pondY - 0.045, 1.4),
        new THREE.Vector3(3.1, pondY - 0.045, 2.4),
        new THREE.Vector3(1.9, pondY - 0.045, 2.3),
      ],
      0.032,
      0.84,
      0.82,
      2
    );

    // ------------------------------------------------------------------
    // 5. Shishi-odoshi (é¹¿å¨ã—) en bambou animÃ© + Contact rÃ©el sur la pierre
    // ------------------------------------------------------------------
    const shishiRoot = new THREE.Group();
    shishiRoot.position.set(0.35, pondY + 0.02, 2.65);
    shishiRoot.rotation.y = -0.35;
    scene.add(shishiRoot);

    const bambooMat = new THREE.MeshStandardMaterial({
      color: 0x6f8b52,
      roughness: 0.48,
      metalness: 0.04,
    });
    const bambooNodeMat = new THREE.MeshStandardMaterial({
      color: 0x556b3e,
      roughness: 0.6,
    });
    const bambooInnerMat = new THREE.MeshStandardMaterial({
      color: 0xd8cfa8,
      roughness: 0.7,
    });

    for (const zOffset of [-0.24, 0.24]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.062, 1.05, 12),
        bambooMat
      );
      post.position.set(0, 0.52, zOffset);
      shishiRoot.add(post);

      const nodeRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.06, 0.012, 8, 16),
        bambooNodeMat
      );
      nodeRing.rotation.x = Math.PI / 2;
      nodeRing.position.set(0, 0.45, zOffset);
      shishiRoot.add(nodeRing);
    }

    const PIVOT_Y = 0.86;
    const axle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.62, 10),
      bambooNodeMat
    );
    axle.rotation.x = Math.PI / 2;
    axle.position.set(0, PIVOT_Y, 0);
    shishiRoot.add(axle);

    const strikeStoneBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.36, 0.16, 12),
      stoneMat
    );
    strikeStoneBase.scale.set(1.2, 1, 1.15);
    strikeStoneBase.position.set(-0.5, 0.08, 0);
    shishiRoot.add(strikeStoneBase);

    const strikeStone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.28, 0.38, 12),
      darkStoneMat
    );
    strikeStone.scale.set(1.15, 1, 1.05);
    strikeStone.position.set(-0.5, 0.29, 0);
    shishiRoot.add(strikeStone);

    const spoutPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.058, 1.48, 12),
      bambooMat
    );
    spoutPost.position.set(0.95, 0.74, -0.18);
    shishiRoot.add(spoutPost);

    const spoutPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.046, 0.68, 12),
      bambooMat
    );
    spoutPipe.rotation.z = Math.PI / 2 - 0.12;
    spoutPipe.position.set(0.68, 1.38, -0.05);
    shishiRoot.add(spoutPipe);

    const STREAM_X = 0.355;
    const STREAM_TOP_Y = 1.385;
    const TUBE_CONTACT_Y_OFFSET = 0.052;
    const TUBE_MAX_LOCAL_X = 0.78;

    const waterStreamMat = new THREE.MeshBasicMaterial({
      color: 0xe6f3f8,
      transparent: true,
      opacity: 0.78,
    });
    const waterStream = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.014, 1, 8),
      waterStreamMat
    );
    waterStream.position.set(STREAM_X, 1.14, 0);
    shishiRoot.add(waterStream);

    const bambooPivot = new THREE.Group();
    bambooPivot.position.set(0, PIVOT_Y, 0);
    shishiRoot.add(bambooPivot);

    const mainTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.076, 1.46, 16),
      bambooMat
    );
    mainTube.rotation.z = -Math.PI / 2;
    mainTube.position.set(0.06, 0, 0);
    bambooPivot.add(mainTube);

    const backCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.076, 0.076, 0.03, 16),
      bambooNodeMat
    );
    backCap.rotation.z = -Math.PI / 2;
    backCap.position.set(-0.67, 0, 0);
    bambooPivot.add(backCap);

    for (const nx of [-0.42, 0.12, 0.56]) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.076, 0.012, 8, 18),
        bambooNodeMat
      );
      ring.rotation.y = Math.PI / 2;
      ring.position.set(nx, 0, 0);
      bambooPivot.add(ring);
    }

    const mouthCap = new THREE.Mesh(
      new THREE.CircleGeometry(0.066, 16),
      bambooInnerMat
    );
    mouthCap.rotation.y = Math.PI / 2;
    mouthCap.position.set(0.791, 0, 0);
    bambooPivot.add(mouthCap);

    const innerWater = new THREE.Mesh(
      new THREE.CylinderGeometry(0.058, 0.058, 0.55, 12),
      new THREE.MeshBasicMaterial({ color: 0xaed4e6 })
    );
    innerWater.rotation.z = -Math.PI / 2;
    innerWater.position.set(0.48, 0, 0);
    bambooPivot.add(innerWater);

    const activeRipples: WaterRipple[] = [];
    const fallingDrops: FallingDrop[] = [];
    const activeOnomatopoeias: KakonOnomatopoeia[] = [];
    let themeProgress = isNightRef.current ? 1 : 0;

    const spawnKakonOnomatopoeia = () => {
      const texture = createKakonTexture(isNightRef.current);
      const material = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        opacity: 1,
        depthTest: false,
        fog: false,
      });
      const sprite = new THREE.Sprite(material);

      const hitWorld = new THREE.Vector3(-0.56, 0.76, 0.08);
      shishiRoot.localToWorld(hitWorld);
      sprite.position.copy(hitWorld);
      sprite.scale.set(0.35, 0.175, 1);
      scene.add(sprite);

      activeOnomatopoeias.push({
        sprite,
        material,
        texture,
        startPos: hitWorld.clone(),
        age: 0,
        maxAge: 1.65,
      });
    };

    const spawnRipple = (worldX: number, worldZ: number, maxScale = 1.65) => {
      const ringGeo = new THREE.RingGeometry(0.08, 0.13, 36);
      const ringColor = new THREE.Color(0xffffff).lerp(
        new THREE.Color(0xffe7ab),
        themeProgress
      );
      const ringMat = new THREE.MeshBasicMaterial({
        color: ringColor,
        transparent: true,
        opacity: 0.74,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(worldX, pondY + 0.012, worldZ);
      scene.add(ring);
      activeRipples.push({
        mesh: ring,
        age: 0,
        maxAge: 2.3,
        maxScale,
      });
    };

    const spawnPourDrops = () => {
      const tipWorld = new THREE.Vector3(0.79, 0, 0);
      bambooPivot.localToWorld(tipWorld);

      for (let i = 0; i < 4; i++) {
        const drop = new THREE.Mesh(
          new THREE.SphereGeometry(0.024, 8, 8),
          new THREE.MeshBasicMaterial({
            color: 0xe6f3f8,
            transparent: true,
            opacity: 0.85,
          })
        );
        drop.position.set(
          tipWorld.x + (Math.random() - 0.5) * 0.06,
          tipWorld.y - 0.02,
          tipWorld.z + (Math.random() - 0.5) * 0.06
        );
        scene.add(drop);
        fallingDrops.push({
          mesh: drop,
          velocity: new THREE.Vector3(
            0.18 + Math.random() * 0.15,
            -0.35 - Math.random() * 0.25,
            (Math.random() - 0.5) * 0.12
          ),
          age: 0,
          maxAge: 0.65,
        });
      }
    };

    // ------------------------------------------------------------------
    // 6. Carillon FÅ«rin (é¢¨éˆ´) cliquable, PÃ©tales de Sakura & Lucioles (è›)
    // ------------------------------------------------------------------
    const furinAnchor = new THREE.Group();
    furinAnchor.position.set(3.45, 2.75, 5.4);
    scene.add(furinAnchor);

    const eaveBeam = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.14, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.8 })
    );
    eaveBeam.position.set(0.75, 0.34, 0);
    furinAnchor.add(eaveBeam);

    const cordTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, 0.28, 6),
      new THREE.MeshBasicMaterial({ color: 0x475569 })
    );
    cordTop.position.set(0, 0.14, 0);
    furinAnchor.add(cordTop);

    const furinBellPivot = new THREE.Group();
    furinBellPivot.position.set(0, 0, 0);
    furinAnchor.add(furinBellPivot);

    const glassDomeMat = new THREE.MeshStandardMaterial({
      color: 0xe2f1f8,
      emissive: 0xffe49e,
      emissiveIntensity: 0,
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
    });
    const glassDome = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.16,
        20,
        14,
        0,
        Math.PI * 2,
        0,
        Math.PI * 0.62
      ),
      glassDomeMat
    );
    glassDome.position.y = -0.14;
    furinBellPivot.add(glassDome);

    const bellRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.148, 0.008, 8, 24),
      vermilionMat
    );
    bellRim.rotation.x = Math.PI / 2;
    bellRim.position.y = -0.195;
    furinBellPivot.add(bellRim);

    const clapper = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xc9a959, roughness: 0.3 })
    );
    clapper.position.y = -0.18;
    furinBellPivot.add(clapper);

    const tanzakuPivot = new THREE.Group();
    tanzakuPivot.position.set(0, -0.22, 0);
    furinBellPivot.add(tanzakuPivot);

    const tanzakuStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.085, 0.38),
      new THREE.MeshBasicMaterial({
        color: 0xfbf7f0,
        side: THREE.DoubleSide,
      })
    );
    tanzakuStrip.position.y = -0.22;
    tanzakuPivot.add(tanzakuStrip);

    const tanzakuAccent = new THREE.Mesh(
      new THREE.PlaneGeometry(0.085, 0.045),
      new THREE.MeshBasicMaterial({
        color: 0xc53d43,
        side: THREE.DoubleSide,
      })
    );
    tanzakuAccent.position.set(0, -0.385, 0.001);
    tanzakuPivot.add(tanzakuAccent);

    // Zone de dÃ©tection Ã©largie (cloche + bandelette) pour faciliter le clic sur le fÅ«rin
    const furinHitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.88, 12),
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    furinHitMesh.position.set(0, -0.3, 0);
    furinBellPivot.add(furinHitMesh);

    const petalShape = new THREE.Shape();
    petalShape.moveTo(0, 0);
    petalShape.bezierCurveTo(0.04, 0.04, 0.05, 0.11, 0, 0.14);
    petalShape.bezierCurveTo(-0.05, 0.11, -0.04, 0.04, 0, 0);
    const petalGeometry = new THREE.ShapeGeometry(petalShape);

    const petals: PetalEntity[] = [];
    const petalPalette = [0xf7d6dc, 0xf2c2cb, 0xfbe6ea];

    for (let i = 0; i < 28; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: petalPalette[i % petalPalette.length],
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(petalGeometry, mat);
      mesh.position.set(
        (Math.random() - 0.5) * 18,
        Math.random() * 7 - 0.5,
        (Math.random() - 0.3) * 12
      );
      const s = 0.65 + Math.random() * 0.55;
      mesh.scale.setScalar(s);
      scene.add(mesh);

      petals.push({
        mesh,
        speedX: 0.35 + Math.random() * 0.35,
        speedY: 0.22 + Math.random() * 0.22,
        speedZ: (Math.random() - 0.5) * 0.12,
        rotSpeed: new THREE.Vector3(
          (Math.random() - 0.5) * 1.8,
          (Math.random() - 0.5) * 1.8,
          (Math.random() - 0.5) * 1.4
        ),
        swayOffset: Math.random() * Math.PI * 2,
      });
    }

    const fireflies: FireflyEntity[] = [];
    const fireflyGeo = new THREE.SphereGeometry(0.028, 8, 8);
    for (let i = 0; i < 14; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffe484,
        transparent: true,
        opacity: 0,
      });
      const mesh = new THREE.Mesh(fireflyGeo, mat);
      const basePos = new THREE.Vector3(
        0.5 + Math.random() * 5.8,
        pondY + 0.35 + Math.random() * 1.6,
        -0.8 + Math.random() * 4.2
      );
      mesh.position.copy(basePos);
      scene.add(mesh);
      fireflies.push({
        mesh,
        basePos,
        phase: Math.random() * Math.PI * 2,
        radiusX: 0.25 + Math.random() * 0.45,
        radiusY: 0.12 + Math.random() * 0.25,
        radiusZ: 0.25 + Math.random() * 0.45,
      });
    }

    // ------------------------------------------------------------------
    // 7. Raycasting (clic fÅ«rin + survol statique de la mare), Parallaxe & Boucle
    // ------------------------------------------------------------------
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const pondWaterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -pondY);
    const pondIntersectPoint = new THREE.Vector3();

    const pointerTarget = { x: 0, y: 0 };
    const pointerCurrent = { x: 0, y: 0 };
    let scrollProgress = 0;

    // Ã‰tat du survol statique dans la mare
    let isPointerInPond = false;
    let pondStillTime = 0;
    let curiosityTriggeredThisStay = false;
    let curiosityTimedOut = false;
    const lastPondClientPos = { x: 0, y: 0 };
    const pondHoverPoint = pondCenter.clone();

    const CURIOSITY_DELAY = 2.3; // 2.3s d'immobilitÃ© avant d'attirer les koÃ¯
    const CURIOSITY_MAX_STAY = 10.3; // Retour au calme si la souris reste figÃ©e trop longtemps

    let didSetPointerCursor = false;

    const updatePointerNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return false;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      return true;
    };

    const isInteractiveDomTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      return Boolean(
        target.closest("button, a, input, select, textarea, [data-ui-card]")
      );
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!prefersReducedMotion) {
        const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
        const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
        pointerTarget.x = nx;
        pointerTarget.y = ny;
      }

      if (isInteractiveDomTarget(e.target)) {
        isPointerInPond = false;
        pondStillTime = 0;
        curiosityTriggeredThisStay = false;
        curiosityTimedOut = false;
        if (didSetPointerCursor) {
          document.body.style.cursor = "";
          didSetPointerCursor = false;
        }
        return;
      }

      if (!updatePointerNdc(e.clientX, e.clientY)) return;
      raycaster.setFromCamera(pointerNdc, camera);

      // 1. Survol du carillon FÅ«rin -> curseur pointeur
      const furinHits = raycaster.intersectObject(furinHitMesh, false);
      if (furinHits.length > 0) {
        if (!didSetPointerCursor) {
          document.body.style.cursor = "pointer";
          didSetPointerCursor = true;
        }
      } else if (didSetPointerCursor) {
        document.body.style.cursor = "";
        didSetPointerCursor = false;
      }

      // 2. DÃ©tection de prÃ©sence et d'immobilitÃ© dans la mare
      const hitWater = raycaster.ray.intersectPlane(
        pondWaterPlane,
        pondIntersectPoint
      );

      if (hitWater) {
        const dx = (pondIntersectPoint.x - pondCenter.x) / (pondRadiusX * 0.94);
        const dz = (pondIntersectPoint.z - pondCenter.z) / (pondRadiusZ * 0.94);
        const insidePond = dx * dx + dz * dz <= 1.0;

        if (insidePond) {
          if (!isPointerInPond) {
            isPointerInPond = true;
            pondStillTime = 0;
            curiosityTriggeredThisStay = false;
            curiosityTimedOut = false;
            lastPondClientPos.x = e.clientX;
            lastPondClientPos.y = e.clientY;
            pondHoverPoint.copy(pondIntersectPoint);
          } else {
            const movedPx = Math.hypot(
              e.clientX - lastPondClientPos.x,
              e.clientY - lastPondClientPos.y
            );
            // Si l'utilisateur dÃ©place rÃ©ellement la souris, on rÃ©initialise le compteur d'immobilitÃ©
            if (movedPx > 14) {
              pondStillTime = 0;
              curiosityTriggeredThisStay = false;
              curiosityTimedOut = false;
              lastPondClientPos.x = e.clientX;
              lastPondClientPos.y = e.clientY;
            }
            pondHoverPoint.copy(pondIntersectPoint);
          }
          return;
        }
      }

      // Souris sortie de la mare
      isPointerInPond = false;
      pondStillTime = 0;
      curiosityTriggeredThisStay = false;
      curiosityTimedOut = false;
    };

    const handlePointerLeaveWindow = () => {
      isPointerInPond = false;
      pondStillTime = 0;
      curiosityTriggeredThisStay = false;
      curiosityTimedOut = false;
      if (didSetPointerCursor) {
        document.body.style.cursor = "";
        didSetPointerCursor = false;
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (isInteractiveDomTarget(e.target)) return;
      if (!updatePointerNdc(e.clientX, e.clientY)) return;

      raycaster.setFromCamera(pointerNdc, camera);
      const furinHits = raycaster.intersectObject(furinHitMesh, false);

      if (furinHits.length > 0) {
        // Animation vive du fÅ«rin + tintement cristallin
        furinWindImpulse = 0.65;
        furinSpinImpulse = 0.9;
        furinShimmer = 1.0;
        soundscapeRef.current?.playFurinChime(true);
      }
    };

    const handleScroll = () => {
      if (prefersReducedMotion) return;
      scrollProgress = Math.min(window.scrollY / 900, 1.2);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("blur", handlePointerLeaveWindow);
    document.addEventListener("mouseleave", handlePointerLeaveWindow);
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

    const REST_ANGLE = 0.54;
    const POUR_ANGLE = -0.78;
    const CYCLE_DURATION = 9.6;
    const FILL_END = 5.6;
    const POUR_END = 6.55;
    const STRIKE_TIME = 7.45;
    const SETTLE_END = 8.15;

    let simTime = 3.2;
    let prevCycleT = simTime % CYCLE_DURATION;
    let pourDropCooldown = 0;
    let rafId: number | null = null;
    let lastFrameTime = performance.now();

    const tempLoopPos = new THREE.Vector3();
    const tempTargetPos = new THREE.Vector3();
    const tempPrevKoiPos = new THREE.Vector3();
    const tempMoveDir = new THREE.Vector3();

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
      const themeStep = prefersReducedMotion ? 1 : Math.min(rawDt * 2.6, 1);
      themeProgress += (targetTheme - themeProgress) * themeStep;

      fog.color.copy(dayFogColor).lerp(nightFogColor, themeProgress);
      nightSkyMaterial.opacity = themeProgress;
      starMaterial.opacity = Math.max(0, (themeProgress - 0.35) / 0.65) * 0.78;

      hemiLight.color.copy(hemiSkyDay).lerp(hemiSkyNight, themeProgress);
      hemiLight.groundColor
        .copy(hemiGroundDay)
        .lerp(hemiGroundNight, themeProgress);
      hemiLight.intensity = THREE.MathUtils.lerp(1.35, 0.68, themeProgress);

      sunLight.color.copy(sunColorDay).lerp(sunColorNight, themeProgress);
      sunLight.intensity = THREE.MathUtils.lerp(1.35, 0.72, themeProgress);

      rimLight.color.copy(rimColorDay).lerp(rimColorNight, themeProgress);
      rimLight.intensity = THREE.MathUtils.lerp(0.55, 0.48, themeProgress);

      cloudHighlightMat.color
        .copy(cloudHighlightDay)
        .lerp(cloudHighlightNight, themeProgress);
      cloudHighlightMat.emissive
        .copy(cloudEmissiveDay)
        .lerp(cloudEmissiveNight, themeProgress);
      cloudShadowMat.color
        .copy(cloudShadowDay)
        .lerp(cloudShadowNight, themeProgress);

      for (const ridge of ridgeEntities) {
        ridge.material.color
          .copy(ridge.dayColor)
          .lerp(ridge.nightColor, themeProgress);
      }

      groundMaterial.color
        .copy(groundDayColor)
        .lerp(groundNightColor, themeProgress);
      pondMaterial.color
        .copy(pondDayColor)
        .lerp(pondNightColor, themeProgress);

      const flameFlicker = prefersReducedMotion
        ? 0
        : Math.sin(simTime * 6.8) * 0.8 + Math.cos(simTime * 11.4) * 0.45;
      toroGlowMat.color.copy(fireCoreDay).lerp(fireCoreNight, themeProgress);
      lanternHaloMat.opacity = themeProgress * (0.95 + flameFlicker * 0.04);
      waterGlowMat.opacity = themeProgress * (0.48 + flameFlicker * 0.03);

      lanternPointLight.intensity = themeProgress * (26.0 + flameFlicker);
      pondReflectionLight.intensity =
        themeProgress * (12.5 + flameFlicker * 0.6);
      gardenWarmFillLight.intensity =
        themeProgress * (7.5 + flameFlicker * 0.4);

      for (const ff of fireflies) {
        const ffMat = ff.mesh.material;
        if (themeProgress <= 0.05) {
          ffMat.opacity = 0;
        } else {
          const pulse = 0.45 + 0.55 * Math.sin(simTime * 2.4 + ff.phase);
          ffMat.opacity = themeProgress * pulse * 0.85;
          ff.mesh.position.set(
            ff.basePos.x + Math.cos(simTime * 0.7 + ff.phase) * ff.radiusX,
            ff.basePos.y + Math.sin(simTime * 1.1 + ff.phase) * ff.radiusY,
            ff.basePos.z + Math.sin(simTime * 0.65 + ff.phase) * ff.radiusZ
          );
        }
      }

      pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * 0.04;
      pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * 0.04;

      if (!prefersReducedMotion) {
        camera.position.x = baseCameraPos.x + pointerCurrent.x * 0.42;
        camera.position.y =
          baseCameraPos.y - pointerCurrent.y * 0.24 - scrollProgress * 0.55;
        camera.lookAt(
          baseLookAt.x + pointerCurrent.x * 0.18,
          baseLookAt.y - scrollProgress * 0.35,
          baseLookAt.z
        );
      }

      for (const cloud of cloudClusters) {
        cloud.group.position.x += cloud.speed * dt;
        if (cloud.group.position.x > cloud.wrapLimit) {
          cloud.group.position.x = -cloud.wrapLimit;
        }
      }

      // Cycle physique du shishi-odoshi avec contact rÃ©el sur la pierre
      const cycleT = simTime % CYCLE_DURATION;
      let bambooAngle = REST_ANGLE;
      let fillRatio = 0;

      if (cycleT < FILL_END) {
        fillRatio = cycleT / FILL_END;
        const creep = Math.pow(fillRatio, 2.4) * 0.26;
        bambooAngle = REST_ANGLE - creep;
      } else if (cycleT < POUR_END) {
        const u = (cycleT - FILL_END) / (POUR_END - FILL_END);
        bambooAngle =
          REST_ANGLE - 0.26 - (REST_ANGLE - 0.26 - POUR_ANGLE) * (u * u);
        fillRatio = Math.max(0, 1 - u * 1.45);

        pourDropCooldown -= dt;
        if (pourDropCooldown <= 0 && !prefersReducedMotion) {
          spawnPourDrops();
          pourDropCooldown = 0.14;
        }
      } else if (cycleT < STRIKE_TIME) {
        const u = (cycleT - POUR_END) / (STRIKE_TIME - POUR_END);
        bambooAngle = POUR_ANGLE + (REST_ANGLE - POUR_ANGLE) * (u * u);
        fillRatio = 0;
      } else if (cycleT < SETTLE_END) {
        const u = cycleT - STRIKE_TIME;
        const rebound =
          Math.exp(-u * 13.0) * Math.abs(Math.sin(u * 28.0)) * 0.055;
        bambooAngle = REST_ANGLE - rebound;
        fillRatio = 0;
      } else {
        bambooAngle = REST_ANGLE;
        fillRatio = 0;
      }

      if (prevCycleT < STRIKE_TIME && cycleT >= STRIKE_TIME) {
        soundscapeRef.current?.playShishiOdoshiHit();
        spawnKakonOnomatopoeia();

        if (!prefersReducedMotion) {
          const impactPos = new THREE.Vector3(-0.35, 0, 0.35);
          shishiRoot.localToWorld(impactPos);
          spawnRipple(impactPos.x + 0.55, impactPos.z + 0.25, 1.85);
        }
      }
      prevCycleT = cycleT;

      bambooPivot.rotation.z = bambooAngle;
      innerWater.visible = fillRatio > 0.03;
      innerWater.scale.set(1, Math.max(0.05, fillRatio), 1);

      const cosA = Math.cos(bambooAngle);
      const sinA = Math.sin(bambooAngle);
      const localXAtStream =
        (STREAM_X + TUBE_CONTACT_Y_OFFSET * sinA) / Math.max(cosA, 0.15);

      const streamBottomY =
        localXAtStream <= TUBE_MAX_LOCAL_X
          ? PIVOT_Y +
            localXAtStream * sinA +
            TUBE_CONTACT_Y_OFFSET * cosA
          : 0.0;

      const streamHeight = Math.max(0.05, STREAM_TOP_Y - streamBottomY);
      waterStream.scale.set(1, streamHeight, 1);
      waterStream.position.set(STREAM_X, STREAM_TOP_Y - streamHeight * 0.5, 0);
      waterStreamMat.opacity = 0.68 + Math.sin(simTime * 16) * 0.12;

      for (let i = activeOnomatopoeias.length - 1; i >= 0; i--) {
        const ono = activeOnomatopoeias[i];
        ono.age += rawDt;

        if (ono.age >= ono.maxAge) {
          scene.remove(ono.sprite);
          ono.material.dispose();
          ono.texture.dispose();
          activeOnomatopoeias.splice(i, 1);
        } else {
          const p = ono.age / ono.maxAge;
          const pop =
            p < 0.1
              ? THREE.MathUtils.lerp(0.35, 1.12, p / 0.1)
              : p < 0.2
              ? THREE.MathUtils.lerp(1.12, 1.0, (p - 0.1) / 0.1)
              : 1.0 + (p - 0.2) * 0.08;

          ono.sprite.scale.set(0.95 * pop, 0.475 * pop, 1);

          if (!prefersReducedMotion) {
            const easeOut = 1 - Math.pow(1 - p, 2.2);
            ono.sprite.position.set(
              ono.startPos.x - easeOut * 0.14,
              ono.startPos.y + easeOut * 0.52,
              ono.startPos.z
            );
            ono.material.rotation = Math.sin(p * Math.PI * 2) * 0.04;
          }

          ono.material.opacity =
            p < 0.55 ? 1 : Math.max(0, 1 - (p - 0.55) / 0.45);
        }
      }

      for (let i = activeRipples.length - 1; i >= 0; i--) {
        const r = activeRipples[i];
        r.age += dt;
        if (r.age >= r.maxAge) {
          scene.remove(r.mesh);
          r.mesh.geometry.dispose();
          r.mesh.material.dispose();
          activeRipples.splice(i, 1);
        } else {
          const p = r.age / r.maxAge;
          const easeOut = 1 - Math.pow(1 - p, 2.2);
          const s = 1 + easeOut * r.maxScale * 7.5;
          r.mesh.scale.setScalar(s);
          r.mesh.material.opacity = (1 - p) * 0.65;
        }
      }

      for (let i = fallingDrops.length - 1; i >= 0; i--) {
        const d = fallingDrops[i];
        d.age += dt;
        d.velocity.y -= 4.8 * dt;
        d.mesh.position.addScaledVector(d.velocity, dt);

        if (d.mesh.position.y <= pondY + 0.02 || d.age >= d.maxAge) {
          if (d.mesh.position.y <= pondY + 0.02) {
            spawnRipple(d.mesh.position.x, d.mesh.position.z, 0.55);
          }
          scene.remove(d.mesh);
          d.mesh.geometry.dispose();
          d.mesh.material.dispose();
          fallingDrops.splice(i, 1);
        }
      }

      // Mise Ã  jour du timer de curiositÃ© des carpes koÃ¯ dans la mare
      if (isPointerInPond && !prefersReducedMotion) {
        pondStillTime += dt;
        if (
          pondStillTime >= CURIOSITY_DELAY &&
          !curiosityTriggeredThisStay &&
          !curiosityTimedOut
        ) {
          curiosityTriggeredThisStay = true;
          spawnRipple(pondHoverPoint.x, pondHoverPoint.z, 0.72);
        }
        if (pondStillTime > CURIOSITY_MAX_STAY) {
          curiosityTimedOut = true;
        }
      }

      const isKoiCurious =
        isPointerInPond &&
        !curiosityTimedOut &&
        pondStillTime >= CURIOSITY_DELAY &&
        !prefersReducedMotion;

      for (let idx = 0; idx < koiEntities.length; idx++) {
        const koi = koiEntities[idx];
        koi.progress = (koi.progress + koi.speed * dt) % 1;
        tempLoopPos.copy(koi.curve.getPointAt(koi.progress));

        if (isKoiCurious) {
          koi.curiosityBlend = Math.min(1, koi.curiosityBlend + dt * 0.85);
          koi.orbitAngle += dt * (0.55 + idx * 0.14);

          let tx =
            pondHoverPoint.x + Math.cos(koi.orbitAngle) * koi.orbitRadius;
          let tz =
            pondHoverPoint.z + Math.sin(koi.orbitAngle) * koi.orbitRadius;

          // Maintien des koÃ¯ Ã  l'intÃ©rieur des limites du bassin
          const normX = (tx - pondCenter.x) / (pondRadiusX * 0.78);
          const normZ = (tz - pondCenter.z) / (pondRadiusZ * 0.78);
          const normDist = Math.hypot(normX, normZ);
          if (normDist > 1) {
            tx = pondCenter.x + (normX / normDist) * (pondRadiusX * 0.78);
            tz = pondCenter.z + (normZ / normDist) * (pondRadiusZ * 0.78);
          }

          tempTargetPos.set(tx, tempLoopPos.y, tz);
          koi.curiousPos.lerp(tempTargetPos, Math.min(1, dt * 2.2));
        } else {
          koi.curiosityBlend = Math.max(0, koi.curiosityBlend - dt * 0.62);
          // Synchronisation continue de curiousPos quand hors curiositÃ© pour Ã©viter tout saut
          if (koi.curiosityBlend <= 0.01) {
            koi.curiousPos.copy(tempLoopPos);
          }
        }

        const smoothBlend =
          koi.curiosityBlend *
          koi.curiosityBlend *
          (3 - 2 * koi.curiosityBlend);

        tempPrevKoiPos.copy(koi.root.position);
        koi.root.position.copy(tempLoopPos).lerp(koi.curiousPos, smoothBlend);

        tempMoveDir.copy(koi.root.position).sub(tempPrevKoiPos);
        if (tempMoveDir.lengthSq() > 1e-8) {
          const lookTarget = koi.root.position.clone().add(tempMoveDir);
          koi.root.lookAt(lookTarget);
        } else {
          const tangent = koi.curve.getTangentAt(koi.progress).normalize();
          koi.root.lookAt(koi.root.position.clone().add(tangent));
        }

        const wiggleFreq = THREE.MathUtils.lerp(4.2, 5.6, smoothBlend);
        const wiggle = Math.sin(simTime * wiggleFreq + koi.swimPhase);
        koi.midBody.rotation.y = wiggle * 0.14;
        koi.tailGroup.rotation.y =
          Math.sin(simTime * wiggleFreq + koi.swimPhase - 0.7) * 0.28;
      }

      // Animation du carillon FÅ«rin (brise naturelle + impulsion au clic)
      const decayFactor = Math.pow(0.28, rawDt);
      furinWindImpulse *= decayFactor;
      furinSpinImpulse *= Math.pow(0.22, rawDt);
      furinShimmer = Math.max(0, furinShimmer - rawDt * 1.4);

      glassDomeMat.emissiveIntensity = furinShimmer * 0.55;

      const gustSwing =
        Math.sin(simTime * 6.2) * furinWindImpulse +
        Math.cos(simTime * 9.5) * (furinWindImpulse * 0.35);
      const breeze =
        Math.sin(simTime * 1.35) * 0.06 +
        Math.sin(simTime * 2.45) * 0.035 +
        gustSwing;

      furinBellPivot.rotation.z = breeze;
      furinBellPivot.rotation.x =
        Math.cos(simTime * 1.1) * 0.03 +
        Math.cos(simTime * 5.6) * (furinWindImpulse * 0.45);
      tanzakuPivot.rotation.z = breeze * 1.9;
      tanzakuPivot.rotation.y =
        Math.sin(simTime * 1.7) * 0.22 +
        Math.sin(simTime * 4.8) * furinSpinImpulse;

      for (const p of petals) {
        p.mesh.position.x +=
          (p.speedX + Math.sin(simTime * 0.9 + p.swayOffset) * 0.18) * dt;
        p.mesh.position.y -= p.speedY * dt;
        p.mesh.position.z +=
          (p.speedZ + Math.cos(simTime * 0.8 + p.swayOffset) * 0.1) * dt;

        p.mesh.rotation.x += p.rotSpeed.x * dt;
        p.mesh.rotation.y += p.rotSpeed.y * dt;
        p.mesh.rotation.z += p.rotSpeed.z * dt;

        p.mesh.material.opacity = THREE.MathUtils.lerp(
          0.78,
          0.45,
          themeProgress
        );

        if (p.mesh.position.y < -1.4 || p.mesh.position.x > 10.5) {
          p.mesh.position.x = -9.5 - Math.random() * 3;
          p.mesh.position.y = 4.5 + Math.random() * 3.5;
          p.mesh.position.z = (Math.random() - 0.3) * 11;
        }
      }

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      if (didSetPointerCursor) {
        document.body.style.cursor = "";
      }
      motionQuery.removeEventListener("change", handleMotionChange);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("blur", handlePointerLeaveWindow);
      document.removeEventListener("mouseleave", handlePointerLeaveWindow);
      window.removeEventListener("scroll", handleScroll);
      resizeObserver.disconnect();

      soundscape.dispose();
      soundscapeRef.current = null;

      for (const ono of activeOnomatopoeias) {
        scene.remove(ono.sprite);
        ono.material.dispose();
        ono.texture.dispose();
      }
      activeOnomatopoeias.length = 0;

      daySkyTexture.dispose();
      nightSkyTexture.dispose();
      haloTexture.dispose();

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

      <div className="absolute top-6 right-6 sm:top-8 sm:right-12 z-30 flex items-center gap-2">
        {/* Bouton Jour / Nuit (icône uniquement, même style que la pilule SFX) */}
        {onToggleNightMode && (
          <button
            type="button"
            onClick={onToggleNightMode}
            aria-pressed={isNightMode}
            aria-label={
              isNightMode
                ? t("landing.variant3.switchToDay")
                : t("landing.variant3.switchToNight")
            }
            style={{ WebkitTapHighlightColor: "transparent" }}
            className="group inline-flex items-center justify-center rounded-full bg-[#FBF7F0]/80 backdrop-blur-sm border border-[#0F172A]/12 p-2 shadow-xs text-[#0F172A] hover:text-[#C53D43] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43] transition-colors duration-200 cursor-pointer touch-manipulation"
          >
            {isNightMode ? (
              <Sun className="h-4 w-4 text-[#B45309] group-hover:text-[#C53D43] transition-colors duration-200" />
            ) : (
              <Moon className="h-4 w-4 text-[#475569] group-hover:text-[#C53D43] transition-colors duration-200" />
            )}
          </button>
        )}

        {/* Sélecteur de langue à droite du bouton Jour / Nuit */}
        <LandingLanguageSwitcher
          isNightMode={isNightMode}
          variant="zen"
          align="right"
        />

        {/* Contrôle Ambiance Sonore (SFX) */}
        {showSoundButton && (
          <div
            ref={sfxControlRef}
            className="flex items-center gap-2 rounded-full bg-[#FBF7F0]/80 backdrop-blur-sm border border-[#0F172A]/12 px-3.5 py-2 shadow-xs"
          >
            <button
              type="button"
              onClick={handleToggleSound}
              aria-pressed={effectiveSoundEnabled}
              aria-label={
                effectiveSoundEnabled
                  ? t("landing.variant3.muteSoundAria")
                  : t("landing.variant3.unmuteSoundAria")
              }
              style={{ WebkitTapHighlightColor: "transparent" }}
              className="inline-flex items-center gap-2 text-xs font-medium text-[#0F172A] hover:text-[#C53D43] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43] rounded-full transition-colors duration-200 cursor-pointer touch-manipulation"
            >
              {effectiveSoundEnabled ? (
                <Volume2 className="h-4 w-4 text-[#C53D43]" />
              ) : (
                <VolumeX className="h-4 w-4 text-[#475569]" />
              )}
              <span className="font-mono text-[11px] tracking-wider">
                波音 · SFX
              </span>
              <span
                className={`inline-block h-1.5 w-1.5 rounded-full transition-colors duration-300 ${
                  effectiveSoundEnabled ? "bg-[#C53D43]" : "bg-[#94A3B8]"
                }`}
                aria-hidden="true"
              />
            </button>

            {effectiveSoundEnabled && (
              <label className="flex items-center pl-1.5 border-l border-[#0F172A]/12">
                <span className="sr-only">
                  {t("landing.variant3.soundVolumeLabel")}
                </span>
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.01}
                  value={sfxVolume}
                  onChange={handleVolumeChange}
                  className="w-16 sm:w-20 h-1 accent-[#C53D43] bg-[#0F172A]/15 rounded-lg cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C53D43]"
                />
              </label>
            )}
          </div>
        )}
      </div>
    </>
  );
}
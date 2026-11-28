"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import {
  createSceneTextures,
  DAY_PALETTE,
  NIGHT_PALETTE,
} from "./scene/chureitoMaterials";
import { buildChureitoPagoda } from "./scene/buildPagoda";
import { buildChureitoEnvironment } from "./scene/buildEnvironment";

export interface ChureitoHeroCanvasProps {
  isNightMode: boolean;
  onReady?: () => void;
}

export default function ChureitoHeroCanvas({
  isNightMode,
  onReady,
}: ChureitoHeroCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isNightRef = useRef<boolean>(isNightMode);
  const onReadyRef = useRef<(() => void) | undefined>(onReady);

  useEffect(() => {
    isNightRef.current = isNightMode;
  }, [isNightMode]);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let isDisposed = false;
    let readyFrameId = 0;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: "high-performance",
        alpha: false,
      });
    } catch {
      onReadyRef.current?.();
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(
      Math.max(1, container.clientWidth),
      Math.max(1, container.clientHeight)
    );
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = DAY_PALETTE.exposure;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(renderer.domElement);

    // Scène & Brouillard atmosphérique doux
    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2(
      DAY_PALETTE.fogColor.getHex(),
      DAY_PALETTE.fogDensity
    );
    scene.fog = fog;

    // Caméra
    const camera = new THREE.PerspectiveCamera(
      30,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.5,
      850
    );
    const baseCameraPos = new THREE.Vector3(-2.0, 13.5, 44.0);
    const baseLookTarget = new THREE.Vector3(-3.5, 11.2, -30.0);
    camera.position.copy(baseCameraPos);
    camera.lookAt(baseLookTarget);

    // Éclairages
    const dirLight = new THREE.DirectionalLight(
      DAY_PALETTE.sunColor,
      DAY_PALETTE.sunIntensity
    );
    dirLight.position.set(42, 56, 34);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 5;
    dirLight.shadow.camera.far = 130;
    const d = 28;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.0006;
    scene.add(dirLight);

    const hemiLight = new THREE.HemisphereLight(
      DAY_PALETTE.hemiSky,
      DAY_PALETTE.hemiGround,
      DAY_PALETTE.hemiIntensity
    );
    scene.add(hemiLight);

    // Construction des textures, de l'environnement et de la Pagode Chureito
    const textures = createSceneTextures();
    const env = buildChureitoEnvironment(textures);
    scene.add(env.group);

    const pagoda = buildChureitoPagoda(textures);
    pagoda.group.position.set(12.2, 1.5, 2.0);
    pagoda.group.rotation.y = -0.54;
    scene.add(pagoda.group);

    // Gestion du redimensionnement via ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          renderer.setSize(width, height);
        }
      }
    });
    resizeObserver.observe(container);

    // Parallaxe subtile amortie par lerp au mouvement de la souris
    const pointerTarget = { x: 0, y: 0 };
    const pointerCurrent = { x: 0, y: 0 };

    const handlePointerMove = (e: PointerEvent) => {
      if (prefersReducedMotion) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      pointerTarget.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerTarget.y = THREE.MathUtils.clamp(ny, -1, 1);
    };
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let nightProgress = isNightRef.current ? 1 : 0;

    const sunPosDay = new THREE.Vector3(42, 56, 34);
    const moonPosNight = new THREE.Vector3(-68, 86, -450);

    const applyAtmosphereState = (progress: number) => {
      env.skyUniforms.uTime.value = elapsed;
      env.skyUniforms.uNightFactor.value = progress;
      env.sakuraUniforms.uTime.value = elapsed;
      env.sakuraUniforms.uWindStrength.value = prefersReducedMotion
        ? 0.004
        : 0.05;

      fog.color.lerpColors(
        DAY_PALETTE.fogColor,
        NIGHT_PALETTE.fogColor,
        progress
      );
      fog.density = THREE.MathUtils.lerp(
        DAY_PALETTE.fogDensity,
        NIGHT_PALETTE.fogDensity,
        progress
      );

      dirLight.color.lerpColors(
        DAY_PALETTE.sunColor,
        NIGHT_PALETTE.sunColor,
        progress
      );
      dirLight.intensity = THREE.MathUtils.lerp(
        DAY_PALETTE.sunIntensity,
        NIGHT_PALETTE.sunIntensity,
        progress
      );
      dirLight.position.lerpVectors(sunPosDay, moonPosNight, progress);

      hemiLight.color.lerpColors(
        DAY_PALETTE.hemiSky,
        NIGHT_PALETTE.hemiSky,
        progress
      );
      hemiLight.groundColor.lerpColors(
        DAY_PALETTE.hemiGround,
        NIGHT_PALETTE.hemiGround,
        progress
      );
      hemiLight.intensity = THREE.MathUtils.lerp(
        DAY_PALETTE.hemiIntensity,
        NIGHT_PALETTE.hemiIntensity,
        progress
      );

      renderer.toneMappingExposure = THREE.MathUtils.lerp(
        DAY_PALETTE.exposure,
        NIGHT_PALETTE.exposure,
        progress
      );

      const moonVis = THREE.MathUtils.smoothstep(progress, 0.25, 0.95);
      env.moonMaterial.opacity = moonVis;
      env.moonHaloMaterial.opacity = moonVis * 0.85;

      const lanternEase = THREE.MathUtils.smoothstep(progress, 0.28, 0.95);
      for (const mat of pagoda.lanternEmissiveMaterials) {
        mat.emissiveIntensity = lanternEase * 3.1;
      }
      for (const glowMat of pagoda.cornerGlowMaterials) {
        glowMat.opacity = lanternEase * 0.78;
      }
      for (const pLight of pagoda.lanternLights) {
        pLight.intensity = lanternEase * 4.2;
      }
      env.cityNightLightsMaterial.opacity =
        THREE.MathUtils.smoothstep(progress, 0.35, 0.98) * 0.92;

      env.cloudMaterial.color.lerpColors(
        DAY_PALETTE.cloudColor,
        NIGHT_PALETTE.cloudColor,
        progress
      );
      env.cloudMaterial.opacity = THREE.MathUtils.lerp(
        DAY_PALETTE.cloudOpacity,
        NIGHT_PALETTE.cloudOpacity,
        progress
      );
    };

    // Rendu initial synchrone pour compiler les shaders et dessiner la 1ère frame
    applyAtmosphereState(nightProgress);
    renderer.render(scene, camera);

    readyFrameId = requestAnimationFrame(() => {
      if (!isDisposed) {
        onReadyRef.current?.();
      }
    });

    // Boucle d'animation temps réel
    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);

      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);
      const motionScale = prefersReducedMotion ? 0.15 : 1.0;
      elapsed += dt * motionScale;

      const targetNight = isNightRef.current ? 1 : 0;
      const lerpFactor = 1 - Math.exp(-dt * 2.5);
      nightProgress = THREE.MathUtils.lerp(
        nightProgress,
        targetNight,
        lerpFactor
      );

      applyAtmosphereState(nightProgress);

      for (const cloud of env.cloudsGroup.children) {
        cloud.position.x += dt * 1.15 * motionScale;
        if (cloud.position.x > 250) {
          cloud.position.x = -250;
        }
      }

      for (const bell of pagoda.bells) {
        const swingZ =
          Math.sin(elapsed * bell.speed + bell.phase) * bell.amplitude;
        const swingX =
          Math.cos(elapsed * (bell.speed * 0.82) + bell.phase * 1.3) *
          (bell.amplitude * 0.65);
        bell.pivot.rotation.z = swingZ;
        bell.pivot.rotation.x = swingX;
      }

      const petalPosAttr = env.petalsPoints.geometry.attributes
        .position as THREE.BufferAttribute;
      const pArr = petalPosAttr.array as Float32Array;
      const pVel = env.petalVelocities;
      const count = pArr.length / 3;

      for (let i = 0; i < count; i++) {
        const idx = i * 3;
        pArr[idx] +=
          (pVel[idx] + Math.sin(elapsed * 0.9 + pVel[idx + 2]) * 0.12) *
          dt *
          motionScale;
        pArr[idx + 1] += pVel[idx + 1] * dt * motionScale;
        pArr[idx + 2] +=
          Math.cos(elapsed * 0.75 + pVel[idx + 2]) * 0.08 * dt * motionScale;

        if (pArr[idx] > 20 || pArr[idx + 1] < 2.2) {
          pArr[idx] = -20 + ((i * 7) % 32);
          pArr[idx + 1] = 7.2 + ((i * 3) % 4);
        }
      }
      petalPosAttr.needsUpdate = true;

      const camLerp = 1 - Math.exp(-dt * 4.0);
      pointerCurrent.x = THREE.MathUtils.lerp(
        pointerCurrent.x,
        pointerTarget.x,
        camLerp
      );
      pointerCurrent.y = THREE.MathUtils.lerp(
        pointerCurrent.y,
        pointerTarget.y,
        camLerp
      );

      camera.position.x = baseCameraPos.x + pointerCurrent.x * 0.85;
      camera.position.y = baseCameraPos.y - pointerCurrent.y * 0.5;
      camera.lookAt(
        baseLookTarget.x + pointerCurrent.x * 0.45,
        baseLookTarget.y - pointerCurrent.y * 0.3,
        baseLookTarget.z
      );

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(readyFrameId);
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);

      textures.roofTileMap.dispose();
      textures.roofTileBump.dispose();
      textures.plasterBump.dispose();
      textures.woodGrainBump.dispose();
      textures.barkGrainBump.dispose();
      textures.moonMap.dispose();
      textures.glowSpriteMap.dispose();
      textures.cloudSpriteMap.dispose();
      textures.petalSpriteMap.dispose();
      textures.fujiMap.dispose();
      textures.fujiBump.dispose();
      textures.valleyCityMap.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else if (obj.material) {
            obj.material.dispose();
          }
        } else if (obj instanceof THREE.Sprite) {
          obj.material.dispose();
        }
      });

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="h-full w-full select-none"
    />
  );
}
"use client";

import type React from "react";
import { useEffect } from "react";
import * as THREE from "three";
import {
  CYCLE_DURATION,
  GATE_OPEN_ANGLE,
  GATES_OPEN_END,
  LIGHTS_OFF_TIME,
  PHASE_1_END,
  PHASE_2_END,
  PRE_ALERT_END,
  SUNSET_DURATION,
  TRACK_Z,
  TRAIN_END,
  TRAIN_END_X,
  TRAIN_START,
  TRAIN_START_X,
  clamp,
  easeGateClose,
  easeInOutCubic,
  evaluateHermiteSpline,
  lerp,
  lerpAngle,
  smoothstep,
  type HermiteWaypoint,
} from "./sceneMath";
import type { TabiSoundscapeEngine } from "./TabiSoundscapeEngine";
import {
  createBannerTexture,
  createParkingSignTexture,
  createRadialGlowTexture,
  createSafetySignTexture,
  createStoneWallTexture,
  createToonGradientMap,
} from "./sceneTextures";
import {
  buildCoastalStreetlights,
  buildDetailedSeagull,
  buildDistantAirliner,
  buildDistantBoat,
  createSeagullSharedAssets,
  type DetailedSeagullRig,
  type DistantBoatAgent,
  type HighAltitudePlaneAgent,
} from "./coastalBuilders";
import {
  buildCoastalCars,
  buildEnodenTrain,
  buildSignalPostAndGate,
} from "./railwayBuilders";
// ============================================================================
// HOOK PRINCIPAL THREE.JS / WEBGL
// ============================================================================

export function useFumikiriScene(
  containerRef: React.RefObject<HTMLDivElement | null>,
  soundEngineRef: React.MutableRefObject<TabiSoundscapeEngine | null>,
  isNightRef: React.MutableRefObject<boolean>
) {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const disposables = {
      geometries: [] as THREE.BufferGeometry[],
      materials: [] as THREE.Material[],
      textures: [] as THREE.Texture[],
    };

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: "high-performance",
        alpha: false,
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#BAE6FD");
    scene.fog = new THREE.FogExp2("#BAE6FD", 0.0052);

    const baseCameraPos = new THREE.Vector3(-4.2, 1.68, 11.4);
    const baseLookAt = new THREE.Vector3(3.4, 6.25, -5.6);

    const camera = new THREE.PerspectiveCamera(
      48,
      Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1),
      0.1,
      450
    );
    camera.position.copy(baseCameraPos);
    camera.lookAt(baseLookAt);

    // ------------------------------------------------------------------------
    // 1. ÉCLAIRAGE ESTIVAL / CRÉPUSCULE & RAMPE TOON
    // ------------------------------------------------------------------------
    const toonMap = createToonGradientMap();
    const glowTex = createRadialGlowTexture(
      "rgba(255, 250, 220, 0.95)",
      "rgba(255, 240, 180, 0)"
    );
    disposables.textures.push(toonMap, glowTex);

    const hemiLight = new THREE.HemisphereLight("#7DD3FC", "#94A3B8", 0.96);
    hemiLight.position.set(0, 40, 0);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight("#FFFDF5", 2.05);
    sunLight.position.set(22, 36, 18);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 120;
    sunLight.shadow.camera.left = -45;
    sunLight.shadow.camera.right = 45;
    sunLight.shadow.camera.top = 30;
    sunLight.shadow.camera.bottom = -30;
    sunLight.shadow.bias = -0.0003;
    sunLight.shadow.normalBias = 0.04;
    scene.add(sunLight);

    // ------------------------------------------------------------------------
    // 2. DÔME DU CIEL, SOLEIL COUCHANT ANIMÉ (15s), ÉTOILES, AVIONS & MOUETTES
    // ------------------------------------------------------------------------
    const skyGeo = new THREE.SphereGeometry(280, 32, 20);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color("#0369A1") },
        midColor: { value: new THREE.Color("#0284C7") },
        horizonColor: { value: new THREE.Color("#BAE6FD") },
        sunDir: { value: new THREE.Vector3(0.18, 0.08, -0.98).normalize() },
        sunGlowColor: { value: new THREE.Color("#FB923C") },
        sunGlowStrength: { value: 0.0 },
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * viewMatrix * worldPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 horizonColor;
        uniform vec3 sunDir;
        uniform vec3 sunGlowColor;
        uniform float sunGlowStrength;
        varying vec3 vWorldPosition;

        void main() {
          vec3 dir = normalize(vWorldPosition);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.24, h));
          col = mix(col, topColor, smoothstep(0.22, 0.72, h));

          // Halo solaire chaud sur l'horizon pendant le coucher de soleil
          float sunDot = max(dot(dir, normalize(sunDir)), 0.0);
          float broadGlow = pow(sunDot, 5.0) * 0.55 + pow(sunDot, 22.0) * 0.45;
          float horizonBand = (1.0 - smoothstep(0.0, 0.26, h));
          col += sunGlowColor * (broadGlow * 0.75 + horizonBand * 0.28) * sunGlowStrength;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyDome);
    disposables.geometries.push(skyGeo);
    disposables.materials.push(skyMat);

    // Petites étoiles rondes scintillantes sur le dôme céleste nocturne
    const starCount = 260;
    const starPositions = new Float32Array(starCount * 3);
    const starPhases = new Float32Array(starCount);
    const starSpeeds = new Float32Array(starCount);
    const starSizes = new Float32Array(starCount);
    const starColors = new Float32Array(starCount * 3);

    const starPalette = [
      new THREE.Color("#FFFFFF"),
      new THREE.Color("#FEF9C3"),
      new THREE.Color("#E0F2FE"),
    ];

    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      // Uniquement au-dessus de l'horizon (cos(phi) entre 0.08 et 0.98)
      const cosPhi = 0.08 + Math.random() * 0.9;
      const sinPhi = Math.sqrt(1 - cosPhi * cosPhi);
      const radius = 255;

      starPositions[i * 3] = radius * sinPhi * Math.cos(theta);
      starPositions[i * 3 + 1] = radius * cosPhi;
      starPositions[i * 3 + 2] = radius * sinPhi * Math.sin(theta);

      starPhases[i] = Math.random() * Math.PI * 2;
      starSpeeds[i] = 1.4 + Math.random() * 2.6;
      starSizes[i] = 2.0 + Math.random() * 2.2;

      const tint = starPalette[i % starPalette.length];
      starColors[i * 3] = tint.r;
      starColors[i * 3 + 1] = tint.g;
      starColors[i * 3 + 2] = tint.b;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(starPositions, 3)
    );
    starGeo.setAttribute("aPhase", new THREE.BufferAttribute(starPhases, 1));
    starGeo.setAttribute("aSpeed", new THREE.BufferAttribute(starSpeeds, 1));
    starGeo.setAttribute("aSize", new THREE.BufferAttribute(starSizes, 1));
    starGeo.setAttribute("aColor", new THREE.BufferAttribute(starColors, 3));

    const starMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: `
        attribute float aPhase;
        attribute float aSpeed;
        attribute float aSize;
        attribute vec3 aColor;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vTwinkle;
        varying vec3 vColor;

        void main() {
          vColor = aColor;
          vTwinkle = 0.42 + 0.58 * sin(uTime * aSpeed + aPhase);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio * (0.85 + 0.3 * vTwinkle);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        varying float vTwinkle;
        varying vec3 vColor;

        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float dist = length(uv) * 2.0;
          if (dist > 1.0) discard;
          float core = exp(-dist * dist * 5.2);
          float alpha = core * vTwinkle * uOpacity;
          gl_FragColor = vec4(vColor, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });

    const starField = new THREE.Points(starGeo, starMat);
    starField.visible = false;
    scene.add(starField);
    disposables.geometries.push(starGeo);
    disposables.materials.push(starMat);

    // Disque solaire couchant au loin sur la mer (visible uniquement pendant la descente de 15s)
    const settingSunGroup = new THREE.Group();
    settingSunGroup.position.set(36, 15, -215);
    settingSunGroup.visible = false;

    const sunDiscGeo = new THREE.CircleGeometry(7.2, 32);
    const sunDiscMat = new THREE.MeshBasicMaterial({
      color: "#FDBA74",
      transparent: true,
      opacity: 0.95,
      fog: false,
    });
    const sunDiscMesh = new THREE.Mesh(sunDiscGeo, sunDiscMat);

    const sunHaloGeo = new THREE.PlaneGeometry(36, 36);
    const sunHaloMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      color: "#FB7185",
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const sunHaloMesh = new THREE.Mesh(sunHaloGeo, sunHaloMat);
    sunHaloMesh.position.z = -0.5;

    settingSunGroup.add(sunHaloMesh, sunDiscMesh);
    scene.add(settingSunGroup);
    disposables.geometries.push(sunDiscGeo, sunHaloGeo);
    disposables.materials.push(sunDiscMat, sunHaloMat);

    const cloudMat = new THREE.MeshToonMaterial({
      color: "#FFFFFF",
      emissive: new THREE.Color("#E0F2FE"),
      emissiveIntensity: 0.28,
      gradientMap: toonMap,
      transparent: true,
      opacity: 1.0,
      fog: false,
    });
    const cloudPuffGeo = new THREE.IcosahedronGeometry(1, 2);
    disposables.materials.push(cloudMat);
    disposables.geometries.push(cloudPuffGeo);

    const cloudClusters: THREE.Group[] = [];
    const cloudConfigs = [
      {
        x: 64,
        y: 20,
        z: -115,
        puffs: [
          [0, 0, 0, 11.5],
          [-9, -2.5, 2, 8.2],
          [10, -2, -1, 9.0],
          [2, 7.5, -2, 8.8],
          [-5, 5.5, 1, 7.0],
          [8, 6, 1, 6.8],
          [-16, -4.5, 0, 6.2],
          [18, -4, 0, 6.5],
        ],
      },
      {
        x: 108,
        y: 16,
        z: -125,
        puffs: [
          [0, 0, 0, 9.0],
          [-7, -2, 1, 6.8],
          [8, -1.5, 0, 7.2],
          [1, 5.5, -1, 6.5],
        ],
      },
      {
        x: 142,
        y: 22,
        z: -130,
        puffs: [
          [0, 0, 0, 8.5],
          [-7, -2, 1, 6.2],
          [7, -1.8, 0, 6.4],
          [1, 5, -1, 5.8],
        ],
      },
    ];

    cloudConfigs.forEach((cfg) => {
      const cluster = new THREE.Group();
      cluster.position.set(cfg.x, cfg.y, cfg.z);
      cfg.puffs.forEach(([px, py, pz, radius]) => {
        const puff = new THREE.Mesh(cloudPuffGeo, cloudMat);
        puff.position.set(px, py, pz);
        puff.scale.set(radius * 1.15, radius * 0.92, radius);
        cluster.add(puff);
      });
      scene.add(cluster);
      cloudClusters.push(cluster);
    });

    // Avions lointains en arrière-plan (avec feux de navigation nocturnes)
    const contrailMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      side: THREE.DoubleSide,
      uniforms: {
        uOpacity: { value: 0.72 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float headFade = smoothstep(1.0, 0.96, vUv.x);
          float tailFade = pow(clamp(vUv.x, 0.0, 1.0), 1.65);
          float distFromCenter = abs(vUv.y - 0.5) * 2.0;
          float widthSpread = mix(1.0, 0.48, vUv.x);
          float edgeSoft = 1.0 - smoothstep(0.15, widthSpread, distFromCenter);
          float alpha = headFade * tailFade * edgeSoft * uOpacity;
          gl_FragColor = vec4(0.97, 0.99, 1.0, alpha);
        }
      `,
    });
    disposables.materials.push(contrailMat);

    const airlinerConfigs: {
      startX: number;
      y: number;
      z: number;
      direction: 1 | -1;
      speed: number;
      scale: number;
      headingSlopeZ: number;
      phase: number;
    }[] = [
      {
        startX: -42,
        y: 34,
        z: -165,
        direction: 1,
        speed: 4.8,
        scale: 0.95,
        headingSlopeZ: -0.05,
        phase: 0.2,
      },
      {
        startX: 78,
        y: 28,
        z: -182,
        direction: -1,
        speed: 4.4,
        scale: 0.88,
        headingSlopeZ: 0.06,
        phase: 1.7,
      },
      {
        startX: -148,
        y: 44,
        z: -195,
        direction: 1,
        speed: 4.1,
        scale: 0.8,
        headingSlopeZ: -0.03,
        phase: 3.1,
      },
    ];

    const airliners: HighAltitudePlaneAgent[] = airlinerConfigs.map((cfg) => {
      const built = buildDistantAirliner(contrailMat, cfg.phase, disposables);
      built.group.scale.setScalar(cfg.scale);
      built.group.position.set(cfg.startX, cfg.y, cfg.z);
      built.group.rotation.y =
        cfg.direction === 1
          ? -cfg.headingSlopeZ
          : Math.PI + cfg.headingSlopeZ;
      scene.add(built.group);

      return {
        ...built,
        phase: cfg.phase,
        speed: cfg.speed,
        direction: cfg.direction,
        minX: -185,
        maxX: 185,
        baseY: cfg.y,
        baseZ: cfg.z,
        headingSlopeZ: cfg.headingSlopeZ,
      };
    });

    // Modèle 3D détaillé de mouette japonaise (masqué en mode nuit)
    const seagullAssets = createSeagullSharedAssets(toonMap, disposables);

    interface SkySeagullAgent {
      rig: DetailedSeagullRig;
      centerX: number;
      centerY: number;
      centerZ: number;
      radiusX: number;
      radiusZ: number;
      bobAmp: number;
      angularSpeed: number;
      flapSpeed: number;
      phase: number;
      direction: 1 | -1;
    }

    const skySeagullConfigs = [
      { x: 14.5, y: 11.2, z: -38, rx: 6.2, rz: 4.4, bob: 0.35, speed: 0.31, flap: 5.4, phase: 0.3, scale: 1.05, dir: 1 as const },
      { x: 26.0, y: 14.6, z: -54, rx: 9.5, rz: 6.8, bob: 0.45, speed: 0.25, flap: 4.9, phase: 1.8, scale: 1.15, dir: -1 as const },
      { x: 6.8, y: 9.4, z: -30, rx: 4.8, rz: 3.4, bob: 0.28, speed: 0.38, flap: 6.1, phase: 3.2, scale: 0.92, dir: 1 as const },
      { x: 35.5, y: 12.8, z: -64, rx: 11.0, rz: 7.5, bob: 0.5, speed: 0.22, flap: 4.7, phase: 4.5, scale: 1.2, dir: 1 as const },
      { x: -13.5, y: 10.6, z: -46, rx: 7.4, rz: 5.2, bob: 0.38, speed: 0.29, flap: 5.6, phase: 2.4, scale: 0.98, dir: -1 as const },
      { x: -24.0, y: 13.8, z: -68, rx: 10.2, rz: 6.4, bob: 0.42, speed: 0.24, flap: 5.0, phase: 5.1, scale: 1.12, dir: 1 as const },
      { x: 19.2, y: 16.4, z: -76, rx: 12.5, rz: 8.2, bob: 0.55, speed: 0.2, flap: 4.5, phase: 0.9, scale: 1.25, dir: -1 as const },
      { x: 31.0, y: 8.8, z: -34, rx: 5.6, rz: 4.1, bob: 0.3, speed: 0.35, flap: 5.9, phase: 4.0, scale: 0.88, dir: 1 as const },
    ];

    const skySeagulls: SkySeagullAgent[] = skySeagullConfigs.map((cfg) => {
      const rig = buildDetailedSeagull(seagullAssets);
      rig.root.scale.setScalar(cfg.scale);
      rig.legsGroup.rotation.x = -1.25;
      rig.legsGroup.position.set(0, -0.05, -0.14);
      scene.add(rig.root);

      return {
        rig,
        centerX: cfg.x,
        centerY: cfg.y,
        centerZ: cfg.z,
        radiusX: cfg.rx,
        radiusZ: cfg.rz,
        bobAmp: cfg.bob,
        angularSpeed: cfg.speed,
        flapSpeed: cfg.flap,
        phase: cfg.phase,
        direction: cfg.dir,
      };
    });

    // ------------------------------------------------------------------------
    // 3. OCÉAN CÉRULÉEN / CRÉPUSCULAIRE ANIMÉ, ÉCUME, RELIEFS & BATEAUX
    // ------------------------------------------------------------------------
    const oceanGeo = new THREE.PlaneGeometry(520, 260, 1, 1);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uNearColor: { value: new THREE.Color("#0284C7") },
        uFarColor: { value: new THREE.Color("#38BDF8") },
        uFogColor: { value: new THREE.Color("#BAE6FD") },
        uFogDensity: { value: 0.0052 },
        uSunReflectColor: { value: new THREE.Color("#FB923C") },
        uSunReflectStrength: { value: 0.0 },
        uSunX: { value: 36.0 },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uNearColor;
        uniform vec3 uFarColor;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        uniform vec3 uSunReflectColor;
        uniform float uSunReflectStrength;
        uniform float uSunX;
        varying vec3 vWorldPos;

        void main() {
          float distFactor = clamp((-vWorldPos.z - 8.0) / 190.0, 0.0, 1.0);
          vec3 water = mix(uNearColor, uFarColor, pow(distFactor, 0.75));

          float wave1 = sin(vWorldPos.x * 0.42 + vWorldPos.z * 1.15 + uTime * 1.35);
          float wave2 = cos(vWorldPos.x * 0.28 - vWorldPos.z * 1.65 + uTime * 1.05);
          float shimmer = smoothstep(0.76, 0.99, (wave1 + wave2) * 0.5);
          water += vec3(0.45, 0.52, 0.58) * shimmer * (1.0 - distFactor * 0.55) * (1.0 - uSunReflectStrength * 0.35);

          // Reflet du soleil couchant sur les vagues
          float sunLane = exp(-pow((vWorldPos.x - uSunX * 0.55) / (16.0 + distFactor * 26.0), 2.0));
          float sunsetRipple = smoothstep(0.25, 0.95, (wave1 * 0.6 + wave2 * 0.4) * 0.5 + 0.5);
          water += uSunReflectColor * sunLane * (0.35 + sunsetRipple * 0.65) * distFactor * uSunReflectStrength;

          float depth = length(vWorldPos - cameraPosition);
          float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * depth * depth);
          gl_FragColor = vec4(mix(water, uFogColor, clamp(fogFactor, 0.0, 1.0)), 1.0);
        }
      `,
    });
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.position.set(0, -0.35, -138);
    scene.add(oceanMesh);
    disposables.geometries.push(oceanGeo);
    disposables.materials.push(oceanMat);

    const foamGeo = new THREE.PlaneGeometry(520, 1.35);
    foamGeo.rotateX(-Math.PI / 2);
    const foamMat = new THREE.MeshBasicMaterial({
      color: "#F0F9FF",
      transparent: true,
      opacity: 0.65,
    });
    const foamMesh = new THREE.Mesh(foamGeo, foamMat);
    foamMesh.position.set(0, -0.31, -8.45);
    scene.add(foamMesh);
    disposables.geometries.push(foamGeo);
    disposables.materials.push(foamMat);

    const mountainGeo = new THREE.ConeGeometry(1, 1, 7);
    const mountainMatFar = new THREE.MeshToonMaterial({
      color: "#3B8296",
      gradientMap: toonMap,
    });
    const mountainMatNear = new THREE.MeshToonMaterial({
      color: "#256D7B",
      gradientMap: toonMap,
    });
    disposables.geometries.push(mountainGeo);
    disposables.materials.push(mountainMatFar, mountainMatNear);

    [
      { x: -78, z: -72, rx: 46, ry: 16, rz: 32, near: false },
      { x: -46, z: -64, rx: 38, ry: 13.5, rz: 28, near: false },
      { x: -24, z: -56, rx: 28, ry: 9.2, rz: 24, near: true },
      { x: -62, z: -48, rx: 34, ry: 11.5, rz: 26, near: true },
    ].forEach((m) => {
      const hill = new THREE.Mesh(
        mountainGeo,
        m.near ? mountainMatNear : mountainMatFar
      );
      hill.position.set(m.x, m.ry * 0.42 - 0.4, m.z);
      hill.scale.set(m.rx, m.ry, m.rz);
      scene.add(hill);
    });

    // Bateaux navigant au loin sur l'océan dans deux directions opposées
    const wakeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uOpacity: { value: 0.78 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float lengthFade = pow(clamp(vUv.x, 0.0, 1.0), 1.55);
          float distFromCenter = abs(vUv.y - 0.5) * 2.0;
          float spread = mix(0.95, 0.24, vUv.x);
          float centerFoam = 1.0 - smoothstep(0.0, spread * 0.55, distFromCenter);
          float vArm = smoothstep(spread * 0.45, spread * 0.78, distFromCenter)
            * (1.0 - smoothstep(spread * 0.78, spread, distFromCenter));
          float alpha = lengthFade * clamp(centerFoam * 0.65 + vArm * 0.55, 0.0, 1.0) * uOpacity;
          gl_FragColor = vec4(0.95, 0.99, 1.0, alpha);
        }
      `,
    });
    disposables.materials.push(wakeMat);

    const boatConfigs: {
      variant: "ferry" | "coastal";
      startX: number;
      z: number;
      direction: 1 | -1;
      speed: number;
      scale: number;
      phase: number;
    }[] = [
      {
        variant: "ferry",
        startX: -18,
        z: -92,
        direction: 1,
        speed: 1.45,
        scale: 1.0,
        phase: 0.4,
      },
      {
        variant: "coastal",
        startX: 64,
        z: -128,
        direction: -1,
        speed: 1.15,
        scale: 0.92,
        phase: 2.3,
      },
    ];

    const distantBoats: DistantBoatAgent[] = boatConfigs.map((cfg) => {
      const built = buildDistantBoat({
        variant: cfg.variant,
        toonMap,
        wakeMat,
        disposables,
      });
      built.group.scale.setScalar(cfg.scale);
      built.group.position.set(cfg.startX, -0.35, cfg.z);
      built.group.rotation.y = cfg.direction === 1 ? 0 : Math.PI;
      scene.add(built.group);

      return {
        ...built,
        speed: cfg.speed,
        direction: cfg.direction,
        minX: -95,
        maxX: 155,
        baseY: -0.35,
        phase: cfg.phase,
      };
    });

    // ------------------------------------------------------------------------
    // 4. SOL, ROUTE D'ACCÈS, TROTTOIR GRIS DROIT, PASSAGE À NIVEAU & RAILS
    // ------------------------------------------------------------------------
    const asphaltMat = new THREE.MeshToonMaterial({
      color: "#525866",
      gradientMap: toonMap,
    });
    const sidewalkGreyMat = new THREE.MeshToonMaterial({
      color: "#616977",
      gradientMap: toonMap,
    });
    const ballastMat = new THREE.MeshToonMaterial({
      color: "#6B7280",
      gradientMap: toonMap,
    });
    const deckYellowMat = new THREE.MeshToonMaterial({
      color: "#F59E0B",
      gradientMap: toonMap,
    });
    const tactileYellowMat = new THREE.MeshToonMaterial({
      color: "#FACC15",
      gradientMap: toonMap,
    });
    const whiteMarkingMat = new THREE.MeshBasicMaterial({
      color: "#F8FAFC",
    });
    const concreteMat = new THREE.MeshToonMaterial({
      color: "#CBD5E1",
      gradientMap: toonMap,
    });
    disposables.materials.push(
      asphaltMat,
      sidewalkGreyMat,
      ballastMat,
      deckYellowMat,
      tactileYellowMat,
      whiteMarkingMat,
      concreteMat
    );

    const accessRoadGeo = new THREE.PlaneGeometry(5.6, 20.5);
    accessRoadGeo.rotateX(-Math.PI / 2);
    const accessRoad = new THREE.Mesh(accessRoadGeo, asphaltMat);
    accessRoad.position.set(-3.8, 0.0, 7.6);
    accessRoad.receiveShadow = true;
    scene.add(accessRoad);
    disposables.geometries.push(accessRoadGeo);

    const rightGroundGeo = new THREE.PlaneGeometry(68, 22);
    rightGroundGeo.rotateX(-Math.PI / 2);
    const rightGround = new THREE.Mesh(rightGroundGeo, sidewalkGreyMat);
    rightGround.position.set(33.25, 0.015, 12.65);
    rightGround.receiveShadow = true;
    scene.add(rightGround);

    const leftGroundGeo = new THREE.PlaneGeometry(40, 22);
    leftGroundGeo.rotateX(-Math.PI / 2);
    const leftGround = new THREE.Mesh(leftGroundGeo, sidewalkGreyMat);
    leftGround.position.set(-26.8, 0.015, 12.65);
    leftGround.receiveShadow = true;
    scene.add(leftGround);

    const rightTrackEdgeGeo = new THREE.BoxGeometry(45, 0.14, 0.36);
    const rightTrackEdge = new THREE.Mesh(rightTrackEdgeGeo, concreteMat);
    rightTrackEdge.position.set(21.75, 0.07, 1.78);
    rightTrackEdge.receiveShadow = true;
    scene.add(rightTrackEdge);

    disposables.geometries.push(
      rightGroundGeo,
      leftGroundGeo,
      rightTrackEdgeGeo
    );

    const curbGeo = new THREE.BoxGeometry(0.55, 0.14, 17.6);
    const leftCurb = new THREE.Mesh(curbGeo, concreteMat);
    leftCurb.position.set(-6.85, 0.07, 10.45);
    leftCurb.receiveShadow = true;

    const rightCurb = new THREE.Mesh(curbGeo, concreteMat);
    rightCurb.position.set(-0.75, 0.07, 10.45);
    rightCurb.receiveShadow = true;
    scene.add(leftCurb, rightCurb);
    disposables.geometries.push(curbGeo);

    const zebraGeo = new THREE.PlaneGeometry(0.46, 2.35);
    zebraGeo.rotateX(-Math.PI / 2);
    disposables.geometries.push(zebraGeo);

    for (let i = 0; i < 6; i++) {
      const stripe = new THREE.Mesh(zebraGeo, whiteMarkingMat);
      stripe.position.set(-6.0 + i * 0.88, 0.012, 6.8);
      scene.add(stripe);
    }

    const stopLineGeo = new THREE.PlaneGeometry(5.1, 0.28);
    stopLineGeo.rotateX(-Math.PI / 2);
    const stopLine = new THREE.Mesh(stopLineGeo, whiteMarkingMat);
    stopLine.position.set(-3.8, 0.012, 4.4);
    scene.add(stopLine);
    disposables.geometries.push(stopLineGeo);

    const tactileStripGeo = new THREE.BoxGeometry(5.3, 0.03, 0.42);
    const tactileDotGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.02, 8);
    disposables.geometries.push(tactileStripGeo, tactileDotGeo);

    [2.15, -2.05].forEach((tz) => {
      const strip = new THREE.Mesh(tactileStripGeo, tactileYellowMat);
      strip.position.set(-3.8, 0.015, tz);
      strip.receiveShadow = true;
      scene.add(strip);

      for (let dx = -2.4; dx <= 2.4; dx += 0.32) {
        const dot = new THREE.Mesh(tactileDotGeo, tactileYellowMat);
        dot.position.set(-3.8 + dx, 0.035, tz);
        scene.add(dot);
      }
    });

    const ballastGeo = new THREE.BoxGeometry(170, 0.16, 3.4);
    const ballast = new THREE.Mesh(ballastGeo, ballastMat);
    ballast.position.set(0, -0.02, TRACK_Z);
    ballast.receiveShadow = true;
    scene.add(ballast);
    disposables.geometries.push(ballastGeo);

    const crossingDeckGeo = new THREE.BoxGeometry(5.8, 0.12, 3.3);
    const crossingDeck = new THREE.Mesh(crossingDeckGeo, deckYellowMat);
    crossingDeck.position.set(-3.8, 0.03, TRACK_Z);
    crossingDeck.receiveShadow = true;
    scene.add(crossingDeck);
    disposables.geometries.push(crossingDeckGeo);

    const sleeperGeo = new THREE.BoxGeometry(0.24, 0.1, 2.05);
    const sleeperMat = new THREE.MeshToonMaterial({
      color: "#44403C",
      gradientMap: toonMap,
    });
    const railGeo = new THREE.BoxGeometry(170, 0.12, 0.075);
    const railMat = new THREE.MeshStandardMaterial({
      color: "#E2E8F0",
      metalness: 0.85,
      roughness: 0.2,
    });
    disposables.geometries.push(sleeperGeo, railGeo);
    disposables.materials.push(sleeperMat, railMat);

    for (let sx = -75; sx <= 75; sx += 0.72) {
      if (sx > -6.6 && sx < -1.0) continue;
      const sleeper = new THREE.Mesh(sleeperGeo, sleeperMat);
      sleeper.position.set(sx, 0.05, TRACK_Z);
      sleeper.receiveShadow = true;
      scene.add(sleeper);
    }

    [-0.55, 0.55].forEach((rz) => {
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(0, 0.13, TRACK_Z + rz);
      rail.castShadow = true;
      rail.receiveShadow = true;
      scene.add(rail);
    });

    // ------------------------------------------------------------------------
    // 5. BORDURE GAUCHE : MURET EN PIERRES, BUISSONS & POTEAU CATÉNAIRE
    // ------------------------------------------------------------------------
    const wallTex = createStoneWallTexture();
    disposables.textures.push(wallTex);
    const stoneWallMat = new THREE.MeshToonMaterial({
      map: wallTex,
      gradientMap: toonMap,
    });
    disposables.materials.push(stoneWallMat);

    const wallGeo = new THREE.BoxGeometry(1.8, 1.65, 13.5);
    const stoneWall = new THREE.Mesh(wallGeo, stoneWallMat);
    stoneWall.position.set(-8.6, 0.825, 7.6);
    stoneWall.castShadow = true;
    stoneWall.receiveShadow = true;
    scene.add(stoneWall);
    disposables.geometries.push(wallGeo);

    const bushGeo = new THREE.DodecahedronGeometry(1, 1);
    const bushDarkMat = new THREE.MeshToonMaterial({
      color: "#15803D",
      gradientMap: toonMap,
    });
    const bushBrightMat = new THREE.MeshToonMaterial({
      color: "#22C55E",
      gradientMap: toonMap,
    });
    disposables.geometries.push(bushGeo);
    disposables.materials.push(bushDarkMat, bushBrightMat);

    const foliageClusters: { mesh: THREE.Mesh; baseX: number; phase: number }[] =
      [];
    for (let i = 0; i < 12; i++) {
      const bz = 2.2 + i * 0.92;
      const bx = -8.45 + ((i % 3) - 1) * 0.28;
      const by = 1.75 + (i % 2) * 0.16;
      const scale = 0.56 + (i % 4) * 0.09;

      const bush = new THREE.Mesh(
        bushGeo,
        i % 2 === 0 ? bushDarkMat : bushBrightMat
      );
      bush.position.set(bx, by, bz);
      bush.scale.set(scale * 1.15, scale * 0.85, scale * 1.1);
      bush.castShadow = true;
      bush.receiveShadow = true;
      scene.add(bush);
      foliageClusters.push({ mesh: bush, baseX: bx, phase: i * 0.7 });
    }

    const utilityPoleGeo = new THREE.CylinderGeometry(0.13, 0.17, 7.6, 12);
    const utilityPole = new THREE.Mesh(utilityPoleGeo, concreteMat);
    utilityPole.position.set(-7.65, 3.8, 2.2);
    utilityPole.castShadow = true;
    scene.add(utilityPole);
    disposables.geometries.push(utilityPoleGeo);

    const crossArmGeo = new THREE.BoxGeometry(0.14, 0.12, 2.5);
    const poleCrossArm = new THREE.Mesh(crossArmGeo, concreteMat);
    poleCrossArm.position.set(-7.65, 5.45, 1.1);
    scene.add(poleCrossArm);
    disposables.geometries.push(crossArmGeo);

    const wireMat = new THREE.LineBasicMaterial({
      color: "#334155",
      transparent: true,
      opacity: 0.65,
    });
    disposables.materials.push(wireMat);

    const contactPts = [
      new THREE.Vector3(-85, 5.3, TRACK_Z),
      new THREE.Vector3(85, 5.3, TRACK_Z),
    ];
    const messengerPts = [
      new THREE.Vector3(-85, 6.05, TRACK_Z),
      new THREE.Vector3(-7.65, 6.05, TRACK_Z),
      new THREE.Vector3(2.65, 6.05, TRACK_Z),
      new THREE.Vector3(85, 6.05, TRACK_Z),
    ];
    const contactGeo = new THREE.BufferGeometry().setFromPoints(contactPts);
    const messengerGeo = new THREE.BufferGeometry().setFromPoints(messengerPts);
    scene.add(
      new THREE.Line(contactGeo, wireMat),
      new THREE.Line(messengerGeo, wireMat)
    );
    disposables.geometries.push(contactGeo, messengerGeo);

    // ------------------------------------------------------------------------
    // 6. COIN INFÉRIEUR DROIT : GARDE-CORPS BLEU-SARCELLES & PANNEAU SÉCURITÉ
    // ------------------------------------------------------------------------
    const tealMat = new THREE.MeshToonMaterial({
      color: "#0D9488",
      gradientMap: toonMap,
    });
    disposables.materials.push(tealMat);

    const guardGroup = new THREE.Group();
    const gPostGeo = new THREE.CylinderGeometry(0.045, 0.045, 1.05, 10);
    const gRailGeo = new THREE.BoxGeometry(11.5, 0.07, 0.05);
    disposables.geometries.push(gPostGeo, gRailGeo);

    [0.92, 0.54].forEach((ry) => {
      const rail = new THREE.Mesh(gRailGeo, tealMat);
      rail.position.set(5.4, ry, 2.35);
      rail.castShadow = true;
      guardGroup.add(rail);
    });

    for (let px = -0.2; px <= 10.8; px += 1.8) {
      const post = new THREE.Mesh(gPostGeo, tealMat);
      post.position.set(px, 0.525, 2.35);
      post.castShadow = true;
      guardGroup.add(post);
    }

    const safetyTex = createSafetySignTexture();
    const safetyFaceMat = new THREE.MeshToonMaterial({
      map: safetyTex,
      gradientMap: toonMap,
    });
    const signFrameMat = new THREE.MeshStandardMaterial({
      color: "#CBD5E1",
      metalness: 0.35,
      roughness: 0.45,
    });
    const clampMat = new THREE.MeshStandardMaterial({
      color: "#475569",
      metalness: 0.5,
      roughness: 0.4,
    });

    const signBoardGeo = new THREE.BoxGeometry(0.58, 0.86, 0.024);
    const safetyFaceGeo = new THREE.PlaneGeometry(0.54, 0.82);
    const clampGeo = new THREE.BoxGeometry(0.06, 0.09, 0.075);

    const signMountGroup = new THREE.Group();
    signMountGroup.position.set(1.05, 0.73, 2.415);

    const signBoard = new THREE.Mesh(signBoardGeo, signFrameMat);
    signBoard.castShadow = true;

    const safetyFront = new THREE.Mesh(safetyFaceGeo, safetyFaceMat);
    safetyFront.position.z = 0.013;

    [0.19, -0.19].forEach((cy) => {
      const bracket = new THREE.Mesh(clampGeo, clampMat);
      bracket.position.set(0, cy, -0.045);
      signMountGroup.add(bracket);
    });

    signMountGroup.add(signBoard, safetyFront);
    guardGroup.add(signMountGroup);

    scene.add(guardGroup);
    disposables.textures.push(safetyTex);
    disposables.materials.push(safetyFaceMat, signFrameMat, clampMat);
    disposables.geometries.push(signBoardGeo, safetyFaceGeo, clampGeo);

    // ------------------------------------------------------------------------
    // 7. ÉQUIPEMENTS DU PASSAGE À NIVEAU (2 MÂTS + BARRIÈRES MOTORISÉES)
    // ------------------------------------------------------------------------
    const leftSignal = buildSignalPostAndGate({
      x: -6.75,
      z: 1.82,
      gatePivotOffsetX: 0.42,
      gateDirection: 1,
      gateLength: 5.3,
      withCrossbuck: true,
      toonMap,
      disposables,
    });
    const rightSignal = buildSignalPostAndGate({
      x: -0.55,
      z: -1.82,
      gatePivotOffsetX: -0.42,
      gateDirection: -1,
      gateLength: 5.3,
      withCrossbuck: false,
      toonMap,
      disposables,
    });
    scene.add(leftSignal.group, rightSignal.group);

    // ------------------------------------------------------------------------
    // 8. TRAIN CÔTIER ENODEN À 2 VOITURES (RAME 502)
    // ------------------------------------------------------------------------
    const trainRig = buildEnodenTrain(toonMap, disposables);
    scene.add(trainRig.group);

    // ------------------------------------------------------------------------
    // 9. MÂT CENTRAL, DRAPEAU 「海之家」 ONDULANT, MOUETTE POSÉE/ENVOL & P ↖ 50m
    // ------------------------------------------------------------------------
    const centerPoleGroup = new THREE.Group();
    centerPoleGroup.position.set(2.65, 0, -2.35);

    const poleSilverMat = new THREE.MeshStandardMaterial({
      color: "#94A3B8",
      metalness: 0.5,
      roughness: 0.35,
    });
    disposables.materials.push(poleSilverMat);

    const tallPoleGeo = new THREE.CylinderGeometry(0.11, 0.14, 7.6, 14);
    const tallPole = new THREE.Mesh(tallPoleGeo, poleSilverMat);
    tallPole.position.y = 3.8;
    tallPole.castShadow = true;
    centerPoleGroup.add(tallPole);
    disposables.geometries.push(tallPoleGeo);

    const cantileverGeo = new THREE.CylinderGeometry(0.045, 0.055, 1.65, 10);
    cantileverGeo.rotateZ(Math.PI / 2);
    const cantilever = new THREE.Mesh(cantileverGeo, poleSilverMat);
    cantilever.position.set(-0.78, 7.25, 0);
    cantilever.castShadow = true;
    centerPoleGroup.add(cantilever);
    disposables.geometries.push(cantileverGeo);

    const bannerTex = createBannerTexture();
    const bannerMat = new THREE.MeshToonMaterial({
      map: bannerTex,
      side: THREE.DoubleSide,
      gradientMap: toonMap,
    });
    const bannerWidth = 0.92;
    const bannerHeight = 3.35;
    const bannerGeo = new THREE.PlaneGeometry(bannerWidth, bannerHeight, 10, 32);
    const bannerBasePositions = Float32Array.from(
      bannerGeo.attributes.position.array
    );

    const bannerMesh = new THREE.Mesh(bannerGeo, bannerMat);
    bannerMesh.position.set(-0.86, 7.25 - bannerHeight / 2 - 0.06, 0.04);
    bannerMesh.rotation.y = 0.28;
    bannerMesh.castShadow = true;
    centerPoleGroup.add(bannerMesh);

    disposables.textures.push(bannerTex);
    disposables.materials.push(bannerMat);
    disposables.geometries.push(bannerGeo);

    // Mouette 3D du mât (masquée en mode nuit)
    const perchGull = buildDetailedSeagull(seagullAssets);
    perchGull.root.scale.setScalar(0.86);
    const perchPos = new THREE.Vector3(-0.38, 7.465, 0.0);
    const perchYaw = -0.35;
    perchGull.root.position.copy(perchPos);
    centerPoleGroup.add(perchGull.root);

    const PERCH_CYCLE = 28.0;
    const TAKEOFF_TIME = 6.5;
    const FLIGHT_DURATION = 17.7;

    const perchFlightWaypoints: HermiteWaypoint[] = [
      {
        time: 0.0,
        pos: perchPos.clone(),
        vel: new THREE.Vector3(-0.55, 0.55, 1.35),
      },
      {
        time: 2.2,
        pos: new THREE.Vector3(-2.4, 8.65, 1.4),
        vel: new THREE.Vector3(-1.6, 0.45, -0.9),
      },
      {
        time: 5.4,
        pos: new THREE.Vector3(-6.8, 9.85, -5.2),
        vel: new THREE.Vector3(0.6, 0.35, -2.5),
      },
      {
        time: 9.0,
        pos: new THREE.Vector3(1.5, 11.1, -12.5),
        vel: new THREE.Vector3(3.1, -0.1, -0.6),
      },
      {
        time: 12.4,
        pos: new THREE.Vector3(10.2, 10.2, -10.8),
        vel: new THREE.Vector3(1.1, -0.45, 2.2),
      },
      {
        time: 15.3,
        pos: new THREE.Vector3(5.4, 8.65, -4.4),
        vel: new THREE.Vector3(-2.6, -0.48, 1.85),
      },
      {
        time: FLIGHT_DURATION,
        pos: perchPos.clone(),
        vel: new THREE.Vector3(-0.45, -0.22, 0.85),
      },
    ];

    const pSignTex = createParkingSignTexture();
    const pSignMat = new THREE.MeshToonMaterial({
      map: pSignTex,
      side: THREE.DoubleSide,
      gradientMap: toonMap,
    });
    const pSignGeo = new THREE.PlaneGeometry(0.76, 0.76);
    const pSignMesh = new THREE.Mesh(pSignGeo, pSignMat);
    pSignMesh.position.set(-0.46, 3.55, 0.14);
    pSignMesh.rotation.y = 0.35;
    centerPoleGroup.add(pSignMesh);

    disposables.textures.push(pSignTex);
    disposables.materials.push(pSignMat);
    disposables.geometries.push(pSignGeo);

    scene.add(centerPoleGroup);

    // ------------------------------------------------------------------------
    // 10. ROUTE CÔTIÈRE, LAMPADAIRES, GLISSIÈRE & VOITURES COMPACTES
    // ------------------------------------------------------------------------
    const coastalRoadGeo = new THREE.PlaneGeometry(240, 4.9);
    coastalRoadGeo.rotateX(-Math.PI / 2);
    const coastalRoad = new THREE.Mesh(coastalRoadGeo, asphaltMat);
    coastalRoad.position.set(0, -0.04, -5.2);
    coastalRoad.receiveShadow = true;
    scene.add(coastalRoad);
    disposables.geometries.push(coastalRoadGeo);

    const centerDashGeo = new THREE.PlaneGeometry(2.2, 0.14);
    centerDashGeo.rotateX(-Math.PI / 2);
    disposables.geometries.push(centerDashGeo);

    for (let dx = -90; dx <= 90; dx += 5.2) {
      const dash = new THREE.Mesh(centerDashGeo, whiteMarkingMat);
      dash.position.set(dx, -0.028, -5.2);
      scene.add(dash);
    }

    const steelGuardMat = new THREE.MeshStandardMaterial({
      color: "#CBD5E1",
      metalness: 0.45,
      roughness: 0.42,
    });
    const beamGeo = new THREE.BoxGeometry(200, 0.24, 0.08);
    const beamMesh = new THREE.Mesh(beamGeo, steelGuardMat);
    beamMesh.position.set(0, 0.56, -2.55);
    beamMesh.castShadow = true;
    scene.add(beamMesh);
    disposables.materials.push(steelGuardMat);
    disposables.geometries.push(beamGeo);

    const seaRailWhiteMat = new THREE.MeshToonMaterial({
      color: "#F8FAFC",
      gradientMap: toonMap,
    });
    const seaRailBlueMat = new THREE.MeshToonMaterial({
      color: "#0284C7",
      gradientMap: toonMap,
    });
    const seaTopRailGeo = new THREE.BoxGeometry(240, 0.09, 0.09);
    const seaPostGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.95, 8);
    disposables.materials.push(seaRailWhiteMat, seaRailBlueMat);
    disposables.geometries.push(seaTopRailGeo, seaPostGeo);

    const seaTopRail = new THREE.Mesh(seaTopRailGeo, seaRailBlueMat);
    seaTopRail.position.set(0, 0.92, -7.75);
    const seaMidRail = new THREE.Mesh(seaTopRailGeo, seaRailWhiteMat);
    seaMidRail.position.set(0, 0.56, -7.75);
    scene.add(seaTopRail, seaMidRail);

    for (let rx = -70; rx <= 70; rx += 3.2) {
      const sp = new THREE.Mesh(seaPostGeo, seaRailWhiteMat);
      sp.position.set(rx, 0.475, -7.75);
      scene.add(sp);
    }

    const coastalStreetlights = buildCoastalStreetlights(glowTex, disposables);
    coastalStreetlights.forEach((sl) => scene.add(sl.group));

    const coastalCars = buildCoastalCars(toonMap, glowTex, disposables);
    coastalCars.forEach((c) => scene.add(c.group));

    // ------------------------------------------------------------------------
    // 11. PALETTES JOUR / COUCHER DE SOLEIL / CRÉPUSCULE & BOUCLE D'ANIMATION
    // ------------------------------------------------------------------------
    const daySkyTop = new THREE.Color("#0369A1");
    const daySkyMid = new THREE.Color("#0284C7");
    const daySkyHor = new THREE.Color("#BAE6FD");

    const sunsetSkyTop = new THREE.Color("#172554");
    const sunsetSkyMid = new THREE.Color("#581C87");
    const sunsetSkyHor = new THREE.Color("#FB923C");

    const duskSkyTop = new THREE.Color("#0A162C");
    const duskSkyMid = new THREE.Color("#162848");
    const duskSkyHor = new THREE.Color("#2D466E");

    const daySeaNear = new THREE.Color("#0284C7");
    const daySeaFar = new THREE.Color("#38BDF8");
    const duskSeaNear = new THREE.Color("#0C203C");
    const duskSeaFar = new THREE.Color("#1A355B");

    const dayHemiSky = new THREE.Color("#7DD3FC");
    const dayHemiGround = new THREE.Color("#94A3B8");
    const duskHemiSky = new THREE.Color("#5376A6");
    const duskHemiGround = new THREE.Color("#263244");

    const daySunLightCol = new THREE.Color("#FFFDF5");
    const sunsetSunLightCol = new THREE.Color("#FB923C");
    const duskSunLightCol = new THREE.Color("#93C5FD");

    const dayCloudCol = new THREE.Color("#FFFFFF");
    const sunsetCloudCol = new THREE.Color("#FDBA74");
    const duskCloudCol = new THREE.Color("#475E82");

    const dayCloudEmissive = new THREE.Color("#E0F2FE");
    const duskCloudEmissive = new THREE.Color("#1E293B");

    const dayPlaneHull = new THREE.Color("#F8FAFC");
    const nightPlaneHull = new THREE.Color("#1E293B");
    const dayPlaneWing = new THREE.Color("#E2E8F0");
    const nightPlaneWing = new THREE.Color("#334155");

    const dayFerryHull = new THREE.Color("#F8FAFC");
    const nightFerryHull = new THREE.Color("#253752");
    const dayCoastalHull = new THREE.Color("#1E3A5F");
    const nightCoastalHull = new THREE.Color("#162438");
    const dayBoatCabin = new THREE.Color("#FEF9C3");
    const nightBoatCabin = new THREE.Color("#334866");

    const pointerTarget = { x: 0, y: 0 };
    const pointerCurrent = { x: 0, y: 0 };
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const handlePointerMove = (e: PointerEvent) => {
      if (prefersReducedMotion) return;
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      pointerTarget.x = clamp(nx, -1, 1);
      pointerTarget.y = clamp(ny, -1, 1);
    };
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    const resizeObserver = new ResizeObserver((entries) => {
      if (!renderer) return;
      const entry = entries[0];
      if (!entry) return;
      const width = Math.max(entry.contentRect.width, 1);
      const height = Math.max(entry.contentRect.height, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let isHidden = document.hidden;
    let lastTimestamp = performance.now();
    let elapsedTotal = 0;
    let prevLampSide: "off" | "left" | "right" = "off";
    let wasPerchGullFlying = false;

    // État interne de transition Jour -> Coucher de soleil (15s) -> Crépuscule
    // Si la page s'ouvre déjà en mode nuit (préférence persistée), démarrer directement en ambiance nocturne
    let wasNight = isNightRef.current;
    let sunsetElapsed = SUNSET_DURATION;
    let nightBlend = wasNight ? 1.0 : 0.0;
    let appliedTrainNightTex = false;

    const currentFlightPos = new THREE.Vector3();
    const currentFlightVel = new THREE.Vector3();
    const tempSunDir = new THREE.Vector3();

    const handleVisibilityChange = () => {
      isHidden = document.hidden;
      if (!isHidden) {
        lastTimestamp = performance.now();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (isHidden || !renderer) return;

      const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;
      elapsedTotal += dt;

      const cycleTime = elapsedTotal % CYCLE_DURATION;
      const isNightNow = isNightRef.current;

      // Détection du basculement vers le mode nuit : démarre la descente solaire de 15s
      if (isNightNow && !wasNight) {
        sunsetElapsed = 0;
      }
      wasNight = isNightNow;

      if (isNightNow) {
        sunsetElapsed = Math.min(sunsetElapsed + dt, SUNSET_DURATION);
        nightBlend = clamp(nightBlend + dt * 0.65, 0, 1);
      } else {
        nightBlend = clamp(nightBlend - dt * 1.15, 0, 1);
      }

      const sunsetProgress = clamp(sunsetElapsed / SUNSET_DURATION, 0, 1);
      const easedSunset = easeInOutCubic(sunsetProgress);
      // Courbe en cloche du pic de coucher de soleil (fort entre 1s et 11s, puis s'apaise en crépuscule)
      const sunsetWarmth =
        isNightNow
          ? Math.sin(clamp(sunsetProgress * 0.92, 0, 1) * Math.PI) *
              0.85 +
            0.15 * nightBlend
          : nightBlend * 0.25;

      // A. Respiration caméra & parallaxe souris amortie
      pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * 0.045;
      pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * 0.045;

      const breathX = prefersReducedMotion
        ? 0
        : Math.sin(elapsedTotal * 0.36) * 0.085;
      const breathY = prefersReducedMotion
        ? 0
        : Math.cos(elapsedTotal * 0.28) * 0.055;

      camera.position.set(
        baseCameraPos.x + breathX + pointerCurrent.x * 0.34,
        baseCameraPos.y + breathY - pointerCurrent.y * 0.2,
        baseCameraPos.z
      );
      camera.lookAt(
        baseLookAt.x + pointerCurrent.x * 0.45,
        baseLookAt.y - pointerCurrent.y * 0.25,
        baseLookAt.z
      );

      // B. Mise à jour du ciel, du soleil couchant (15s), des étoiles, du brouillard et des lumières
      const baseTop = daySkyTop.clone().lerp(duskSkyTop, nightBlend);
      const baseMid = daySkyMid.clone().lerp(duskSkyMid, nightBlend);
      const baseHor = daySkyHor.clone().lerp(duskSkyHor, nightBlend);

      skyMat.uniforms.topColor.value
        .copy(baseTop)
        .lerp(sunsetSkyTop, sunsetWarmth * 0.55);
      skyMat.uniforms.midColor.value
        .copy(baseMid)
        .lerp(sunsetSkyMid, sunsetWarmth * 0.65);
      skyMat.uniforms.horizonColor.value
        .copy(baseHor)
        .lerp(sunsetSkyHor, sunsetWarmth * 0.78);

      // Descente du soleil de y=15.5 jusqu'à y=-4.5 sous l'horizon marin en 15s
      const sunWorldY = lerp(15.5, -4.5, easedSunset);
      const sunWorldX = lerp(32.0, 42.0, easedSunset);
      const sunWorldZ = -215;

      settingSunGroup.position.set(sunWorldX, sunWorldY, sunWorldZ);
      const sunAboveHorizon = smoothstep(-3.8, 1.5, sunWorldY);
      settingSunGroup.visible =
        (isNightNow || nightBlend > 0.05) && sunAboveHorizon > 0.01;
      sunDiscMat.opacity = 0.94 * sunAboveHorizon * nightBlend;
      sunHaloMat.opacity = 0.76 * sunAboveHorizon * nightBlend;
      sunDiscMat.color
        .set("#FDE047")
        .lerp(new THREE.Color("#FB7185"), easedSunset * 0.75);

      tempSunDir.set(sunWorldX, Math.max(sunWorldY, -1.5), sunWorldZ).normalize();
      skyMat.uniforms.sunDir.value.copy(tempSunDir);
      skyMat.uniforms.sunGlowStrength.value =
        sunsetWarmth * 0.95 + nightBlend * 0.14;

      // Étoiles scintillantes nocturnes
      const starOpacity = smoothstep(0.45, 0.95, nightBlend);
      starMat.uniforms.uTime.value = elapsedTotal;
      starMat.uniforms.uOpacity.value = starOpacity;
      starField.visible = starOpacity > 0.01;

      scene.background = skyMat.uniforms.horizonColor.value;
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(skyMat.uniforms.horizonColor.value);
      }

      hemiLight.color.copy(dayHemiSky).lerp(duskHemiSky, nightBlend);
      hemiLight.groundColor
        .copy(dayHemiGround)
        .lerp(duskHemiGround, nightBlend);
      hemiLight.intensity = lerp(0.96, 0.64, nightBlend);

      sunLight.color
        .copy(daySunLightCol)
        .lerp(duskSunLightCol, nightBlend)
        .lerp(sunsetSunLightCol, sunsetWarmth * 0.75);
      sunLight.intensity = lerp(2.05, 0.74, nightBlend);
      sunLight.position.set(
        lerp(22, 34, nightBlend),
        lerp(36, 18, nightBlend),
        lerp(18, -28, nightBlend)
      );

      // Nuages : disparition complète la nuit
      const cloudOpacity = clamp(1 - nightBlend * 1.45, 0, 1);
      cloudMat.color
        .copy(dayCloudCol)
        .lerp(duskCloudCol, nightBlend)
        .lerp(sunsetCloudCol, sunsetWarmth * 0.65);
      cloudMat.emissive
        .copy(dayCloudEmissive)
        .lerp(duskCloudEmissive, nightBlend);
      cloudMat.emissiveIntensity = lerp(0.28, 0.12, nightBlend);
      cloudMat.opacity = cloudOpacity;

      // C. Ondulation du drapeau 「海之家」 & feuillage
      const posAttr = bannerGeo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < arr.length; i += 3) {
        const bx = bannerBasePositions[i];
        const by = bannerBasePositions[i + 1];
        const hangFactor = clamp((bannerHeight / 2 - by) / bannerHeight, 0, 1);
        const ripple =
          Math.sin(elapsedTotal * 3.2 - hangFactor * 4.4 + bx * 2.1) *
            0.095 *
            Math.pow(hangFactor, 1.35) +
          Math.cos(elapsedTotal * 1.7 + bx * 1.4) * 0.03 * hangFactor;
        arr[i + 2] = bannerBasePositions[i + 2] + ripple;
      }
      posAttr.needsUpdate = true;
      bannerGeo.computeVertexNormals();

      foliageClusters.forEach((f) => {
        f.mesh.position.x =
          f.baseX + Math.sin(elapsedTotal * 1.8 + f.phase) * 0.025;
      });

      const showClouds = cloudOpacity > 0.01;
      cloudClusters.forEach((c, idx) => {
        c.visible = showClouds;
        c.position.x += dt * (0.28 + idx * 0.05);
        if (c.position.x > 165) c.position.x = 18;
      });

      // D. Avions lointains (silhouettes & feux de navigation nocturnes)
      const lightsOn = nightBlend > 0.35;
      contrailMat.uniforms.uOpacity.value = lerp(0.72, 0.14, nightBlend);

      airliners.forEach((plane) => {
        const stepX = plane.direction * plane.speed * dt;
        plane.group.position.x += stepX;
        plane.group.position.z += Math.abs(stepX) * plane.headingSlopeZ;

        if (plane.direction === 1 && plane.group.position.x > plane.maxX) {
          plane.group.position.x = plane.minX;
          plane.group.position.z = plane.baseZ;
        } else if (
          plane.direction === -1 &&
          plane.group.position.x < plane.minX
        ) {
          plane.group.position.x = plane.maxX;
          plane.group.position.z = plane.baseZ;
        }

        plane.hullMat.color.copy(dayPlaneHull).lerp(nightPlaneHull, nightBlend);
        plane.wingMat.color.copy(dayPlaneWing).lerp(nightPlaneWing, nightBlend);
        plane.navLightsGroup.visible = lightsOn;
        if (lightsOn) {
          const pulse = Math.sin(elapsedTotal * 5.2 + plane.phase * 3.0);
          plane.strobeMesh.visible = pulse > 0.55;
        }
      });

      // E. Mouettes (masquées en mode nuit)
      const showSeagulls = !isNightNow && nightBlend < 0.4;
      skySeagulls.forEach((g) => {
        g.rig.root.visible = showSeagulls;
        if (!showSeagulls) return;

        const theta = elapsedTotal * g.angularSpeed * g.direction + g.phase;
        const nextX = g.centerX + Math.cos(theta) * g.radiusX;
        const nextZ = g.centerZ + Math.sin(theta) * g.radiusZ;
        const nextY =
          g.centerY + Math.sin(elapsedTotal * 1.25 + g.phase) * g.bobAmp;

        const vx = -Math.sin(theta) * g.radiusX * g.direction;
        const vz = Math.cos(theta) * g.radiusZ * g.direction;

        g.rig.root.position.set(nextX, nextY, nextZ);
        g.rig.root.rotation.y = Math.atan2(vx, vz);
        g.rig.bodyGroup.rotation.z = -0.22 * g.direction;

        const glideMix = smoothstep(
          0.35,
          0.75,
          Math.sin(elapsedTotal * 0.7 + g.phase)
        );
        const flapCycle = Math.sin(elapsedTotal * g.flapSpeed + g.phase * 2.0);
        const innerAngle = lerp(flapCycle * 0.42, 0.06, glideMix);
        const outerAngle = lerp(
          Math.sin(elapsedTotal * g.flapSpeed + g.phase * 2.0 - 0.55) * 0.34,
          -0.08,
          glideMix
        );

        g.rig.leftInnerWing.rotation.z = -innerAngle;
        g.rig.leftOuterWing.rotation.z = -outerAngle;
        g.rig.rightInnerWing.rotation.z = innerAngle;
        g.rig.rightOuterWing.rotation.z = outerAngle;
      });

      // Mouette du mât
      perchGull.root.visible = showSeagulls;
      const pt = elapsedTotal % PERCH_CYCLE;
      const isPerchGullFlying =
        showSeagulls &&
        pt >= TAKEOFF_TIME &&
        pt < TAKEOFF_TIME + FLIGHT_DURATION;

      if (isPerchGullFlying && !wasPerchGullFlying) {
        soundEngineRef.current?.triggerSeagullSequence();
      }
      wasPerchGullFlying = isPerchGullFlying;

      if (showSeagulls) {
        if (!isPerchGullFlying) {
          perchGull.root.position.copy(perchPos);
          perchGull.root.rotation.set(0, perchYaw, 0);
          perchGull.bodyGroup.position.y = Math.sin(elapsedTotal * 2.6) * 0.006;
          perchGull.bodyGroup.rotation.set(0.04, 0, 0);

          perchGull.headGroup.rotation.y =
            Math.sin(pt * 1.35) * 0.42 + Math.cos(pt * 0.6) * 0.15;
          perchGull.headGroup.rotation.x = Math.sin(pt * 1.9) * 0.08;

          perchGull.leftInnerWing.rotation.set(0.08, -0.15, 1.32);
          perchGull.leftOuterWing.rotation.set(0, 0.12, -0.98);
          perchGull.rightInnerWing.rotation.set(0.08, 0.15, -1.32);
          perchGull.rightOuterWing.rotation.set(0, -0.12, 0.98);

          perchGull.legsGroup.position.set(0, -0.08, -0.01);
          perchGull.legsGroup.rotation.x = 0;
        } else {
          const flightT = pt - TAKEOFF_TIME;
          evaluateHermiteSpline(
            perchFlightWaypoints,
            flightT,
            currentFlightPos,
            currentFlightVel
          );

          const takeoffBlend = smoothstep(0.0, 0.9, flightT);
          const landingBlend = smoothstep(
            FLIGHT_DURATION - 1.4,
            FLIGHT_DURATION,
            flightT
          );
          const airborne = takeoffBlend * (1 - landingBlend);

          const horizSpeed = Math.hypot(currentFlightVel.x, currentFlightVel.z);
          const rawFlightYaw = Math.atan2(
            currentFlightVel.x,
            currentFlightVel.z
          );

          let yaw = rawFlightYaw;
          if (flightT < 1.0) {
            yaw = lerpAngle(
              perchYaw,
              rawFlightYaw,
              smoothstep(0.0, 1.0, flightT)
            );
          } else if (flightT > FLIGHT_DURATION - 1.2) {
            yaw = lerpAngle(
              rawFlightYaw,
              perchYaw,
              smoothstep(FLIGHT_DURATION - 1.2, FLIGHT_DURATION, flightT)
            );
          }

          const rawPitch =
            -Math.atan2(currentFlightVel.y, Math.max(horizSpeed, 0.9)) * 0.45;
          const pitch = rawPitch * airborne;
          const roll = -0.24 * airborne;

          perchGull.root.position.copy(currentFlightPos);
          perchGull.root.rotation.set(pitch, yaw, 0);
          perchGull.bodyGroup.position.y = 0;
          perchGull.bodyGroup.rotation.set(lerp(0.04, 0, airborne), 0, roll);
          perchGull.headGroup.rotation.set(0, 0, 0);

          const glidePhase = smoothstep(
            0.35,
            0.78,
            Math.sin(flightT * 0.85 - 0.6)
          );
          const glideWeight =
            glidePhase *
            smoothstep(1.4, 2.4, flightT) *
            (1 -
              smoothstep(
                FLIGHT_DURATION - 2.6,
                FLIGHT_DURATION - 1.6,
                flightT
              ));

          const flapFreq = lerp(7.8, 6.2, airborne);
          const beat = Math.sin(flightT * flapFreq) * 0.44;
          const beatTip = Math.sin(flightT * flapFreq - 0.5) * 0.34;

          const activeInner = lerp(beat, 0.05, glideWeight);
          const activeOuter = lerp(beatTip, -0.07, glideWeight);

          const foldStart = smoothstep(
            FLIGHT_DURATION - 0.55,
            FLIGHT_DURATION,
            flightT
          );
          const unfoldEnd = smoothstep(0.0, 0.55, flightT);
          const wingOpen = unfoldEnd * (1 - foldStart);

          perchGull.leftInnerWing.rotation.set(
            0.08 * (1 - wingOpen),
            -0.15 * (1 - wingOpen),
            lerp(1.32, -activeInner, wingOpen)
          );
          perchGull.leftOuterWing.rotation.set(
            0,
            0.12 * (1 - wingOpen),
            lerp(-0.98, -activeOuter, wingOpen)
          );
          perchGull.rightInnerWing.rotation.set(
            0.08 * (1 - wingOpen),
            0.15 * (1 - wingOpen),
            lerp(-1.32, activeInner, wingOpen)
          );
          perchGull.rightOuterWing.rotation.set(
            0,
            -0.12 * (1 - wingOpen),
            lerp(0.98, activeOuter, wingOpen)
          );

          const gearRetracted =
            smoothstep(0.1, 0.7, flightT) *
            (1 -
              smoothstep(
                FLIGHT_DURATION - 1.1,
                FLIGHT_DURATION - 0.25,
                flightT
              ));
          perchGull.legsGroup.rotation.x = -1.25 * gearRetracted;
          perchGull.legsGroup.position.set(
            0,
            lerp(-0.08, -0.05, gearRetracted),
            lerp(-0.01, -0.14, gearRetracted)
          );
        }
      }

      // F. Océan, écume & bateaux au loin
      oceanMat.uniforms.uTime.value = elapsedTotal;
      oceanMat.uniforms.uNearColor.value
        .copy(daySeaNear)
        .lerp(duskSeaNear, nightBlend);
      oceanMat.uniforms.uFarColor.value
        .copy(daySeaFar)
        .lerp(duskSeaFar, nightBlend);
      oceanMat.uniforms.uFogColor.value.copy(skyMat.uniforms.horizonColor.value);
      oceanMat.uniforms.uSunReflectStrength.value =
        sunsetWarmth * sunAboveHorizon * 0.9;
      oceanMat.uniforms.uSunX.value = sunWorldX;

      foamMesh.position.z = -8.45 + Math.sin(elapsedTotal * 1.1) * 0.14;
      foamMat.opacity = lerp(0.65, 0.34, nightBlend);
      wakeMat.uniforms.uOpacity.value = lerp(0.78, 0.28, nightBlend);

      distantBoats.forEach((boat, idx) => {
        boat.group.position.x += boat.direction * boat.speed * dt;
        boat.group.position.y =
          boat.baseY + Math.sin(elapsedTotal * 1.4 + boat.phase) * 0.035;
        boat.group.rotation.z =
          Math.sin(elapsedTotal * 1.15 + boat.phase) * 0.022;
        boat.group.rotation.x =
          Math.cos(elapsedTotal * 0.95 + boat.phase) * 0.018;

        if (boat.direction === 1 && boat.group.position.x > boat.maxX) {
          boat.group.position.x = boat.minX;
        } else if (
          boat.direction === -1 &&
          boat.group.position.x < boat.minX
        ) {
          boat.group.position.x = boat.maxX;
        }

        const baseHull = idx === 0 ? dayFerryHull : dayCoastalHull;
        const darkHull = idx === 0 ? nightFerryHull : nightCoastalHull;
        boat.hullPrimaryMat.color.copy(baseHull).lerp(darkHull, nightBlend);
        boat.cabinMat.color
          .copy(dayBoatCabin)
          .lerp(nightBoatCabin, nightBlend);
        boat.nightLightsGroup.visible = lightsOn;
      });

      // G. Lampadaires (sphère 3D) & voitures côtières
      const lampStrength = smoothstep(0.22, 0.65, nightBlend);
      coastalStreetlights.forEach((sl) => {
        const active = lampStrength > 0.02;
        sl.bulbMat.emissiveIntensity = lampStrength * 3.8;
        sl.bulbMat.color.set(active ? "#FFFBEB" : "#E2E8F0");
        sl.haloMesh.visible = active;
        sl.coneMesh.visible = active;
        sl.groundPoolMesh.visible = active;

        sl.haloMat.uniforms.uOpacity.value = lampStrength * 0.78;
        sl.coneMat.uniforms.uOpacity.value = lampStrength * 0.42;
        if (sl.groundPoolMesh.material instanceof THREE.MeshBasicMaterial) {
          sl.groundPoolMesh.material.opacity = lampStrength * 0.28;
        }
        if (sl.pointLight) {
          sl.pointLight.intensity = lampStrength * 2.4;
        }
      });

      coastalCars.forEach((car) => {
        car.group.position.x += car.direction * car.speed * dt;
        if (car.direction === 1 && car.group.position.x > 82) {
          car.group.position.x = -82;
        } else if (car.direction === -1 && car.group.position.x < -82) {
          car.group.position.x = 82;
        }

        car.glassMat.emissiveIntensity = lampStrength * 1.45;
        car.glassMat.color.set(lightsOn ? "#FEF08A" : "#0F172A");
        car.nightLightsGroup.visible = lightsOn;
      });

      // H. Machine à états du passage à niveau & de la rame Enoden 502
      const areLightsActive =
        cycleTime >= PHASE_1_END && cycleTime < LIGHTS_OFF_TIME;

      let currentLampSide: "off" | "left" | "right" = "off";
      if (areLightsActive) {
        const flashStep = Math.floor((cycleTime - PHASE_1_END) / 0.54);
        currentLampSide = flashStep % 2 === 0 ? "left" : "right";
      }

      if (currentLampSide !== prevLampSide) {
        prevLampSide = currentLampSide;
        if (currentLampSide === "left" || currentLampSide === "right") {
          soundEngineRef.current?.triggerCrossingBell();
        }
      }

      const leftLit = currentLampSide === "left";
      const rightLit = currentLampSide === "right";

      [leftSignal, rightSignal].forEach((sig) => {
        sig.leftLampMat.emissiveIntensity = leftLit ? 3.2 : 0;
        sig.leftLampMat.color.set(leftLit ? "#FF3B30" : "#450A0A");
        sig.leftGlow.visible = leftLit;

        sig.rightLampMat.emissiveIntensity = rightLit ? 3.2 : 0;
        sig.rightLampMat.color.set(rightLit ? "#FF3B30" : "#450A0A");
        sig.rightGlow.visible = rightLit;
      });

      let gateAngle = GATE_OPEN_ANGLE;
      if (cycleTime >= PRE_ALERT_END && cycleTime < PHASE_2_END) {
        const p = (cycleTime - PRE_ALERT_END) / (PHASE_2_END - PRE_ALERT_END);
        gateAngle = GATE_OPEN_ANGLE * (1 - easeGateClose(p));
      } else if (cycleTime >= PHASE_2_END && cycleTime < LIGHTS_OFF_TIME) {
        gateAngle = 0;
      } else if (cycleTime >= LIGHTS_OFF_TIME && cycleTime < GATES_OPEN_END) {
        const p =
          (cycleTime - LIGHTS_OFF_TIME) / (GATES_OPEN_END - LIGHTS_OFF_TIME);
        gateAngle = GATE_OPEN_ANGLE * easeInOutCubic(p);
      }

      leftSignal.gatePivot.rotation.z = gateAngle;
      rightSignal.gatePivot.rotation.z = -gateAngle;

      // Éclairage des vitres passagers/conducteur et feux du train la nuit
      if (lightsOn !== appliedTrainNightTex) {
        appliedTrainNightTex = lightsOn;
        trainRig.sideMat.map = lightsOn
          ? trainRig.sideNightTex
          : trainRig.sideDayTex;
        trainRig.frontMat.map = lightsOn
          ? trainRig.frontNightTex
          : trainRig.frontDayTex;
        trainRig.sideMat.needsUpdate = true;
        trainRig.frontMat.needsUpdate = true;
      }
      trainRig.sideMat.emissiveIntensity = lampStrength * 1.15;
      trainRig.frontMat.emissiveIntensity = lampStrength * 1.25;
      trainRig.headlightMat.emissiveIntensity = lerp(2.4, 4.5, lampStrength);
      trainRig.taillightMat.emissiveIntensity = lerp(0.35, 3.2, lampStrength);
      trainRig.headHaloMats.forEach((m) => {
        m.uniforms.uOpacity.value = lampStrength * 0.88;
      });
      trainRig.tailHaloMats.forEach((m) => {
        m.uniforms.uOpacity.value = lampStrength * 0.82;
      });

      const isTrainActive =
        cycleTime >= TRAIN_START && cycleTime <= TRAIN_END;
      if (isTrainActive) {
        trainRig.group.visible = true;
        trainRig.nightBeamGroup.visible = lightsOn;
        trainRig.headlightPoint.intensity = lampStrength * 2.8;

        const trainProgress =
          (cycleTime - TRAIN_START) / (TRAIN_END - TRAIN_START);
        const easedProgress =
          smoothstep(0.0, 0.06, trainProgress) * 0.04 + trainProgress * 0.96;
        const nextX =
          TRAIN_START_X + (TRAIN_END_X - TRAIN_START_X) * easedProgress;
        const dx = nextX - trainRig.group.position.x;
        trainRig.group.position.x = nextX;

        trainRig.car1.rotation.z = Math.sin(elapsedTotal * 9.5) * 0.0045;
        trainRig.car2.rotation.z = Math.cos(elapsedTotal * 9.5) * 0.0045;
        const wheelDelta = dx / 0.32;
        trainRig.wheels.forEach((w) => {
          w.rotation.z -= wheelDelta;
        });

        soundEngineRef.current?.updateTrainAudio(nextX, true);
      } else {
        trainRig.group.visible = false;
        trainRig.nightBeamGroup.visible = false;
        trainRig.headlightPoint.intensity = 0;
        trainRig.group.position.x = TRAIN_START_X;
        soundEngineRef.current?.updateTrainAudio(TRAIN_START_X, false);
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      resizeObserver.disconnect();

      disposables.geometries.forEach((g) => g.dispose());
      disposables.materials.forEach((m) => m.dispose());
      disposables.textures.forEach((t) => t.dispose());

      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, [containerRef, soundEngineRef, isNightRef]);
}

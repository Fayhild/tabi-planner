"use client";

import type React from "react";
import { useEffect } from "react";
import * as THREE from "three";
import {
  buildBirdFlock,
  buildIlluminatedMistLayers,
  buildRyobuTorii,
  buildWasenBoats,
  createLanternPaperTexture,
  createWeatheredToriiTexture,
} from "./sceneBuilders";

export interface UseShirahigeSceneParams {
  containerRef: React.RefObject<HTMLDivElement | null>;
  canvasHostRef: React.RefObject<HTMLDivElement | null>;
  isNightRef: React.MutableRefObject<boolean>;
  forceSceneSyncRef: React.MutableRefObject<(() => void) | null>;
}

export function useShirahigeScene({
  containerRef,
  canvasHostRef,
  isNightRef,
  forceSceneSyncRef,
}: UseShirahigeSceneParams) {
  useEffect(() => {
    const container = containerRef.current;
    const canvasHost = canvasHostRef.current;
    if (!container || !canvasHost) return;

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const registerGeometry = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const registerMaterial = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };
    const registerTexture = <T extends THREE.Texture>(t: T): T => {
      textures.push(t);
      return t;
    };

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let prefersReducedMotion = motionQuery.matches;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.localClippingEnabled = true;

    canvasHost.innerHTML = "";
    canvasHost.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Misty twilight/night blue palette (inspired by nocturnal pagoda ambiance, zero stars)
    const DAY_BG = new THREE.Color("#FBF7F0");
    const NIGHT_BG = new THREE.Color("#0F1B2E");
    const DAY_FOG = new THREE.Color("#DCEEF5");
    const NIGHT_FOG = new THREE.Color("#1E324F");

    const DAY_SKY_TOP = new THREE.Color("#FBF7F0");
    const NIGHT_SKY_TOP = new THREE.Color("#0E192B");
    const DAY_SKY_HORIZON = new THREE.Color("#DCEEF5");
    const NIGHT_SKY_HORIZON = new THREE.Color("#1E324F");
    const DAY_SKY_GLOW = new THREE.Color("#F5E7DD");
    const NIGHT_SKY_GLOW = new THREE.Color("#263F61");

    const DAY_WATER_SHALLOW = new THREE.Color("#8ECAE6");
    const NIGHT_WATER_SHALLOW = new THREE.Color("#162B42");
    const DAY_WATER_DEEP = new THREE.Color("#76B5C5");
    const NIGHT_WATER_DEEP = new THREE.Color("#0E1D30");
    const DAY_TORII_REFL = new THREE.Color("#3D1B20");
    const NIGHT_TORII_REFL = new THREE.Color("#241015");

    // Generous nocturnal blue fill so the entire Torii silhouette & details remain legible
    const DAY_AMBIENT = new THREE.Color("#FBF7F0");
    const NIGHT_AMBIENT = new THREE.Color("#324D73");
    const DAY_HEMI_SKY = new THREE.Color("#FBF7F0");
    const NIGHT_HEMI_SKY = new THREE.Color("#3D5E8C");
    const DAY_HEMI_GND = new THREE.Color("#76B5C5");
    const NIGHT_HEMI_GND = new THREE.Color("#182B42");
    const DAY_SUN = new THREE.Color("#FFF5E8");
    const NIGHT_SUN = new THREE.Color("#9EC0EB");
    const DAY_RIM = new THREE.Color("#DCEEF5");
    const NIGHT_RIM = new THREE.Color("#496D9E");

    const fog = new THREE.FogExp2(DAY_FOG.getHex(), 0.0068);
    scene.background = DAY_BG.clone();
    scene.fog = fog;

    const initialAspect = Math.max(
      0.4,
      container.clientWidth / Math.max(1, container.clientHeight)
    );
    const camera = new THREE.PerspectiveCamera(46, initialAspect, 0.1, 1000);
    const baseCamPos = new THREE.Vector3(0, 1.15, 12.6);
    const baseLookAt = new THREE.Vector3(0, 2.55, 0);
    camera.position.copy(baseCamPos);
    camera.lookAt(baseLookAt);

    // Planar reflection render target for real-time rippling torii reflection on Lake Biwa
    const reflectionRT = new THREE.WebGLRenderTarget(1024, 1024, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
    });
    const mirrorCamera = camera.clone();
    const reflectionMatrix = new THREE.Matrix4();
    const waterClipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.02);

    const ambientLight = new THREE.AmbientLight(DAY_AMBIENT.clone(), 1.35);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(
      DAY_HEMI_SKY.clone(),
      DAY_HEMI_GND.clone(),
      1.15
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(DAY_SUN.clone(), 1.85);
    sunLight.position.set(7.5, 9.0, 5.5);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(DAY_RIM.clone(), 0.75);
    rimLight.position.set(-6.0, 4.0, -8.0);
    scene.add(rimLight);

    // 1. Atmospheric Misty Sky Dome Shader (zero stars — pure mist)
    const skyGeo = registerGeometry(new THREE.SphereGeometry(550, 48, 32));
    const skyMat = registerMaterial(
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uWashiColor: { value: DAY_SKY_TOP.clone() },
          uPorcelainHorizon: { value: DAY_SKY_HORIZON.clone() },
          uSoftDawnTint: { value: DAY_SKY_GLOW.clone() },
        },
        vertexShader: /* glsl */ `
          varying vec3 vWorldDir;
          void main() {
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vWorldDir = normalize(worldPos.xyz);
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uWashiColor;
          uniform vec3 uPorcelainHorizon;
          uniform vec3 uSoftDawnTint;
          varying vec3 vWorldDir;

          void main() {
            float elev = clamp(vWorldDir.y, 0.0, 1.0);
            float skyCurve = pow(elev, 0.42);
            vec3 sky = mix(uPorcelainHorizon, uWashiColor, smoothstep(0.0, 0.48, skyCurve));

            float rightGlow = smoothstep(-0.1, 0.55, vWorldDir.x) * exp(-elev * 14.0);
            sky = mix(sky, uSoftDawnTint, rightGlow * 0.42);

            float leftTextShield = smoothstep(0.08, -0.35, vWorldDir.x);
            sky = mix(sky, uWashiColor, leftTextShield * 0.82);

            gl_FragColor = vec4(sky, 1.0);
          }
        `,
      })
    );
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyDome);

    // 2. Procedural Ryōbu-torii (両部鳥居) positioned on the right third with hanging lantern
    const toriiTexture = registerTexture(createWeatheredToriiTexture());
    const lanternPaperTexture = registerTexture(createLanternPaperTexture());
    const {
      torii: toriiGroup,
      lanternMainLight: toriiMainLight,
      lanternUpperLight: toriiUpperLight,
      lanternLowerLight: toriiLowerLight,
      lanternPaperMat: toriiLanternPaperMat,
      lanternBloom: toriiLanternBloom,
      lanternGroup: toriiLanternGroup,
      lanternCoreAnchor: toriiLanternAnchor,
    } = buildRyobuTorii(
      registerGeometry,
      registerMaterial,
      toriiTexture,
      lanternPaperTexture
    );

    const computeToriiX = (aspect: number) => {
      const t = THREE.MathUtils.clamp((aspect - 0.6) / 0.85, 0, 1);
      return THREE.MathUtils.lerp(1.05, 2.85, t);
    };

    toriiGroup.position.set(computeToriiX(initialAspect), 0, -2.2);
    toriiGroup.rotation.y = THREE.MathUtils.degToRad(18);
    scene.add(toriiGroup);
    scene.add(toriiLanternBloom.mesh);

    const toriiLanternWorldPos = new THREE.Vector3();
    const boatLanternWorldPositions = [
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
    ];

    // 3. Infinite Lake Biwa Water Disk
    const waterGeo = registerGeometry(new THREE.CircleGeometry(650, 128));
    waterGeo.rotateX(-Math.PI * 0.5);

    const waterMat = registerMaterial(
      new THREE.ShaderMaterial({
        transparent: false,
        uniforms: {
          uTime: { value: 12.0 },
          uNightFactor: { value: 0.0 },
          uCameraPos: { value: camera.position.clone() },
          uToriiPos: {
            value: new THREE.Vector2(
              toriiGroup.position.x,
              toriiGroup.position.z
            ),
          },
          uToriiLanternPos: { value: toriiLanternWorldPos },
          uBoatLanternPositions: { value: boatLanternWorldPositions },
          uReflectionMap: { value: reflectionRT.texture },
          uReflectionMatrix: { value: reflectionMatrix },
          uWaterShallow: { value: DAY_WATER_SHALLOW.clone() },
          uWaterDeep: { value: DAY_WATER_DEEP.clone() },
          uHorizonMist: { value: DAY_SKY_HORIZON.clone() },
          uWashiCream: { value: DAY_SKY_TOP.clone() },
          uToriiReflectionTint: { value: DAY_TORII_REFL.clone() },
          uFogColor: { value: DAY_FOG.clone() },
          uFogDensity: { value: 0.0068 },
        },
        vertexShader: /* glsl */ `
          uniform mat4 uReflectionMatrix;
          varying vec3 vWorldPos;
          varying vec4 vReflectCoord;

          void main() {
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vWorldPos = worldPos.xyz;
            vReflectCoord = uReflectionMatrix * worldPos;
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uNightFactor;
          uniform vec3 uCameraPos;
          uniform vec2 uToriiPos;
          uniform vec3 uToriiLanternPos;
          uniform vec3 uBoatLanternPositions[3];
          uniform sampler2D uReflectionMap;
          uniform vec3 uWaterShallow;
          uniform vec3 uWaterDeep;
          uniform vec3 uHorizonMist;
          uniform vec3 uWashiCream;
          uniform vec3 uToriiReflectionTint;
          uniform vec3 uFogColor;
          uniform float uFogDensity;

          varying vec3 vWorldPos;
          varying vec4 vReflectCoord;

          float waveHeight(vec2 p, float t) {
            float w = 0.0;
            w += sin(p.x * 1.45 + p.y * 3.8 + t * 0.85) * 0.018;
            w += sin(p.x * -2.2 + p.y * 5.4 - t * 0.68) * 0.013;
            w += sin(p.x * 3.7 + p.y * 9.2 + t * 1.12) * 0.007;
            w += cos(p.x * 0.85 - p.y * 2.1 + t * 0.45) * 0.022;
            return w;
          }

          vec3 computeWaterNormal(vec2 p, float t, float distAtten) {
            float eps = 0.045;
            float hC = waveHeight(p, t);
            float hX = waveHeight(p + vec2(eps, 0.0), t);
            float hZ = waveHeight(p + vec2(0.0, eps), t);
            return normalize(vec3((hC - hX) / eps * distAtten, 1.0, (hC - hZ) / eps * distAtten));
          }

          vec3 computeLanternWaterLight(vec3 lightPos, vec3 surfPos, vec3 N, vec3 viewDir, float strength, float trailSpread) {
            vec3 toLight = lightPos - surfPos;
            float d = length(toLight);
            vec3 L = toLight / max(d, 0.0001);

            float diffuse = max(dot(N, L), 0.0) / (1.0 + d * d * 0.11);

            vec3 perturbedN = normalize(vec3(N.x * 2.4, 1.0, N.z * 2.4));
            vec3 H = normalize(L + viewDir);
            float spec = pow(max(dot(perturbedN, H), 0.0), 38.0) / (1.0 + d * 0.22);

            vec2 delta = surfPos.xz - lightPos.xz;
            float bentX = delta.x + N.x * 1.8;
            float trail = exp(-(bentX * bentX) * trailSpread) * exp(-abs(delta.y) * 0.18);

            vec3 warmGlow = vec3(1.0, 0.65, 0.24) * (diffuse * 0.82 + trail * 0.36);
            vec3 hotSparkle = vec3(1.0, 0.88, 0.58) * spec * 1.55;
            return (warmGlow + hotSparkle) * strength;
          }

          void main() {
            vec3 toCam = uCameraPos - vWorldPos;
            float dist = length(toCam);
            vec3 viewDir = toCam / max(dist, 0.0001);

            float distAtten = 1.0 / (1.0 + dist * 0.05);
            vec3 N = computeWaterNormal(vWorldPos.xz, uTime, distAtten * 1.35);

            float cosTheta = clamp(dot(N, viewDir), 0.0, 1.0);
            float fresnel = 0.06 + 0.94 * pow(1.0 - cosTheta, 3.8);

            float depthGrad = smoothstep(2.0, 32.0, dist);
            vec3 waterBody = mix(uWaterShallow, uWaterDeep, depthGrad);

            float toriiProx = length((vWorldPos.xz - uToriiPos) * vec2(0.75, 1.15));
            float pillarShade = 1.0 - 0.16 * exp(-toriiProx * toriiProx * 0.55);
            waterBody *= pillarShade;

            vec3 skyRefl = mix(uWashiCream, uHorizonMist, smoothstep(0.0, 0.45, fresnel));
            vec3 baseColor = mix(waterBody, skyRefl, clamp(fresnel * 0.86, 0.0, 0.94));

            float leftCalmMask = smoothstep(1.4, -4.8, vWorldPos.x) * smoothstep(55.0, 4.0, dist);
            baseColor = mix(baseColor, mix(uWashiCream, uHorizonMist, 0.32), leftCalmMask * 0.78);

            vec2 projUv = (vReflectCoord.xy / max(vReflectCoord.w, 0.0001)) * 0.5 + 0.5;
            float dzFromTorii = max(0.0, vWorldPos.z - uToriiPos.y);
            float rippleStretch = smoothstep(0.0, 11.0, dzFromTorii);
            vec2 rippleOffset = vec2(
              N.x * (0.042 + rippleStretch * 0.032),
              N.z * (0.028 + rippleStretch * 0.025)
            );
            vec2 sampleUv = projUv + rippleOffset;

            if (
              sampleUv.x > 0.02 && sampleUv.x < 0.98 &&
              sampleUv.y > 0.02 && sampleUv.y < 0.98 &&
              vReflectCoord.w > 0.0
            ) {
              vec4 reflSample = texture2D(uReflectionMap, sampleUv);
              float edgeFade =
                smoothstep(0.02, 0.07, sampleUv.x) *
                smoothstep(0.98, 0.93, sampleUv.x) *
                smoothstep(0.02, 0.07, sampleUv.y) *
                smoothstep(0.98, 0.93, sampleUv.y);
              float reflMask = reflSample.a * edgeFade;

              if (reflMask > 0.005) {
                vec3 reflectedTorii = mix(uToriiReflectionTint, reflSample.rgb * 0.78, 0.62);
                float verticalFade = exp(-dzFromTorii * 0.082);
                float reflectionStrength = reflMask * verticalFade * (1.0 - fresnel * 0.35) * 0.78;
                baseColor = mix(baseColor, reflectedTorii, clamp(reflectionStrength, 0.0, 0.82));
              }
            }

            // Warm lantern reflections from the shrine & 3 boats on Lake Biwa
            if (uNightFactor > 0.001) {
              vec3 lanternWaterGlow = computeLanternWaterLight(
                uToriiLanternPos,
                vWorldPos,
                N,
                viewDir,
                1.55,
                1.5
              );
              for (int i = 0; i < 3; i++) {
                lanternWaterGlow += computeLanternWaterLight(
                  uBoatLanternPositions[i],
                  vWorldPos,
                  N,
                  viewDir,
                  0.95,
                  2.2
                );
              }
              baseColor += lanternWaterGlow * uNightFactor;
            }

            vec3 sunDir = normalize(vec3(0.55, 0.42, -0.72));
            vec3 halfVec = normalize(sunDir + viewDir);
            float spec = pow(max(dot(N, halfVec), 0.0), 96.0);
            float daySpecScale = mix(0.22, 0.05, uNightFactor);
            baseColor += vec3(1.0, 0.97, 0.92) * spec * daySpecScale * (1.0 - leftCalmMask * 0.75);

            float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
            vec3 effectiveFog = mix(
              uFogColor,
              mix(uWashiCream, uFogColor, 0.45),
              smoothstep(0.5, -5.0, vWorldPos.x)
            );
            vec3 finalColor = mix(baseColor, effectiveFog, clamp(fogFactor, 0.0, 1.0));

            gl_FragColor = vec4(finalColor, 1.0);
          }
        `,
      })
    );
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    scene.add(waterMesh);

    // 4. Poetic Life: Dispersed Kamome (daytime only) + Floating Wasen Boats with lanterns
    const birds = buildBirdFlock(registerGeometry, registerMaterial);
    birds.forEach((b) => scene.add(b.mesh));

    const boats = buildWasenBoats(
      registerGeometry,
      registerMaterial,
      lanternPaperTexture
    );
    boats.forEach((b) => {
      scene.add(b.group);
      scene.add(b.lanternBloom.mesh);
    });

    // 5. Drifting Illuminated Mist / Smoke Layers passing in front of lit areas
    const mistLayers = buildIlluminatedMistLayers(
      registerGeometry,
      registerMaterial,
      toriiLanternWorldPos,
      boatLanternWorldPositions
    );
    mistLayers.forEach((m) => scene.add(m.mesh));

    const pointerTarget = { x: 0, y: 0 };
    const pointerCurrent = { x: 0, y: 0 };
    let nightFactor = isNightRef.current ? 1 : 0;

    const handlePointerMove = (e: PointerEvent) => {
      if (prefersReducedMotion) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      pointerTarget.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerTarget.y = THREE.MathUtils.clamp(ny, -1, 1);
    };
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    const applyThemeFactor = (nf: number, t: number) => {
      (scene.background as THREE.Color).lerpColors(DAY_BG, NIGHT_BG, nf);
      fog.color.lerpColors(DAY_FOG, NIGHT_FOG, nf);
      fog.density = THREE.MathUtils.lerp(0.0068, 0.0078, nf);

      skyMat.uniforms.uWashiColor.value.lerpColors(DAY_SKY_TOP, NIGHT_SKY_TOP, nf);
      skyMat.uniforms.uPorcelainHorizon.value.lerpColors(
        DAY_SKY_HORIZON,
        NIGHT_SKY_HORIZON,
        nf
      );
      skyMat.uniforms.uSoftDawnTint.value.lerpColors(
        DAY_SKY_GLOW,
        NIGHT_SKY_GLOW,
        nf
      );

      waterMat.uniforms.uNightFactor.value = nf;
      waterMat.uniforms.uWaterShallow.value.lerpColors(
        DAY_WATER_SHALLOW,
        NIGHT_WATER_SHALLOW,
        nf
      );
      waterMat.uniforms.uWaterDeep.value.lerpColors(
        DAY_WATER_DEEP,
        NIGHT_WATER_DEEP,
        nf
      );
      waterMat.uniforms.uHorizonMist.value.lerpColors(
        DAY_SKY_HORIZON,
        NIGHT_SKY_HORIZON,
        nf
      );
      waterMat.uniforms.uWashiCream.value.lerpColors(
        DAY_SKY_TOP,
        NIGHT_SKY_TOP,
        nf
      );
      waterMat.uniforms.uToriiReflectionTint.value.lerpColors(
        DAY_TORII_REFL,
        NIGHT_TORII_REFL,
        nf
      );
      waterMat.uniforms.uFogColor.value.lerpColors(DAY_FOG, NIGHT_FOG, nf);
      waterMat.uniforms.uFogDensity.value = fog.density;

      ambientLight.color.lerpColors(DAY_AMBIENT, NIGHT_AMBIENT, nf);
      ambientLight.intensity = THREE.MathUtils.lerp(1.35, 0.92, nf);

      hemiLight.color.lerpColors(DAY_HEMI_SKY, NIGHT_HEMI_SKY, nf);
      hemiLight.groundColor.lerpColors(DAY_HEMI_GND, NIGHT_HEMI_GND, nf);
      hemiLight.intensity = THREE.MathUtils.lerp(1.15, 0.95, nf);

      sunLight.color.lerpColors(DAY_SUN, NIGHT_SUN, nf);
      sunLight.intensity = THREE.MathUtils.lerp(1.85, 0.78, nf);

      rimLight.color.lerpColors(DAY_RIM, NIGHT_RIM, nf);
      rimLight.intensity = THREE.MathUtils.lerp(0.75, 0.55, nf);

      // Strong warm shrine lantern illumination across the entire Torii
      const shrineFlicker =
        1 + Math.sin(t * 2.4) * 0.045 + Math.cos(t * 4.1) * 0.025;
      toriiMainLight.intensity = nf * 24.0 * shrineFlicker;
      toriiUpperLight.intensity = nf * 14.0 * shrineFlicker;
      toriiLowerLight.intensity = nf * 12.0 * shrineFlicker;
      toriiLanternPaperMat.emissiveIntensity = nf * 1.9 * shrineFlicker;
      toriiLanternGroup.rotation.z = Math.sin(t * 0.9) * 0.025;

      toriiLanternBloom.mesh.visible = nf > 0.002;
      toriiLanternBloom.material.uniforms.uIntensity.value =
        nf * 0.85 * shrineFlicker;

      // Each background boat's lantern illumination
      boats.forEach((boat, idx) => {
        const boatFlicker =
          1 + Math.sin(t * 2.7 + idx * 1.9) * 0.055;
        boat.lanternLight.intensity = nf * 11.5 * boatFlicker;
        boat.lanternPaperMat.emissiveIntensity = nf * 2.1 * boatFlicker;

        boat.lanternBloom.mesh.visible = nf > 0.002;
        boat.lanternBloom.material.uniforms.uIntensity.value =
          nf * 0.82 * boatFlicker;
      });

      // Drifting smoke/mist wisps passing across the lit shrine & boats
      mistLayers.forEach((layer) => {
        layer.mesh.visible = nf > 0.002;
        layer.material.uniforms.uTime.value = t;
        layer.material.uniforms.uNightFactor.value = nf;
      });
    };

    const updateSceneState = (t: number) => {
      const targetNight = isNightRef.current ? 1 : 0;
      if (prefersReducedMotion) {
        pointerCurrent.x = 0;
        pointerCurrent.y = 0;
        nightFactor = targetNight;
      } else {
        pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * 0.045;
        pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * 0.045;
        nightFactor += (targetNight - nightFactor) * 0.06;
        if (Math.abs(targetNight - nightFactor) < 0.001) {
          nightFactor = targetNight;
        }
      }

      camera.position.x = baseCamPos.x + pointerCurrent.x * 0.28;
      camera.position.y = baseCamPos.y - pointerCurrent.y * 0.08;
      camera.position.z = baseCamPos.z;
      camera.lookAt(
        baseLookAt.x + pointerCurrent.x * 0.14,
        baseLookAt.y - pointerCurrent.y * 0.03,
        baseLookAt.z
      );
      camera.updateMatrixWorld();

      waterMat.uniforms.uTime.value = t;
      waterMat.uniforms.uCameraPos.value.copy(camera.position);

      const showBirds = !isNightRef.current;
      birds.forEach((bird) => {
        bird.mesh.visible = showBirds;
        if (!showBirds) return;
        const angle = t * bird.speed + bird.phase;
        const nextAngle = angle + 0.05;
        const x = bird.centerX + Math.cos(angle) * bird.radiusX;
        const z = bird.centerZ + Math.sin(angle) * bird.radiusZ;
        const y =
          bird.centerY + Math.sin(angle * 1.6 + bird.phase) * bird.verticalAmp;

        const nx = bird.centerX + Math.cos(nextAngle) * bird.radiusX;
        const nz = bird.centerZ + Math.sin(nextAngle) * bird.radiusZ;
        bird.mesh.position.set(x, y, z);
        bird.mesh.rotation.y = Math.atan2(nx - x, nz - z);
        bird.mesh.rotation.z = Math.cos(angle) * 0.14;
        bird.material.uniforms.uTime.value = t;
      });

      toriiGroup.updateMatrixWorld();
      toriiLanternAnchor.getWorldPosition(toriiLanternWorldPos);
      toriiLanternBloom.mesh.position.copy(toriiLanternWorldPos);
      toriiLanternBloom.mesh.quaternion.copy(camera.quaternion);

      boats.forEach((boat, idx) => {
        const drift = ((t * boat.speed + boat.phase * 4.0) % 18.0) - 9.0;
        boat.group.position.x = boat.baseX + drift * boat.dir;
        boat.group.position.y = 0.005 + Math.sin(t * 1.1 + boat.phase) * 0.005;
        boat.group.rotation.z = Math.sin(t * 0.95 + boat.phase) * 0.028;
        boat.group.rotation.x = Math.cos(t * 0.8 + boat.phase) * 0.015;
        boat.group.updateMatrixWorld();

        boat.lanternCoreAnchor.getWorldPosition(boatLanternWorldPositions[idx]);
        boat.lanternBloom.mesh.position.copy(boatLanternWorldPositions[idx]);
        boat.lanternBloom.mesh.quaternion.copy(camera.quaternion);
      });

      mistLayers.forEach((layer) => {
        const sway = Math.sin(t * 0.22 + layer.phase) * 1.6;
        layer.mesh.position.x = layer.baseX + sway;
        layer.mesh.position.y =
          layer.baseY + Math.cos(t * 0.26 + layer.phase) * 0.12;
      });

      applyThemeFactor(nightFactor, t);
    };

    const renderFrame = () => {
      mirrorCamera.position.set(
        camera.position.x,
        -camera.position.y,
        camera.position.z
      );
      mirrorCamera.up.set(0, 1, 0);
      mirrorCamera.lookAt(
        baseLookAt.x + pointerCurrent.x * 0.14,
        -(baseLookAt.y - pointerCurrent.y * 0.03),
        baseLookAt.z
      );
      mirrorCamera.fov = camera.fov;
      mirrorCamera.aspect = camera.aspect;
      mirrorCamera.near = camera.near;
      mirrorCamera.far = camera.far;
      mirrorCamera.updateProjectionMatrix();
      mirrorCamera.updateMatrixWorld();

      reflectionMatrix.multiplyMatrices(
        mirrorCamera.projectionMatrix,
        mirrorCamera.matrixWorldInverse
      );

      skyDome.visible = false;
      waterMesh.visible = false;
      toriiLanternBloom.mesh.visible = false;
      mistLayers.forEach((m) => {
        m.mesh.visible = false;
      });
      birds.forEach((b) => {
        b.mesh.visible = false;
      });
      boats.forEach((b) => {
        b.group.visible = false;
        b.lanternBloom.mesh.visible = false;
      });

      const prevRenderTarget = renderer.getRenderTarget();
      const prevClearColor = new THREE.Color();
      renderer.getClearColor(prevClearColor);
      const prevClearAlpha = renderer.getClearAlpha();

      renderer.clippingPlanes = [waterClipPlane];
      renderer.setRenderTarget(reflectionRT);
      renderer.setClearColor(0x000000, 0);
      renderer.clear(true, true, true);
      renderer.render(scene, mirrorCamera);

      renderer.clippingPlanes = [];
      renderer.setRenderTarget(prevRenderTarget);
      renderer.setClearColor(prevClearColor, prevClearAlpha);

      skyDome.visible = true;
      waterMesh.visible = true;
      const showNightEffects = nightFactor > 0.002;
      toriiLanternBloom.mesh.visible = showNightEffects;
      mistLayers.forEach((m) => {
        m.mesh.visible = showNightEffects;
      });
      const showBirds = !isNightRef.current;
      birds.forEach((b) => {
        b.mesh.visible = showBirds;
      });
      boats.forEach((b) => {
        b.group.visible = true;
        b.lanternBloom.mesh.visible = showNightEffects;
      });

      renderer.render(scene, camera);
    };

    let rafId: number | null = null;
    const startTime = performance.now();
    const STATIC_TIME = 14.5;

    forceSceneSyncRef.current = () => {
      const currentT = prefersReducedMotion
        ? STATIC_TIME
        : (performance.now() - startTime) * 0.001 + STATIC_TIME;
      updateSceneState(currentT);
      if (prefersReducedMotion) {
        renderFrame();
      }
    };

    const animate = (now: number) => {
      if (prefersReducedMotion) return;
      const elapsed = (now - startTime) * 0.001 + STATIC_TIME;
      updateSceneState(elapsed);
      renderFrame();
      rafId = requestAnimationFrame(animate);
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      prefersReducedMotion = e.matches;
      if (prefersReducedMotion) {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        updateSceneState(STATIC_TIME);
        renderFrame();
      } else if (rafId === null) {
        rafId = requestAnimationFrame(animate);
      }
    };
    motionQuery.addEventListener("change", handleMotionChange);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const width = Math.max(1, Math.floor(entry.contentRect.width));
      const height = Math.max(1, Math.floor(entry.contentRect.height));
      const aspect = width / height;

      camera.aspect = aspect;
      camera.updateProjectionMatrix();

      const toriiX = computeToriiX(aspect);
      toriiGroup.position.x = toriiX;
      waterMat.uniforms.uToriiPos.value.set(toriiX, toriiGroup.position.z);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height);

      const rtWidth = Math.max(512, Math.min(1024, Math.floor(width * 0.6)));
      const rtHeight = Math.max(512, Math.min(1024, Math.floor(height * 0.6)));
      if (reflectionRT.width !== rtWidth || reflectionRT.height !== rtHeight) {
        reflectionRT.setSize(rtWidth, rtHeight);
      }

      if (prefersReducedMotion) {
        updateSceneState(STATIC_TIME);
        renderFrame();
      }
    });
    resizeObserver.observe(container);

    if (prefersReducedMotion) {
      updateSceneState(STATIC_TIME);
      renderFrame();
    } else {
      rafId = requestAnimationFrame(animate);
    }

    return () => {
      forceSceneSyncRef.current = null;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
      window.removeEventListener("pointermove", handlePointerMove);
      motionQuery.removeEventListener("change", handleMotionChange);
      resizeObserver.disconnect();

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      reflectionRT.dispose();

      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === canvasHost) {
        canvasHost.removeChild(renderer.domElement);
      }
    };
  }, []);
}

import * as THREE from "three";

export const GLSL_FBM_MIST = /* glsl */ `
  float mistHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float mistNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = mistHash(i);
    float b = mistHash(i + vec2(1.0, 0.0));
    float c = mistHash(i + vec2(0.0, 1.0));
    float d = mistHash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float mistFbm(vec2 p) {
    float val = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      val += amp * mistNoise(p);
      p = rot * p * 2.03 + vec2(17.3, 9.2);
      amp *= 0.5;
    }
    return val;
  }
`;

/**
 * Generates a subtle procedural wet-wood grain & moisture texture for the Ryōbu-torii.
 */
export function createWeatheredToriiTexture(): THREE.CanvasTexture {
  const width = 256;
  const height = 512;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const grad = ctx.createLinearGradient(0, height, 0, 0);
    grad.addColorStop(0.0, "#241114");
    grad.addColorStop(0.18, "#3B171B");
    grad.addColorStop(0.38, "#5A2024");
    grad.addColorStop(0.75, "#78262B");
    grad.addColorStop(1.0, "#8C2D32");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    for (let x = 0; x < width; x += 2) {
      const wave = Math.sin(x * 0.17) * 0.5 + 0.5;
      const alpha = 0.03 + wave * 0.045;
      ctx.fillStyle =
        x % 4 === 0
          ? `rgba(18, 7, 9, ${alpha})`
          : `rgba(168, 62, 66, ${alpha * 0.7})`;
      ctx.fillRect(x, 0, 1, height);
    }

    for (let i = 0; i < 24; i++) {
      const y = height - i * 5;
      ctx.fillStyle = `rgba(15, 8, 10, ${0.08 * (1 - i / 24)})`;
      ctx.fillRect(0, y, width, 2);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

/**
 * Generates a warm organic washi-paper gradient texture for lanterns
 * (bright candle core in the center, warm amber toward top & bottom).
 */
export function createLanternPaperTexture(): THREE.CanvasTexture {
  const width = 128;
  const height = 128;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      width * 0.04,
      width * 0.5,
      height * 0.5,
      width * 0.52
    );
    grad.addColorStop(0.0, "#FFF9E6");
    grad.addColorStop(0.45, "#FFD68A");
    grad.addColorStop(0.85, "#E88D38");
    grad.addColorStop(1.0, "#B85D1E");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "rgba(85, 38, 12, 0.2)";
    for (let y = 16; y < height; y += 22) {
      ctx.fillRect(0, y, width, 2);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export interface SoftGlowBillboard {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
}

/**
 * Creates a tight, ultra-soft radial Gaussian bloom (zero hard disc or sphere edge)
 * matching natural lantern light scatter in humid night air.
 */
export function createSoftLanternBloom(
  registerGeometry: <T extends THREE.BufferGeometry>(g: T) => T,
  registerMaterial: <T extends THREE.Material>(m: T) => T,
  size: number
): SoftGlowBillboard {
  const geo = registerGeometry(new THREE.PlaneGeometry(size, size));
  const mat = registerMaterial(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      uniforms: {
        uIntensity: { value: 0 },
        uCoreColor: { value: new THREE.Color("#FFE9B8") },
        uOuterColor: { value: new THREE.Color("#FF9933") },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uIntensity;
        uniform vec3 uCoreColor;
        uniform vec3 uOuterColor;
        varying vec2 vUv;

        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r2 = dot(p, p);
          if (r2 >= 1.0) discard;

          // Pure Gaussian falloff * smooth window that hits exact 0.0 well before quad edge
          float window = pow(max(0.0, 1.0 - r2), 3.0);
          float tightCore = exp(-r2 * 18.0);
          float softHalo = exp(-r2 * 5.5) * 0.42;
          float glow = (tightCore + softHalo) * window;

          vec3 col = mix(uOuterColor, uCoreColor, clamp(tightCore * 1.6, 0.0, 1.0));
          float alpha = clamp(glow * uIntensity, 0.0, 0.85);
          gl_FragColor = vec4(col * alpha, alpha);
        }
      `,
    })
  );

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 10;
  return { mesh, material: mat };
}

export interface ToriiBuildResult {
  torii: THREE.Group;
  lanternMainLight: THREE.PointLight;
  lanternUpperLight: THREE.PointLight;
  lanternLowerLight: THREE.PointLight;
  lanternPaperMat: THREE.MeshStandardMaterial;
  lanternBloom: SoftGlowBillboard;
  lanternGroup: THREE.Group;
  lanternCoreAnchor: THREE.Object3D;
}

/**
 * Builds the procedural architectural Ryōbu-torii (両部鳥居) of Shirahige-jinja
 * with a suspended shrine lantern (tsuri-dōrō) that richly illuminates the entire torii.
 */
export function buildRyobuTorii(
  registerGeometry: <T extends THREE.BufferGeometry>(g: T) => T,
  registerMaterial: <T extends THREE.Material>(m: T) => T,
  woodTexture: THREE.CanvasTexture,
  lanternPaperTexture: THREE.CanvasTexture
): ToriiBuildResult {
  const torii = new THREE.Group();

  const mainWoodMat = registerMaterial(
    new THREE.MeshStandardMaterial({
      map: woodTexture,
      color: new THREE.Color("#B84247"),
      roughness: 0.48,
      metalness: 0.06,
    })
  );

  const darkTrimMat = registerMaterial(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#331519"),
      roughness: 0.4,
      metalness: 0.14,
    })
  );

  const wetBaseMat = registerMaterial(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#221014"),
      roughness: 0.24,
      metalness: 0.12,
    })
  );

  const goldInlayMat = registerMaterial(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#D4B462"),
      roughness: 0.34,
      metalness: 0.65,
    })
  );

  const halfSpan = 1.06;
  const pillarHeight = 3.65;
  const pillarBottomY = -0.55;
  const pillarTopY = pillarBottomY + pillarHeight;
  const batterAngle = 0.024;

  // 1. Two Main Pillars (Hashira — 柱) + Wet Base Collars (Nemaki — 根巻)
  const hashiraGeo = registerGeometry(
    new THREE.CylinderGeometry(0.115, 0.138, pillarHeight, 24)
  );
  const nemakiGeo = registerGeometry(
    new THREE.CylinderGeometry(0.146, 0.156, 0.85, 24)
  );

  [-1, 1].forEach((side) => {
    const pillarAssembly = new THREE.Group();
    pillarAssembly.position.set(side * halfSpan, 0, 0);
    pillarAssembly.rotation.z = side * batterAngle;

    const hashira = new THREE.Mesh(hashiraGeo, mainWoodMat);
    hashira.position.y = pillarBottomY + pillarHeight * 0.5;
    pillarAssembly.add(hashira);

    const nemaki = new THREE.Mesh(nemakiGeo, wetBaseMat);
    nemaki.position.y = -0.15;
    pillarAssembly.add(nemaki);

    torii.add(pillarAssembly);
  });

  // 2. Curved Upper Lintel (Kasagi — 笠木) & Secondary Lintel (Shimaki — 島木)
  const buildCurvedBeam = (
    halfLength: number,
    baseY: number,
    height: number,
    topWidth: number,
    bottomWidth: number,
    curveLift: number,
    material: THREE.Material
  ) => {
    const segments = 40;
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    const ringCount = segments + 1;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const s = t * 2 - 1;
      const x = s * halfLength;
      const lift = curveLift * Math.pow(Math.abs(s), 2.35);
      const yCenter = baseY + lift;

      const halfH = height * 0.5;
      const halfTop = topWidth * 0.5;
      const halfBot = bottomWidth * 0.5;

      const ringPts = [
        [x, yCenter + halfH, halfTop],
        [x, yCenter + halfH, -halfTop],
        [x, yCenter - halfH, -halfBot],
        [x, yCenter - halfH, halfBot],
      ];

      for (let p = 0; p < 4; p++) {
        positions.push(ringPts[p][0], ringPts[p][1], ringPts[p][2]);
        normals.push(0, 1, 0);
        uvs.push(t, p / 3);
      }
    }

    for (let i = 0; i < segments; i++) {
      const a = i * 4;
      const b = (i + 1) * 4;
      for (let sideIdx = 0; sideIdx < 4; sideIdx++) {
        const nextSide = (sideIdx + 1) % 4;
        const v0 = a + sideIdx;
        const v1 = b + sideIdx;
        const v2 = b + nextSide;
        const v3 = a + nextSide;
        indices.push(v0, v2, v1);
        indices.push(v0, v3, v2);
      }
    }

    const startCapOffset = positions.length / 3;
    for (let p = 0; p < 4; p++) {
      positions.push(positions[p * 3], positions[p * 3 + 1], positions[p * 3 + 2]);
      normals.push(-1, 0, 0);
      uvs.push(0, p / 3);
    }
    indices.push(
      startCapOffset + 0,
      startCapOffset + 1,
      startCapOffset + 2,
      startCapOffset + 0,
      startCapOffset + 2,
      startCapOffset + 3
    );

    const endRingBase = (ringCount - 1) * 4;
    const endCapOffset = positions.length / 3;
    for (let p = 0; p < 4; p++) {
      const idx = (endRingBase + p) * 3;
      positions.push(positions[idx], positions[idx + 1], positions[idx + 2]);
      normals.push(1, 0, 0);
      uvs.push(1, p / 3);
    }
    indices.push(
      endCapOffset + 0,
      endCapOffset + 2,
      endCapOffset + 1,
      endCapOffset + 0,
      endCapOffset + 3,
      endCapOffset + 2
    );

    const geo = registerGeometry(new THREE.BufferGeometry());
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    return new THREE.Mesh(geo, material);
  };

  const kasagi = buildCurvedBeam(
    1.88,
    pillarTopY + 0.11,
    0.14,
    0.36,
    0.28,
    0.22,
    darkTrimMat
  );
  const shimaki = buildCurvedBeam(
    1.74,
    pillarTopY - 0.01,
    0.12,
    0.25,
    0.22,
    0.18,
    mainWoodMat
  );
  torii.add(kasagi, shimaki);

  // 3. Lower Main Horizontal Tie Beam (Nuki — 貫) & Wedges (Kusabi — 楔)
  const nukiY = 2.46;
  const nukiGeo = registerGeometry(new THREE.BoxGeometry(3.02, 0.11, 0.09));
  const nuki = new THREE.Mesh(nukiGeo, mainWoodMat);
  nuki.position.set(0, nukiY, 0);
  torii.add(nuki);

  const kusabiGeo = registerGeometry(new THREE.BoxGeometry(0.065, 0.17, 0.125));
  [-1, 1].forEach((side) => {
    [-0.145, 0.145].forEach((offset) => {
      const kusabi = new THREE.Mesh(kusabiGeo, darkTrimMat);
      kusabi.position.set(side * halfSpan + offset, nukiY, 0);
      torii.add(kusabi);
    });
  });

  // 4. Central Strut (Gakuzuka — 額束) & Shrine Tablet (Gaku — 額)
  const gakuzukaHeight = pillarTopY - 0.05 - nukiY;
  const gakuzukaGeo = registerGeometry(
    new THREE.BoxGeometry(0.11, gakuzukaHeight, 0.1)
  );
  const gakuzuka = new THREE.Mesh(gakuzukaGeo, mainWoodMat);
  gakuzuka.position.set(0, nukiY + gakuzukaHeight * 0.5, 0);
  torii.add(gakuzuka);

  const plaqueGroup = new THREE.Group();
  plaqueGroup.position.set(0, nukiY + gakuzukaHeight * 0.52, 0.065);

  const plaqueFrame = new THREE.Mesh(
    registerGeometry(new THREE.BoxGeometry(0.32, 0.44, 0.045)),
    darkTrimMat
  );
  const plaqueGoldRim = new THREE.Mesh(
    registerGeometry(new THREE.BoxGeometry(0.26, 0.38, 0.05)),
    goldInlayMat
  );
  const plaqueInner = new THREE.Mesh(
    registerGeometry(new THREE.BoxGeometry(0.23, 0.35, 0.054)),
    darkTrimMat
  );
  plaqueGroup.add(plaqueFrame, plaqueGoldRim, plaqueInner);
  torii.add(plaqueGroup);

  // 5. Suspended Shrine Lantern (Tsuri-dōrō) under the Nuki
  const lanternGroup = new THREE.Group();
  lanternGroup.position.set(0, nukiY - 0.055, 0);

  const chainGeo = registerGeometry(
    new THREE.CylinderGeometry(0.007, 0.007, 0.15, 8)
  );
  const chainMesh = new THREE.Mesh(chainGeo, darkTrimMat);
  chainMesh.position.y = -0.075;
  lanternGroup.add(chainMesh);

  const lanternRoofGeo = registerGeometry(
    new THREE.ConeGeometry(0.125, 0.06, 24)
  );
  const lanternRoof = new THREE.Mesh(lanternRoofGeo, darkTrimMat);
  lanternRoof.position.y = -0.17;
  lanternGroup.add(lanternRoof);

  // Curved chōchin profile
  const lanternProfile: THREE.Vector2[] = [];
  const profileSteps = 14;
  for (let i = 0; i <= profileSteps; i++) {
    const t = i / profileSteps;
    const y = (0.5 - t) * 0.185;
    const bulge = Math.sin(t * Math.PI);
    const radius = 0.06 + bulge * 0.028;
    lanternProfile.push(new THREE.Vector2(radius, y));
  }
  const lanternBodyGeo = registerGeometry(
    new THREE.LatheGeometry(lanternProfile, 24)
  );

  const lanternPaperMat = registerMaterial(
    new THREE.MeshStandardMaterial({
      map: lanternPaperTexture,
      emissiveMap: lanternPaperTexture,
      color: new THREE.Color("#FFF2D6"),
      emissive: new THREE.Color("#FFAA3B"),
      emissiveIntensity: 0,
      roughness: 0.55,
      metalness: 0.02,
    })
  );

  const lanternBody = new THREE.Mesh(lanternBodyGeo, lanternPaperMat);
  lanternBody.position.y = -0.285;
  lanternGroup.add(lanternBody);

  const lanternRimGeo = registerGeometry(
    new THREE.CylinderGeometry(0.066, 0.066, 0.018, 24)
  );
  const topRim = new THREE.Mesh(lanternRimGeo, darkTrimMat);
  topRim.position.y = -0.192;
  const botRim = new THREE.Mesh(lanternRimGeo, darkTrimMat);
  botRim.position.y = -0.378;
  lanternGroup.add(topRim, botRim);

  const lanternCoreAnchor = new THREE.Object3D();
  lanternCoreAnchor.position.set(0, -0.285, 0);
  lanternGroup.add(lanternCoreAnchor);

  // Tight, ultra-soft radial bloom (no large sphere around the light)
  const lanternBloom = createSoftLanternBloom(
    registerGeometry,
    registerMaterial,
    1.15
  );

  // Multi-point warm shrine lighting so almost the entire Torii is warmly revealed
  const lanternMainLight = new THREE.PointLight(0xff9f38, 0, 28, 1.05);
  lanternMainLight.position.set(0, -0.28, 0.48);
  lanternGroup.add(lanternMainLight);

  const lanternUpperLight = new THREE.PointLight(0xffaa44, 0, 22, 1.1);
  lanternUpperLight.position.set(0, 0.55, 0.85);
  lanternGroup.add(lanternUpperLight);

  const lanternLowerLight = new THREE.PointLight(0xff8c2b, 0, 22, 1.1);
  lanternLowerLight.position.set(0, -1.35, 0.85);
  lanternGroup.add(lanternLowerLight);

  torii.add(lanternGroup);

  // 6. Four Auxiliary Lateral Pillars (Hikae-bashira — 控え柱) & Two-Tier Connecting Beams
  const auxHeight = 1.98;
  const auxBottomY = -0.55;
  const auxTopY = auxBottomY + auxHeight;
  const auxZOffset = 0.62;

  const auxPillarGeo = registerGeometry(
    new THREE.CylinderGeometry(0.088, 0.105, auxHeight, 18)
  );
  const auxNemakiGeo = registerGeometry(
    new THREE.CylinderGeometry(0.112, 0.12, 0.68, 18)
  );
  const auxCapGeo = registerGeometry(
    new THREE.CylinderGeometry(0.03, 0.155, 0.09, 4)
  );
  const longNukiGeo = registerGeometry(
    new THREE.BoxGeometry(0.075, 0.085, auxZOffset * 2 + 0.42)
  );
  const crossBraceGeo = registerGeometry(
    new THREE.BoxGeometry(0.24, 0.075, 0.075)
  );

  [-1, 1].forEach((side) => {
    const auxX = side * (halfSpan + 0.03);

    [-1, 1].forEach((fb) => {
      const auxZ = fb * auxZOffset;

      const auxPillar = new THREE.Mesh(auxPillarGeo, mainWoodMat);
      auxPillar.position.set(auxX, auxBottomY + auxHeight * 0.5, auxZ);
      torii.add(auxPillar);

      const auxNemaki = new THREE.Mesh(auxNemakiGeo, wetBaseMat);
      auxNemaki.position.set(auxX, -0.18, auxZ);
      torii.add(auxNemaki);

      const auxCap = new THREE.Mesh(auxCapGeo, darkTrimMat);
      auxCap.position.set(auxX, auxTopY + 0.045, auxZ);
      auxCap.rotation.y = Math.PI * 0.25;
      torii.add(auxCap);
    });

    [0.58, 1.16].forEach((tierY) => {
      const tieBeam = new THREE.Mesh(longNukiGeo, mainWoodMat);
      tieBeam.position.set(auxX, tierY, 0);
      torii.add(tieBeam);

      [-1, 1].forEach((fb) => {
        const brace = new THREE.Mesh(crossBraceGeo, darkTrimMat);
        brace.position.set(auxX, tierY, fb * auxZOffset);
        torii.add(brace);
      });
    });
  });

  return {
    torii,
    lanternMainLight,
    lanternUpperLight,
    lanternLowerLight,
    lanternPaperMat,
    lanternBloom,
    lanternGroup,
    lanternCoreAnchor,
  };
}

/**
 * Builds dispersed kamome / gulls across multiple depth plans and altitudes
 * around and in front of the torii (visible during daytime only).
 */
export function buildBirdFlock(
  registerGeometry: <T extends THREE.BufferGeometry>(g: T) => T,
  registerMaterial: <T extends THREE.Material>(m: T) => T
) {
  const wingSegmentsX = 16;
  const wingSegmentsZ = 3;
  const geo = registerGeometry(
    new THREE.PlaneGeometry(0.58, 0.14, wingSegmentsX, wingSegmentsZ)
  );
  geo.rotateX(-Math.PI * 0.5);

  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const spanRatio = Math.abs(x) / 0.29;
    const taper = Math.max(0.16, 1.0 - Math.pow(spanRatio, 1.45) * 0.84);
    const sweepBack = Math.pow(spanRatio, 1.5) * 0.095;
    posAttr.setZ(i, z * taper + sweepBack);
  }
  posAttr.needsUpdate = true;
  geo.computeVertexNormals();

  interface BirdInstance {
    mesh: THREE.Mesh;
    material: THREE.ShaderMaterial;
    centerX: number;
    centerY: number;
    centerZ: number;
    radiusX: number;
    radiusZ: number;
    verticalAmp: number;
    speed: number;
    phase: number;
  }

  const birds: BirdInstance[] = [];
  const birdConfigs = [
    { cx: 4.1, cy: 3.65, cz: 2.6, rx: 1.65, rz: 1.1, vy: 0.18, speed: 0.17, phase: 0.5, scale: 1.04 },
    { cx: 1.35, cy: 4.35, cz: 1.4, rx: 1.9, rz: 1.2, vy: 0.22, speed: 0.155, phase: 2.3, scale: 0.96 },
    { cx: 6.8, cy: 3.1, cz: -3.5, rx: 2.1, rz: 1.35, vy: 0.16, speed: 0.145, phase: 1.1, scale: 0.88 },
    { cx: -0.35, cy: 3.85, cz: -4.8, rx: 1.75, rz: 1.2, vy: 0.20, speed: 0.16, phase: 3.6, scale: 0.82 },
    { cx: 4.8, cy: 5.5, cz: -5.5, rx: 2.2, rz: 1.4, vy: 0.24, speed: 0.135, phase: 4.8, scale: 0.80 },
    { cx: 9.2, cy: 3.3, cz: -13.0, rx: 2.4, rz: 1.5, vy: 0.18, speed: 0.125, phase: 0.9, scale: 0.68 },
    { cx: 2.2, cy: 6.9, cz: -16.5, rx: 2.6, rz: 1.6, vy: 0.25, speed: 0.115, phase: 3.1, scale: 0.62 },
  ];

  birdConfigs.forEach((cfg, idx) => {
    const mat = registerMaterial(
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        transparent: true,
        uniforms: {
          uTime: { value: 0 },
          uFlapSpeed: { value: 3.2 + idx * 0.26 },
          uFlapPhase: { value: idx * 1.4 },
          uColor: { value: new THREE.Color("#FFFFFF") },
          uShadowColor: { value: new THREE.Color("#64748B") },
          uWingtipColor: { value: new THREE.Color("#334155") },
        },
        vertexShader: /* glsl */ `
          uniform float uTime;
          uniform float uFlapSpeed;
          uniform float uFlapPhase;
          varying float vSpan;
          varying float vFlap;

          void main() {
            vec3 pos = position;
            float span = abs(pos.x) / 0.29;
            float beat = sin(uTime * uFlapSpeed + uFlapPhase);
            float glideEnvelope = smoothstep(-0.35, 0.85, sin(uTime * 0.55 + uFlapPhase));
            float amplitude = mix(0.038, 0.12, glideEnvelope);
            pos.y += beat * amplitude * pow(span, 1.35);
            pos.y += sin(span * 3.14159) * 0.018;

            vSpan = span;
            vFlap = beat;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform vec3 uShadowColor;
          uniform vec3 uWingtipColor;
          varying float vSpan;
          varying float vFlap;

          void main() {
            float shade = clamp(0.45 + vFlap * 0.28 - vSpan * 0.16, 0.0, 1.0);
            vec3 col = mix(uShadowColor, uColor, shade);
            float tip = smoothstep(0.76, 0.98, vSpan);
            col = mix(col, uWingtipColor, tip * 0.65);
            gl_FragColor = vec4(col, 0.94);
          }
        `,
      })
    );

    const mesh = new THREE.Mesh(geo, mat);
    mesh.scale.setScalar(cfg.scale);
    birds.push({
      mesh,
      material: mat,
      centerX: cfg.cx,
      centerY: cfg.cy,
      centerZ: cfg.cz,
      radiusX: cfg.rx,
      radiusZ: cfg.rz,
      verticalAmp: cfg.vy,
      speed: cfg.speed,
      phase: cfg.phase,
    });
  });

  return birds;
}

export interface WasenBoatInstance {
  group: THREE.Group;
  baseX: number;
  baseZ: number;
  dir: number;
  speed: number;
  phase: number;
  scale: number;
  lanternLight: THREE.PointLight;
  lanternPaperMat: THREE.MeshStandardMaterial;
  lanternCoreAnchor: THREE.Object3D;
  lanternBloom: SoftGlowBillboard;
}

/**
 * Builds 3 slender traditional Japanese wooden boats (wasen — 和船)
 * floating cleanly on top of the Lake Biwa water surface (y = 0),
 * each fitted with a warm bow lantern (funadōrō) illuminating the boat & water.
 */
export function buildWasenBoats(
  registerGeometry: <T extends THREE.BufferGeometry>(g: T) => T,
  registerMaterial: <T extends THREE.Material>(m: T) => T,
  lanternPaperTexture: THREE.CanvasTexture
): WasenBoatInstance[] {
  const hullMat = registerMaterial(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#4A362F"),
      roughness: 0.62,
      metalness: 0.05,
      fog: true,
    })
  );

  const gunwaleMat = registerMaterial(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#6B4E41"),
      roughness: 0.56,
      metalness: 0.05,
      fog: true,
    })
  );

  const wakeShadowMat = registerMaterial(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color("#335366"),
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      fog: true,
    })
  );

  const boatConfigs = [
    { x: -1.1, z: -22.0, dir: 1, speed: 0.09, scale: 1.0, phase: 0.4 },
    { x: 6.4, z: -28.5, dir: -1, speed: 0.075, scale: 0.88, phase: 2.1 },
    { x: 0.8, z: -36.0, dir: 1, speed: 0.06, scale: 0.74, phase: 4.0 },
  ];

  const hullShape = new THREE.Shape();
  hullShape.moveTo(-1.05, 0.17);
  hullShape.quadraticCurveTo(-0.62, 0.105, 0.0, 0.10);
  hullShape.quadraticCurveTo(0.62, 0.105, 1.12, 0.20);
  hullShape.lineTo(0.92, -0.012);
  hullShape.quadraticCurveTo(0.0, -0.018, -0.88, -0.012);
  hullShape.closePath();

  const hullDepth = 0.22;
  const hullGeo = registerGeometry(
    new THREE.ExtrudeGeometry(hullShape, {
      depth: hullDepth,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 2,
    })
  );
  hullGeo.translate(0, 0, -hullDepth * 0.5);
  hullGeo.computeVertexNormals();

  const railGeo = registerGeometry(new THREE.BoxGeometry(1.75, 0.025, 0.26));
  const figureGeo = registerGeometry(
    new THREE.CylinderGeometry(0.032, 0.052, 0.21, 10)
  );
  const hatGeo = registerGeometry(new THREE.ConeGeometry(0.095, 0.055, 12));
  const oarGeo = registerGeometry(new THREE.CylinderGeometry(0.008, 0.011, 0.75, 6));
  const wakeGeo = registerGeometry(new THREE.PlaneGeometry(2.35, 0.52));
  wakeGeo.rotateX(-Math.PI * 0.5);

  const postGeo = registerGeometry(
    new THREE.CylinderGeometry(0.009, 0.012, 0.36, 8)
  );
  const armGeo = registerGeometry(new THREE.BoxGeometry(0.11, 0.012, 0.012));
  const lanternCapGeo = registerGeometry(
    new THREE.CylinderGeometry(0.028, 0.044, 0.022, 16)
  );

  const miniProfile: THREE.Vector2[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const y = (0.5 - t) * 0.125;
    const radius = 0.036 + Math.sin(t * Math.PI) * 0.018;
    miniProfile.push(new THREE.Vector2(radius, y));
  }
  const lanternBodyGeo = registerGeometry(
    new THREE.LatheGeometry(miniProfile, 18)
  );

  return boatConfigs.map((cfg) => {
    const group = new THREE.Group();

    const hull = new THREE.Mesh(hullGeo, hullMat);
    group.add(hull);

    const rail = new THREE.Mesh(railGeo, gunwaleMat);
    rail.position.set(0.02, 0.11, 0);
    group.add(rail);

    const wake = new THREE.Mesh(wakeGeo, wakeShadowMat);
    wake.position.set(0, 0.003, 0);
    group.add(wake);

    const figure = new THREE.Mesh(figureGeo, hullMat);
    figure.position.set(-0.22, 0.20, 0);
    const hat = new THREE.Mesh(hatGeo, gunwaleMat);
    hat.position.set(-0.22, 0.32, 0);
    const oar = new THREE.Mesh(oarGeo, gunwaleMat);
    oar.position.set(-0.46, 0.14, 0.11);
    oar.rotation.z = 0.62;
    oar.rotation.x = 0.22;
    group.add(figure, hat, oar);

    // Bow lantern assembly (funadōrō)
    const lanternPost = new THREE.Mesh(postGeo, gunwaleMat);
    lanternPost.position.set(0.68, 0.30, 0);
    const lanternArm = new THREE.Mesh(armGeo, gunwaleMat);
    lanternArm.position.set(0.73, 0.47, 0);

    const lanternPaperMat = registerMaterial(
      new THREE.MeshStandardMaterial({
        map: lanternPaperTexture,
        emissiveMap: lanternPaperTexture,
        color: new THREE.Color("#FFF2D6"),
        emissive: new THREE.Color("#FFA436"),
        emissiveIntensity: 0,
        roughness: 0.55,
        metalness: 0.02,
      })
    );
    const lanternTopCap = new THREE.Mesh(lanternCapGeo, gunwaleMat);
    lanternTopCap.position.set(0.77, 0.45, 0);
    const lanternBody = new THREE.Mesh(lanternBodyGeo, lanternPaperMat);
    lanternBody.position.set(0.77, 0.385, 0);
    const lanternBottomCap = new THREE.Mesh(lanternCapGeo, gunwaleMat);
    lanternBottomCap.position.set(0.77, 0.32, 0);

    const lanternCoreAnchor = new THREE.Object3D();
    lanternCoreAnchor.position.set(0.77, 0.385, 0);

    const lanternLight = new THREE.PointLight(0xffa43b, 0, 14.0, 1.15);
    lanternLight.position.set(0.45, 0.46, 0.16);

    const lanternBloom = createSoftLanternBloom(
      registerGeometry,
      registerMaterial,
      0.95 * cfg.scale
    );

    group.add(
      lanternPost,
      lanternArm,
      lanternTopCap,
      lanternBody,
      lanternBottomCap,
      lanternCoreAnchor,
      lanternLight
    );

    group.position.set(cfg.x, 0.0, cfg.z);
    group.scale.setScalar(cfg.scale);
    if (cfg.dir < 0) {
      group.rotation.y = Math.PI;
    }

    return {
      group,
      baseX: cfg.x,
      baseZ: cfg.z,
      dir: cfg.dir,
      speed: cfg.speed,
      phase: cfg.phase,
      scale: cfg.scale,
      lanternLight,
      lanternPaperMat,
      lanternCoreAnchor,
      lanternBloom,
    };
  });
}

export interface DriftingMistLayer {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  baseX: number;
  baseY: number;
  baseZ: number;
  driftSpeed: number;
  phase: number;
}

/**
 * Builds drifting nocturnal mist/smoke planes (yogiri) positioned IN FRONT of
 * the shrine and boats so smoke wisps visibly pass across the warm lantern light.
 */
export function buildIlluminatedMistLayers(
  registerGeometry: <T extends THREE.BufferGeometry>(g: T) => T,
  registerMaterial: <T extends THREE.Material>(m: T) => T,
  toriiLanternPos: THREE.Vector3,
  boatLanternPositions: THREE.Vector3[]
): DriftingMistLayer[] {
  const configs = [
    // Foreground smoke/mist drifting directly IN FRONT of the Torii lantern & illuminated pillars
    { x: 2.35, y: 1.9, z: -0.35, w: 11.5, h: 5.6, speed: 0.34, phase: 0.3, seed: 1.1 },
    // Second depth layer weaving around the Torii structure
    { x: 2.65, y: 1.45, z: -1.45, w: 12.5, h: 5.0, speed: -0.26, phase: 2.1, seed: 4.5 },
    // Mist drifting in front of the 3 background boats
    { x: 1.6, y: 1.1, z: -19.5, w: 26.0, h: 4.4, speed: 0.38, phase: 1.4, seed: 7.2 },
    { x: 2.4, y: 1.2, z: -27.5, w: 30.0, h: 4.8, speed: -0.29, phase: 3.9, seed: 9.8 },
  ];

  return configs.map((cfg) => {
    const geo = registerGeometry(new THREE.PlaneGeometry(cfg.w, cfg.h));
    const mat = registerMaterial(
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
        uniforms: {
          uTime: { value: 0 },
          uNightFactor: { value: 0 },
          uSeed: { value: cfg.seed },
          uToriiLanternPos: { value: toriiLanternPos },
          uBoatLanternPositions: { value: boatLanternPositions },
          uWarmLightColor: { value: new THREE.Color("#FFA43B") },
          uCoolMistColor: { value: new THREE.Color("#365680") },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            vUv = uv;
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vWorldPos = worldPos.xyz;
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uNightFactor;
          uniform float uSeed;
          uniform vec3 uToriiLanternPos;
          uniform vec3 uBoatLanternPositions[3];
          uniform vec3 uWarmLightColor;
          uniform vec3 uCoolMistColor;

          varying vec2 vUv;
          varying vec3 vWorldPos;

          ${GLSL_FBM_MIST}

          void main() {
            if (uNightFactor <= 0.001) discard;

            // Smooth border fade so mist planes have zero visible edges
            float fadeX = smoothstep(0.0, 0.25, vUv.x) * (1.0 - smoothstep(0.75, 1.0, vUv.x));
            float fadeY = smoothstep(0.0, 0.28, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));
            float borderMask = fadeX * fadeY;
            if (borderMask <= 0.001) discard;

            // Layered smoke/mist wisps drifting horizontally across the scene
            vec2 flow1 = vWorldPos.xy * vec2(0.55, 0.85) + vec2(uTime * 0.24 + uSeed, -uTime * 0.04);
            vec2 flow2 = vWorldPos.xy * vec2(1.15, 1.55) + vec2(uTime * 0.38 - uSeed * 1.7, uTime * 0.06);
            float n1 = mistFbm(flow1);
            float n2 = mistFbm(flow2);
            float tendrils = smoothstep(0.36, 0.82, n1 * 0.58 + n2 * 0.42);

            // Distance to shrine lantern (illuminating smoke passing in front of the Torii)
            vec3 dTorii = (vWorldPos - uToriiLanternPos) * vec3(0.58, 0.72, 0.35);
            float distTorii2 = dot(dTorii, dTorii);
            float toriiIllum = 1.65 / (1.0 + distTorii2 * 0.26);

            // Distance to the 3 boat lanterns
            float boatsIllum = 0.0;
            for (int i = 0; i < 3; i++) {
              vec3 dBoat = (vWorldPos - uBoatLanternPositions[i]) * vec3(0.55, 0.85, 0.28);
              float d2 = dot(dBoat, dBoat);
              boatsIllum += 1.25 / (1.0 + d2 * 0.32);
            }

            float totalLight = toriiIllum + boatsIllum;
            vec3 mistCol = uCoolMistColor * 0.09 + uWarmLightColor * totalLight * 0.48;
            float alpha = tendrils * borderMask * (0.06 + totalLight * 0.44) * uNightFactor;
            alpha = clamp(alpha, 0.0, 0.52);

            gl_FragColor = vec4(mistCol * alpha, alpha);
          }
        `,
      })
    );

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cfg.x, cfg.y, cfg.z);
    mesh.renderOrder = 12;

    return {
      mesh,
      material: mat,
      baseX: cfg.x,
      baseY: cfg.y,
      baseZ: cfg.z,
      driftSpeed: cfg.speed,
      phase: cfg.phase,
    };
  });
}

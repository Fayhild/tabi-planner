import * as THREE from "three";
import { SceneTextures } from "./chureitoMaterials";

export interface EnvironmentBuildResult {
  group: THREE.Group;
  skyUniforms: {
    uTime: { value: number };
    uNightFactor: { value: number };
  };
  sakuraUniforms: {
    uTime: { value: number };
    uWindStrength: { value: number };
  };
  petalsPoints: THREE.Points;
  petalVelocities: Float32Array;
  cloudsGroup: THREE.Group;
  cloudMaterial: THREE.SpriteMaterial;
  moonGroup: THREE.Group;
  moonMaterial: THREE.MeshBasicMaterial;
  moonHaloMaterial: THREE.SpriteMaterial;
  cityNightLightsMaterial: THREE.MeshBasicMaterial;
}

function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Sphère céleste procédurale (Jour lumineux / Nuit étoilée avec Voie lactée).
 */
function createProceduralSky(skyUniforms: {
  uTime: { value: number };
  uNightFactor: { value: number };
}): THREE.Mesh {
  const skyGeo = new THREE.SphereGeometry(560, 48, 32);

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDirection;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldDirection = normalize(worldPosition.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uNightFactor;
      varying vec3 vWorldDirection;

      float hash31(vec3 p) {
        p = fract(p * vec3(443.8975, 397.2973, 491.1871));
        p += dot(p, p.yxz + 19.19);
        return fract((p.x + p.y) * p.z);
      }

      float noise3D(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);

        float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
        float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

        float nx00 = mix(n000, n100, f.x);
        float nx10 = mix(n010, n110, f.x);
        float nx01 = mix(n001, n101, f.x);
        float nx11 = mix(n011, n111, f.x);

        float nxy0 = mix(nx00, nx10, f.y);
        float nxy1 = mix(nx01, nx11, f.y);

        return mix(nxy0, nxy1, f.z);
      }

      float fbm(vec3 p) {
        float val = 0.0;
        float amp = 0.5;
        for (int i = 0; i < 4; i++) {
          val += amp * noise3D(p);
          p *= 2.08;
          amp *= 0.5;
        }
        return val;
      }

      void main() {
        vec3 dir = normalize(vWorldDirection);
        float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
        float horizonFactor = smoothstep(0.42, 0.62, h);
        float zenithFactor = smoothstep(0.55, 0.96, h);

        // Ciel de Jour
        vec3 dayHorizonGlow = vec3(0.955, 0.875, 0.795);
        vec3 dayMidSky = vec3(0.66, 0.82, 0.96);
        vec3 dayZenith = vec3(0.29, 0.55, 0.82);

        vec3 dayColor = mix(dayHorizonGlow, dayMidSky, horizonFactor);
        dayColor = mix(dayColor, dayZenith, zenithFactor);

        // Ciel de Nuit (#0B1528 -> #1B2D4F)
        vec3 nightHorizon = vec3(0.106, 0.176, 0.310);
        vec3 nightMid = vec3(0.068, 0.118, 0.225);
        vec3 nightZenith = vec3(0.043, 0.082, 0.157);

        vec3 nightColor = mix(nightHorizon, nightMid, horizonFactor);
        nightColor = mix(nightColor, nightZenith, zenithFactor);

        // Voie lactée diagonale
        vec3 galacticNormal = normalize(vec3(0.52, 0.42, -0.74));
        float bandDist = abs(dot(dir, galacticNormal));
        float bandMask = smoothstep(0.36, 0.0, bandDist) * smoothstep(0.47, 0.62, h);

        float nebula1 = fbm(dir * 5.2 + vec3(1.4, -0.8, 2.1));
        float nebula2 = fbm(dir * 11.5 - vec3(0.7, 1.9, -1.2));
        float darkRift = smoothstep(0.42, 0.68, nebula2);

        float milkyWayIntensity = bandMask * nebula1 * (1.0 - 0.52 * darkRift);
        vec3 mwCoreColor = vec3(0.42, 0.56, 0.82);
        vec3 mwWarmDust = vec3(0.62, 0.54, 0.68);
        vec3 milkyWayColor = mix(mwCoreColor, mwWarmDust, smoothstep(0.45, 0.8, nebula1));

        nightColor += milkyWayColor * milkyWayIntensity * 0.58;

        // Étoiles scintillantes
        vec3 starCell = floor(dir * 270.0);
        float starSeed = hash31(starCell);
        if (starSeed > 0.991 && h > 0.48) {
          vec3 cellCenter = (starCell + 0.5) / 270.0;
          float d = length(dir - normalize(cellCenter)) * 270.0;
          float point = smoothstep(0.48, 0.05, d);
          float twinkle = 0.68 + 0.32 * sin(uTime * (1.8 + starSeed * 4.5) + starSeed * 62.8);
          float brightness = smoothstep(0.991, 1.0, starSeed) * point * twinkle * smoothstep(0.48, 0.58, h);
          vec3 starTint = mix(vec3(0.82, 0.90, 1.0), vec3(1.0, 0.94, 0.84), fract(starSeed * 73.1));
          nightColor += starTint * brightness * 1.45;
        }

        vec3 fineCell = floor(dir * 430.0);
        float fineSeed = hash31(fineCell);
        if (fineSeed > 0.986 && bandMask > 0.15) {
          float fineTwinkle = 0.7 + 0.3 * sin(uTime * 2.2 + fineSeed * 40.0);
          nightColor += vec3(0.75, 0.85, 1.0) * bandMask * 0.32 * fineTwinkle;
        }

        vec3 finalSky = mix(dayColor, nightColor, uNightFactor);
        gl_FragColor = vec4(finalSky, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(skyGeo, skyMat);
  mesh.renderOrder = -1;
  return mesh;
}

/**
 * Construit le Mont Fuji lointain avec maillage haute précision et textures 1024x1024.
 */
function createMountFuji(textures: SceneTextures): THREE.Mesh {
  const radialSegs = 220;
  const heightSegs = 120;
  const baseRadius = 182;
  const summitRadius = 13.5;
  const mountainHeight = 76;

  const geo = new THREE.CylinderGeometry(
    summitRadius,
    baseRadius,
    mountainHeight,
    radialSegs,
    heightSegs,
    true
  );

  const pos = geo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const rawY = pos.getY(i);
    const z = pos.getZ(i);

    const t = (rawY + mountainHeight * 0.5) / mountainHeight;
    const angle = Math.atan2(z, x);

    const concaveRadius =
      summitRadius + (baseRadius - summitRadius) * Math.pow(1 - t, 1.56);

    const ridge1 = Math.sin(angle * 14.0 + t * 1.4) * 1.75;
    const ridge2 = Math.cos(angle * 23.0 - t * 2.2) * 0.95;
    const ridge3 = Math.sin(angle * 41.0 + t * 3.5) * 0.42;

    const hoeiBulge =
      Math.exp(-Math.pow(angle - 0.18, 2) * 8.5) *
      Math.exp(-Math.pow(t - 0.52, 2) * 32.0) *
      5.5;

    const gullyFactor = Math.sin(t * Math.PI);
    const r =
      concaveRadius + (ridge1 + ridge2 + ridge3) * gullyFactor + hoeiBulge;

    const nx = Math.cos(angle) * r;
    const nz = Math.sin(angle) * r;

    const rimWave =
      t > 0.93
        ? (Math.sin(angle * 4.0 + 0.3) * 0.75 + Math.cos(angle * 7.0) * 0.35) *
          ((t - 0.93) / 0.07)
        : 0;
    const ny = rawY + rimWave;

    pos.setXYZ(i, nx, ny, nz);
  }

  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: textures.fujiMap,
    bumpMap: textures.fujiBump,
    bumpScale: 1.35,
    roughness: 0.86,
    metalness: 0.02,
  });

  const fujiMesh = new THREE.Mesh(geo, mat);
  fujiMesh.receiveShadow = true;

  const craterGeo = new THREE.ConeGeometry(
    summitRadius * 0.99,
    4.8,
    64,
    1,
    true
  );
  craterGeo.scale(1, -1, 1);
  const craterMat = new THREE.MeshStandardMaterial({
    color: "#E3EAF4",
    roughness: 0.85,
    side: THREE.DoubleSide,
  });
  const crater = new THREE.Mesh(craterGeo, craterMat);
  crater.position.y = mountainHeight * 0.5 - 2.3;
  fujiMesh.add(crater);

  return fujiMesh;
}

/**
 * Construit le relief naturel : versant boisé d'Arakurayama au premier plan (incluant
 * le promontoire droit sous la pagode et les cèdres), vaste plaine de Fujiyoshida au centre,
 * et contreforts boisés au pied du Mont Fuji.
 */
function createTerrain(): THREE.Group {
  const terrainGroup = new THREE.Group();

  const valleyGeo = new THREE.PlaneGeometry(680, 460, 128, 128);
  valleyGeo.rotateX(-Math.PI / 2);

  const vPos = valleyGeo.attributes.position as THREE.BufferAttribute;
  const vColors = new Float32Array(vPos.count * 3);

  const basinGround = new THREE.Color("#525F57");
  const forestFoot = new THREE.Color("#253B30");
  const foregroundSlope = new THREE.Color("#2E4A33");
  const c = new THREE.Color();

  for (let i = 0; i < vPos.count; i++) {
    const x = vPos.getX(i);
    const z = vPos.getZ(i);

    let y = -34.0;

    if (z < -230) {
      const footT = THREE.MathUtils.clamp((-230 - z) / 110, 0, 1);
      const ridgeNoise =
        Math.sin(x * 0.035) * 4.5 + Math.cos(x * 0.08 + z * 0.03) * 2.4;
      y += Math.pow(footT, 1.25) * 18.0 + ridgeNoise * footT;
    }

    if (z > -62) {
      const hillT = THREE.MathUtils.clamp((z + 62) / 92, 0, 1);
      const rightTerrace = THREE.MathUtils.smoothstep(x, -12, 26);
      y += Math.pow(hillT, 1.45) * (35.5 + rightTerrace * 3.5);
    }

    // Promontoire boisé d'Arakurayama à droite (supporte la pagode, les sakuras et les cèdres)
    const promontoryX = THREE.MathUtils.smoothstep(x, 3.5, 13.5);
    const promontoryZ = THREE.MathUtils.smoothstep(z, -28.0, -2.5);
    const promontoryMask = promontoryX * promontoryZ;

    if (promontoryMask > 0) {
      const promontoryHeight =
        1.55 +
        THREE.MathUtils.smoothstep(x, 12.0, 26.0) * 0.55 +
        THREE.MathUtils.smoothstep(z, -2.0, 14.0) * 0.9;
      y = THREE.MathUtils.lerp(y, Math.max(y, promontoryHeight), promontoryMask);
    }

    vPos.setY(i, y);

    if (z > -58 || promontoryMask > 0.05) {
      c.copy(foregroundSlope);
    } else if (z < -228) {
      c.copy(forestFoot);
    } else {
      c.copy(basinGround);
    }

    vColors[i * 3] = c.r;
    vColors[i * 3 + 1] = c.g;
    vColors[i * 3 + 2] = c.b;
  }

  valleyGeo.setAttribute("color", new THREE.BufferAttribute(vColors, 3));
  valleyGeo.computeVertexNormals();

  const valleyMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.01,
  });

  const valleyMesh = new THREE.Mesh(valleyGeo, valleyMat);
  valleyMesh.receiveShadow = true;
  terrainGroup.add(valleyMesh);

  return terrainGroup;
}

/**
 * Construit la ville lointaine de Fujiyoshida nichée tout au fond de la vallée.
 */
function createFujiyoshidaTown(textures: SceneTextures): {
  townGroup: THREE.Group;
  cityNightLightsMaterial: THREE.MeshBasicMaterial;
} {
  const rand = createSeededRandom(202604);
  const townGroup = new THREE.Group();
  const valleyY = -33.92;

  const cityCarpetGeo = new THREE.PlaneGeometry(340, 175);
  cityCarpetGeo.rotateX(-Math.PI / 2);
  const cityCarpetMat = new THREE.MeshStandardMaterial({
    map: textures.valleyCityMap,
    roughness: 0.92,
    metalness: 0.02,
  });
  const cityCarpet = new THREE.Mesh(cityCarpetGeo, cityCarpetMat);
  cityCarpet.position.set(-10, valleyY, -148);
  cityCarpet.receiveShadow = true;
  townGroup.add(cityCarpet);

  const houseCount = 4200;
  const houseGeo = new THREE.BoxGeometry(1, 1, 1);
  const houseMat = new THREE.MeshStandardMaterial({
    color: "#D8DCE2",
    roughness: 0.85,
  });
  const housesInstanced = new THREE.InstancedMesh(
    houseGeo,
    houseMat,
    houseCount
  );

  const roofGeo = new THREE.ConeGeometry(0.74, 0.42, 4);
  roofGeo.rotateY(Math.PI / 4);
  const roofMat = new THREE.MeshStandardMaterial({
    color: "#FFFFFF",
    roughness: 0.78,
  });
  const roofsInstanced = new THREE.InstancedMesh(roofGeo, roofMat, houseCount);

  const roofPalette = [
    new THREE.Color("#334155"),
    new THREE.Color("#475569"),
    new THREE.Color("#2C394B"),
    new THREE.Color("#5E524B"),
    new THREE.Color("#3D5166"),
    new THREE.Color("#646E78"),
  ];

  const lightCount = 5200;
  const lightGeo = new THREE.PlaneGeometry(0.17, 0.17);
  const cityNightLightsMaterial = new THREE.MeshBasicMaterial({
    color: "#FFFFFF",
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const nightLightsInstanced = new THREE.InstancedMesh(
    lightGeo,
    cityNightLightsMaterial,
    lightCount
  );

  const dummy = new THREE.Object3D();
  const warmAmber = new THREE.Color("#FFBE55");
  const softGold = new THREE.Color("#FFE09E");
  const coolStreet = new THREE.Color("#DCEBFF");
  const tempColor = new THREE.Color();

  let placed = 0;
  let lightIdx = 0;

  while (placed < houseCount) {
    const x = -165 + rand() * 310;
    const z = -68 - rand() * 158;

    const roadGridX = Math.abs(((x + 160) % 18) - 9);
    const roadGridZ = Math.abs(((z + 220) % 15) - 7.5);
    if (roadGridX < 0.75 || roadGridZ < 0.75) continue;

    const centerDensity = Math.exp(-((x + 10) * (x + 10)) / 14500);
    if (rand() > 0.28 + centerDensity * 0.72) continue;

    const isMidRise = rand() > 0.91 && centerDensity > 0.45;
    const w = isMidRise ? 0.65 + rand() * 0.65 : 0.34 + rand() * 0.34;
    const d = isMidRise ? 0.65 + rand() * 0.65 : 0.34 + rand() * 0.34;
    const h = isMidRise ? 0.48 + rand() * 0.65 : 0.18 + rand() * 0.22;
    const rotY = Math.round(rand() * 3) * (Math.PI / 2) + (rand() - 0.5) * 0.1;

    dummy.position.set(x, valleyY + h * 0.5, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    housesInstanced.setMatrixAt(placed, dummy.matrix);

    const rColor = roofPalette[Math.floor(rand() * roofPalette.length)];
    dummy.position.set(x, valleyY + h + (isMidRise ? 0.02 : 0.09), z);
    dummy.rotation.set(0, rotY + (isMidRise ? 0 : Math.PI / 4), 0);
    dummy.scale.set(w * 1.04, isMidRise ? 0.04 : 0.18, d * 1.04);
    dummy.updateMatrix();
    roofsInstanced.setMatrixAt(placed, dummy.matrix);
    roofsInstanced.setColorAt(placed, rColor);

    if (lightIdx < lightCount) {
      const lightsPerHouse = isMidRise ? 2 : 1;
      for (let k = 0; k < lightsPerHouse && lightIdx < lightCount; k++) {
        dummy.position.set(
          x + (rand() - 0.5) * w * 0.8,
          valleyY + 0.12 + rand() * h * 0.8,
          z + d * 0.55
        );
        dummy.rotation.set(-0.22, 0, 0);
        const s = 0.65 + rand() * 0.85;
        dummy.scale.set(s, s, 1);
        dummy.updateMatrix();
        nightLightsInstanced.setMatrixAt(lightIdx, dummy.matrix);

        const rPick = rand();
        tempColor.copy(
          rPick > 0.38 ? warmAmber : rPick > 0.14 ? softGold : coolStreet
        );
        nightLightsInstanced.setColorAt(lightIdx, tempColor);
        lightIdx++;
      }
    }

    placed++;
  }

  for (let lane = 0; lane < 9 && lightIdx < lightCount; lane++) {
    const laneZ = -78 - lane * 17;
    for (let lx = -145; lx <= 130 && lightIdx < lightCount; lx += 3.2) {
      dummy.position.set(
        lx + Math.sin(laneZ * 0.04) * 4,
        valleyY + 0.15,
        laneZ + Math.cos(lx * 0.03) * 2.5
      );
      dummy.rotation.set(-0.25, 0, 0);
      dummy.scale.set(0.85, 0.85, 1);
      dummy.updateMatrix();
      nightLightsInstanced.setMatrixAt(lightIdx, dummy.matrix);
      nightLightsInstanced.setColorAt(lightIdx, warmAmber);
      lightIdx++;
    }
  }

  housesInstanced.instanceMatrix.needsUpdate = true;
  roofsInstanced.instanceMatrix.needsUpdate = true;
  if (roofsInstanced.instanceColor) roofsInstanced.instanceColor.needsUpdate = true;

  nightLightsInstanced.count = lightIdx;
  nightLightsInstanced.instanceMatrix.needsUpdate = true;
  if (nightLightsInstanced.instanceColor) {
    nightLightsInstanced.instanceColor.needsUpdate = true;
  }

  townGroup.add(housesInstanced);
  townGroup.add(roofsInstanced);
  townGroup.add(nightLightsInstanced);

  return { townGroup, cityNightLightsMaterial };
}

/**
 * Construit un bouquet 3D sculpté composé de 3 corolles de sakura à 5 pétales incurvés
 * orientées dans l'espace pour habiller naturellement les rameaux sans effet boule.
 */
function createSakuraBlossomClusterGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];

  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number]
  ) => {
    const ux = b[0] - a[0];
    const uy = b[1] - a[1];
    const uz = b[2] - a[2];
    const vx = c[0] - a[0];
    const vy = c[1] - a[1];
    const vz = c[2] - a[2];

    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;

    positions.push(...a, ...b, ...c);
    normals.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
  };

  const buildSingleBlossom = (
    scale: number,
    rotZ: number,
    tiltX: number,
    tiltY: number,
    offset: [number, number, number]
  ) => {
    const cosX = Math.cos(tiltX);
    const sinX = Math.sin(tiltX);
    const cosY = Math.cos(tiltY);
    const sinY = Math.sin(tiltY);
    const cosZ = Math.cos(rotZ);
    const sinZ = Math.sin(rotZ);

    const transformPt = (
      x: number,
      y: number,
      z: number
    ): [number, number, number] => {
      const rx = (x * cosZ - y * sinZ) * scale;
      const ry0 = (x * sinZ + y * cosZ) * scale;
      const rz0 = z * scale;

      const ry1 = ry0 * cosX - rz0 * sinX;
      const rz1 = ry0 * sinX + rz0 * cosX;

      const rx2 = rx * cosY + rz1 * sinY + offset[0];
      const ry2 = ry1 + offset[1];
      const rz2 = -rx * sinY + rz1 * cosY + offset[2];

      return [rx2, ry2, rz2];
    };

    const center = transformPt(0, 0, -0.05);
    const petalCount = 5;

    for (let p = 0; p < petalCount; p++) {
      const baseAngle = (p / petalCount) * Math.PI * 2;
      const aLeft = baseAngle - 0.56;
      const aMidLeft = baseAngle - 0.24;
      const aMidRight = baseAngle + 0.24;
      const aRight = baseAngle + 0.56;

      const innerL = transformPt(
        Math.cos(aLeft) * 0.13,
        Math.sin(aLeft) * 0.13,
        -0.015
      );
      const innerR = transformPt(
        Math.cos(aRight) * 0.13,
        Math.sin(aRight) * 0.13,
        -0.015
      );

      const midL = transformPt(
        Math.cos(aLeft) * 0.33,
        Math.sin(aLeft) * 0.33,
        0.045
      );
      const midCenter = transformPt(
        Math.cos(baseAngle) * 0.32,
        Math.sin(baseAngle) * 0.32,
        0.015
      );
      const midR = transformPt(
        Math.cos(aRight) * 0.33,
        Math.sin(aRight) * 0.33,
        0.045
      );

      const tipL = transformPt(
        Math.cos(aMidLeft) * 0.52,
        Math.sin(aMidLeft) * 0.52,
        0.085
      );
      const notch = transformPt(
        Math.cos(baseAngle) * 0.43,
        Math.sin(baseAngle) * 0.43,
        0.055
      );
      const tipR = transformPt(
        Math.cos(aMidRight) * 0.52,
        Math.sin(aMidRight) * 0.52,
        0.085
      );

      pushTri(center, innerL, midCenter);
      pushTri(center, midCenter, innerR);

      pushTri(innerL, midL, midCenter);
      pushTri(innerR, midCenter, midR);

      pushTri(midL, tipL, notch);
      pushTri(midL, notch, midCenter);
      pushTri(midCenter, notch, midR);
      pushTri(midR, notch, tipR);
    }
  };

  buildSingleBlossom(0.95, 0.1, 0.12, -0.08, [0.0, 0.06, 0.08]);
  buildSingleBlossom(0.84, 1.35, -0.58, 0.48, [0.16, -0.08, -0.04]);
  buildSingleBlossom(0.8, -1.15, 0.55, -0.52, [-0.15, -0.06, -0.05]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  return geo;
}

interface MergedWoodBuffers {
  positions: number[];
  normals: number[];
  uvs: number[];
  swayWeights: number[];
  indices: number[];
}

function appendTaperedBranchTube(
  buffers: MergedWoodBuffers,
  curve: THREE.CatmullRomCurve3,
  rStart: number,
  rEnd: number,
  tubularSegs: number,
  radialSegs: number,
  swayStart: number,
  swayEnd: number,
  rootFluting = 0
) {
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const baseVertexIndex = buffers.positions.length / 3;

  const pt = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const vertex = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, pt);

    const N = frames.normals[i];
    const B = frames.binormals[i];

    const baseFlare =
      rootFluting > 0 ? Math.pow(1 - t, 3.0) * rStart * 0.65 : 0;
    const baseRadius = THREE.MathUtils.lerp(rStart, rEnd, t) + baseFlare;
    const sway = THREE.MathUtils.lerp(swayStart, swayEnd, t);

    for (let j = 0; j <= radialSegs; j++) {
      const v = (j / radialSegs) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      const fluteMod =
        rootFluting > 0
          ? 1 +
            rootFluting *
              Math.pow(1 - t, 2.2) *
              (0.55 * Math.sin(v * 5.0 + 0.4) + 0.35 * Math.cos(v * 3.0))
          : 1;

      const r = baseRadius * fluteMod;

      normal.x = cos * N.x + sin * B.x;
      normal.y = cos * N.y + sin * B.y;
      normal.z = cos * N.z + sin * B.z;
      normal.normalize();

      vertex.x = pt.x + r * normal.x;
      vertex.y = pt.y + r * normal.y;
      vertex.z = pt.z + r * normal.z;

      buffers.positions.push(vertex.x, vertex.y, vertex.z);
      buffers.normals.push(normal.x, normal.y, normal.z);
      buffers.uvs.push(j / radialSegs, t * 3.0);
      buffers.swayWeights.push(sway);
    }
  }

  for (let j = 1; j <= tubularSegs; j++) {
    for (let i = 1; i <= radialSegs; i++) {
      const a = baseVertexIndex + (radialSegs + 1) * (j - 1) + (i - 1);
      const b = baseVertexIndex + (radialSegs + 1) * j + (i - 1);
      const c = baseVertexIndex + (radialSegs + 1) * j + i;
      const d = baseVertexIndex + (radialSegs + 1) * (j - 1) + i;

      buffers.indices.push(a, b, d);
      buffers.indices.push(b, c, d);
    }
  }
}

/**
 * Construit les cerisiers en fleurs (Sakura) 3D, les cèdres japonais (Sugi)
 * et les pétales flottants.
 */
function createVegetationAndPetals(
  sakuraUniforms: {
    uTime: { value: number };
    uWindStrength: { value: number };
  },
  textures: SceneTextures
): {
  vegGroup: THREE.Group;
  petalsPoints: THREE.Points;
  petalVelocities: Float32Array;
} {
  const rand = createSeededRandom(94721);
  const vegGroup = new THREE.Group();

  const barkMat = new THREE.MeshStandardMaterial({
    color: "#5C4E4A",
    roughness: 0.88,
    metalness: 0.02,
    bumpMap: textures.barkGrainBump,
    bumpScale: 0.026,
  });

  const blossomClusterMat = new THREE.MeshStandardMaterial({
    color: "#FFFFFF",
    roughness: 0.54,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  barkMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sakuraUniforms.uTime;
    shader.uniforms.uWindStrength = sakuraUniforms.uWindStrength;

    shader.vertexShader =
      `
      attribute float aSwayWeight;
      uniform float uTime;
      uniform float uWindStrength;
      ` +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        /* glsl */ `
        vec4 mvPosition = vec4( transformed, 1.0 );
        float slowSwayX = sin(uTime * 0.65 + mvPosition.x * 0.28 + mvPosition.z * 0.22);
        float slowSwayZ = cos(uTime * 0.52 + mvPosition.z * 0.26 - mvPosition.x * 0.18);
        mvPosition.x += slowSwayX * uWindStrength * aSwayWeight;
        mvPosition.y += slowSwayZ * 0.18 * uWindStrength * aSwayWeight;
        mvPosition.z += slowSwayZ * 0.52 * uWindStrength * aSwayWeight;
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;
        `
      );
  };

  blossomClusterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sakuraUniforms.uTime;
    shader.uniforms.uWindStrength = sakuraUniforms.uWindStrength;

    shader.vertexShader =
      `
      attribute float aSwayWeight;
      uniform float uTime;
      uniform float uWindStrength;
      ` +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        /* glsl */ `
        vec4 mvPosition = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
        #endif

        float slowSwayX = sin(uTime * 1.8 + mvPosition.x * 0.28 + mvPosition.z * 0.22);
        float slowSwayZ = cos(uTime * 1.5 + mvPosition.z * 0.26 - mvPosition.x * 0.18);
        float microFlutter = sin(uTime * 3.0 + mvPosition.y * 1.7 + mvPosition.x * 1.4) * 0.22;

        mvPosition.x += (slowSwayX + microFlutter) * uWindStrength * aSwayWeight;
        mvPosition.y += slowSwayZ * 0.18 * uWindStrength * aSwayWeight;
        mvPosition.z += slowSwayZ * 0.52 * uWindStrength * aSwayWeight;

        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;
        `
      );
  };

  const sakuraSpecs: {
    x: number;
    y: number;
    z: number;
    heightMult: number;
    spreadMult: number;
  }[] = [
    { x: 7.2, y: 1.4, z: 4.8, heightMult: 1.18, spreadMult: 1.12 },
    { x: 10.5, y: 1.5, z: 6.4, heightMult: 0.92, spreadMult: 1.24 },
    { x: 14.5, y: 1.6, z: 5.6, heightMult: 1.28, spreadMult: 1.05 },
    { x: 17.6, y: 1.8, z: 2.9, heightMult: 1.36, spreadMult: 1.15 },
    { x: 6.1, y: 1.0, z: 1.1, heightMult: 0.86, spreadMult: 1.18 },
    { x: 15.9, y: 1.3, z: -1.5, heightMult: 1.22, spreadMult: 1.08 },

    { x: 14.2, y: 2.2, z: 11.4, heightMult: 1.05, spreadMult: 1.22 },
    { x: 9.6, y: 2.1, z: 12.1, heightMult: 1.34, spreadMult: 1.12 },
    { x: 5.1, y: 2.0, z: 12.9, heightMult: 0.84, spreadMult: 1.28 },
    { x: 0.6, y: 2.1, z: 13.7, heightMult: 1.26, spreadMult: 1.16 },
    { x: -3.9, y: 2.3, z: 14.3, heightMult: 0.94, spreadMult: 1.32 },
    { x: -8.5, y: 2.5, z: 14.9, heightMult: 1.42, spreadMult: 1.18 },
    { x: -13.1, y: 2.7, z: 15.5, heightMult: 0.88, spreadMult: 1.26 },
    { x: -17.6, y: 2.9, z: 16.1, heightMult: 1.31, spreadMult: 1.14 },
    { x: -21.8, y: 3.1, z: 16.6, heightMult: 1.08, spreadMult: 1.2 },

    { x: 3.6, y: 0.8, z: 8.3, heightMult: 1.16, spreadMult: 1.1 },
    { x: -1.2, y: 0.9, z: 9.1, heightMult: 0.82, spreadMult: 1.24 },
    { x: -5.8, y: 1.0, z: 9.9, heightMult: 1.35, spreadMult: 1.12 },
    { x: -10.6, y: 1.1, z: 10.7, heightMult: 0.95, spreadMult: 1.22 },
    { x: -15.3, y: 1.2, z: 11.5, heightMult: 1.24, spreadMult: 1.15 },
    { x: -19.8, y: 1.4, z: 12.3, heightMult: 0.9, spreadMult: 1.18 },
    { x: 8.1, y: 1.1, z: 9.4, heightMult: 1.12, spreadMult: 1.08 },
  ];

  const innerClusterColors = [
    new THREE.Color("#DF5883"),
    new THREE.Color("#E86F96"),
    new THREE.Color("#D64B77"),
  ];
  const midClusterColors = [
    new THREE.Color("#F49AC0"),
    new THREE.Color("#F7B1CE"),
    new THREE.Color("#EF85B1"),
  ];
  const tipClusterColors = [
    new THREE.Color("#FDE7F0"),
    new THREE.Color("#FFF6FA"),
    new THREE.Color("#FAD3E3"),
  ];

  const woodBuffers: MergedWoodBuffers = {
    positions: [],
    normals: [],
    uvs: [],
    swayWeights: [],
    indices: [],
  };

  const blossomInstances: {
    pos: THREE.Vector3;
    quat: THREE.Quaternion;
    scale: THREE.Vector3;
    color: THREE.Color;
    swayWeight: number;
  }[] = [];

  const upVec = new THREE.Vector3(0, 1, 0);
  const tangentVec = new THREE.Vector3();
  const radialDir = new THREE.Vector3();
  const orthoA = new THREE.Vector3();
  const orthoB = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const spinQuat = new THREE.Quaternion();
  const tiltQuat = new THREE.Quaternion();

  const populateBlossomsAlongBranch = (
    curve: THREE.CatmullRomCurve3,
    tMin: number,
    tMax: number,
    clusterCount: number,
    radialSpread: number,
    baseScale: number,
    swayBase: number,
    swayTip: number,
    isTerminalTwig: boolean
  ) => {
    for (let k = 0; k < clusterCount; k++) {
      const u = clusterCount === 1 ? 0.65 : k / (clusterCount - 1);
      const t = THREE.MathUtils.lerp(tMin, tMax, Math.pow(u, 0.82));
      const anchor = curve.getPointAt(t);
      curve.getTangentAt(t, tangentVec).normalize();

      const refAxis =
        Math.abs(tangentVec.y) < 0.9 ? upVec : new THREE.Vector3(1, 0, 0);
      orthoA.crossVectors(tangentVec, refAxis).normalize();
      orthoB.crossVectors(tangentVec, orthoA).normalize();

      const theta = rand() * Math.PI * 2;
      const envelope = Math.sin(u * Math.PI * 0.85 + 0.22);
      const dist = radialSpread * (0.22 + 0.78 * rand() * envelope);

      radialDir
        .set(0, 0, 0)
        .addScaledVector(orthoA, Math.cos(theta))
        .addScaledVector(orthoB, Math.sin(theta))
        .normalize();

      const pos = anchor
        .clone()
        .addScaledVector(radialDir, dist)
        .addScaledVector(tangentVec, (rand() - 0.5) * 0.18);

      tmpQuat.setFromUnitVectors(new THREE.Vector3(0, 0, 1), radialDir);
      spinQuat.setFromAxisAngle(radialDir, rand() * Math.PI * 2);
      tiltQuat.setFromAxisAngle(orthoA, (rand() - 0.5) * 1.15);
      const finalQuat = new THREE.Quaternion()
        .copy(spinQuat)
        .multiply(tiltQuat)
        .multiply(tmpQuat);

      const outerScore =
        u * 0.55 +
        (dist / Math.max(0.05, radialSpread)) * 0.45 +
        (rand() - 0.5) * 0.22;
      let color: THREE.Color;
      if (outerScore < 0.36 && !isTerminalTwig) {
        color =
          innerClusterColors[Math.floor(rand() * innerClusterColors.length)];
      } else if (outerScore < 0.72) {
        color =
          midClusterColors[Math.floor(rand() * midClusterColors.length)];
      } else {
        color =
          tipClusterColors[Math.floor(rand() * tipClusterColors.length)];
      }

      const tipTaper = isTerminalTwig
        ? THREE.MathUtils.lerp(1.05, 0.58, u)
        : 1.0;
      const s = baseScale * tipTaper * (0.76 + rand() * 0.46);

      blossomInstances.push({
        pos,
        quat: finalQuat,
        scale: new THREE.Vector3(s, s, s),
        color,
        swayWeight: THREE.MathUtils.lerp(swayBase, swayTip, t),
      });
    }
  };

  for (const spec of sakuraSpecs) {
    const hM = spec.heightMult;
    const sM = spec.spreadMult;
    const baseOrigin = new THREE.Vector3(spec.x, spec.y, spec.z);

    const trunkH = (2.35 + rand() * 1.25) * hM;
    const trunkBaseR = (0.21 + rand() * 0.08) * Math.sqrt(hM);
    const trunkTopR = trunkBaseR * 0.46;

    const leanAngle = rand() * Math.PI * 2;
    const leanAmp = (0.22 + rand() * 0.34) * sM;
    const counterAngle = leanAngle + Math.PI * (0.65 + rand() * 0.7);

    const p0 = baseOrigin.clone().add(new THREE.Vector3(0, -0.18, 0));
    const p1 = baseOrigin.clone().add(
      new THREE.Vector3(
        Math.cos(leanAngle) * leanAmp * 0.75,
        trunkH * 0.34,
        Math.sin(leanAngle) * leanAmp * 0.75
      )
    );
    const p2 = baseOrigin.clone().add(
      new THREE.Vector3(
        Math.cos(counterAngle) * leanAmp * 0.55,
        trunkH * 0.7,
        Math.sin(counterAngle) * leanAmp * 0.55
      )
    );
    const p3 = baseOrigin.clone().add(
      new THREE.Vector3(
        Math.cos(leanAngle + 0.5) * leanAmp * 0.35,
        trunkH,
        Math.sin(leanAngle + 0.5) * leanAmp * 0.35
      )
    );

    const trunkCurve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
    appendTaperedBranchTube(
      woodBuffers,
      trunkCurve,
      trunkBaseR,
      trunkTopR,
      14,
      10,
      0.0,
      0.16,
      0.32
    );

    const rootCount = 5 + Math.floor(rand() * 3);
    for (let r = 0; r < rootCount; r++) {
      const rAngle = (r / rootCount) * Math.PI * 2 + (rand() - 0.5) * 0.45;
      const rReach = (0.55 + rand() * 0.45) * sM;
      const rStartH = (0.32 + rand() * 0.28) * hM;

      const rootCurve = new THREE.CatmullRomCurve3([
        baseOrigin
          .clone()
          .add(
            new THREE.Vector3(
              Math.cos(rAngle) * trunkBaseR * 0.65,
              rStartH,
              Math.sin(rAngle) * trunkBaseR * 0.65
            )
          ),
        baseOrigin
          .clone()
          .add(
            new THREE.Vector3(
              Math.cos(rAngle + 0.12) * rReach * 0.58,
              rStartH * 0.34,
              Math.sin(rAngle + 0.12) * rReach * 0.58
            )
          ),
        baseOrigin
          .clone()
          .add(
            new THREE.Vector3(
              Math.cos(rAngle) * rReach,
              -0.1,
              Math.sin(rAngle) * rReach
            )
          ),
      ]);

      appendTaperedBranchTube(
        woodBuffers,
        rootCurve,
        trunkBaseR * (0.48 + rand() * 0.18),
        0.032,
        7,
        6,
        0.0,
        0.0,
        0.22
      );
    }

    const primaryCount = 3 + Math.floor(rand() * 5);
    const baseAzimuth = rand() * Math.PI * 2;

    for (let b = 0; b < primaryCount; b++) {
      const heightRatio =
        primaryCount === 1
          ? 0.85
          : THREE.MathUtils.clamp(
              0.34 + (b / (primaryCount - 1)) * 0.64 + (rand() - 0.5) * 0.12,
              0.32,
              0.99
            );

      const startPt = trunkCurve.getPointAt(heightRatio);
      const azim =
        baseAzimuth +
        (b / primaryCount) * Math.PI * 2 +
        (rand() - 0.5) * 0.65;

      const sizeVariety = 0.62 + rand() * 0.78;
      const reach =
        THREE.MathUtils.lerp(1.95, 1.15, heightRatio) * sM * sizeVariety;
      const rise =
        THREE.MathUtils.lerp(0.65, 1.75, heightRatio) * hM * sizeVariety;

      const rPrimStart =
        THREE.MathUtils.lerp(trunkBaseR * 0.58, trunkTopR * 0.78, heightRatio) *
        (0.8 + rand() * 0.35);
      const rPrimEnd = rPrimStart * 0.36;

      const waveAngle = azim + (rand() - 0.5) * 0.7;
      const midPt = startPt.clone().add(
        new THREE.Vector3(
          Math.cos(waveAngle) * reach * 0.52,
          rise * (0.36 + rand() * 0.25),
          Math.sin(waveAngle) * reach * 0.52
        )
      );
      const endPt = startPt.clone().add(
        new THREE.Vector3(
          Math.cos(azim) * reach,
          rise,
          Math.sin(azim) * reach
        )
      );

      const primCurve = new THREE.CatmullRomCurve3([startPt, midPt, endPt]);
      const primSwayStart = 0.15 * heightRatio;
      const primSwayEnd = 0.48;

      appendTaperedBranchTube(
        woodBuffers,
        primCurve,
        rPrimStart,
        rPrimEnd,
        10,
        7,
        primSwayStart,
        primSwayEnd
      );

      populateBlossomsAlongBranch(
        primCurve,
        0.55,
        0.98,
        3 + Math.floor(rand() * 3),
        0.24 * sizeVariety,
        0.34,
        primSwayStart,
        primSwayEnd,
        false
      );

      const secCount = 2 + Math.floor(rand() * 3);
      for (let s = 0; s < secCount; s++) {
        const sAttachT = THREE.MathUtils.clamp(
          0.32 + (s / Math.max(1, secCount - 1)) * 0.64 + (rand() - 0.5) * 0.1,
          0.28,
          0.98
        );
        const sStart = primCurve.getPointAt(sAttachT);
        const sSide = s % 2 === 0 ? 1 : -1;
        const sAzim =
          azim + sSide * (0.42 + rand() * 0.62) + (rand() - 0.5) * 0.3;

        const secSize = 0.55 + rand() * 0.75;
        const secReach = (0.75 + rand() * 0.75) * sM * secSize;
        const droopFactor = rand() > 0.65 ? -0.18 : 0.45 + rand() * 0.65;
        const secRise = secReach * droopFactor * (hM / Math.max(0.7, sM));

        const sMid = sStart.clone().add(
          new THREE.Vector3(
            Math.cos(sAzim + 0.18 * sSide) * secReach * 0.54,
            secRise * 0.62 + 0.12,
            Math.sin(sAzim + 0.18 * sSide) * secReach * 0.54
          )
        );
        const sEnd = sStart.clone().add(
          new THREE.Vector3(
            Math.cos(sAzim) * secReach,
            secRise,
            Math.sin(sAzim) * secReach
          )
        );

        const secCurve = new THREE.CatmullRomCurve3([sStart, sMid, sEnd]);
        const rSecStart =
          THREE.MathUtils.lerp(rPrimStart, rPrimEnd, sAttachT) * 0.72;
        const rSecEnd = Math.max(0.014, rSecStart * 0.34);
        const secSwayStart = THREE.MathUtils.lerp(
          primSwayStart,
          primSwayEnd,
          sAttachT
        );
        const secSwayEnd = 0.76;

        appendTaperedBranchTube(
          woodBuffers,
          secCurve,
          rSecStart,
          rSecEnd,
          8,
          6,
          secSwayStart,
          secSwayEnd
        );

        populateBlossomsAlongBranch(
          secCurve,
          0.22,
          0.98,
          5 + Math.floor(rand() * 4),
          0.28 * secSize,
          0.35,
          secSwayStart,
          secSwayEnd,
          false
        );

        const twigCount = 2 + Math.floor(rand() * 2);
        for (let tw = 0; tw < twigCount; tw++) {
          const twAttachT =
            tw === twigCount - 1
              ? 0.94
              : THREE.MathUtils.clamp(
                  0.45 + tw * 0.28 + (rand() - 0.5) * 0.12,
                  0.38,
                  0.92
                );
          const twStart = secCurve.getPointAt(twAttachT);
          const twSide = tw % 2 === 0 ? -1 : 1;
          const twAzim =
            sAzim + twSide * (0.35 + rand() * 0.55) + (rand() - 0.5) * 0.25;

          const twLen = (0.45 + rand() * 0.52) * sM * (0.7 + rand() * 0.5);
          const twRise =
            twLen *
            (rand() > 0.58 ? -0.15 + rand() * 0.25 : 0.35 + rand() * 0.55);

          const twMid = twStart.clone().add(
            new THREE.Vector3(
              Math.cos(twAzim) * twLen * 0.52,
              twRise * 0.65 + 0.06,
              Math.sin(twAzim) * twLen * 0.52
            )
          );
          const twEnd = twStart.clone().add(
            new THREE.Vector3(
              Math.cos(twAzim + 0.12 * twSide) * twLen,
              twRise,
              Math.sin(twAzim + 0.12 * twSide) * twLen
            )
          );

          const twigCurve = new THREE.CatmullRomCurve3([twStart, twMid, twEnd]);
          const rTwigStart = Math.max(0.012, rSecEnd * 0.85);
          const twigSwayStart = THREE.MathUtils.lerp(
            secSwayStart,
            secSwayEnd,
            twAttachT
          );

          appendTaperedBranchTube(
            woodBuffers,
            twigCurve,
            rTwigStart,
            0.007,
            6,
            5,
            twigSwayStart,
            1.0
          );

          populateBlossomsAlongBranch(
            twigCurve,
            0.12,
            1.0,
            5 + Math.floor(rand() * 4),
            0.22,
            0.33,
            twigSwayStart,
            1.0,
            true
          );
        }
      }
    }
  }

  const mergedWoodGeo = new THREE.BufferGeometry();
  mergedWoodGeo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(woodBuffers.positions, 3)
  );
  mergedWoodGeo.setAttribute(
    "normal",
    new THREE.Float32BufferAttribute(woodBuffers.normals, 3)
  );
  mergedWoodGeo.setAttribute(
    "uv",
    new THREE.Float32BufferAttribute(woodBuffers.uvs, 2)
  );
  mergedWoodGeo.setAttribute(
    "aSwayWeight",
    new THREE.Float32BufferAttribute(woodBuffers.swayWeights, 1)
  );
  mergedWoodGeo.setIndex(woodBuffers.indices);

  const sakuraWoodMesh = new THREE.Mesh(mergedWoodGeo, barkMat);
  sakuraWoodMesh.castShadow = true;
  sakuraWoodMesh.receiveShadow = true;
  vegGroup.add(sakuraWoodMesh);

  const blossomGeo = createSakuraBlossomClusterGeometry();
  const swayArray = new Float32Array(blossomInstances.length);
  blossomInstances.forEach((item, idx) => {
    swayArray[idx] = item.swayWeight;
  });
  blossomGeo.setAttribute(
    "aSwayWeight",
    new THREE.InstancedBufferAttribute(swayArray, 1)
  );

  const blossomInstanced = new THREE.InstancedMesh(
    blossomGeo,
    blossomClusterMat,
    blossomInstances.length
  );
  blossomInstanced.castShadow = true;
  blossomInstanced.receiveShadow = true;

  const dummy = new THREE.Object3D();
  blossomInstances.forEach((item, idx) => {
    dummy.position.copy(item.pos);
    dummy.quaternion.copy(item.quat);
    dummy.scale.copy(item.scale);
    dummy.updateMatrix();
    blossomInstanced.setMatrixAt(idx, dummy.matrix);
    blossomInstanced.setColorAt(idx, item.color);
  });
  blossomInstanced.instanceMatrix.needsUpdate = true;
  if (blossomInstanced.instanceColor) {
    blossomInstanced.instanceColor.needsUpdate = true;
  }
  vegGroup.add(blossomInstanced);

  // Grands conifères / cèdres japonais (Sugi) vert sombre derrière la pagode à droite
  const cedarTrunkMat = new THREE.MeshStandardMaterial({
    color: "#2C2224",
    roughness: 0.92,
  });
  const cedarMat = new THREE.MeshStandardMaterial({
    color: "#1B3325",
    roughness: 0.88,
  });
  const cedarPositions: [number, number, number, number][] = [
    [17.5, 1.5, -1.5, 1.35],
    [20.2, 1.8, 2.2, 1.45],
  ];

  for (const [cx, cy, cz, cScale] of cedarPositions) {
    const cedar = new THREE.Group();
    cedar.position.set(cx, cy, cz);
    cedar.scale.setScalar(cScale);

    // Base du tronc prolongée sous y = 0 pour s'ancrer solidement dans le promontoire
    const cTrunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.28, 12.6, 7),
      cedarTrunkMat
    );
    cTrunk.position.y = 5.2;
    cedar.add(cTrunk);

    for (let tier = 0; tier < 6; tier++) {
      const t = tier / 5;
      const tierR = THREE.MathUtils.lerp(2.15, 0.65, t);
      const tierH = THREE.MathUtils.lerp(3.2, 2.1, t);
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(tierR, tierH, 9),
        cedarMat
      );
      cone.position.y = 3.2 + tier * 1.55;
      cone.castShadow = true;
      cedar.add(cone);
    }

    vegGroup.add(cedar);
  }

  // Pétales de sakura flottant doucement autour des couronnes fleuries
  const petalCount = 190;
  const petalPositions = new Float32Array(petalCount * 3);
  const petalVelocities = new Float32Array(petalCount * 3);

  for (let i = 0; i < petalCount; i++) {
    petalPositions[i * 3] = -20 + rand() * 38;
    petalPositions[i * 3 + 1] = 4.2 + rand() * 6.5;
    petalPositions[i * 3 + 2] = 1 + rand() * 16;

    petalVelocities[i * 3] = 0.26 + rand() * 0.28;
    petalVelocities[i * 3 + 1] = -(0.14 + rand() * 0.16);
    petalVelocities[i * 3 + 2] = rand() * Math.PI * 2;
  }

  const petalsGeo = new THREE.BufferGeometry();
  petalsGeo.setAttribute(
    "position",
    new THREE.BufferAttribute(petalPositions, 3)
  );

  const petalsMat = new THREE.PointsMaterial({
    map: textures.petalSpriteMap,
    color: "#FFE6EF",
    size: 0.22,
    transparent: true,
    opacity: 0.88,
    alphaTest: 0.08,
    depthWrite: false,
  });

  const petalsPoints = new THREE.Points(petalsGeo, petalsMat);

  return { vegGroup, petalsPoints, petalVelocities };
}

/**
 * Construit la Lune sur la sphère céleste lointaine (z = -450).
 */
function createMoon(textures: SceneTextures): {
  moonGroup: THREE.Group;
  moonMaterial: THREE.MeshBasicMaterial;
  moonHaloMaterial: THREE.SpriteMaterial;
} {
  const moonGroup = new THREE.Group();
  moonGroup.position.set(-68, 86, -450);

  const moonMaterial = new THREE.MeshBasicMaterial({
    map: textures.moonMap,
    color: "#FFFDF6",
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });

  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(13.5, 32, 32),
    moonMaterial
  );
  moonMesh.renderOrder = 0;
  moonGroup.add(moonMesh);

  const moonHaloMaterial = new THREE.SpriteMaterial({
    map: textures.glowSpriteMap,
    color: "#B8D4F5",
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });

  const haloSprite = new THREE.Sprite(moonHaloMaterial);
  haloSprite.scale.set(84, 84, 1);
  haloSprite.renderOrder = 0;
  moonGroup.add(haloSprite);

  return { moonGroup, moonMaterial, moonHaloMaterial };
}

/**
 * Construit des nuages doux et vaporeux dérivant d'ouest en est, tous situés
 * strictement devant la Lune (z ∈ [-315, -165] vs Lune à z = -450).
 */
function createDriftingClouds(textures: SceneTextures): {
  cloudsGroup: THREE.Group;
  cloudMaterial: THREE.SpriteMaterial;
} {
  const rand = createSeededRandom(5519);
  const cloudsGroup = new THREE.Group();

  const cloudMaterial = new THREE.SpriteMaterial({
    map: textures.cloudSpriteMap,
    color: "#FFFFFF",
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    fog: true,
  });

  for (let c = 0; c < 18; c++) {
    const cluster = new THREE.Group();
    const baseX = -240 + (c / 18) * 480 + (rand() - 0.5) * 28;
    const baseY = 38 + rand() * 38;
    const baseZ = -165 - rand() * 150;
    cluster.position.set(baseX, baseY, baseZ);

    const puffCount = 3 + Math.floor(rand() * 3);
    for (let p = 0; p < puffCount; p++) {
      const sprite = new THREE.Sprite(cloudMaterial);
      sprite.renderOrder = 2;
      const sx = 34 + rand() * 28;
      const sy = 13 + rand() * 9;
      sprite.scale.set(sx, sy, 1);
      sprite.position.set(
        (p - puffCount * 0.5) * 14 + (rand() - 0.5) * 6,
        (rand() - 0.5) * 2.5,
        (rand() - 0.5) * 3.0
      );
      cluster.add(sprite);
    }

    cloudsGroup.add(cluster);
  }

  return { cloudsGroup, cloudMaterial };
}

/**
 * Assemble l'environnement complet.
 */
export function buildChureitoEnvironment(
  textures: SceneTextures
): EnvironmentBuildResult {
  const group = new THREE.Group();

  const skyUniforms = {
    uTime: { value: 0 },
    uNightFactor: { value: 0 },
  };

  const sakuraUniforms = {
    uTime: { value: 0 },
    uWindStrength: { value: 0.026 },
  };

  const skyMesh = createProceduralSky(skyUniforms);
  group.add(skyMesh);

  const { moonGroup, moonMaterial, moonHaloMaterial } = createMoon(textures);
  group.add(moonGroup);

  const { cloudsGroup, cloudMaterial } = createDriftingClouds(textures);
  group.add(cloudsGroup);

  const fujiMesh = createMountFuji(textures);
  fujiMesh.position.set(-54, 2.0, -340);
  group.add(fujiMesh);

  const terrainGroup = createTerrain();
  group.add(terrainGroup);

  const { townGroup, cityNightLightsMaterial } =
    createFujiyoshidaTown(textures);
  group.add(townGroup);

  const { vegGroup, petalsPoints, petalVelocities } =
    createVegetationAndPetals(sakuraUniforms, textures);
  group.add(vegGroup);
  group.add(petalsPoints);

  return {
    group,
    skyUniforms,
    sakuraUniforms,
    petalsPoints,
    petalVelocities,
    cloudsGroup,
    cloudMaterial,
    moonGroup,
    moonMaterial,
    moonHaloMaterial,
    cityNightLightsMaterial,
  };
}
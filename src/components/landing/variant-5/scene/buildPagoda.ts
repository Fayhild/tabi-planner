import * as THREE from "three";
import { SceneTextures } from "./chureitoMaterials";

export interface AnimatedBell {
  pivot: THREE.Group;
  phase: number;
  speed: number;
  amplitude: number;
}

export interface PagodaBuildResult {
  group: THREE.Group;
  bells: AnimatedBell[];
  lanternEmissiveMaterials: THREE.MeshStandardMaterial[];
  lanternLights: THREE.PointLight[];
  cornerGlowMaterials: THREE.SpriteMaterial[];
}

/**
 * Construit la géométrie d'un toit japonais Hōgyō (pyramide carrée à pans concaves
 * et angles relevés 'sori') fidèle à la Pagode Chureito.
 */
function createCurvedHogyoRoofGeometry(
  baseWidth: number,
  topWidth: number,
  height: number,
  cornerLift: number,
  segments = 20
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(1, 1, segments, segments);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i);
    const v = pos.getZ(i);

    const radial = Math.min(1, Math.max(Math.abs(u), Math.abs(v)) * 2);
    const diagFactor =
      radial > 0.001
        ? Math.pow((Math.abs(u) * Math.abs(v) * 4) / (radial * radial), 1.35)
        : 0;

    const spread = THREE.MathUtils.lerp(
      topWidth,
      baseWidth,
      Math.pow(radial, 0.94)
    );

    const x = u * 2 * (spread * 0.5);
    const z = v * 2 * (spread * 0.5);

    const slopeCurve = Math.pow(1 - radial, 1.32);
    const eaveSweep = Math.pow(radial, 2.6) * (0.28 + 0.72 * diagFactor);
    const y = slopeCurve * height + eaveSweep * cornerLift;

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Construit les 4 arêtes diagonales (Kudari-mune) épousant exactement la courbure du toit.
 */
function createRoofHipRidges(
  baseWidth: number,
  topWidth: number,
  height: number,
  cornerLift: number,
  ridgeMaterial: THREE.Material
): THREE.Group {
  const ridgesGroup = new THREE.Group();
  const signs: [number, number][] = [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];

  for (const [sx, sz] of signs) {
    const points: THREE.Vector3[] = [];
    const steps = 14;
    for (let s = 0; s <= steps; s++) {
      const radial = s / steps;
      const spread = THREE.MathUtils.lerp(
        topWidth,
        baseWidth * 1.015,
        Math.pow(radial, 0.94)
      );
      const x = sx * (spread * 0.5);
      const z = sz * (spread * 0.5);
      const slopeCurve = Math.pow(1 - radial, 1.32);
      const eaveSweep = Math.pow(radial, 2.6);
      const y = slopeCurve * height + eaveSweep * cornerLift + 0.045;
      points.push(new THREE.Vector3(x, y, z));
    }

    const curve = new THREE.CatmullRomCurve3(points);
    const tubeGeo = new THREE.TubeGeometry(curve, 16, 0.068, 6, false);
    const tubeMesh = new THREE.Mesh(tubeGeo, ridgeMaterial);
    tubeMesh.castShadow = true;
    ridgesGroup.add(tubeMesh);

    const tip = points[points.length - 1];
    const finialGeo = new THREE.ConeGeometry(0.085, 0.24, 6);
    const finial = new THREE.Mesh(finialGeo, ridgeMaterial);
    finial.position.set(tip.x + sx * 0.03, tip.y + 0.08, tip.z + sz * 0.03);
    finial.rotation.z = -sx * 0.35;
    finial.rotation.x = sz * 0.35;
    ridgesGroup.add(finial);
  }

  return ridgesGroup;
}

/**
 * Construit la flèche faîtière métallique (Sōrin) au sommet du 5e toit.
 */
function createSorinSpire(
  bronzeMat: THREE.Material,
  goldMat: THREE.Material
): THREE.Group {
  const sorin = new THREE.Group();

  const roban = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.36, 0.76),
    bronzeMat
  );
  roban.position.y = 0.18;
  roban.castShadow = true;
  sorin.add(roban);

  const robanCap = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.08, 0.86),
    bronzeMat
  );
  robanCap.position.y = 0.38;
  sorin.add(robanCap);

  const fukubachi = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    bronzeMat
  );
  fukubachi.position.y = 0.42;
  sorin.add(fukubachi);

  const ukebana = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.22, 0.14, 12),
    bronzeMat
  );
  ukebana.position.y = 0.74;
  sorin.add(ukebana);

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.085, 3.65, 12),
    bronzeMat
  );
  shaft.position.y = 2.18;
  shaft.castShadow = true;
  sorin.add(shaft);

  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const ringRadius = THREE.MathUtils.lerp(0.36, 0.21, t);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(ringRadius, 0.026, 8, 20),
      bronzeMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.02 + i * 0.24;
    sorin.add(ring);
  }

  const suienY = 3.38;
  for (let k = 0; k < 4; k++) {
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.56, 0.022),
      bronzeMat
    );
    const angle = (k * Math.PI) / 2;
    fin.position.set(Math.cos(angle) * 0.18, suienY, Math.sin(angle) * 0.18);
    fin.rotation.y = -angle;
    sorin.add(fin);
  }

  const hojuBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.11, 0.1, 12),
    bronzeMat
  );
  hojuBase.position.y = 3.74;
  sorin.add(hojuBase);

  const hoju = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.34, 14), goldMat);
  hoju.position.y = 3.95;
  sorin.add(hoju);

  return sorin;
}

/**
 * Construit une cloche en bronze (Futaku) suspendue à l'angle d'un toit.
 */
function createCornerBell(
  bronzeMat: THREE.Material,
  goldMat: THREE.Material
): THREE.Group {
  const pivot = new THREE.Group();

  const chain = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6),
    bronzeMat
  );
  chain.position.y = -0.11;
  pivot.add(chain);

  const bellBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.105, 0.22, 12),
    bronzeMat
  );
  bellBody.position.y = -0.31;
  pivot.add(bellBody);

  const bellRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.105, 0.015, 6, 12),
    goldMat
  );
  bellRim.rotation.x = Math.PI / 2;
  bellRim.position.y = -0.42;
  pivot.add(bellRim);

  const tag = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.16, 0.008),
    goldMat
  );
  tag.position.y = -0.53;
  pivot.add(tag);

  return pivot;
}

/**
 * Construit une lanterne traditionnelle (Tōrō / Tsuri-dōrō) avec noyau émissif pour le mode Nuit.
 */
function createLantern(
  frameMat: THREE.Material,
  emissiveMat: THREE.MeshStandardMaterial,
  scale = 1
): THREE.Group {
  const lantern = new THREE.Group();
  lantern.scale.setScalar(scale);

  const chain = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6),
    frameMat
  );
  chain.position.y = 0.34;
  lantern.add(chain);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 6), frameMat);
  cap.position.y = 0.22;
  lantern.add(cap);

  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.11, 0.24, 6),
    emissiveMat
  );
  core.position.y = 0.04;
  lantern.add(core);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.17, 0.07, 6),
    frameMat
  );
  base.position.y = -0.11;
  lantern.add(base);

  return lantern;
}

/**
 * Assemble la Pagode Chureito complète avec ses 20 lanternes lumineuses aux angles
 * des 5 toits (à côté des cloches futaku) pour le mode Nuit.
 */
export function buildChureitoPagoda(textures: SceneTextures): PagodaBuildResult {
  const group = new THREE.Group();
  const bells: AnimatedBell[] = [];
  const lanternEmissiveMaterials: THREE.MeshStandardMaterial[] = [];
  const lanternLights: THREE.PointLight[] = [];
  const cornerGlowMaterials: THREE.SpriteMaterial[] = [];

  const vermilionMat = new THREE.MeshStandardMaterial({
    color: "#C53D43",
    roughness: 0.48,
    metalness: 0.04,
    bumpMap: textures.woodGrainBump,
    bumpScale: 0.015,
  });

  const vermilionDarkMat = new THREE.MeshStandardMaterial({
    color: "#962B30",
    roughness: 0.56,
    metalness: 0.04,
  });

  const shikkuiMat = new THREE.MeshStandardMaterial({
    color: "#F6F3EC",
    roughness: 0.86,
    metalness: 0.0,
    bumpMap: textures.plasterBump,
    bumpScale: 0.012,
  });

  const slateRoofMat = new THREE.MeshStandardMaterial({
    color: "#2B3544",
    map: textures.roofTileMap,
    bumpMap: textures.roofTileBump,
    bumpScale: 0.045,
    roughness: 0.58,
    metalness: 0.14,
    side: THREE.DoubleSide,
  });

  const ridgeMat = new THREE.MeshStandardMaterial({
    color: "#1F2733",
    roughness: 0.45,
    metalness: 0.22,
  });

  const rafterWhiteTipMat = new THREE.MeshStandardMaterial({
    color: "#F8F6F0",
    roughness: 0.65,
  });

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: "#23262B",
    roughness: 0.36,
    metalness: 0.78,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: "#C9A959",
    roughness: 0.3,
    metalness: 0.85,
  });

  const stoneMat = new THREE.MeshStandardMaterial({
    color: "#6C727D",
    roughness: 0.9,
  });

  // Terrasse de base en pierre
  const podium = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 1.8, 6.4),
    stoneMat
  );
  podium.position.y = 0.9;
  podium.receiveShadow = true;
  podium.castShadow = true;
  group.add(podium);

  const stories = [
    { coreW: 4.35, storyH: 2.35, roofW: 7.45, roofH: 1.28, lift: 0.56 },
    { coreW: 3.88, storyH: 2.02, roofW: 6.75, roofH: 1.18, lift: 0.52 },
    { coreW: 3.44, storyH: 1.9, roofW: 6.08, roofH: 1.1, lift: 0.48 },
    { coreW: 3.04, storyH: 1.78, roofW: 5.45, roofH: 1.02, lift: 0.45 },
    { coreW: 2.66, storyH: 1.7, roofW: 4.9, roofH: 0.98, lift: 0.44 },
  ];

  let currentY = 1.8;

  stories.forEach((st, levelIdx) => {
    const storyGroup = new THREE.Group();
    storyGroup.position.y = currentY;

    // 1. Noyau en enduit blanc Shikkui
    const coreMesh = new THREE.Mesh(
      new THREE.BoxGeometry(st.coreW, st.storyH, st.coreW),
      shikkuiMat
    );
    coreMesh.position.y = st.storyH * 0.5;
    coreMesh.castShadow = true;
    coreMesh.receiveShadow = true;
    storyGroup.add(coreMesh);

    // 2. Piliers verticaux vermillon
    const halfCore = st.coreW * 0.5;
    const bayOffsets = [-halfCore, -halfCore * 0.34, halfCore * 0.34, halfCore];
    const pillarRadius = 0.105 - levelIdx * 0.008;

    for (const bx of bayOffsets) {
      for (const bz of [-halfCore, halfCore]) {
        const p1 = new THREE.Mesh(
          new THREE.CylinderGeometry(
            pillarRadius,
            pillarRadius * 1.04,
            st.storyH,
            10
          ),
          vermilionMat
        );
        p1.position.set(bx, st.storyH * 0.5, bz);
        p1.castShadow = true;
        storyGroup.add(p1);
      }
    }
    for (const bz of [-halfCore * 0.34, halfCore * 0.34]) {
      for (const bx of [-halfCore, halfCore]) {
        const p2 = new THREE.Mesh(
          new THREE.CylinderGeometry(
            pillarRadius,
            pillarRadius * 1.04,
            st.storyH,
            10
          ),
          vermilionMat
        );
        p2.position.set(bx, st.storyH * 0.5, bz);
        p2.castShadow = true;
        storyGroup.add(p2);
      }
    }

    // 3. Poutres horizontales & portes claustras
    const beamLevels = [0.16, 0.56, 0.88];
    for (const ratio of beamLevels) {
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(st.coreW + 0.14, 0.1, st.coreW + 0.14),
        vermilionMat
      );
      beam.position.y = st.storyH * ratio;
      storyGroup.add(beam);
    }

    const doorW = st.coreW * 0.28;
    const doorH = st.storyH * 0.68;
    const doorGeom = new THREE.BoxGeometry(doorW, doorH, 0.08);
    const doorZGeom = new THREE.BoxGeometry(0.08, doorH, doorW);

    for (const sign of [-1, 1]) {
      const doorFB = new THREE.Mesh(doorGeom, vermilionDarkMat);
      doorFB.position.set(0, st.storyH * 0.42, sign * (halfCore + 0.01));
      storyGroup.add(doorFB);

      const doorLR = new THREE.Mesh(doorZGeom, vermilionDarkMat);
      doorLR.position.set(sign * (halfCore + 0.01), st.storyH * 0.42, 0);
      storyGroup.add(doorLR);
    }

    // 4. Balcon périphérique & balustrade vermillon (Kōran)
    const balcW = st.coreW + 0.96;
    const balcHalf = balcW * 0.5;
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(balcW, 0.12, balcW),
      vermilionDarkMat
    );
    deck.position.y = 0.06;
    deck.castShadow = true;
    deck.receiveShadow = true;
    storyGroup.add(deck);

    const railH = 0.44;
    for (const side of [-1, 1]) {
      const topRailFB = new THREE.Mesh(
        new THREE.BoxGeometry(balcW + 0.16, 0.065, 0.065),
        vermilionMat
      );
      topRailFB.position.set(0, railH, side * balcHalf);
      storyGroup.add(topRailFB);

      const midRailFB = new THREE.Mesh(
        new THREE.BoxGeometry(balcW, 0.05, 0.05),
        vermilionMat
      );
      midRailFB.position.set(0, railH * 0.55, side * balcHalf);
      storyGroup.add(midRailFB);

      const topRailLR = new THREE.Mesh(
        new THREE.BoxGeometry(0.065, 0.065, balcW + 0.16),
        vermilionMat
      );
      topRailLR.position.set(side * balcHalf, railH, 0);
      storyGroup.add(topRailLR);

      const midRailLR = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.05, balcW),
        vermilionMat
      );
      midRailLR.position.set(side * balcHalf, railH * 0.55, 0);
      storyGroup.add(midRailLR);
    }

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.055, railH + 0.14, 8),
          vermilionMat
        );
        post.position.set(sx * balcHalf, (railH + 0.14) * 0.5, sz * balcHalf);
        storyGroup.add(post);

        const giboshi = new THREE.Mesh(
          new THREE.SphereGeometry(0.065, 10, 8),
          goldMat
        );
        giboshi.position.set(sx * balcHalf, railH + 0.17, sz * balcHalf);
        storyGroup.add(giboshi);
      }
    }

    // 5. Consoles d'encorbellement (Tokyō) & chevrons à pointes blanches
    const eaveBaseY = st.storyH;
    const bracketPositions = [
      -halfCore * 0.85,
      -halfCore * 0.34,
      halfCore * 0.34,
      halfCore * 0.85,
    ];

    for (const side of [-1, 1]) {
      for (const bp of bracketPositions) {
        const bracketFB = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.24, 0.42),
          vermilionMat
        );
        bracketFB.position.set(bp, eaveBaseY - 0.12, side * (halfCore + 0.14));
        storyGroup.add(bracketFB);

        const bracketLR = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.24, 0.24),
          vermilionMat
        );
        bracketLR.position.set(side * (halfCore + 0.14), eaveBaseY - 0.12, bp);
        storyGroup.add(bracketLR);
      }
    }

    const rafterCount = 15 - levelIdx;
    const rafterSpan = st.roofW * 0.485;
    const rafterLen = (st.roofW - st.coreW) * 0.54;

    for (let r = 0; r < rafterCount; r++) {
      const t = (r / (rafterCount - 1)) * 2 - 1;
      const offset = t * rafterSpan * 0.88;

      for (const side of [-1, 1]) {
        const rafterFB = new THREE.Mesh(
          new THREE.BoxGeometry(0.055, 0.065, rafterLen),
          vermilionMat
        );
        rafterFB.position.set(
          offset,
          eaveBaseY - 0.04,
          side * (halfCore + rafterLen * 0.46)
        );
        rafterFB.rotation.x = side * 0.08;
        storyGroup.add(rafterFB);

        const tipFB = new THREE.Mesh(
          new THREE.BoxGeometry(0.058, 0.068, 0.045),
          rafterWhiteTipMat
        );
        tipFB.position.set(
          offset,
          eaveBaseY - 0.04 - Math.sin(0.08) * (rafterLen * 0.48),
          side * (halfCore + rafterLen * 0.94)
        );
        tipFB.rotation.x = side * 0.08;
        storyGroup.add(tipFB);

        const rafterLR = new THREE.Mesh(
          new THREE.BoxGeometry(rafterLen, 0.065, 0.055),
          vermilionMat
        );
        rafterLR.position.set(
          side * (halfCore + rafterLen * 0.46),
          eaveBaseY - 0.04,
          offset
        );
        rafterLR.rotation.z = -side * 0.08;
        storyGroup.add(rafterLR);

        const tipLR = new THREE.Mesh(
          new THREE.BoxGeometry(0.045, 0.068, 0.058),
          rafterWhiteTipMat
        );
        tipLR.position.set(
          side * (halfCore + rafterLen * 0.94),
          eaveBaseY - 0.04 - Math.sin(0.08) * (rafterLen * 0.48),
          offset
        );
        tipLR.rotation.z = -side * 0.08;
        storyGroup.add(tipLR);
      }
    }

    // 6. Toiture courbe Hōgyō + arêtes de toit Kudari-mune
    const nextCoreW =
      levelIdx < stories.length - 1 ? stories[levelIdx + 1].coreW * 0.95 : 0.65;
    const roofGeo = createCurvedHogyoRoofGeometry(
      st.roofW,
      nextCoreW,
      st.roofH,
      st.lift,
      20
    );
    const roofMesh = new THREE.Mesh(roofGeo, slateRoofMat);
    roofMesh.position.y = eaveBaseY;
    roofMesh.castShadow = true;
    roofMesh.receiveShadow = true;
    storyGroup.add(roofMesh);

    const ridges = createRoofHipRidges(
      st.roofW,
      nextCoreW,
      st.roofH,
      st.lift,
      ridgeMat
    );
    ridges.position.y = eaveBaseY;
    storyGroup.add(ridges);

    // 7. Cloches en bronze (Futaku) + Lanternes lumineuses (Tsuri-dōrō) aux 4 angles de chaque toit
    const cornerDist = st.roofW * 0.49;
    const cornerY = eaveBaseY + st.lift - 0.04;

    const cornerLanternMat = new THREE.MeshStandardMaterial({
      color: "#FFF5DC",
      emissive: new THREE.Color("#FFAE42"),
      emissiveIntensity: 0,
      roughness: 0.3,
    });
    lanternEmissiveMaterials.push(cornerLanternMat);

    const cornerGlowMat = new THREE.SpriteMaterial({
      map: textures.glowSpriteMap,
      color: "#FFB84D",
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    cornerGlowMaterials.push(cornerGlowMat);

    let cornerIdx = 0;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        // Cloche Futaku à l'extrémité de l'angle
        const bellPivot = createCornerBell(bronzeMat, goldMat);
        bellPivot.position.set(sx * cornerDist, cornerY, sz * cornerDist);
        storyGroup.add(bellPivot);

        bells.push({
          pivot: bellPivot,
          phase: levelIdx * 1.37 + cornerIdx * 1.91,
          speed: 1.55 + (cornerIdx % 3) * 0.22,
          amplitude: 0.055 + levelIdx * 0.008,
        });

        // Lanterne suspendue Tsuri-dōrō juste en retrait de chaque angle de toit (allumée la nuit)
        const lanternScale = 0.72 - levelIdx * 0.04;
        const cornerLantern = createLantern(
          bronzeMat,
          cornerLanternMat,
          lanternScale
        );
        const lx = sx * (cornerDist - 0.34);
        const ly = cornerY - 0.36;
        const lz = sz * (cornerDist - 0.34);
        cornerLantern.position.set(lx, ly, lz);
        storyGroup.add(cornerLantern);

        // Halo doré doux autour de la lanterne d'angle la nuit
        const glowSprite = new THREE.Sprite(cornerGlowMat);
        glowSprite.position.set(lx, ly + 0.03, lz);
        const haloSize = 1.95 - levelIdx * 0.14;
        glowSprite.scale.set(haloSize, haloSize, 1);
        storyGroup.add(glowSprite);

        cornerIdx++;
      }
    }

    // 8. Éclairage architectural chaud des étages (1er, 3e et 5e étages) pour sublimer les toits la nuit
    if (levelIdx === 0 || levelIdx === 2 || levelIdx === 4) {
      const tierLight = new THREE.PointLight("#FFA43B", 0, 16, 1.55);
      tierLight.position.set(
        -halfCore * 0.85,
        eaveBaseY + 0.15,
        halfCore * 0.85
      );
      storyGroup.add(tierLight);
      lanternLights.push(tierLight);
    }

    group.add(storyGroup);

    if (levelIdx === stories.length - 1) {
      const sorin = createSorinSpire(bronzeMat, goldMat);
      sorin.position.y = currentY + st.storyH + st.roofH - 0.08;
      group.add(sorin);
    }

    currentY += st.storyH + st.roofH * 0.62;
  });

  // Lanternes sur pied (Tōrō) parmi les sakura autour de la base de la pagode
  const standingLanternEmissive = new THREE.MeshStandardMaterial({
    color: "#FFF5DC",
    emissive: new THREE.Color("#FFB347"),
    emissiveIntensity: 0,
    roughness: 0.35,
  });
  lanternEmissiveMaterials.push(standingLanternEmissive);

  const standingPositions: [number, number, number][] = [
    [-3.6, 2.2, 2.8],
    [-2.4, 2.4, 3.8],
  ];
  for (const [sx, sy, sz] of standingPositions) {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.14, 1.4, 8),
      stoneMat
    );
    post.position.set(sx, sy + 0.7, sz);
    group.add(post);

    const topLantern = createLantern(stoneMat, standingLanternEmissive, 1.15);
    topLantern.position.set(sx, sy + 1.55, sz);
    group.add(topLantern);
  }

  const sakuraGlowLight = new THREE.PointLight("#FFB347", 0, 18, 1.5);
  sakuraGlowLight.position.set(-3.2, 4.8, 3.6);
  group.add(sakuraGlowLight);
  lanternLights.push(sakuraGlowLight);

  return {
    group,
    bells,
    lanternEmissiveMaterials,
    lanternLights,
    cornerGlowMaterials,
  };
}
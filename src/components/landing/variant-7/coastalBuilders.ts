import * as THREE from "three";
import { create3DGlowSphere } from "./sceneTextures";
// ============================================================================
// CONSTRUCTEURS DES ÉLÉMENTS 3D DE LA SCÈNE
// ============================================================================

export interface DetailedSeagullRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftInnerWing: THREE.Group;
  leftOuterWing: THREE.Group;
  rightInnerWing: THREE.Group;
  rightOuterWing: THREE.Group;
  legsGroup: THREE.Group;
}

export interface SeagullSharedAssets {
  whiteMat: THREE.MeshToonMaterial;
  greyMat: THREE.MeshToonMaterial;
  tipMat: THREE.MeshToonMaterial;
  beakMat: THREE.MeshToonMaterial;
  torsoGeo: THREE.SphereGeometry;
  chestGeo: THREE.SphereGeometry;
  tailGeo: THREE.ConeGeometry;
  tailBandGeo: THREE.BoxGeometry;
  headGeo: THREE.SphereGeometry;
  beakGeo: THREE.ConeGeometry;
  eyeGeo: THREE.SphereGeometry;
  innerWingGeo: THREE.BoxGeometry;
  leadingEdgeGeo: THREE.BoxGeometry;
  outerWingGeo: THREE.BoxGeometry;
  wingTipGeo: THREE.BoxGeometry;
  legGeo: THREE.CylinderGeometry;
  footGeo: THREE.BoxGeometry;
}

export function createSeagullSharedAssets(
  toonMap: THREE.DataTexture,
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
  }
): SeagullSharedAssets {
  const whiteMat = new THREE.MeshToonMaterial({
    color: "#F8FAFC",
    gradientMap: toonMap,
  });
  const greyMat = new THREE.MeshToonMaterial({
    color: "#94A3B8",
    gradientMap: toonMap,
  });
  const tipMat = new THREE.MeshToonMaterial({
    color: "#1E293B",
    gradientMap: toonMap,
  });
  const beakMat = new THREE.MeshToonMaterial({
    color: "#F59E0B",
    gradientMap: toonMap,
  });
  disposables.materials.push(whiteMat, greyMat, tipMat, beakMat);

  const torsoGeo = new THREE.SphereGeometry(0.14, 12, 10);
  torsoGeo.scale(0.84, 0.78, 1.9);

  const chestGeo = new THREE.SphereGeometry(0.125, 10, 8);
  chestGeo.scale(0.88, 0.9, 1.15);

  const tailGeo = new THREE.ConeGeometry(0.105, 0.24, 5);
  tailGeo.rotateX(-Math.PI / 2);
  tailGeo.scale(1.35, 0.24, 1.0);

  const tailBandGeo = new THREE.BoxGeometry(0.18, 0.018, 0.035);

  const headGeo = new THREE.SphereGeometry(0.082, 10, 8);
  headGeo.scale(0.92, 0.96, 1.12);

  const beakGeo = new THREE.ConeGeometry(0.025, 0.115, 8);
  beakGeo.rotateX(Math.PI / 2);

  const eyeGeo = new THREE.SphereGeometry(0.012, 6, 6);

  const innerWingGeo = new THREE.BoxGeometry(0.26, 0.022, 0.17);
  const leadingEdgeGeo = new THREE.BoxGeometry(0.26, 0.024, 0.045);
  const outerWingGeo = new THREE.BoxGeometry(0.24, 0.018, 0.13);
  const wingTipGeo = new THREE.BoxGeometry(0.11, 0.016, 0.085);

  const legGeo = new THREE.CylinderGeometry(0.009, 0.008, 0.13, 6);
  const footGeo = new THREE.BoxGeometry(0.036, 0.01, 0.052);

  disposables.geometries.push(
    torsoGeo,
    chestGeo,
    tailGeo,
    tailBandGeo,
    headGeo,
    beakGeo,
    eyeGeo,
    innerWingGeo,
    leadingEdgeGeo,
    outerWingGeo,
    wingTipGeo,
    legGeo,
    footGeo
  );

  return {
    whiteMat,
    greyMat,
    tipMat,
    beakMat,
    torsoGeo,
    chestGeo,
    tailGeo,
    tailBandGeo,
    headGeo,
    beakGeo,
    eyeGeo,
    innerWingGeo,
    leadingEdgeGeo,
    outerWingGeo,
    wingTipGeo,
    legGeo,
    footGeo,
  };
}

export function buildDetailedSeagull(assets: SeagullSharedAssets): DetailedSeagullRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const torso = new THREE.Mesh(assets.torsoGeo, assets.whiteMat);
  const chest = new THREE.Mesh(assets.chestGeo, assets.whiteMat);
  chest.position.set(0, -0.008, 0.14);

  const tail = new THREE.Mesh(assets.tailGeo, assets.whiteMat);
  tail.position.set(0, 0.018, -0.29);

  const tailBand = new THREE.Mesh(assets.tailBandGeo, assets.tipMat);
  tailBand.position.set(0, 0.019, -0.37);

  bodyGroup.add(torso, chest, tail, tailBand);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.1, 0.23);

  const head = new THREE.Mesh(assets.headGeo, assets.whiteMat);
  const beak = new THREE.Mesh(assets.beakGeo, assets.beakMat);
  beak.position.set(0, -0.01, 0.115);

  const leftEye = new THREE.Mesh(assets.eyeGeo, assets.tipMat);
  leftEye.position.set(-0.068, 0.016, 0.032);
  const rightEye = new THREE.Mesh(assets.eyeGeo, assets.tipMat);
  rightEye.position.set(0.068, 0.016, 0.032);

  headGroup.add(head, beak, leftEye, rightEye);
  bodyGroup.add(headGroup);

  const leftInnerWing = new THREE.Group();
  leftInnerWing.position.set(-0.08, 0.035, 0.03);

  const lInnerMesh = new THREE.Mesh(assets.innerWingGeo, assets.greyMat);
  lInnerMesh.position.set(-0.13, 0, -0.01);
  const lLeadMesh = new THREE.Mesh(assets.leadingEdgeGeo, assets.whiteMat);
  lLeadMesh.position.set(-0.13, 0.001, 0.068);
  leftInnerWing.add(lInnerMesh, lLeadMesh);

  const leftOuterWing = new THREE.Group();
  leftOuterWing.position.set(-0.25, 0, 0.01);

  const lOuterMesh = new THREE.Mesh(assets.outerWingGeo, assets.greyMat);
  lOuterMesh.position.set(-0.12, 0, -0.015);
  lOuterMesh.rotation.y = 0.14;

  const lTipMesh = new THREE.Mesh(assets.wingTipGeo, assets.tipMat);
  lTipMesh.position.set(-0.26, 0, -0.045);
  lTipMesh.rotation.y = 0.24;

  leftOuterWing.add(lOuterMesh, lTipMesh);
  leftInnerWing.add(leftOuterWing);
  bodyGroup.add(leftInnerWing);

  const rightInnerWing = new THREE.Group();
  rightInnerWing.position.set(0.08, 0.035, 0.03);

  const rInnerMesh = new THREE.Mesh(assets.innerWingGeo, assets.greyMat);
  rInnerMesh.position.set(0.13, 0, -0.01);
  const rLeadMesh = new THREE.Mesh(assets.leadingEdgeGeo, assets.whiteMat);
  rLeadMesh.position.set(0.13, 0.001, 0.068);
  rightInnerWing.add(rInnerMesh, rLeadMesh);

  const rightOuterWing = new THREE.Group();
  rightOuterWing.position.set(0.25, 0, 0.01);

  const rOuterMesh = new THREE.Mesh(assets.outerWingGeo, assets.greyMat);
  rOuterMesh.position.set(0.12, 0, -0.015);
  rOuterMesh.rotation.y = -0.14;

  const rTipMesh = new THREE.Mesh(assets.wingTipGeo, assets.tipMat);
  rTipMesh.position.set(0.26, 0, -0.045);
  rTipMesh.rotation.y = -0.24;

  rightOuterWing.add(rOuterMesh, rTipMesh);
  rightInnerWing.add(rightOuterWing);
  bodyGroup.add(rightInnerWing);

  const legsGroup = new THREE.Group();
  legsGroup.position.set(0, -0.08, -0.02);

  [-0.045, 0.045].forEach((lx) => {
    const leg = new THREE.Mesh(assets.legGeo, assets.beakMat);
    leg.position.set(lx, -0.06, 0);
    const foot = new THREE.Mesh(assets.footGeo, assets.beakMat);
    foot.position.set(lx, -0.125, 0.016);
    legsGroup.add(leg, foot);
  });
  bodyGroup.add(legsGroup);

  return {
    root,
    bodyGroup,
    headGroup,
    leftInnerWing,
    leftOuterWing,
    rightInnerWing,
    rightOuterWing,
    legsGroup,
  };
}

/**
 * Avion de ligne lointain à haute altitude avec double traînée & feux de navigation nocturnes
 */
export interface HighAltitudePlaneAgent {
  group: THREE.Group;
  hullMat: THREE.MeshBasicMaterial;
  wingMat: THREE.MeshBasicMaterial;
  tailAccentMat: THREE.MeshBasicMaterial;
  navLightsGroup: THREE.Group;
  strobeMesh: THREE.Mesh;
  strobeMat: THREE.MeshBasicMaterial;
  phase: number;
  speed: number;
  direction: 1 | -1;
  minX: number;
  maxX: number;
  baseY: number;
  baseZ: number;
  headingSlopeZ: number;
}

export function buildDistantAirliner(
  contrailMat: THREE.ShaderMaterial,
  phase: number,
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
  }
): {
  group: THREE.Group;
  hullMat: THREE.MeshBasicMaterial;
  wingMat: THREE.MeshBasicMaterial;
  tailAccentMat: THREE.MeshBasicMaterial;
  navLightsGroup: THREE.Group;
  strobeMesh: THREE.Mesh;
  strobeMat: THREE.MeshBasicMaterial;
} {
  const planeGroup = new THREE.Group();

  const hullMat = new THREE.MeshBasicMaterial({
    color: "#F8FAFC",
    fog: false,
  });
  const wingMat = new THREE.MeshBasicMaterial({
    color: "#E2E8F0",
    fog: false,
  });
  const tailAccentMat = new THREE.MeshBasicMaterial({
    color: "#DC2626",
    fog: false,
  });
  disposables.materials.push(hullMat, wingMat, tailAccentMat);

  const bodyGeo = new THREE.CylinderGeometry(0.18, 0.16, 2.7, 10);
  bodyGeo.rotateZ(Math.PI / 2);
  const bodyMesh = new THREE.Mesh(bodyGeo, hullMat);

  const noseGeo = new THREE.ConeGeometry(0.18, 0.55, 10);
  noseGeo.rotateZ(-Math.PI / 2);
  const noseMesh = new THREE.Mesh(noseGeo, hullMat);
  noseMesh.position.x = 1.62;

  const tailConeGeo = new THREE.ConeGeometry(0.16, 0.65, 10);
  tailConeGeo.rotateZ(Math.PI / 2);
  const tailConeMesh = new THREE.Mesh(tailConeGeo, hullMat);
  tailConeMesh.position.x = -1.65;

  const mainWingGeo = new THREE.BoxGeometry(0.55, 0.04, 3.2);
  const mainWingMesh = new THREE.Mesh(mainWingGeo, wingMat);
  mainWingMesh.position.set(0.12, -0.02, 0);

  const hStabGeo = new THREE.BoxGeometry(0.32, 0.03, 1.15);
  const hStabMesh = new THREE.Mesh(hStabGeo, wingMat);
  hStabMesh.position.set(-1.55, 0.05, 0);

  const vFinGeo = new THREE.BoxGeometry(0.45, 0.55, 0.04);
  const vFinMesh = new THREE.Mesh(vFinGeo, tailAccentMat);
  vFinMesh.position.set(-1.52, 0.34, 0);
  vFinMesh.rotation.z = 0.25;

  planeGroup.add(
    bodyMesh,
    noseMesh,
    tailConeMesh,
    mainWingMesh,
    hStabMesh,
    vFinMesh
  );
  disposables.geometries.push(
    bodyGeo,
    noseGeo,
    tailConeGeo,
    mainWingGeo,
    hStabGeo,
    vFinGeo
  );

  const trailLength = 52;
  const trailGeo = new THREE.PlaneGeometry(trailLength, 0.42);
  disposables.geometries.push(trailGeo);

  [-0.58, 0.58].forEach((engineZ) => {
    const trailMesh = new THREE.Mesh(trailGeo, contrailMat);
    trailMesh.position.set(-trailLength / 2 - 0.55, -0.04, engineZ);
    planeGroup.add(trailMesh);
  });

  // Feux de navigation & hublots nocturnes de l'avion
  const navLightsGroup = new THREE.Group();
  navLightsGroup.visible = false;

  const navDotGeo = new THREE.SphereGeometry(0.14, 8, 8);
  const cabinDotGeo = new THREE.BoxGeometry(1.75, 0.07, 0.39);
  const strobeGeo = new THREE.SphereGeometry(0.24, 8, 8);

  const redNavMat = new THREE.MeshBasicMaterial({
    color: "#FF3B30",
    fog: false,
  });
  const greenNavMat = new THREE.MeshBasicMaterial({
    color: "#22C55E",
    fog: false,
  });
  const cabinGlowMat = new THREE.MeshBasicMaterial({
    color: "#FEF08A",
    fog: false,
  });
  const strobeMat = new THREE.MeshBasicMaterial({
    color: "#FFFFFF",
    transparent: true,
    opacity: 0.95,
    fog: false,
  });
  disposables.geometries.push(navDotGeo, cabinDotGeo, strobeGeo);
  disposables.materials.push(redNavMat, greenNavMat, cabinGlowMat, strobeMat);

  const portLight = new THREE.Mesh(navDotGeo, redNavMat);
  portLight.position.set(0.05, 0, -1.62);

  const starboardLight = new THREE.Mesh(navDotGeo, greenNavMat);
  starboardLight.position.set(0.05, 0, 1.62);

  const cabinStrip = new THREE.Mesh(cabinDotGeo, cabinGlowMat);
  cabinStrip.position.set(0.25, 0.04, 0);

  const strobeMesh = new THREE.Mesh(strobeGeo, strobeMat);
  strobeMesh.position.set(-1.68, 0.15, 0);

  navLightsGroup.add(portLight, starboardLight, cabinStrip, strobeMesh);
  planeGroup.add(navLightsGroup);

  void phase;
  return {
    group: planeGroup,
    hullMat,
    wingMat,
    tailAccentMat,
    navLightsGroup,
    strobeMesh,
    strobeMat,
  };
}

/**
 * Navire côtier lointain avec sillage d'écume et feux nocturnes sur l'océan
 */
export interface DistantBoatAgent {
  group: THREE.Group;
  hullPrimaryMat: THREE.MeshToonMaterial;
  cabinMat: THREE.MeshToonMaterial;
  accentMat: THREE.MeshToonMaterial;
  nightLightsGroup: THREE.Group;
  speed: number;
  direction: 1 | -1;
  minX: number;
  maxX: number;
  baseY: number;
  phase: number;
}

export function buildDistantBoat(options: {
  variant: "ferry" | "coastal";
  toonMap: THREE.DataTexture;
  wakeMat: THREE.ShaderMaterial;
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
  };
}): {
  group: THREE.Group;
  hullPrimaryMat: THREE.MeshToonMaterial;
  cabinMat: THREE.MeshToonMaterial;
  accentMat: THREE.MeshToonMaterial;
  nightLightsGroup: THREE.Group;
} {
  const { variant, toonMap, wakeMat, disposables } = options;
  const boatGroup = new THREE.Group();

  const hullPrimaryMat = new THREE.MeshToonMaterial({
    color: variant === "ferry" ? "#F8FAFC" : "#1E3A5F",
    gradientMap: toonMap,
  });
  const waterlineMat = new THREE.MeshToonMaterial({
    color: variant === "ferry" ? "#0F172A" : "#B91C1C",
    gradientMap: toonMap,
  });
  const cabinMat = new THREE.MeshToonMaterial({
    color: variant === "ferry" ? "#FEF9C3" : "#F8FAFC",
    gradientMap: toonMap,
  });
  const accentMat = new THREE.MeshToonMaterial({
    color: variant === "ferry" ? "#0284C7" : "#D97706",
    gradientMap: toonMap,
  });
  const windowMat = new THREE.MeshBasicMaterial({
    color: "#0F172A",
  });
  disposables.materials.push(
    hullPrimaryMat,
    waterlineMat,
    cabinMat,
    accentMat,
    windowMat
  );

  const hullLength = variant === "ferry" ? 5.6 : 5.2;
  const hullWidth = variant === "ferry" ? 1.45 : 1.3;

  const lowerHullGeo = new THREE.BoxGeometry(hullLength, 0.24, hullWidth);
  const lowerHull = new THREE.Mesh(lowerHullGeo, waterlineMat);
  lowerHull.position.y = 0.12;

  const upperHullGeo = new THREE.BoxGeometry(
    hullLength + 0.25,
    0.48,
    hullWidth + 0.08
  );
  const upperHull = new THREE.Mesh(upperHullGeo, hullPrimaryMat);
  upperHull.position.set(0.08, 0.46, 0);

  const bowGeo = new THREE.ConeGeometry(hullWidth * 0.54, 1.45, 4);
  bowGeo.rotateY(Math.PI / 4);
  bowGeo.rotateZ(-Math.PI / 2);
  bowGeo.scale(1, 0.52, 1.02);
  const bowMesh = new THREE.Mesh(bowGeo, hullPrimaryMat);
  bowMesh.position.set(hullLength / 2 + 0.68, 0.36, 0);

  boatGroup.add(lowerHull, upperHull, bowMesh);
  disposables.geometries.push(lowerHullGeo, upperHullGeo, bowGeo);

  const nightLightsGroup = new THREE.Group();
  nightLightsGroup.visible = false;

  const warmWindowMat = new THREE.MeshBasicMaterial({
    color: "#FDE047",
    fog: false,
  });
  const mastWhiteMat = new THREE.MeshBasicMaterial({
    color: "#FEF9C3",
    fog: false,
  });
  const portRedMat = new THREE.MeshBasicMaterial({
    color: "#EF4444",
    fog: false,
  });
  const mastDotGeo = new THREE.SphereGeometry(0.14, 8, 8);
  disposables.materials.push(warmWindowMat, mastWhiteMat, portRedMat);
  disposables.geometries.push(mastDotGeo);

  if (variant === "ferry") {
    const deckGeo = new THREE.BoxGeometry(3.5, 0.52, hullWidth * 0.86);
    const deckMesh = new THREE.Mesh(deckGeo, cabinMat);
    deckMesh.position.set(-0.25, 0.94, 0);

    const stripeGeo = new THREE.BoxGeometry(3.54, 0.12, hullWidth * 0.88);
    const stripeMesh = new THREE.Mesh(stripeGeo, accentMat);
    stripeMesh.position.set(-0.25, 0.74, 0);

    const bridgeGeo = new THREE.BoxGeometry(1.35, 0.44, hullWidth * 0.74);
    const bridgeMesh = new THREE.Mesh(bridgeGeo, cabinMat);
    bridgeMesh.position.set(0.55, 1.38, 0);

    const glassGeo = new THREE.BoxGeometry(1.38, 0.18, hullWidth * 0.76);
    const glassMesh = new THREE.Mesh(glassGeo, windowMat);
    glassMesh.position.set(0.56, 1.42, 0);

    const funnelGeo = new THREE.CylinderGeometry(0.16, 0.22, 0.55, 10);
    const funnelMesh = new THREE.Mesh(funnelGeo, accentMat);
    funnelMesh.position.set(-1.15, 1.42, 0);
    funnelMesh.rotation.z = 0.18;

    boatGroup.add(deckMesh, stripeMesh, bridgeMesh, glassMesh, funnelMesh);
    disposables.geometries.push(
      deckGeo,
      stripeGeo,
      bridgeGeo,
      glassGeo,
      funnelGeo
    );

    // Hublots & passerelle éclairés la nuit
    const deckPortholesGeo = new THREE.BoxGeometry(
      3.15,
      0.16,
      hullWidth * 0.9
    );
    const deckPortholes = new THREE.Mesh(deckPortholesGeo, warmWindowMat);
    deckPortholes.position.set(-0.25, 0.96, 0);

    const nightBridge = new THREE.Mesh(glassGeo, warmWindowMat);
    nightBridge.position.set(0.56, 1.42, 0);
    nightBridge.scale.set(1.02, 1.05, 1.03);

    const bowMastLight = new THREE.Mesh(mastDotGeo, mastWhiteMat);
    bowMastLight.position.set(1.2, 1.75, 0);

    const sternLight = new THREE.Mesh(mastDotGeo, portRedMat);
    sternLight.position.set(-2.5, 1.15, 0);

    nightLightsGroup.add(
      deckPortholes,
      nightBridge,
      bowMastLight,
      sternLight
    );
    disposables.geometries.push(deckPortholesGeo);
  } else {
    const wheelhouseGeo = new THREE.BoxGeometry(1.55, 0.78, hullWidth * 0.78);
    const wheelhouse = new THREE.Mesh(wheelhouseGeo, cabinMat);
    wheelhouse.position.set(-1.35, 1.06, 0);

    const bridgeGlassGeo = new THREE.BoxGeometry(1.58, 0.2, hullWidth * 0.8);
    const bridgeGlass = new THREE.Mesh(bridgeGlassGeo, windowMat);
    bridgeGlass.position.set(-1.34, 1.24, 0);

    const cargoHoldGeo = new THREE.BoxGeometry(2.1, 0.34, hullWidth * 0.72);
    const cargoHold = new THREE.Mesh(cargoHoldGeo, accentMat);
    cargoHold.position.set(0.65, 0.84, 0);

    const mastGeo = new THREE.CylinderGeometry(0.04, 0.06, 1.55, 8);
    const mastMesh = new THREE.Mesh(mastGeo, cabinMat);
    mastMesh.position.set(1.65, 1.42, 0);

    boatGroup.add(wheelhouse, bridgeGlass, cargoHold, mastMesh);
    disposables.geometries.push(
      wheelhouseGeo,
      bridgeGlassGeo,
      cargoHoldGeo,
      mastGeo
    );

    const nightWheelhouse = new THREE.Mesh(bridgeGlassGeo, warmWindowMat);
    nightWheelhouse.position.set(-1.34, 1.24, 0);
    nightWheelhouse.scale.set(1.03, 1.1, 1.04);

    const topMastBeacon = new THREE.Mesh(mastDotGeo, mastWhiteMat);
    topMastBeacon.position.set(1.65, 2.22, 0);

    const sternBeacon = new THREE.Mesh(mastDotGeo, portRedMat);
    sternBeacon.position.set(-2.45, 1.1, 0);

    nightLightsGroup.add(nightWheelhouse, topMastBeacon, sternBeacon);
  }

  boatGroup.add(nightLightsGroup);

  const wakeLength = variant === "ferry" ? 18 : 15;
  const wakeGeo = new THREE.PlaneGeometry(wakeLength, 2.4);
  wakeGeo.rotateX(-Math.PI / 2);
  const wakeMesh = new THREE.Mesh(wakeGeo, wakeMat);
  wakeMesh.position.set(-hullLength / 2 - wakeLength / 2 + 0.3, 0.04, 0);
  boatGroup.add(wakeMesh);
  disposables.geometries.push(wakeGeo);

  return {
    group: boatGroup,
    hullPrimaryMat,
    cabinMat,
    accentMat,
    nightLightsGroup,
  };
}

/**
 * Lampadaires japonais en bord de route (présents jour et nuit, éclairés la nuit)
 */
export interface StreetlightRig {
  group: THREE.Group;
  bulbMat: THREE.MeshStandardMaterial;
  haloMesh: THREE.Mesh;
  haloMat: THREE.ShaderMaterial;
  coneMesh: THREE.Mesh;
  coneMat: THREE.ShaderMaterial;
  groundPoolMesh: THREE.Mesh;
  pointLight?: THREE.PointLight;
}

export function buildCoastalStreetlights(
  glowTex: THREE.CanvasTexture,
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
  }
): StreetlightRig[] {
  const rigs: StreetlightRig[] = [];

  const poleMat = new THREE.MeshStandardMaterial({
    color: "#334155",
    metalness: 0.6,
    roughness: 0.38,
  });
  const hoodMat = new THREE.MeshStandardMaterial({
    color: "#1E293B",
    metalness: 0.55,
    roughness: 0.42,
  });
  const poolMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    color: "#FDE68A",
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Paramètres géométriques reliés bout à bout
  const armAngle = THREE.MathUtils.degToRad(12); // Inclinaison vers le haut (+12°)
  const elbowAngle = Math.PI / 4; // Coude à 45° en haut du mât
  const elbowLen = 0.28;
  const armLen = 1.05;

  // Coordonnées calculées des jonctions (mât -> coude -> bras -> luminaire)
  const shaftTopY = 5.02;
  const elbowEndX = elbowLen * Math.sin(elbowAngle);
  const elbowEndY = shaftTopY + elbowLen * Math.cos(elbowAngle);

  const armStartX = elbowEndX - 0.03;
  const armStartY = elbowEndY - 0.01;
  const armTipX = armStartX + armLen * Math.cos(armAngle);
  const armTipY = armStartY + armLen * Math.sin(armAngle);

  // Centre de l'ampoule au bout du bras
  const hoodOffset = 0.24;
  const lightX = armTipX + hoodOffset * Math.cos(armAngle);
  const lightY = armTipY + hoodOffset * Math.sin(armAngle) - 0.055;

  // Faisceau volumétrique doux (bords latéraux fondus + dissipation verticale)
  const coneMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color("#FEF3C7") },
      uOpacity: { value: 0.0 },
      uHeight: { value: lightY },
    },
    vertexShader: `
      uniform float uHeight;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying float vHeightRatio;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        vHeightRatio = clamp((position.y + uHeight * 0.5) / uHeight, 0.0, 1.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying float vHeightRatio;
      void main() {
        float edgeFade = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 3.0);
        float verticalFade = pow(vHeightRatio, 2.2) * smoothstep(1.0, 0.94, vHeightRatio);
        gl_FragColor = vec4(uColor, edgeFade * verticalFade * uOpacity);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  disposables.materials.push(poleMat, hoodMat, coneMat, poolMat);

  // Géométries du lampadaire (section carrée style japonais)
  const footGeo = new THREE.BoxGeometry(0.28, 0.12, 0.28);
  const baseGeo = new THREE.BoxGeometry(0.18, 1.35, 0.18);
  const shaftGeo = new THREE.BoxGeometry(0.12, 3.7, 0.12);
  const elbowGeo = new THREE.BoxGeometry(0.12, elbowLen, 0.12);
  const armGeo = new THREE.BoxGeometry(armLen, 0.1, 0.1);
  const hoodGeo = new THREE.BoxGeometry(0.54, 0.1, 0.26);
  const bulbGeo = new THREE.BoxGeometry(0.42, 0.055, 0.2);
  const coneGeo = new THREE.ConeGeometry(1.95, lightY, 24, 1, true);
  const poolGeo = new THREE.PlaneGeometry(5.6, 5.6);
  poolGeo.rotateX(-Math.PI / 2);

  disposables.geometries.push(
    footGeo,
    baseGeo,
    shaftGeo,
    elbowGeo,
    armGeo,
    hoodGeo,
    bulbGeo,
    coneGeo,
    poolGeo
  );

  const placements: {
    x: number;
    z: number;
    rotY: number;
    withRealLight: boolean;
  }[] = [
    // Lampadaires le long de la route côtière (bras orienté vers la chaussée)
    { x: 7.4, z: -2.45, rotY: Math.PI / 2, withRealLight: true },
    { x: 21.6, z: -2.45, rotY: Math.PI / 2, withRealLight: false },
  ];

  placements.forEach((p) => {
    const group = new THREE.Group();
    group.position.set(p.x, 0, p.z);
    group.rotation.y = p.rotY;

    // 1. Socle et fût vertical
    const foot = new THREE.Mesh(footGeo, poleMat);
    foot.position.y = 0.06;
    foot.castShadow = true;

    const base = new THREE.Mesh(baseGeo, poleMat);
    base.position.y = 0.75;
    base.castShadow = true;

    const shaft = new THREE.Mesh(shaftGeo, poleMat);
    shaft.position.y = 3.2;
    shaft.castShadow = true;

    // 2. Coude à 45° au sommet du mât
    const elbow = new THREE.Mesh(elbowGeo, poleMat);
    elbow.position.set(elbowEndX / 2, (shaftTopY + elbowEndY) / 2, 0);
    elbow.rotation.z = -elbowAngle;
    elbow.castShadow = true;

    // 3. Bras incliné vers le haut (+12° vers +X)
    const arm = new THREE.Mesh(armGeo, poleMat);
    arm.position.set(
      (armStartX + armTipX) / 2,
      (armStartY + armTipY) / 2,
      0
    );
    arm.rotation.z = armAngle;
    arm.castShadow = true;

    // 4. Bloc optique (capot + diffuseur) fixé au bout du bras
    const headGroup = new THREE.Group();
    headGroup.position.set(armTipX, armTipY, 0);
    headGroup.rotation.z = armAngle;

    const hood = new THREE.Mesh(hoodGeo, hoodMat);
    hood.position.set(hoodOffset, 0.01, 0);
    hood.castShadow = true;

    const bulbMat = new THREE.MeshStandardMaterial({
      color: "#E2E8F0",
      emissive: new THREE.Color("#FEF3C7"),
      emissiveIntensity: 0,
      roughness: 0.2,
    });
    disposables.materials.push(bulbMat);

    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(hoodOffset, -0.055, 0);

    headGroup.add(hood, bulb);

    // 5. Halo elliptique serré, faisceau doux et flaque lumineuse
    const { mesh: haloMesh, material: haloMat } = create3DGlowSphere(
      0.64,
      "#FEF3C7",
      disposables
    );
    haloMesh.position.set(lightX, lightY, 0);
    haloMesh.rotation.z = armAngle;
    haloMesh.scale.set(0.68, 0.32, 0.46);
    haloMesh.visible = false;

    const coneMesh = new THREE.Mesh(coneGeo, coneMat);
    coneMesh.position.set(lightX, lightY / 2, 0);
    coneMesh.visible = false;

    const groundPoolMesh = new THREE.Mesh(poolGeo, poolMat);
    groundPoolMesh.position.set(lightX, 0.025, 0);
    groundPoolMesh.visible = false;

    group.add(
      foot,
      base,
      shaft,
      elbow,
      arm,
      headGroup,
      haloMesh,
      coneMesh,
      groundPoolMesh
    );

    let pointLight: THREE.PointLight | undefined;
    if (p.withRealLight) {
      pointLight = new THREE.PointLight("#FDE68A", 0, 14, 1.6);
      pointLight.position.set(lightX, lightY - 0.18, 0);
      group.add(pointLight);
    }

    rigs.push({
      group,
      bulbMat,
      haloMesh,
      haloMat,
      coneMesh,
      coneMat,
      groundPoolMesh,
      pointLight,
    });
  });

  return rigs;
}


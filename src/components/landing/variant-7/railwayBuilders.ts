import * as THREE from "three";
import { GATE_OPEN_ANGLE, TRACK_Z, TRAIN_START_X } from "./sceneMath";
import {
  create3DGlowSphere,
  createTrainFrontEmissiveMap,
  createTrainFrontTexture,
  createTrainSideEmissiveMap,
  createTrainSideTexture,
} from "./sceneTextures";
export interface CrossingSignalRig {
  group: THREE.Group;
  leftLampMat: THREE.MeshStandardMaterial;
  rightLampMat: THREE.MeshStandardMaterial;
  leftGlow: THREE.Mesh;
  rightGlow: THREE.Mesh;
  gatePivot: THREE.Group;
}

export function buildSignalPostAndGate(options: {
  x: number;
  z: number;
  gatePivotOffsetX: number;
  gateDirection: 1 | -1;
  gateLength: number;
  withCrossbuck: boolean;
  toonMap: THREE.DataTexture;
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
  };
}): CrossingSignalRig {
  const {
    x,
    z,
    gatePivotOffsetX,
    gateDirection,
    gateLength,
    withCrossbuck,
    toonMap,
    disposables,
  } = options;

  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const yellowMat = new THREE.MeshToonMaterial({
    color: "#FACC15",
    gradientMap: toonMap,
  });
  const blackMat = new THREE.MeshStandardMaterial({
    color: "#1E293B",
    roughness: 0.55,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: "#64748B",
    metalness: 0.45,
    roughness: 0.4,
  });
  disposables.materials.push(yellowMat, blackMat, metalMat);

  const baseGeo = new THREE.BoxGeometry(0.42, 0.34, 0.42);
  const baseMesh = new THREE.Mesh(baseGeo, metalMat);
  baseMesh.position.y = 0.17;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);
  disposables.geometries.push(baseGeo);

  const poleHeight = withCrossbuck ? 4.35 : 3.65;
  const stripeCount = 12;
  const segH = poleHeight / stripeCount;
  const poleSegGeo = new THREE.CylinderGeometry(0.085, 0.095, segH, 14);
  disposables.geometries.push(poleSegGeo);

  for (let i = 0; i < stripeCount; i++) {
    const seg = new THREE.Mesh(poleSegGeo, i % 2 === 0 ? yellowMat : blackMat);
    seg.position.y = 0.34 + (i + 0.5) * segH;
    seg.castShadow = true;
    group.add(seg);
  }

  if (withCrossbuck) {
    const crossGroup = new THREE.Group();
    crossGroup.position.set(0, 3.92, 0.12);
    crossGroup.rotation.y = 0.38;

    const armGeo = new THREE.BoxGeometry(1.18, 0.15, 0.04);
    const stripePatchGeo = new THREE.BoxGeometry(0.24, 0.155, 0.046);
    disposables.geometries.push(armGeo, stripePatchGeo);

    [-Math.PI / 4, Math.PI / 4].forEach((angle) => {
      const arm = new THREE.Mesh(armGeo, yellowMat);
      arm.rotation.z = angle;
      arm.castShadow = true;

      [-0.36, 0, 0.36].forEach((offset) => {
        const patch = new THREE.Mesh(stripePatchGeo, blackMat);
        patch.position.x = offset;
        arm.add(patch);
      });

      crossGroup.add(arm);
    });

    group.add(crossGroup);

    const speakerHornGeo = new THREE.ConeGeometry(0.16, 0.32, 14);
    const speakerMesh = new THREE.Mesh(speakerHornGeo, metalMat);
    speakerMesh.position.set(0.06, poleHeight + 0.38, 0.08);
    speakerMesh.rotation.z = -Math.PI / 2.3;
    speakerMesh.rotation.y = 0.35;
    group.add(speakerMesh);
    disposables.geometries.push(speakerHornGeo);
  }

  const lampY = withCrossbuck ? 3.12 : 2.88;
  const lampRig = new THREE.Group();
  lampRig.position.set(0, lampY, 0.11);
  lampRig.rotation.y = 0.35;

  const barGeo = new THREE.BoxGeometry(0.76, 0.07, 0.07);
  const barMesh = new THREE.Mesh(barGeo, blackMat);
  lampRig.add(barMesh);

  const housingGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.14, 18);
  housingGeo.rotateX(Math.PI / 2);
  const visorGeo = new THREE.CylinderGeometry(
    0.165,
    0.165,
    0.22,
    18,
    1,
    true,
    -Math.PI * 0.15,
    Math.PI * 1.3
  );
  visorGeo.rotateX(Math.PI / 2);
  const lensGeo = new THREE.CircleGeometry(0.125, 18);
  const glowGeo = new THREE.CircleGeometry(0.32, 20);
  disposables.geometries.push(barGeo, housingGeo, visorGeo, lensGeo, glowGeo);

  const leftLampMat = new THREE.MeshStandardMaterial({
    color: "#450A0A",
    emissive: new THREE.Color("#EF4444"),
    emissiveIntensity: 0,
    roughness: 0.25,
  });
  const rightLampMat = new THREE.MeshStandardMaterial({
    color: "#450A0A",
    emissive: new THREE.Color("#EF4444"),
    emissiveIntensity: 0,
    roughness: 0.25,
  });
  const glowMat = new THREE.MeshBasicMaterial({
    color: "#FF3B30",
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  disposables.materials.push(leftLampMat, rightLampMat, glowMat);

  const createLamp = (offsetX: number, mat: THREE.MeshStandardMaterial) => {
    const unit = new THREE.Group();
    unit.position.x = offsetX;

    const housing = new THREE.Mesh(housingGeo, blackMat);
    const visor = new THREE.Mesh(visorGeo, blackMat);
    visor.position.z = 0.09;

    const lens = new THREE.Mesh(lensGeo, mat);
    lens.position.z = 0.075;

    const glow = new THREE.Mesh(glowGeo, glowMat);
    glow.position.z = 0.095;
    glow.visible = false;

    unit.add(housing, visor, lens, glow);
    lampRig.add(unit);
    return glow;
  };

  const leftGlow = createLamp(-0.27, leftLampMat);
  const rightGlow = createLamp(0.27, rightLampMat);
  group.add(lampRig);

  const gateUnit = new THREE.Group();
  gateUnit.position.set(gatePivotOffsetX, 0, 0);

  const boxGeo = new THREE.BoxGeometry(0.46, 1.05, 0.44);
  const boxMesh = new THREE.Mesh(boxGeo, yellowMat);
  boxMesh.position.y = 0.525;
  boxMesh.castShadow = true;
  boxMesh.receiveShadow = true;

  const boxStripeGeo = new THREE.BoxGeometry(0.47, 0.16, 0.45);
  [0.24, 0.56, 0.88].forEach((sy) => {
    const s = new THREE.Mesh(boxStripeGeo, blackMat);
    s.position.y = sy;
    boxMesh.add(s);
  });
  gateUnit.add(boxMesh);
  disposables.geometries.push(boxGeo, boxStripeGeo);

  const gatePivot = new THREE.Group();
  gatePivot.position.set(0, 0.94, 0.24);
  gatePivot.rotation.z = gateDirection * GATE_OPEN_ANGLE;

  const cwArmGeo = new THREE.BoxGeometry(0.75, 0.08, 0.08);
  const cwArm = new THREE.Mesh(cwArmGeo, metalMat);
  cwArm.position.x = -gateDirection * 0.36;

  const cwBlockGeo = new THREE.BoxGeometry(0.26, 0.24, 0.2);
  const cwBlock = new THREE.Mesh(cwBlockGeo, blackMat);
  cwBlock.position.x = -gateDirection * 0.68;
  gatePivot.add(cwArm, cwBlock);
  disposables.geometries.push(cwArmGeo, cwBlockGeo);

  const barSegCount = 14;
  const barSegLen = gateLength / barSegCount;
  const barSegGeo = new THREE.CylinderGeometry(0.036, 0.044, barSegLen, 10);
  barSegGeo.rotateZ(Math.PI / 2);
  disposables.geometries.push(barSegGeo);

  for (let i = 0; i < barSegCount; i++) {
    const seg = new THREE.Mesh(barSegGeo, i % 2 === 0 ? yellowMat : blackMat);
    seg.position.x = gateDirection * (i + 0.5) * barSegLen;
    seg.castShadow = true;
    gatePivot.add(seg);
  }

  gateUnit.add(gatePivot);
  group.add(gateUnit);

  return {
    group,
    leftLampMat,
    rightLampMat,
    leftGlow,
    rightGlow,
    gatePivot,
  };
}

export interface TrainRig {
  group: THREE.Group;
  car1: THREE.Group;
  car2: THREE.Group;
  wheels: THREE.Mesh[];
  sideMat: THREE.MeshToonMaterial;
  frontMat: THREE.MeshToonMaterial;
  sideDayTex: THREE.CanvasTexture;
  sideNightTex: THREE.CanvasTexture;
  frontDayTex: THREE.CanvasTexture;
  frontNightTex: THREE.CanvasTexture;
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  nightBeamGroup: THREE.Group;
  headHaloMats: THREE.ShaderMaterial[];
  tailHaloMats: THREE.ShaderMaterial[];
  headlightPoint: THREE.PointLight;
}

export function buildEnodenTrain(
  toonMap: THREE.DataTexture,
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  }
): TrainRig {
  const group = new THREE.Group();
  group.position.set(TRAIN_START_X, 0.14, TRACK_Z);

  const frontDayTex = createTrainFrontTexture(false);
  const frontNightTex = createTrainFrontTexture(true);
  const sideDayTex = createTrainSideTexture(false);
  const sideNightTex = createTrainSideTexture(true);
  const sideEmissiveMap = createTrainSideEmissiveMap();
  const frontEmissiveMap = createTrainFrontEmissiveMap();
  disposables.textures.push(
    frontDayTex,
    frontNightTex,
    sideDayTex,
    sideNightTex,
    sideEmissiveMap,
    frontEmissiveMap
  );

  const sideMat = new THREE.MeshToonMaterial({
    map: sideDayTex,
    emissive: new THREE.Color("#FDE047"),
    emissiveMap: sideEmissiveMap,
    emissiveIntensity: 0,
    gradientMap: toonMap,
  });
  const frontMat = new THREE.MeshToonMaterial({
    map: frontDayTex,
    emissive: new THREE.Color("#FDE047"),
    emissiveMap: frontEmissiveMap,
    emissiveIntensity: 0,
    gradientMap: toonMap,
  });
  const greenBodyMat = new THREE.MeshToonMaterial({
    color: "#15803D",
    gradientMap: toonMap,
  });
  const roofMat = new THREE.MeshToonMaterial({
    color: "#CBD5E1",
    gradientMap: toonMap,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: "#334155",
    metalness: 0.55,
    roughness: 0.4,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: "#FEF9C3",
    emissive: new THREE.Color("#FEF08A"),
    emissiveIntensity: 2.4,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: "#7F1D1D",
    emissive: new THREE.Color("#EF4444"),
    emissiveIntensity: 0.4,
  });
  disposables.materials.push(
    sideMat,
    frontMat,
    greenBodyMat,
    roofMat,
    darkMetalMat,
    headlightMat,
    taillightMat
  );

  const wheels: THREE.Mesh[] = [];
  const carLength = 12.2;
  const carWidth = 2.42;
  const carHeight = 2.82;

  const bodyGeo = new THREE.BoxGeometry(carLength, carHeight, carWidth);
  const roofGeo = new THREE.BoxGeometry(carLength + 0.12, 0.24, carWidth + 0.08);
  const acUnitGeo = new THREE.BoxGeometry(2.1, 0.28, 1.35);
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.12, 16);
  wheelGeo.rotateX(Math.PI / 2);
  const bogieFrameGeo = new THREE.BoxGeometry(1.9, 0.26, 1.65);
  const headlightGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.1, 16);
  headlightGeo.rotateZ(Math.PI / 2);
  disposables.geometries.push(
    bodyGeo,
    roofGeo,
    acUnitGeo,
    wheelGeo,
    bogieFrameGeo,
    headlightGeo
  );

  const createCar = (offsetX: number, isLeadCar: boolean): THREE.Group => {
    const car = new THREE.Group();
    car.position.x = offsetX;

    const materials = [
      isLeadCar ? frontMat : greenBodyMat,
      !isLeadCar ? frontMat : greenBodyMat,
      roofMat,
      darkMetalMat,
      sideMat,
      sideMat,
    ];

    // castShadow = true pour projeter l'ombre du train sur la voie,
    // receiveShadow = false pour éviter les bandes rectilignes des poteaux/caténaires sur le toon-shading
    const body = new THREE.Mesh(bodyGeo, materials);
    body.position.y = 0.54 + carHeight / 2;
    body.castShadow = true;
    body.receiveShadow = false;
    car.add(body);

    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = 0.54 + carHeight + 0.12;
    roof.castShadow = true;
    roof.receiveShadow = false;
    car.add(roof);

    [-3.1, 3.1].forEach((acX) => {
      const ac = new THREE.Mesh(acUnitGeo, roofMat);
      ac.position.set(acX, 0.54 + carHeight + 0.34, 0);
      ac.castShadow = true;
      ac.receiveShadow = false;
      car.add(ac);
    });

    // Double phares avant sur la motrice de tête, feux rouges arrière sur la voiture de queue
    [-0.78, 0.78].forEach((lz) => {
      const lamp = new THREE.Mesh(
        headlightGeo,
        isLeadCar ? headlightMat : taillightMat
      );
      lamp.position.set(
        isLeadCar ? carLength / 2 + 0.03 : -carLength / 2 - 0.03,
        1.25,
        lz
      );
      car.add(lamp);
    });

    [-3.9, 3.9].forEach((bogieX) => {
      const bogie = new THREE.Mesh(bogieFrameGeo, darkMetalMat);
      bogie.position.set(bogieX, 0.38, 0);
      car.add(bogie);

      [-0.65, 0.65].forEach((axleOffset) => {
        [-0.55, 0.55].forEach((railZ) => {
          const w = new THREE.Mesh(wheelGeo, darkMetalMat);
          w.position.set(bogieX + axleOffset, 0.32, railZ);
          car.add(w);
          wheels.push(w);
        });
      });
    });

    return car;
  };

  const car1 = createCar(6.45, true);
  const car2 = createCar(-6.45, false);

  // Faisceaux & sphères 3D des feux du train la nuit (projetés vers +X)
  const nightBeamGroup = new THREE.Group();
  nightBeamGroup.visible = false;

  const beamMat = new THREE.MeshBasicMaterial({
    color: "#FEF9C3",
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beamGeo = new THREE.ConeGeometry(1.45, 9.5, 16, 1, true);
  beamGeo.rotateZ(Math.PI / 2);

  disposables.materials.push(beamMat);
  disposables.geometries.push(beamGeo);

  const frontNoseX = 6.45 + carLength / 2 + 0.05;
  const rearTailX = -6.45 - carLength / 2 - 0.05;
  const headHaloMats: THREE.ShaderMaterial[] = [];
  const tailHaloMats: THREE.ShaderMaterial[] = [];

  [-0.78, 0.78].forEach((lz) => {
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(frontNoseX + 4.7, 0.95, lz);
    beam.rotation.z = -0.06;

    const { mesh: headHalo, material: headHaloMat } = create3DGlowSphere(
      0.42,
      "#FEF08A",
      disposables
    );
    headHalo.position.set(frontNoseX, 1.25, lz);
    headHaloMats.push(headHaloMat);

    const { mesh: tailHalo, material: tailHaloMat } = create3DGlowSphere(
      0.42,
      "#FF3B30",
      disposables
    );
    tailHalo.position.set(rearTailX, 1.25, lz);
    tailHaloMats.push(tailHaloMat);

    nightBeamGroup.add(beam, headHalo, tailHalo);
  });

  const headlightPoint = new THREE.PointLight("#FEF08A", 0, 18, 1.4);
  headlightPoint.position.set(frontNoseX + 1.5, 1.4, 0);
  nightBeamGroup.add(headlightPoint);

  const bellowsGeo = new THREE.BoxGeometry(0.9, 2.55, 1.95);
  const bellows = new THREE.Mesh(bellowsGeo, darkMetalMat);
  bellows.position.set(0, 1.85, 0);
  disposables.geometries.push(bellowsGeo);

  const pantoGroup = new THREE.Group();
  pantoGroup.position.set(2.2, 0.54 + carHeight + 0.24, 0);

  const pantoBarGeo = new THREE.BoxGeometry(0.06, 0.92, 0.06);
  const pantoShoeGeo = new THREE.BoxGeometry(0.18, 0.05, 1.45);
  disposables.geometries.push(pantoBarGeo, pantoShoeGeo);

  const lowerArm = new THREE.Mesh(pantoBarGeo, darkMetalMat);
  lowerArm.position.set(-0.22, 0.42, 0);
  lowerArm.rotation.z = -0.46;

  const upperArm = new THREE.Mesh(pantoBarGeo, darkMetalMat);
  upperArm.position.set(-0.18, 1.18, 0);
  upperArm.rotation.z = 0.48;

  const shoe = new THREE.Mesh(pantoShoeGeo, darkMetalMat);
  shoe.position.set(0.05, 1.54, 0);

  pantoGroup.add(lowerArm, upperArm, shoe);
  car1.add(pantoGroup);

  group.add(car1, car2, bellows, nightBeamGroup);

  return {
    group,
    car1,
    car2,
    wheels,
    sideMat,
    frontMat,
    sideDayTex,
    sideNightTex,
    frontDayTex,
    frontNightTex,
    headlightMat,
    taillightMat,
    nightBeamGroup,
    headHaloMats,
    tailHaloMats,
    headlightPoint,
  };
}

export interface CoastalCar {
  group: THREE.Group;
  glassMat: THREE.MeshStandardMaterial;
  nightLightsGroup: THREE.Group;
  speed: number;
  direction: 1 | -1;
}

export function buildCoastalCars(
  toonMap: THREE.DataTexture,
  glowTex: THREE.CanvasTexture,
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
  }
): CoastalCar[] {
  const cars: CoastalCar[] = [];

  const specs: {
    color: string;
    x: number;
    z: number;
    direction: 1 | -1;
    speed: number;
  }[] = [
    { color: "#DC2626", x: -16, z: -4.15, direction: 1, speed: 5.4 },
    { color: "#F8FAFC", x: 24, z: -6.25, direction: -1, speed: 5.8 },
    { color: "#38BDF8", x: -58, z: -4.15, direction: 1, speed: 5.1 },
  ];

  const lowerGeo = new THREE.BoxGeometry(3.35, 0.72, 1.56);
  const cabinGeo = new THREE.BoxGeometry(2.15, 0.66, 1.42);
  const glassGeo = new THREE.BoxGeometry(2.2, 0.44, 1.46);
  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.18, 14);
  wheelGeo.rotateX(Math.PI / 2);

  const tireMat = new THREE.MeshStandardMaterial({
    color: "#1E293B",
    roughness: 0.85,
  });
  const headlightLensMat = new THREE.MeshBasicMaterial({
    color: "#FEF9C3",
  });
  const taillightLensMat = new THREE.MeshBasicMaterial({
    color: "#EF4444",
  });
  const carBeamMat = new THREE.MeshBasicMaterial({
    color: "#FEF9C3",
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const headHaloMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    color: "#FEF08A",
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const tailHaloMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    color: "#FF3B30",
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const lampLensGeo = new THREE.SphereGeometry(0.09, 8, 8);
  const beamConeGeo = new THREE.ConeGeometry(0.82, 4.6, 14, 1, true);
  beamConeGeo.rotateZ(Math.PI / 2);
  const haloPlaneGeo = new THREE.PlaneGeometry(0.75, 0.75);
  haloPlaneGeo.rotateY(Math.PI / 2);

  disposables.geometries.push(
    lowerGeo,
    cabinGeo,
    glassGeo,
    wheelGeo,
    lampLensGeo,
    beamConeGeo,
    haloPlaneGeo
  );
  disposables.materials.push(
    tireMat,
    headlightLensMat,
    taillightLensMat,
    carBeamMat,
    headHaloMat,
    tailHaloMat
  );

  specs.forEach((spec) => {
    const carGroup = new THREE.Group();
    carGroup.position.set(spec.x, 0, spec.z);

    const paintMat = new THREE.MeshToonMaterial({
      color: spec.color,
      gradientMap: toonMap,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: "#0F172A",
      emissive: new THREE.Color("#FDE047"),
      emissiveIntensity: 0,
      roughness: 0.2,
      metalness: 0.4,
    });
    disposables.materials.push(paintMat, glassMat);

    const lower = new THREE.Mesh(lowerGeo, paintMat);
    lower.position.y = 0.56;
    lower.castShadow = true;

    const cabin = new THREE.Mesh(cabinGeo, paintMat);
    cabin.position.set(-0.15 * spec.direction, 1.2, 0);
    cabin.castShadow = true;

    const glass = new THREE.Mesh(glassGeo, glassMat);
    glass.position.set(-0.15 * spec.direction, 1.18, 0);

    carGroup.add(lower, cabin, glass);

    [
      [-1.02, -0.76],
      [-1.02, 0.76],
      [1.02, -0.76],
      [1.02, 0.76],
    ].forEach(([wx, wz]) => {
      const wheel = new THREE.Mesh(wheelGeo, tireMat);
      wheel.position.set(wx, 0.28, wz);
      carGroup.add(wheel);
    });

    // Feux de croisement avant et feux arrière rouges la nuit
    const nightLightsGroup = new THREE.Group();
    nightLightsGroup.visible = false;

    const frontX = spec.direction * 1.68;
    const rearX = -spec.direction * 1.68;

    [-0.52, 0.52].forEach((lz) => {
      const hLens = new THREE.Mesh(lampLensGeo, headlightLensMat);
      hLens.position.set(frontX, 0.56, lz);

      const hHalo = new THREE.Mesh(haloPlaneGeo, headHaloMat);
      hHalo.position.set(frontX + spec.direction * 0.05, 0.56, lz);

      const beam = new THREE.Mesh(beamConeGeo, carBeamMat);
      beam.position.set(frontX + spec.direction * 2.3, 0.42, lz);
      beam.rotation.z = spec.direction === 1 ? -0.06 : Math.PI + 0.06;

      const tLens = new THREE.Mesh(lampLensGeo, taillightLensMat);
      tLens.position.set(rearX, 0.58, lz);

      const tHalo = new THREE.Mesh(haloPlaneGeo, tailHaloMat);
      tHalo.position.set(rearX - spec.direction * 0.05, 0.58, lz);

      nightLightsGroup.add(hLens, hHalo, beam, tLens, tHalo);
    });

    carGroup.add(nightLightsGroup);

    cars.push({
      group: carGroup,
      glassMat,
      nightLightsGroup,
      speed: spec.speed,
      direction: spec.direction,
    });
  });

  return cars;
}


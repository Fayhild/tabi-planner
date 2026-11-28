import * as THREE from "three";

// ============================================================================
// CONSTANTES DE SCÈNE & MACHINE À ÉTATS (Cycle complet : 24 secondes)
// ============================================================================

export const CYCLE_DURATION = 24.0;
export const PHASE_1_END = 6.5; // 0.0 -> 6.5s : Passage ouvert & quiétude côtière
export const PRE_ALERT_END = 7.5; // 6.5 -> 7.5s : Feux rouges actifs avant descente des barrières
export const PHASE_2_END = 10.2; // 7.5 -> 10.2s : Descente amortie des barrières jusqu'à 0°
export const TRAIN_START = 10.2; // 10.2 -> 18.2s : Traversée de la rame Enoden 502
export const TRAIN_END = 18.2;
export const LIGHTS_OFF_TIME = 18.6; // Extinction des feux juste après le passage de la queue du train
export const GATES_OPEN_END = 21.4; // 18.6 -> 21.4s : Relevage fluide des barrières à 85°

export const SUNSET_DURATION = 15.0; // Durée de descente du soleil sur la mer en mode nuit
export const GATE_OPEN_ANGLE = THREE.MathUtils.degToRad(85);
export const TRAIN_START_X = -48;
export const TRAIN_END_X = 48;
export const CROSSING_CENTER_X = -3.8;
export const TRACK_Z = 0;

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Descente mécanique réaliste avec léger amorti en fin de course (0°)
 */
export function easeGateClose(t: number): number {
  const x = clamp(t, 0, 1);
  if (x < 0.86) {
    const u = x / 0.86;
    return 1 - Math.pow(1 - u, 2.4);
  }
  const bouncePhase = (x - 0.86) / 0.14;
  return 1 - Math.sin(bouncePhase * Math.PI) * 0.032 * (1 - bouncePhase);
}

// ============================================================================
// SPLINE CUBIQUE D'HERMITE (Trajectoire C1 continue sans à-coup ni rollback)
// ============================================================================

export interface HermiteWaypoint {
  time: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
}

export function evaluateHermiteSpline(
  waypoints: HermiteWaypoint[],
  t: number,
  outPos: THREE.Vector3,
  outVel: THREE.Vector3
): void {
  const lastIdx = waypoints.length - 1;
  if (t <= waypoints[0].time) {
    outPos.copy(waypoints[0].pos);
    outVel.copy(waypoints[0].vel);
    return;
  }
  if (t >= waypoints[lastIdx].time) {
    outPos.copy(waypoints[lastIdx].pos);
    outVel.copy(waypoints[lastIdx].vel);
    return;
  }

  let segIdx = 0;
  for (let i = 0; i < lastIdx; i++) {
    if (t >= waypoints[i].time && t <= waypoints[i + 1].time) {
      segIdx = i;
      break;
    }
  }

  const wp0 = waypoints[segIdx];
  const wp1 = waypoints[segIdx + 1];
  const dt = Math.max(wp1.time - wp0.time, 0.0001);
  const u = (t - wp0.time) / dt;
  const u2 = u * u;
  const u3 = u2 * u;

  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;

  outPos
    .copy(wp0.pos)
    .multiplyScalar(h00)
    .addScaledVector(wp0.vel, h10 * dt)
    .addScaledVector(wp1.pos, h01)
    .addScaledVector(wp1.vel, h11 * dt);

  const dh00 = (6 * u2 - 6 * u) / dt;
  const dh10 = 3 * u2 - 4 * u + 1;
  const dh01 = (-6 * u2 + 6 * u) / dt;
  const dh11 = 3 * u2 - 2 * u;

  outVel
    .copy(wp0.pos)
    .multiplyScalar(dh00)
    .addScaledVector(wp0.vel, dh10)
    .addScaledVector(wp1.pos, dh01)
    .addScaledVector(wp1.vel, dh11);
}

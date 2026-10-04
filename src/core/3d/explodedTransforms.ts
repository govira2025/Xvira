import * as THREE from 'three';
import { CalcInput } from '../../types';

export interface ExplodedPartMeta {
  id: string;
  nameFa: string;
  nameEn: string;
  category: 'column' | 'beam' | 'cleat' | 'plate' | 'bolt' | 'weld' | 'foundation' | 'brace' | 'anchor';
  basePos: THREE.Vector3;
  direction: THREE.Vector3;
  distanceFactor: number; // Max displacement in mm
}

/**
 * Calculates the target position for an exploded component based on factor (0 to 1).
 */
export function calculateTargetExplodedPos(
  basePos: THREE.Vector3,
  direction: THREE.Vector3,
  distanceFactor: number,
  factor: number
): THREE.Vector3 {
  const clampedFactor = Math.max(0, Math.min(1, factor));
  const dirNorm = direction.clone().normalize();
  return basePos.clone().addScaledVector(dirNorm, distanceFactor * clampedFactor);
}

/**
 * Smooth Sine Easing oscillation for Auto-Assembly Animation.
 * Returns a value between 0.0 (fully assembled) and 1.0 (fully exploded).
 * Speed in radians per millisecond.
 */
export function calculateSineAssemblyFactor(elapsedTimeMs: number, periodMs: number = 4000): number {
  // Uses cosine shifted so it starts at 0 at t=0
  const phase = (elapsedTimeMs % periodMs) / periodMs; // 0 to 1
  return (1 - Math.cos(phase * 2 * Math.PI)) / 2;
}

/**
 * Generates vector configurations for Beam-Column / Beam-Beam connections.
 */
export function getBeamColumnExplodeConfig(input: CalcInput) {
  const isBeamBeam = input.connectionType === 'beam-beam';
  const supportH = Math.max(50, input.columnProfile?.h || 300);
  const supportTw = Math.max(2, input.columnProfile?.tw || 10);
  const connX = isBeamBeam ? supportTw / 2 : supportH / 2;

  return {
    connX,
    column: {
      direction: new THREE.Vector3(0, 0, 0),
      distanceFactor: 0,
    },
    beam: {
      direction: new THREE.Vector3(1, 0, 0),
      distanceFactor: 160, // 160mm X-displacement
    },
    cleatLeft: {
      direction: new THREE.Vector3(0, 0, 1),
      distanceFactor: 85, // 85mm +Z displacement
    },
    cleatRight: {
      direction: new THREE.Vector3(0, 0, -1),
      distanceFactor: 85, // 85mm -Z displacement
    },
    endPlate: {
      direction: new THREE.Vector3(1, 0, 0),
      distanceFactor: 75,
    },
    seatBottom: {
      direction: new THREE.Vector3(0, -1, 0),
      distanceFactor: 90,
    },
    seatTop: {
      direction: new THREE.Vector3(0, 1, 0),
      distanceFactor: 90,
    },
    boltsSupportLeft: {
      direction: new THREE.Vector3(0, 0, 1),
      distanceFactor: 170, // 170mm outward extraction
    },
    boltsSupportRight: {
      direction: new THREE.Vector3(0, 0, -1),
      distanceFactor: 170,
    },
    boltsBeamWeb: {
      direction: new THREE.Vector3(0, 0, 1),
      distanceFactor: 160,
    },
    welds: {
      direction: new THREE.Vector3(0.5, 0, 0.5),
      distanceFactor: 45,
    },
    continuityPlatesTop: {
      direction: new THREE.Vector3(0, 1, 0),
      distanceFactor: 50,
    },
    continuityPlatesBot: {
      direction: new THREE.Vector3(0, -1, 0),
      distanceFactor: 50,
    },
  };
}

/**
 * Generates vector configurations for Column-Base (Base Plate) connections.
 */
export function getBasePlateExplodeConfig(input: CalcInput) {
  return {
    pedestal: {
      direction: new THREE.Vector3(0, 0, 0),
      distanceFactor: 0, // Stationary foundation
    },
    grout: {
      direction: new THREE.Vector3(0, 1, 0),
      distanceFactor: 35,
    },
    basePlate: {
      direction: new THREE.Vector3(0, 1, 0),
      distanceFactor: 120, // 120mm upward
    },
    column: {
      direction: new THREE.Vector3(0, 1, 0),
      distanceFactor: 240, // 240mm upward to clear base plate
    },
    anchorNuts: {
      direction: new THREE.Vector3(0, 1, 0),
      distanceFactor: 340, // 340mm upward
    },
    anchorWashers: {
      direction: new THREE.Vector3(0, 1, 0),
      distanceFactor: 280, // 280mm upward
    },
    anchorBolts: {
      direction: new THREE.Vector3(0, 1, 0),
      distanceFactor: 140, // Extracted from concrete
    },
    stiffeners: {
      direction: new THREE.Vector3(1, 1, 0),
      distanceFactor: 160,
    },
  };
}

/**
 * Generates vector configurations for Bracing Gusset connections.
 */
export function getBracingGussetExplodeConfig(input: CalcInput) {
  const thetaDeg = input.braceAngle || 45;
  const thetaRad = (thetaDeg * Math.PI) / 180;

  // Diagonal brace direction along its longitudinal axis
  const braceDir = new THREE.Vector3(Math.cos(thetaRad), -Math.sin(thetaRad), 0).normalize();

  return {
    column: {
      direction: new THREE.Vector3(0, 0, 0),
      distanceFactor: 0,
    },
    beam: {
      direction: new THREE.Vector3(1, 0, 0),
      distanceFactor: 130,
    },
    gussetPlate: {
      direction: new THREE.Vector3(0, 0, 1),
      distanceFactor: 90, // Displaced out-of-plane
    },
    braceMember: {
      direction: braceDir,
      distanceFactor: 200, // Displaced along angle theta
    },
    braceFasteners: {
      direction: new THREE.Vector3(0, 0, 1),
      distanceFactor: 165,
    },
    welds: {
      direction: new THREE.Vector3(0.5, -0.5, 0.5),
      distanceFactor: 60,
    },
  };
}

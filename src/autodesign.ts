
import { CalcInput, Profile, Bolt, Material, Language, ConnectionFamily } from './types';
import { angleProfiles, plateProfiles, bolts } from './data';
import { calculateConnection } from './calculator';
import { getAvailableColumnSupportWidth } from './core/calculations/beamCalculations';

export interface AutoDesignResult {
  config: Partial<CalcInput>;
  isPass: boolean;
  utilization: number;
  switchedFamily?: ConnectionFamily;
  switchedFastening?: 'bolted' | 'welded';
  reason?: string;
}

const testConfigurationSpace = (
  baseInput: CalcInput,
  familyToTest: ConnectionFamily,
  fasteningToTest: 'bolted' | 'welded',
  angleFamily: 'Equal' | 'Unequal',
  lang: Language
) => {
  const isSeat = familyToTest === 'seated' || familyToTest === 'top_seat_angle';
  const isAngle = familyToTest === 'double_angle' || isSeat;
  
  let profilesToTest: Profile[] = [];
  if (isAngle) {
    let filteredAngles = angleProfiles.filter(p => angleFamily === 'Equal' ? p.h === p.b : p.h !== p.b);
    if (isSeat) {
      // For seated connections, prioritize angles with adequate bearing leg (b >= 65mm and tw >= 6mm)
      const seatSuitable = filteredAngles.filter(p => p.b >= 65 && p.tw >= 6);
      const others = filteredAngles.filter(p => !(p.b >= 65 && p.tw >= 6));
      filteredAngles = [...seatSuitable, ...others];
    }
    profilesToTest = filteredAngles.sort((a, b) => {
      const areaA = a.h * a.tw + a.b * a.tf;
      const areaB = b.h * b.tw + b.b * b.tf;
      return areaA - areaB;
    });
  } else {
    profilesToTest = [...plateProfiles].sort((a, b) => {
      return (a.h * a.tw) - (b.h * b.tw);
    });
  }

  let bestConfig: Partial<CalcInput> | null = null;
  let minUtilization = Infinity;
  let passedConfig: Partial<CalcInput> | null = null;
  let passedUtilization = Infinity;

  if (fasteningToTest === 'bolted') {
    const sortedBolts = [...bolts].sort((a, b) => {
      if (a.area !== b.area) return a.area - b.area;
      const gradeA = parseFloat(a.grade) || 0;
      const gradeB = parseFloat(b.grade) || 0;
      return gradeA - gradeB;
    });

    for (const profile of profilesToTest) {
      for (const bolt of sortedBolts) {
        for (let rows = 1; rows <= 8; rows++) {
          for (let cols = 1; cols <= 2; cols++) {
            const spacingY = Math.max(3 * bolt.diameter, 40);
            const edgeDist = Math.max(1.5 * bolt.diameter, 25);
            const requiredLength = (rows - 1) * spacingY + 2 * edgeDist;
            
            if (isSeat) {
              const maxSeatAngleHeight = profile.h;
              if (requiredLength > maxSeatAngleHeight && cols === 1) continue;
            } else {
              const maxAllowedLength = baseInput.beamProfile.h - 2 * baseInput.beamProfile.tf - 10;
              if (requiredLength > maxAllowedLength) continue;
              if (!isAngle && requiredLength > profile.h) continue;

              const minWidthForBolt = bolt.diameter * 2.5; 
              const protrusionB = isAngle ? (2 * profile.b + baseInput.beamProfile.tw) : profile.tw;
              const maxProtrusion = Math.max(160, getAvailableColumnSupportWidth(baseInput.columnProfile, baseInput));
              if (protrusionB > maxProtrusion) continue;

              if (isAngle) {
                if (profile.b < minWidthForBolt || profile.h < minWidthForBolt) continue;
              } else {
                if (profile.h < minWidthForBolt) continue;
              }
            }

            const testInput: CalcInput = {
              ...baseInput,
              connectionFamily: familyToTest,
              fasteningMethod: fasteningToTest,
              angleProfile: isAngle ? profile : baseInput.angleProfile,
              plateProfile: !isAngle ? profile : baseInput.plateProfile,
              bolt: bolt,
              boltRows: rows,
              boltCols: cols
            };

            const result = calculateConnection(testInput, lang);
            const utilization = result.utilization;
            
            if (utilization > 0 && utilization < minUtilization) {
              minUtilization = utilization;
              bestConfig = {
                angleProfile: isAngle ? profile : undefined,
                plateProfile: !isAngle ? profile : undefined,
                bolt: bolt,
                boltRows: rows,
                boltCols: cols
              };
            }

            if (result.isPass && utilization < passedUtilization) {
              passedUtilization = utilization;
              passedConfig = {
                angleProfile: isAngle ? profile : undefined,
                plateProfile: !isAngle ? profile : undefined,
                bolt: bolt,
                boltRows: rows,
                boltCols: cols
              };
              return { bestConfig: passedConfig, minUtil: passedUtilization, passedConfig, passedUtil: passedUtilization };
            }
          }
        }
      }
    }
  } else {
    for (const profile of profilesToTest) {
      if (isSeat) {
        const t_thicker = Math.max(profile.tw, baseInput.columnProfile.tf || baseInput.columnProfile.tw);
        let a_min = 3;
        if (t_thicker > 19) a_min = 8;
        else if (t_thicker > 12) a_min = 6;
        else if (t_thicker > 6) a_min = 5;
        a_min = Math.min(a_min, profile.tw);
        const a_max = Math.max(a_min, profile.tw < 6 ? profile.tw : profile.tw - 1.5 + 1.0);

        for (let wSize = a_min; wSize <= a_max; wSize++) {
          const testLengths = [
            Math.max(40, profile.h - 15),
            Math.max(40, profile.h - 5),
            profile.h
          ];
          for (let wLength of testLengths) {
            const testInput: CalcInput = {
              ...baseInput,
              connectionFamily: familyToTest,
              fasteningMethod: fasteningToTest,
              angleProfile: profile,
              weldSize: wSize,
              weldLength: wLength
            };

            const result = calculateConnection(testInput, lang);
            const utilization = result.utilization;

            if (utilization > 0 && utilization < minUtilization) {
              minUtilization = utilization;
              bestConfig = {
                angleProfile: profile,
                weldSize: wSize,
                weldLength: wLength
              };
            }

            if (result.isPass && utilization < passedUtilization) {
              passedUtilization = utilization;
              passedConfig = {
                angleProfile: profile,
                weldSize: wSize,
                weldLength: wLength
              };
              return { bestConfig: passedConfig, minUtil: passedUtilization, passedConfig, passedUtil: passedUtilization };
            }
          }
        }
      } else {
        const maxAllowedLength = baseInput.beamProfile.h - 2 * baseInput.beamProfile.tf - 10;
        const profileLength = isAngle ? maxAllowedLength : profile.h;
        const maxLength = Math.min(maxAllowedLength, profileLength);
        
        const protrusionB = isAngle ? (2 * profile.b + baseInput.beamProfile.tw) : profile.tw;
        const maxProtrusion = Math.max(160, getAvailableColumnSupportWidth(baseInput.columnProfile, baseInput));
        if (protrusionB > maxProtrusion) continue;

        const t_thinner = isAngle ? Math.min(profile.tf, baseInput.beamProfile.tw) : Math.min(profile.tw, baseInput.beamProfile.tw);
        const a_max = t_thinner < 6 ? t_thinner : t_thinner - 1.5;

        for (let wSize = 4; wSize <= 16; wSize += 2) {
          if (wSize > a_max) continue;
          
          for (let wLength = 30; wLength <= maxLength; wLength += 10) {
            const testInput: CalcInput = {
              ...baseInput,
              connectionFamily: familyToTest,
              fasteningMethod: fasteningToTest,
              angleProfile: isAngle ? profile : baseInput.angleProfile,
              plateProfile: !isAngle ? profile : baseInput.plateProfile,
              weldSize: wSize,
              weldLength: wLength
            };

            const result = calculateConnection(testInput, lang);
            const utilization = result.utilization;

            if (utilization > 0 && utilization < minUtilization) {
              minUtilization = utilization;
              bestConfig = {
                angleProfile: isAngle ? profile : undefined,
                plateProfile: !isAngle ? profile : undefined,
                weldSize: wSize,
                weldLength: wLength
              };
            }

            if (result.isPass && utilization < passedUtilization) {
              passedUtilization = utilization;
              passedConfig = {
                angleProfile: isAngle ? profile : undefined,
                plateProfile: !isAngle ? profile : undefined,
                weldSize: wSize,
                weldLength: wLength
              };
              return { bestConfig: passedConfig, minUtil: passedUtilization, passedConfig, passedUtil: passedUtilization };
            }
          }
        }
      }
    }
  }

  return { bestConfig, minUtil: minUtilization, passedConfig, passedUtil: passedUtilization };
};

import { optimizeGussetPlateConnection } from './core/calculations/gussetOptimizer';
import { optimizeSpliceConnection } from './core/calculations/spliceOptimizer';

export const optimizeConnection = (
  baseInput: CalcInput,
  angleFamily: 'Equal' | 'Unequal',
  lang: Language
): AutoDesignResult => {
  // Bracing Gusset Plate connection optimization
  if (baseInput.connectionCategory === 'bracing_gusset') {
    return optimizeGussetPlateConnection(baseInput, lang);
  }

  // Member Splice (Column Splice & Beam Splice) optimization
  if (baseInput.connectionCategory === 'member_splice') {
    return optimizeSpliceConnection(baseInput, lang);
  }

  const initialFamily = baseInput.connectionFamily;
  const initialFastening = baseInput.fasteningMethod;
  const isSeatFamily = initialFamily === 'seated' || initialFamily === 'top_seat_angle';

  // 1. Try user's current settings
  let res = testConfigurationSpace(baseInput, initialFamily, initialFastening, angleFamily, lang);
  if (res.passedConfig) {
    return { config: res.passedConfig, isPass: true, utilization: res.passedUtil };
  }

  // If user selected a seated or top-seat angle connection, do NOT switch to web angle or plate!
  if (isSeatFamily) {
    return { config: res.bestConfig || {}, isPass: false, utilization: res.minUtil, reason: 'unsolvable' };
  }

  let overallBestConfig = res.bestConfig;
  let overallMinUtil = res.minUtil;
  
  // 2. Try alternative family (Angle <-> Plate) strictly within the SAME fastening method
  const altFamily = initialFamily === 'double_angle' ? 'single_plate' : 'double_angle';
  res = testConfigurationSpace(baseInput, altFamily, initialFastening, angleFamily, lang);
  if (res.passedConfig) {
    return { config: res.passedConfig, isPass: true, utilization: res.passedUtil, switchedFamily: altFamily };
  }
  if (res.minUtil < overallMinUtil && res.bestConfig) {
      overallMinUtil = res.minUtil;
      overallBestConfig = res.bestConfig;
  }

  // NOTE: Fastening method ('bolted' | 'welded') is a HARD CONSTRAINT and is locked to user selection.
  // We do NOT attempt to switch bolted to welded or vice versa.

  return { config: overallBestConfig || {}, isPass: false, utilization: overallMinUtil, reason: 'unsolvable' };
};

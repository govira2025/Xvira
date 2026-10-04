import re

with open('src/autodesign.ts', 'r') as f:
    original_code = f.read()

new_code = """
import { CalcInput, Profile, Bolt, Material, Language } from './types';
import { angleProfiles, plateProfiles, bolts } from './data';
import { calculateConnection } from './calculator';

export interface AutoDesignResult {
  config: Partial<CalcInput>;
  isPass: boolean;
  utilization: number;
  switchedFamily?: 'double_angle' | 'single_plate';
  switchedFastening?: 'bolted' | 'welded';
  reason?: string;
}

const testConfigurationSpace = (
  baseInput: CalcInput,
  familyToTest: 'double_angle' | 'single_plate',
  fasteningToTest: 'bolted' | 'welded',
  angleFamily: 'Equal' | 'Unequal',
  lang: Language
) => {
  const isAngle = familyToTest === 'double_angle';
  
  let profilesToTest: Profile[] = [];
  if (isAngle) {
    const filteredAngles = angleProfiles.filter(p => angleFamily === 'Equal' ? p.h === p.b : p.h !== p.b);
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
            const maxAllowedLength = baseInput.beamProfile.h - 2 * baseInput.beamProfile.tf - 10;

            if (requiredLength > maxAllowedLength) continue;
            if (requiredLength > profile.h) continue;

            const minWidthForBolt = bolt.diameter * 2.5; 
            const protrusionB = isAngle ? (2 * profile.b + baseInput.beamProfile.tw) : profile.tw;
            const maxProtrusion = baseInput.columnProfile.b;
            if (protrusionB > maxProtrusion) continue;

            if (isAngle) {
              if (profile.b < minWidthForBolt || profile.h < minWidthForBolt) continue;
            } else {
              if (profile.h < minWidthForBolt) continue;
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
        const maxAllowedLength = baseInput.beamProfile.h - 2 * baseInput.beamProfile.tf - 10;
        const profileLength = profile.h;
        const maxLength = Math.min(maxAllowedLength, profileLength);
        
        const protrusionB = isAngle ? (2 * profile.b + baseInput.beamProfile.tw) : profile.tw;
        const maxProtrusion = baseInput.columnProfile.b;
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

  return { bestConfig, minUtil: minUtilization, passedConfig, passedUtil: passedUtilization };
};

export const optimizeConnection = (
  baseInput: CalcInput,
  angleFamily: 'Equal' | 'Unequal',
  lang: Language
): AutoDesignResult => {

  const initialFamily = baseInput.connectionFamily;
  const initialFastening = baseInput.fasteningMethod;

  // 1. Try user's current settings
  let res = testConfigurationSpace(baseInput, initialFamily, initialFastening, angleFamily, lang);
  if (res.passedConfig) {
    return { config: res.passedConfig, isPass: true, utilization: res.passedUtil };
  }

  let overallBestConfig = res.bestConfig;
  let overallMinUtil = res.minUtil;
  
  // 2. Try alternative family (Angle <-> Plate)
  const altFamily = initialFamily === 'double_angle' ? 'single_plate' : 'double_angle';
  res = testConfigurationSpace(baseInput, altFamily, initialFastening, angleFamily, lang);
  if (res.passedConfig) {
    return { config: res.passedConfig, isPass: true, utilization: res.passedUtil, switchedFamily: altFamily };
  }
  if (res.minUtil < overallMinUtil && res.bestConfig) {
      overallMinUtil = res.minUtil;
      overallBestConfig = res.bestConfig;
  }

  // 3. Try alternative fastening (Bolted <-> Welded)
  const altFastening = initialFastening === 'bolted' ? 'welded' : 'bolted';
  res = testConfigurationSpace(baseInput, initialFamily, altFastening, angleFamily, lang);
  if (res.passedConfig) {
    return { config: res.passedConfig, isPass: true, utilization: res.passedUtil, switchedFastening: altFastening };
  }
  if (res.minUtil < overallMinUtil && res.bestConfig) {
      overallMinUtil = res.minUtil;
      overallBestConfig = res.bestConfig;
  }

  // 4. Try both alternative
  res = testConfigurationSpace(baseInput, altFamily, altFastening, angleFamily, lang);
  if (res.passedConfig) {
    return { config: res.passedConfig, isPass: true, utilization: res.passedUtil, switchedFamily: altFamily, switchedFastening: altFastening };
  }
  if (res.minUtil < overallMinUtil && res.bestConfig) {
      overallMinUtil = res.minUtil;
      overallBestConfig = res.bestConfig;
  }

  return { config: overallBestConfig || {}, isPass: false, utilization: overallMinUtil, reason: 'unsolvable' };
};
"""

with open('src/autodesign.ts', 'w') as f:
    f.write(new_code)


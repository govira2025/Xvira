import { Profile, DesignCode } from './types';

export type MomentConnectionType = 'BFP' | 'WUF-W' | 'EndPlate' | 'RBS';

export interface MomentCalcInput {
  connectionType: MomentConnectionType;
  columnProfile: Profile;
  beamProfile: Profile;
  moment: number; // M_u or M_a
  shear: number;  // V_u or V_a
  axial: number;  // P_u or P_a
  designCode: DesignCode;
  designMethod: 'LRFD' | 'ASD';
  isSeismic: boolean;
  materialYield: number; // Fy
  materialUltimate: number; // Fu
}

// Just setting up the framework for now

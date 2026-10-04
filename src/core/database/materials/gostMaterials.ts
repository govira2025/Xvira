import { Material } from '../../../types';

/**
 * GOST 27772-88 Rolled Steel for Building Structures
 * Widely used in Central Asia (Kazakhstan, Uzbekistan, Kyrgyzstan, etc.) and Russian standards
 */
export const gostMaterials: Material[] = [
  {
    id: 'c245',
    name: 'ГОСТ С245 (C245 - Fy=245 MPa, Fu=370 MPa)',
    fy: 245,
    fu: 370,
    rt: 1.15,
    standard: 'GOST 27772-88',
    region: 'Central Asia / CIS',
    description: 'Standard carbon structural steel for secondary and primary structural members'
  },
  {
    id: 'c255',
    name: 'ГОСТ С255 (C255 - Fy=255 MPa, Fu=380 MPa)',
    fy: 255,
    fu: 380,
    rt: 1.15,
    standard: 'GOST 27772-88',
    region: 'Central Asia / CIS',
    description: 'General purpose structural steel for beams, columns and frameworks'
  },
  {
    id: 'c345',
    name: 'ГОСТ С345 (C345 - Fy=345 MPa, Fu=480 MPa)',
    fy: 345,
    fu: 480,
    rt: 1.10,
    standard: 'GOST 27772-88',
    region: 'Central Asia / CIS',
    description: 'Low-alloy high-strength steel for heavy-load structures and severe climate'
  }
];

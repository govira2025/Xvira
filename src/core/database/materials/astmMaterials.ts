import { Material } from '../../../types';

/**
 * ASTM Structural Steels (AISC 360-16 / ASTM Standards)
 * Widely specified across North America, Gulf States, Pakistan, and international EPC projects.
 */
export const astmMaterials: Material[] = [
  {
    id: 'a36',
    name: 'ASTM A36 (Fy=250 MPa, Fu=400 MPa)',
    fy: 250,
    fu: 400,
    rt: 1.2,
    standard: 'ASTM A36',
    region: 'North America / International',
    description: 'Standard carbon structural steel for plates, angles, and shapes'
  },
  {
    id: 'a572_50',
    name: 'ASTM A572 Gr. 50 (Fy=345 MPa, Fu=450 MPa)',
    fy: 345,
    fu: 450,
    rt: 1.1,
    standard: 'ASTM A572',
    region: 'North America / International',
    description: 'High-strength low-alloy columbium-vanadium structural steel'
  },
  {
    id: 'a992',
    name: 'ASTM A992 (Fy=345 MPa, Fu=450 MPa)',
    fy: 345,
    fu: 450,
    rt: 1.1,
    standard: 'ASTM A992',
    region: 'North America / International',
    description: 'Standard specification for wide-flange (W-Shapes) structural steel'
  }
];

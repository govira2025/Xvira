import { Material } from '../../../types';

/**
 * European & Iranian Standard Structural Steels (DIN 17100 / EN 10025 / INBC Part 10)
 */
export const europeanMaterials: Material[] = [
  { 
    id: 'st37', 
    name: 'ST37-2 / S235 (Fy=235 MPa, Fu=360 MPa)', 
    fy: 235, 
    fu: 360, 
    rt: 1.2,
    standard: 'DIN 17100 / EN 10025-2',
    region: 'Iran / Europe',
    description: 'Standard structural mild steel'
  },
  { 
    id: 'st44', 
    name: 'ST44-2 / S275 (Fy=275 MPa, Fu=430 MPa)', 
    fy: 275, 
    fu: 430, 
    rt: 1.2,
    standard: 'DIN 17100 / EN 10025-2',
    region: 'Iran / Europe',
    description: 'Medium yield structural steel'
  },
  { 
    id: 'st52', 
    name: 'ST52-3 / S355 (Fy=355 MPa, Fu=490 MPa)', 
    fy: 355, 
    fu: 490, 
    rt: 1.1,
    standard: 'DIN 17100 / EN 10025-2',
    region: 'Iran / Europe',
    description: 'High-strength structural steel'
  },
  { 
    id: 's235', 
    name: 'S235JR (EN 10025 - Fy=235 MPa, Fu=360 MPa)', 
    fy: 235, 
    fu: 360, 
    rt: 1.2,
    standard: 'EN 10025-2',
    region: 'Europe / Turkey',
    description: 'Non-alloy structural steel'
  },
  { 
    id: 's275', 
    name: 'S275JR (EN 10025 - Fy=275 MPa, Fu=430 MPa)', 
    fy: 275, 
    fu: 430, 
    rt: 1.2,
    standard: 'EN 10025-2',
    region: 'Europe / Turkey',
    description: 'Non-alloy structural steel'
  },
  { 
    id: 's355', 
    name: 'S355JR (EN 10025 - Fy=355 MPa, Fu=470 MPa)', 
    fy: 355, 
    fu: 470, 
    rt: 1.1,
    standard: 'EN 10025-2',
    region: 'Europe / Turkey',
    description: 'High-yield structural steel'
  }
];

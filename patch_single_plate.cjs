const fs = require('fs');
let content = fs.readFileSync('src/calculator.ts', 'utf-8');

const oldBoltLogic = `    // 1. Bolt Shear Capacity (AISC J3.6 or J3.8)
    const numBolts = boltRows * boltCols;
    const numShearPlanes = isDoubleAngle ? 2 : 1;
    let Rn_bolt = 0;
    
    if (input.boltType === 'slip_critical') {
      const mu = 0.30; // Class A
      const Du = 1.13;
      const hf = 1.0;
      // Approximate Tb: 0.7 * fu * As (As ~ 0.75 * Area)
      const As = 0.75 * bolt.area;
      const Tb = 0.7 * bolt.fu * As; // N
      Rn_bolt = mu * Du * hf * Tb * numShearPlanes * numBolts;
    } else {
      let fnv = 0;
      if (input.threadsCondition === 'excluded') {
        fnv = bolt.grade === '8.8' ? 469 : 579;
      } else {
        fnv = bolt.grade === '8.8' ? 379 : 469; // Included
      }
      Rn_bolt = fnv * bolt.area * numBolts * numShearPlanes; // N
    }`;

const newBoltLogic = `    // 1. Bolt Shear Capacity (AISC J3.6 or J3.8) & Single Plate Eccentricity
    const numBolts = boltRows * boltCols;
    const numShearPlanes = isDoubleAngle ? 2 : 1;
    let Rn_bolt = 0;
    
    let C_ecc = 1.0;
    let e_x = 0;
    if (input.connectionFamily === 'single_plate' && numBolts > 1) {
      e_x = Le + 15 + (boltCols - 1) * s / 2; // Approximate distance from weld to centroid
      const g = input.gage || s;
      const sum_y2 = boltCols * (boltRows * (boltRows * boltRows - 1) / 12) * s * s;
      const sum_x2 = boltRows * (boltCols * (boltCols * boltCols - 1) / 12) * g * g;
      const Ip = sum_x2 + sum_y2;
      
      const y_max = (boltRows - 1) * s / 2;
      const x_max = (boltCols - 1) * g / 2;
      
      const fx = (1.0 * e_x * y_max) / Ip;
      const fy = (1.0 / numBolts) + (1.0 * e_x * x_max) / Ip;
      const f_res = Math.sqrt(fx * fx + fy * fy);
      C_ecc = 1.0 / (f_res * numBolts);
    } else if (input.connectionFamily === 'single_plate' && numBolts === 1) {
      C_ecc = 0.5; // Heavy penalty for single bolt with eccentricity
    }

    if (input.boltType === 'slip_critical') {
      const mu = 0.30; // Class A
      const Du = 1.13;
      const hf = 1.0;
      // Approximate Tb: 0.7 * fu * As (As ~ 0.75 * Area)
      const As = 0.75 * bolt.area;
      const Tb = 0.7 * bolt.fu * As; // N
      Rn_bolt = mu * Du * hf * Tb * numShearPlanes * numBolts * C_ecc;
    } else {
      let fnv = 0;
      if (input.threadsCondition === 'excluded') {
        fnv = bolt.grade === '8.8' ? 469 : 579;
      } else {
        fnv = bolt.grade === '8.8' ? 379 : 469; // Included
      }
      Rn_bolt = fnv * bolt.area * numBolts * numShearPlanes * C_ecc; // N
    }`;

content = content.replace(oldBoltLogic, newBoltLogic);

const oldFormula = "formula: input.boltType === 'slip_critical' ? 'R_n = \\\\mu D_u h_f T_b n_s n_{bolts}' : 'R_n = F_{nv} \\\\cdot A_b \\\\cdot n_{bolts} \\\\cdot n_{planes}',";
const newFormula = "formula: (input.boltType === 'slip_critical' ? 'R_n = \\\\mu D_u h_f T_b n_s n_{bolts}' : 'R_n = F_{nv} \\\\cdot A_b \\\\cdot n_{bolts} \\\\cdot n_{planes}') + (C_ecc < 1.0 ? ' \\\\cdot C_{ecc}' : ''),";
content = content.replace(oldFormula, newFormula);

const oldSubst = "substitution: \`R_n = \${(Rn_bolt/1000).toFixed(1)} \\\\text{ kN}\`,";
const newSubst = "substitution: (C_ecc < 1.0 ? \`C_{ecc} = \${C_ecc.toFixed(2)} (e_x = \${e_x.toFixed(0)}mm) \\\\\\\\ \` : '') + \`R_n = \${(Rn_bolt/1000).toFixed(1)} \\\\text{ kN}\`,";
content = content.replace(oldSubst, newSubst);

fs.writeFileSync('src/calculator.ts', content);

const fs = require('fs');
let content = fs.readFileSync('src/calculator.ts', 'utf-8');

const oldWeld = `    // 5. Total Base Weld Shear Capacity (Reporting generic capacity for the summary)
    const Rn_weld = 0.60 * Fexx * 0.707 * weldSize * weldLength * 2; // N (2 angles)
    weldShearCapacity = isLRFD ? (phiWeld * Rn_weld) / 1000 : (Rn_weld / omegaWeld) / 1000;`;

const newWeld = `    // 5. Total Base Weld Shear Capacity (Reporting generic capacity for the summary)
    let Rn_weld = 0.60 * Fexx * 0.707 * weldSize * weldLength * 2; // N (2 fillet welds)
    if (input.connectionFamily === 'single_plate') {
       // Weld is subject to eccentric shear M_u = V_req * e_x
       const e_x = Le + 15 + (boltCols - 1) * s / 2;
       // f_v = V / (2 * L)
       // f_m = M * c / I = (V * e_x * L/2) / (2 * L^3 / 12) = V * e_x * 3 / L^2
       // Max resultant force per unit length = sqrt(f_v^2 + f_m^2)
       // Equating this to weld capacity per unit length (0.6 * Fexx * 0.707 * a * 2)
       // V_cap * sqrt(1/(4L^2) + 9e_x^2/L^4) = Capacity_per_unit_length
       // => V_cap = Capacity_per_unit_length / sqrt(...)
       const cap_per_length = 0.60 * Fexx * 0.707 * weldSize * 2;
       const term = Math.sqrt(1 / (4 * weldLength * weldLength) + (9 * e_x * e_x) / Math.pow(weldLength, 4));
       Rn_weld = cap_per_length / term;
    }
    weldShearCapacity = isLRFD ? (phiWeld * Rn_weld) / 1000 : (Rn_weld / omegaWeld) / 1000;`;

content = content.replace(oldWeld, newWeld);
fs.writeFileSync('src/calculator.ts', content);

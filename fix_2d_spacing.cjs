const fs = require('fs');
let code = fs.readFileSync('src/components/Connection2D.tsx', 'utf-8');

const targetStr = `  const calculatedLength = (Math.max(1, boltRows) - 1) * s + 2 * Le;
  const clearWebDepth = beamProfile.h - 2 * beamProfile.tf - 20;
  const actualLength = Math.min(calculatedLength, clearWebDepth);
  const angleHeight = actualLength * drawScale;`;

const replaceStr = `  const calculatedLength = (Math.max(1, boltRows) - 1) * s + 2 * Le;
  const clearWebDepth = beamProfile.h - 2 * beamProfile.tf - 20;
  const actualLength = Math.min(calculatedLength, clearWebDepth);
  const angleHeight = actualLength * drawScale;
  
  let actualS = s;
  if (calculatedLength > actualLength && boltRows > 1) {
    actualS = (actualLength - 2 * Math.max(Le, 20)) / (boltRows - 1);
  }`;

code = code.replace(targetStr, replaceStr);
fs.writeFileSync('src/components/Connection2D.tsx', code);

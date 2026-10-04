const fs = require('fs');
let code = fs.readFileSync('src/components/Connection2D.tsx', 'utf-8');

const targetStr = `  const angleHeight = connProfile.h * drawScale;
  const angleWidth = (isDoubleAngle ? connProfile.b : connProfile.b) * drawScale;`;

const replaceStr = `  const calculatedLength = (Math.max(1, boltRows) - 1) * s + 2 * Le;
  const clearWebDepth = beamProfile.h - 2 * beamProfile.tf - 20;
  const actualLength = Math.min(calculatedLength, clearWebDepth);
  const angleHeight = actualLength * drawScale;
  
  let angleWidth = connProfile.b * drawScale;
  if (!isDoubleAngle && !isEndPlate) {
    angleWidth = connProfile.h * drawScale;
  }`;

code = code.replace(targetStr, replaceStr);
fs.writeFileSync('src/components/Connection2D.tsx', code);

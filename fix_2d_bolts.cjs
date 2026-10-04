const fs = require('fs');
let code = fs.readFileSync('src/components/Connection2D.tsx', 'utf-8');

const targetStr = `{fasteningMethod === 'bolted' && bolt && Array.from({ length: boltCols }).map((_, colIdx) => (`;
const replaceStr = `{!isEndPlate && fasteningMethod === 'bolted' && bolt && Array.from({ length: boltCols }).map((_, colIdx) => (`;

code = code.replace(targetStr, replaceStr);
fs.writeFileSync('src/components/Connection2D.tsx', code);

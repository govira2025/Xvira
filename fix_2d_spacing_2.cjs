const fs = require('fs');
let code = fs.readFileSync('src/components/Connection2D.tsx', 'utf-8');

// Replace rowIdx * s * drawScale with rowIdx * actualS * drawScale
code = code.replace(/rowIdx \* s \* drawScale/g, 'rowIdx * actualS * drawScale');

// Replace spacing lines references to s
code = code.replace(/s \* drawScale/g, 'actualS * drawScale');

// Fix text s={s} to s={Math.round(actualS)}
code = code.replace(/s=\{s\}/g, 's={Math.round(actualS)}');

fs.writeFileSync('src/components/Connection2D.tsx', code);

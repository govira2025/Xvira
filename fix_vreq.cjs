const fs = require('fs');
let content = fs.readFileSync('src/calculator.ts', 'utf-8');
content = content.replace("const V_req = shearForce || 0; // kN", "let V_req = shearForce || 0; // kN");
content = content.replace("let V_req = shearForce || 0;\n", "");
fs.writeFileSync('src/calculator.ts', content);

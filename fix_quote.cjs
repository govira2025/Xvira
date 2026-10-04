const fs = require('fs');
let content = fs.readFileSync('src/calculator.ts', 'utf-8');
content = content.replace(
  "formula: 'T_u = \\\\frac{M_u}{h_0 n_t} + q, \\\\ t_c = \\\\sqrt{\\\\frac{4.44 T_u b'}{p F_y}}',",
  "formula: \"T_u = \\\\frac{M_u}{h_0 n_t} + q, \\\\ t_c = \\\\sqrt{\\\\frac{4.44 T_u b'}{p F_y}}\","
);
fs.writeFileSync('src/calculator.ts', content);

const fs = require('fs');

// App.tsx
let app = fs.readFileSync('src/App.tsx', 'utf-8');
// It seems `MomentConnectionType` in types.ts doesn't have RBS.
let types = fs.readFileSync('src/types.ts', 'utf-8');
types = types.replace(
  "export type MomentConnectionType = 'BFP' | 'WUF-W' | 'EndPlate';",
  "export type MomentConnectionType = 'BFP' | 'WUF-W' | 'EndPlate' | 'RBS';"
);
fs.writeFileSync('src/types.ts', types);

// Sidebar.tsx
let sidebar = fs.readFileSync('src/components/Sidebar.tsx', 'utf-8');
sidebar = sidebar.replace("e.fexx", "e.fu"); // Fix fexx to fu if it exists
fs.writeFileSync('src/components/Sidebar.tsx', sidebar);

// data.ts
let data = fs.readFileSync('src/data.ts', 'utf-8');
data = data.replace(/rt: [0-9.]+,/g, ""); // Remove rt property
fs.writeFileSync('src/data.ts', data);


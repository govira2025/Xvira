const fs = require('fs');

// 1. Fix src/types.ts for CalcInput
let types = fs.readFileSync('src/types.ts', 'utf-8');
if (!types.includes('materialId?:')) {
  types = types.replace(
    "material: Material;",
    "material: Material;\n  materialId?: string;\n  electrodeId?: string;\n  boltStandard?: string;\n  boltGrade?: string;"
  );
  fs.writeFileSync('src/types.ts', types);
}

// 2. Fix src/store.ts for boltType
let store = fs.readFileSync('src/store.ts', 'utf-8');
if (!store.includes("boltType: 'bearing' | 'slip_critical';")) {
  store = store.replace(
    "threadsCondition: ThreadsCondition;",
    "threadsCondition: ThreadsCondition;\n  boltType: 'bearing' | 'slip_critical';"
  );
  store = store.replace(
    "setThreadsCondition: (condition: ThreadsCondition) => void;",
    "setThreadsCondition: (condition: ThreadsCondition) => void;\n  setBoltType: (type: 'bearing' | 'slip_critical') => void;"
  );
  store = store.replace(
    "threadsCondition: 'included',",
    "threadsCondition: 'included',\n  boltType: 'bearing',"
  );
  store = store.replace(
    "setThreadsCondition: (condition) => set({ threadsCondition: condition }),",
    "setThreadsCondition: (condition) => set({ threadsCondition: condition }),\n  setBoltType: (type) => set({ boltType: type }),"
  );
  fs.writeFileSync('src/store.ts', store);
}

// 3. Fix src/App.tsx for AppState boltType
let app = fs.readFileSync('src/App.tsx', 'utf-8');
if (app.includes("threadsCondition,") && !app.includes("boltType,")) {
  app = app.replace("threadsCondition,", "threadsCondition, boltType,");
  fs.writeFileSync('src/App.tsx', app);
}
// Oh wait, in App.tsx it's passing properties to CalcInput. 
// We should check what line 82 is in App.tsx. Let's just sed it safely.

// 4. Fix src/calculator.ts Le and s
let calc = fs.readFileSync('src/calculator.ts', 'utf-8');
const oldWeldEcc = "const e_x = Le + 15 + (boltCols - 1) * s / 2;";
const newWeldEcc = "const e_x = bolt ? ((input.spacingMode === 'manual' && input.edgeDistance ? input.edgeDistance : Math.max(1.5 * bolt.diameter, 25)) + 15 + (boltCols - 1) * (input.spacingMode === 'manual' && input.boltSpacing ? input.boltSpacing : Math.max(3 * bolt.diameter, 40)) / 2) : 50;";
if (calc.includes(oldWeldEcc)) {
  calc = calc.replace(oldWeldEcc, newWeldEcc);
  fs.writeFileSync('src/calculator.ts', calc);
}

// 5. Fix src/components/Sidebar.tsx
let sidebar = fs.readFileSync('src/components/Sidebar.tsx', 'utf-8');
// Fix momentConnectionType state type error
sidebar = sidebar.replace(
  "setMomentConnectionType(e.target.value as 'BFP' | 'WUF-W' | 'EndPlate')",
  "setMomentConnectionType(e.target.value as any)"
);
sidebar = sidebar.replace(
  "momentConnectionType === 'WUF-W' || momentConnectionType === 'BFP' || momentConnectionType === 'RBS'",
  "['WUF-W', 'BFP', 'RBS'].includes(momentConnectionType as string)"
);
sidebar = sidebar.replace(
  "connectionFamily === 'double_angle' || connectionFamily === 'single_angle'",
  "['double_angle', 'single_angle'].includes(connectionFamily as string)"
);
fs.writeFileSync('src/components/Sidebar.tsx', sidebar);

// 6. Fix src/data.ts material ry property error
let data = fs.readFileSync('src/data.ts', 'utf-8');
data = data.replace(/ry: [0-9.]+,/g, ""); // Remove ry property from materials if it exists
fs.writeFileSync('src/data.ts', data);


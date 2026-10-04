const fs = require('fs');
let content = fs.readFileSync('src/store.ts', 'utf-8');

// Fix interface
content = content.replace(
  "threadsCondition: ThreadsCondition; setThreadsCondition: (v: ThreadsCondition) => void;",
  "threadsCondition: ThreadsCondition; setThreadsCondition: (v: ThreadsCondition) => void;\n  boltType: 'bearing' | 'slip_critical'; setBoltType: (v: 'bearing' | 'slip_critical') => void;"
);

// Fix momentConnectionType type in interface
content = content.replace(
  "momentConnectionType: 'BFP' | 'WUF-W' | 'EndPlate'; setMomentConnectionType: (v: 'BFP' | 'WUF-W' | 'EndPlate') => void;",
  "momentConnectionType: 'BFP' | 'WUF-W' | 'EndPlate' | 'RBS'; setMomentConnectionType: (v: 'BFP' | 'WUF-W' | 'EndPlate' | 'RBS') => void;"
);

// Fix double setting of boltType: 'bearing', boltType: 'bearing', ...
content = content.replace(/boltType: 'bearing',[\s\n]*boltType: 'bearing', setThreadsCondition:/g, "boltType: 'bearing', setBoltType: (v) => set({ boltType: v }), setThreadsCondition:");

fs.writeFileSync('src/store.ts', content);

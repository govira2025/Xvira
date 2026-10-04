import fs from 'fs';
const text = fs.readFileSync('server.ts', 'utf-8');
console.log(text.includes('STARTING CLERK'));

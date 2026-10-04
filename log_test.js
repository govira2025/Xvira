import fs from 'fs';
const content = fs.readFileSync('server.ts', 'utf-8');
const newContent = content.replace(
  "const clerkOptions = {",
  "console.log('STARTING CLERK', { pub: process.env.VITE_CLERK_PUBLISHABLE_KEY }); const clerkOptions = {"
);
fs.writeFileSync('server.ts', newContent);

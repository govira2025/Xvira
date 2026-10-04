import fetch from 'node-fetch';
async function run() {
  const res = await fetch('http://localhost:3000/src/main.tsx');
  console.log(res.status);
}
run();

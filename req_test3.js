import fetch from 'node-fetch';
async function run() {
  const res = await fetch('http://localhost:3000/api/debug');
  console.log(await res.text());
}
run();

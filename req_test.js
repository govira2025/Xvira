import fetch from 'node-fetch';
async function run() {
  try {
    const res = await fetch('http://localhost:3000/api/projects');
    console.log(res.status);
    console.log(await res.text());
  } catch (e) {
    console.error(e);
  }
}
run();

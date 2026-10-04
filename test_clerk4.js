import { requireAuth } from '@clerk/express';
import express from 'express';
import fetch from 'node-fetch';

const app = express();
app.get('/', requireAuth(), (req, res) => res.send('ok'));

app.listen(3005, async () => {
  try {
    const res = await fetch('http://localhost:3005/');
    console.log(await res.text());
  } catch(e) { console.error(e) }
  process.exit(0);
});

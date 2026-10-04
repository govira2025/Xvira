import { clerkMiddleware } from '@clerk/express';
import express from 'express';
import fetch from 'node-fetch';

const app = express();
app.use(clerkMiddleware({ publishableKey: 'undefined' }));
app.get('/', (req, res) => res.send('ok'));

app.listen(3003, async () => {
  try {
    const res = await fetch('http://localhost:3003/');
    console.log(await res.text());
  } catch(e) { console.error(e) }
  process.exit(0);
});

import { requireAuth } from '@clerk/express';
import express from 'express';
import fetch from 'node-fetch';

const app = express();

const clerkOptions = {
    publishableKey: process.env.VITE_CLERK_PUBLISHABLE_KEY,
    secretKey: process.env.CLERK_SECRET_KEY
};

app.get('/', requireAuth(clerkOptions), (req, res) => res.send('ok'));

app.listen(3002, async () => {
  try {
    const res = await fetch('http://localhost:3002/');
    console.log(res.status, await res.text());
  } catch (e) {
    console.error(e);
  }
  process.exit(0);
});

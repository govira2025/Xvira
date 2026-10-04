import { clerkMiddleware } from '@clerk/express';
import express from 'express';
const app = express();

const pubKey = process.env.VITE_CLERK_PUBLISHABLE_KEY;
const secKey = process.env.CLERK_SECRET_KEY;

const mw = clerkMiddleware({ publishableKey: pubKey, secretKey: secKey });
app.use(mw);

app.get('/', (req, res) => res.send('ok'));

app.listen(3001, async () => {
  console.log("Listening on 3001");
  try {
    const res = await fetch('http://localhost:3001/');
    console.log(res.status, await res.text());
  } catch (e) {
    console.error(e);
  }
  process.exit(0);
});

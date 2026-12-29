// The replies as one Vercel function. The pages themselves are plain files. See tools/vercel.ts.
import type { IncomingMessage, ServerResponse } from 'node:http';
import { published } from '../content/index.ts';
import { createApp } from './app.ts';
import { serve } from './http.ts';
import { pg } from './postgres.ts';

const app = createApp({
  weddings: published(false),
  db() {
    // Files written on Vercel are gone within minutes, so without a database the answer is "not saved", and the guest is told.
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL is not set, so replies cannot be kept');
    return pg(url);
  },
});
export default (request: IncomingMessage, response: ServerResponse) => serve(app, request, response, true);

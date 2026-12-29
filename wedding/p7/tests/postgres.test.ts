import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { pg } from '../server/postgres.ts';
import { rules } from './rules.ts';

// The same driver as online, over a real connection. TEST_DATABASE_URL runs the rules on a Postgres server of yours, in an empty database;
// without it they run on a small Postgres inside this test, which has one session and so gets one connection.
const { TEST_DATABASE_URL: url } = process.env;
rules('postgres', async () => {
  if (url) return { db: pg(url), stop: async () => {} };
  const engine = await PGlite.create(), server = new PGLiteSocketServer({ db: engine, port: 54329, host: '127.0.0.1' });
  await server.start();
  return { db: pg('postgres://postgres:postgres@127.0.0.1:54329/postgres?sslmode=disable', 1), stop: async () => { await server.stop(); await engine.close(); } };
});

import postgres from 'postgres';
import type { Db, Row } from './db.ts';

/** Any Postgres, by its address. For a site whose server does not keep files, such as one on Vercel. */
export function pg(url: string, connections = 3): Db {
  const sql = postgres(url, {
    max: connections, idle_timeout: 20, connect_timeout: 8,
    // Shared connections, which most hosted databases give out, do not keep prepared statements.
    prepare: false,
    onnotice: () => {},
    // Whole numbers here are times and counts, and all of them are exact in JavaScript.
    types: { bigint: { to: 20, from: [20], serialize: String, parse: Number } },
  });
  return {
    kind: 'postgres',
    run: async (text, values = []) => [...await sql.unsafe<Row[]>(text, values)],
    close: () => sql.end({ timeout: 3 }),
  };
}

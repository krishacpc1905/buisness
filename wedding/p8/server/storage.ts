import { fileURLToPath } from 'node:url';
import type { Db } from './db.ts';

/** DATABASE_URL, when there is one, names a Postgres. Otherwise replies are kept in data/replies.db in this folder. */
export async function storage(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) return (await import('./postgres.ts')).pg(url);
  const folder = process.env.DATA_DIR ?? fileURLToPath(new URL('../data', import.meta.url));
  return (await import('./sqlite.ts')).sqlite(`${folder}/replies.db`);
}

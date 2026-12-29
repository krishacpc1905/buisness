import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync, type StatementSync } from 'node:sqlite';
import type { Db, Row } from './db.ts';

/** A file on this computer. Every write is on the disk before the guest is told that it is saved. */
export function sqlite(file: string): Db {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const base = new DatabaseSync(file);
  base.exec('pragma journal_mode = wal; pragma synchronous = full; pragma busy_timeout = 4000;');
  const statements = new Map<string, StatementSync>();
  return {
    kind: 'sqlite',
    async run(sql, values = []) {
      let statement = statements.get(sql);
      if (!statement) statements.set(sql, (statement = base.prepare(sql)));
      return statement.all(Object.fromEntries(values.map((value, i) => [`$${i + 1}`, value]))) as Row[];
    },
    async close() { statements.clear(); base.close(); },
  };
}

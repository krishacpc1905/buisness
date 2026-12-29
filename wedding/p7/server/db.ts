export type Value = string | number | null;
export type Row = Record<string, Value>;

/** One small set of SQL runs on both databases: text, whole numbers, "on conflict" and "returning". */
export interface Db {
  kind: 'sqlite' | 'postgres';
  run(sql: string, values?: Value[]): Promise<Row[]>;
  close(): Promise<void>;
}

const SCHEMA = [
  `create table if not exists replies (
    id text primary key,
    wedding text not null,
    key_hash text not null,
    revision bigint not null,
    name text not null,
    name_key text not null,
    attending integer not null,
    party integer not null,
    events text not null,
    message text not null,
    language text not null,
    created_at bigint not null,
    updated_at bigint not null,
    unique (wedding, key_hash)
  )`,
  'create index if not exists replies_by_wedding on replies (wedding, updated_at)',
  'create table if not exists hosts (wedding text primary key, salt text not null, hash text not null, updated_at bigint not null)',
  'create table if not exists sessions (token_hash text primary key, wedding text not null, expires_at bigint not null)',
  'create table if not exists attempts (bucket text not null, made_at bigint not null)',
  'create index if not exists attempts_by_bucket on attempts (bucket, made_at)',
  'create table if not exists settings (name text primary key, value text not null)',
];

export async function prepare(db: Db) {
  for (const sql of SCHEMA) {
    // Two servers starting together may both try to make a table. The second look finds it there.
    await db.run(sql).catch(() => db.run(sql));
  }
  return db;
}

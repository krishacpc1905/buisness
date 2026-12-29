import { randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
import type { Db } from './db.ts';

const derive = (passcode: string, salt: Buffer) => new Promise<Buffer>((done, fail) =>
  scrypt(passcode.normalize('NFKC').trim(), salt, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 2 ** 26 }, (error, key) => (error ? fail(error) : done(key))));

/** Easy to read out over the phone: no 0 and o, no 1, l and i. */
export const newPasscode = () => Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[randomInt(31)]).join('')).join('-');

/** Only a scrambled copy is kept. Changing the passcode signs every host of this wedding out. */
export async function setPasscode(db: Db, wedding: string, passcode: string, now = Date.now()) {
  if (passcode.trim().length < 8) throw new Error('A passcode needs at least 8 characters');
  const salt = randomBytes(16);
  const hash = await derive(passcode, salt);
  await db.run(`insert into hosts (wedding, salt, hash, updated_at) values ($1, $2, $3, $4)
    on conflict (wedding) do update set salt = excluded.salt, hash = excluded.hash, updated_at = excluded.updated_at`, [wedding, salt.toString('hex'), hash.toString('hex'), now]);
  await db.run('delete from sessions where wedding = $1', [wedding]);
}

export async function checkPasscode(db: Db, wedding: string, passcode: string): Promise<'right' | 'wrong' | 'unset'> {
  const [host] = await db.run('select salt, hash from hosts where wedding = $1', [wedding]);
  if (!host) return 'unset';
  return timingSafeEqual(await derive(passcode, Buffer.from(String(host.salt), 'hex')), Buffer.from(String(host.hash), 'hex')) ? 'right' : 'wrong';
}

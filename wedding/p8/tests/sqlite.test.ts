import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { taraIshaan } from '../content/weddings/tara-ishaan.ts';
import { createApp } from '../server/app.ts';
import { serve } from '../server/http.ts';
import { sqlite } from '../server/sqlite.ts';
import { key, rules, yes } from './rules.ts';

const folder = mkdtempSync(join(tmpdir(), 'p8-test-'));
rules('sqlite', async () => ({ db: sqlite(join(folder, 'replies.db')), stop: async () => {} }));

test('replies survive a restart', async () => {
  const again = sqlite(join(folder, 'replies.db'));
  assert.ok(Number((await again.run('select count(*) as n from replies'))[0].n) >= 5);
  await again.close();
});
test('nothing is called saved when storage fails, and it recovers by itself', async () => {
  let broken = true;
  const good = sqlite(':memory:');
  const app = createApp({ weddings: [taraIshaan], now: () => Date.parse('2027-10-01'), db: () => { if (broken) throw new Error('disk full'); return good; } });
  const send = () => app(new Request('http://localhost/api/weddings/tara-ishaan/reply', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...yes, key: key(1), revision: 1 }) }), { ip: '1', secure: false, host: 'localhost' });
  const { error } = console; console.error = () => {};
  const first = await send();
  console.error = error;
  assert.deepEqual([first.status, await first.json()], [503, { error: 'storage' }]);
  broken = false;
  assert.equal((await send()).status, 201);
  await good.close();
});
test('it answers over a real connection, and does not trust an address a guest makes up', async () => {
  const seen: string[] = [], db = sqlite(':memory:'), app = createApp({ weddings: [taraIshaan], now: () => Date.parse('2027-10-01'), db: () => db });
  const server = createServer((request, response) => void serve((req, visitor) => { seen.push(visitor.ip); return app(req, visitor); }, request, response, false)).listen(0);
  const { port } = server.address() as { port: number };
  const send = await fetch(`http://localhost:${port}/api/weddings/tara-ishaan/reply`, { method: 'POST', headers: { 'content-type': 'application/json', origin: `http://localhost:${port}`, 'x-forwarded-for': '6.6.6.6' }, body: JSON.stringify({ ...yes, key: key(1), revision: 1 }) });
  assert.equal(send.status, 201);
  assert.ok(!seen.includes('6.6.6.6'));
  server.close(); await db.close();
});
after(() => rmSync(folder, { recursive: true, force: true }));

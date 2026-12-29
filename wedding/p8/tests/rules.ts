import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { closes } from '../content/time.ts';
import { taraIshaan } from '../content/weddings/tara-ishaan.ts';
import { longNames } from '../content/weddings/long-names.ts';
import { createApp, type App } from '../server/app.ts';
import type { Db } from '../server/db.ts';
import { newPasscode, setPasscode } from '../server/passcode.ts';

let ips = 0;
export const key = (n: number) => n.toString(16).padStart(32, '0');
export const yes = { name: 'Test Guest', attending: true, party: 2, events: ['wedding', 'mehendi'], message: 'See you there', language: 'en' };

/** Every rule of the backend, for whichever database it is given. */
export const rules = (name: Db['kind'], open: () => Promise<{ db: Db; stop: () => Promise<void> }>) => describe(name, () => {
  let db: Db, stop = async () => {}, app: App, clock = Date.parse('2027-10-01T06:00:00Z');
  const passcodes = { 'tara-ishaan': newPasscode(), 'long-names-test': newPasscode() };
  const ask = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}, ip = `10.0.0.${++ips}`) => {
    const response = await app(new Request(`http://localhost${path}`, { method, headers: { ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...headers }, ...(body === undefined ? {} : { body: typeof body === 'string' ? body : JSON.stringify(body) }) }), { ip, secure: true, host: 'localhost' });
    const text = await response.text();
    return { status: response.status, headers: response.headers, text, json: response.headers.get('content-type')?.includes('json') ? JSON.parse(text) : undefined };
  };
  const reply = (body: object, slug = 'tara-ishaan', ip?: string) => ask('POST', `/api/weddings/${slug}/reply`, body, {}, ip);
  const signIn = async (slug: keyof typeof passcodes) => (await ask('POST', `/api/host/${slug}/session`, { passcode: passcodes[slug] })).headers.get('set-cookie')!.split(';')[0];

  before(async () => {
    ({ db, stop } = await open());
    app = createApp({ db: () => db, weddings: [taraIshaan, longNames], now: () => clock });
    assert.deepEqual((await ask('GET', '/api/health')).json, { ok: true, storage: name });
    for (const [slug, passcode] of Object.entries(passcodes)) await setPasscode(db, slug, passcode);
  });
  after(async () => { await db.close(); await stop(); });

  test('a yes is stored and comes back as it was saved', async () => {
    const sent = await reply({ ...yes, key: key(1), revision: 1, message: 'नमस्ते 👨‍👩‍👧\nSee you ' });
    assert.equal(sent.status, 201);
    assert.deepEqual({ ...sent.json.reply, savedAt: 0 }, { name: 'Test Guest', attending: true, party: 2, events: ['mehendi', 'wedding'], message: 'नमस्ते 👨‍👩‍👧\nSee you', revision: 1, savedAt: 0 });
    assert.deepEqual((await ask('GET', '/api/weddings/tara-ishaan/reply', undefined, { 'x-reply-key': key(1) })).json, sent.json);
  });
  test('a no keeps no places', async () => {
    const { json } = await reply({ ...yes, attending: false, key: key(2), revision: 1 });
    assert.deepEqual([json.reply.attending, json.reply.party, json.reply.events], [false, 0, []]);
  });
  test('ten taps at once make one reply', async () => {
    const all = await Promise.all(Array.from({ length: 10 }, () => reply({ ...yes, key: key(3), revision: 5 })));
    assert.ok(all.every(({ status }) => status < 300));
    assert.equal(Number((await db.run('select count(*) as n from replies where wedding = $1', ['tara-ishaan']))[0].n), 3);
  });
  test('a change replaces, and an old send that arrives late does not', async () => {
    assert.equal((await reply({ ...yes, party: 5, key: key(3), revision: 6 })).json.reply.party, 5);
    const late = await reply({ ...yes, party: 1, key: key(3), revision: 5 });
    assert.deepEqual([late.status, late.json.reply.party, late.json.reply.revision], [200, 5, 6]);
  });
  test('wrong replies are refused with the field that is wrong', async () => {
    const cases: [object, string[]][] = [
      [{ name: ' 7 ' }, ['name']], [{ attending: 'yes' }, ['attending']], [{ party: 9 }, ['party']], [{ party: 1.5 }, ['party']], [{ party: '2' }, ['party']],
      [{ events: [] }, ['events']], [{ events: ['wedding', 'ceremony'] }, ['events']], [{ name: '', party: 0 }, ['name', 'party']], [{ key: 'x' }, ['key']], [{ revision: 0 }, ['key']],
    ];
    for (const [change, fields] of cases) {
      const { status, json } = await reply({ ...yes, key: key(4), revision: 1, ...change });
      assert.deepEqual([status, json.fields], [422, fields], JSON.stringify(change));
    }
    assert.equal((await ask('POST', '/api/weddings/tara-ishaan/reply', '{oops')).status, 400);
    assert.equal((await ask('POST', '/api/weddings/tara-ishaan/reply', 'a=1', { 'content-type': 'text/plain' })).status, 415);
    assert.equal((await reply({ ...yes, key: key(4), revision: 1, message: 'x'.repeat(20_000) })).status, 413);
    assert.equal((await reply(yes, 'nobody')).status, 404);
    assert.equal((await ask('POST', '/api/weddings/tara-ishaan/reply', { ...yes, key: key(4), revision: 1 }, { origin: 'https://elsewhere.example' })).status, 403);
    assert.equal((await ask('GET', '/api/weddings/tara-ishaan/reply', undefined, { 'x-reply-key': key(4) })).json.reply, null);
  });
  test('hidden and reordering marks are taken out', async () => {
    const { json } = await reply({ ...yes, name: 'A\u0000sha\u202e  Test', key: key(5), revision: 1, message: 'y'.repeat(700) });
    assert.deepEqual([json.reply.name, json.reply.message.length], ['A sha Test', 600]);
  });
  test('the hosts see totals, and only of their own wedding', async () => {
    await reply({ ...yes, name: '=HYPERLINK("x")', events: ['ceremony'], party: 4, key: key(1), revision: 1, message: 'Other "wedding"' }, 'long-names-test');
    const first = await signIn('tara-ishaan'), second = await signIn('long-names-test');
    const list = await ask('GET', '/api/host/tara-ishaan/replies', undefined, { cookie: first });
    assert.deepEqual(list.json.totals, { yes: 3, no: 1, people: 9, events: { supper: 0, mehendi: 9, sangeet: 0, wedding: 9, dinner: 0 } });
    assert.equal(list.json.replies.length, 4);
    assert.ok(!list.text.includes('HYPERLINK') && !list.text.includes('key_hash'));
    const file = await ask('GET', '/api/host/tara-ishaan/replies.csv', undefined, { cookie: first });
    assert.match(file.headers.get('content-disposition')!, /tara-ishaan-replies-2027-10-01\.csv/);
    assert.equal(file.text.trim().split('\r\n').length, 5);
    assert.ok(!file.text.includes('Other'));
    const other = await ask('GET', '/api/host/long-names-test/replies.csv', undefined, { cookie: second });
    assert.ok(other.text.includes(`"'=HYPERLINK(""x"")"`) && !other.text.includes('Test Guest'));
    // A pass for one wedding, under the other one's name, opens nothing.
    const borrowed = first.replace('host-tara-ishaan', 'host-long-names-test');
    assert.equal((await ask('GET', '/api/host/long-names-test/replies', undefined, { cookie: borrowed })).status, 401);
    const [{ id }] = list.json.replies;
    assert.equal((await ask('DELETE', `/api/host/long-names-test/replies/${id}`, undefined, { cookie: second })).status, 404);
    assert.equal((await ask('DELETE', `/api/host/tara-ishaan/replies/${id}`, undefined, { cookie: first })).status, 200);
    assert.equal((await ask('GET', '/api/host/tara-ishaan/replies', undefined, { cookie: first })).json.replies.length, 3);
  });
  test('nobody else gets in', async () => {
    for (const path of ['replies', 'replies.csv']) assert.equal((await ask('GET', `/api/host/tara-ishaan/${path}`)).status, 401);
    assert.equal((await ask('POST', '/api/host/tara-ishaan/session', { passcode: passcodes['long-names-test'] })).status, 401);
    const tries = [];
    for (let i = 0; i < 9; i++) tries.push((await ask('POST', '/api/host/tara-ishaan/session', { passcode: 'wrong-guess' }, {}, '10.9.9.9')).status);
    assert.deepEqual([tries[7], tries[8]], [401, 429]);
    assert.equal((await ask('POST', '/api/host/tara-ishaan/session', { passcode: passcodes['tara-ishaan'] }, {}, '10.9.9.9')).status, 429);
  });
  test('signing out, a new passcode and time all end a session', async () => {
    const see = async (cookie: string) => (await ask('GET', '/api/host/tara-ishaan/replies', undefined, { cookie })).status;
    const a = await signIn('tara-ishaan');
    const made = await ask('POST', '/api/host/tara-ishaan/session', { passcode: passcodes['tara-ishaan'] });
    assert.match(made.headers.get('set-cookie')!, /Path=\/api\/host\/tara-ishaan; HttpOnly; SameSite=Strict; Max-Age=43200; Secure/);
    assert.equal(await see(a), 200);
    await ask('DELETE', '/api/host/tara-ishaan/session', undefined, { cookie: a });
    assert.equal(await see(a), 401);
    const b = await signIn('tara-ishaan');
    await setPasscode(db, 'tara-ishaan', passcodes['tara-ishaan']);
    assert.equal(await see(b), 401);
    const c = await signIn('tara-ishaan');
    clock += 13 * 3600_000;
    assert.equal(await see(c), 401);
  });
  test('replies close at the end of the last day at the wedding', async () => {
    const was = clock;
    clock = Date.parse('2027-11-07T23:59:30+05:30');
    assert.equal((await reply({ ...yes, key: key(6), revision: 1 })).status, 201);
    clock = closes(taraIshaan) + 1;
    assert.equal(clock, Date.parse('2027-11-08T00:00:00+05:30'));
    assert.deepEqual([(await reply({ ...yes, key: key(7), revision: 1 })).json.error, (await reply({ ...yes, key: key(6), revision: 2 })).status], ['closed', 403]);
    clock = was;
  });
  test('a flood from one address is stopped, and others still get through', async () => {
    let refused = 0;
    for (let i = 0; i < 65; i++) if ((await reply({ ...yes, key: key(100), revision: i + 1 }, 'tara-ishaan', '10.8.8.8')).status === 429) refused++;
    assert.equal(refused, 5);
    assert.equal((await reply({ ...yes, key: key(8), revision: 1 })).status, 201);
  });
});

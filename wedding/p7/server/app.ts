import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { closes, format } from '../content/time.ts';
import type { Wedding } from '../content/types.ts';
import { prepare, type Db, type Row } from './db.ts';
import { spreadsheet } from './export.ts';
import { checkPasscode } from './passcode.ts';
import { readReply } from './reply.ts';

const MINUTE = 60_000, SESSION = 12 * 60 * MINUTE;
const sha = (text: string) => createHash('sha256').update(text).digest('hex');

class Refusal extends Error {
  status: number;
  code: string;
  more: object;
  constructor(status: number, code: string, more: object = {}) { super(code); this.status = status; this.code = code; this.more = more; }
}

const answer = (status: number, body: object, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });

async function readBody(request: Request) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) throw new Refusal(415, 'json');
  let size = 0, text = '';
  const decoder = new TextDecoder();
  for await (const piece of request.body ?? []) {
    if ((size += piece.length) > 16_000) throw new Refusal(413, 'long');
    text += decoder.decode(piece, { stream: true });
  }
  try {
    const body = JSON.parse(text + decoder.decode());
    if (body && typeof body === 'object' && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch { /* Answered below. */ }
  throw new Refusal(400, 'json');
}

/** What a guest may see of their own reply. */
const mine = (row: Row) => ({
  name: row.name, attending: Boolean(row.attending), party: row.party, events: String(row.events).split(',').filter(Boolean),
  message: row.message, revision: Number(row.revision), savedAt: Number(row.updated_at),
});

interface Options { db: () => Db | Promise<Db>; weddings: Wedding[]; now?: () => number }
export interface Visitor { ip: string; secure: boolean; host: string }

/** The whole backend as one function: a request goes in and a response comes out, wherever it runs. */
export function createApp({ db: open, weddings, now = Date.now }: Options) {
  let ready: Promise<{ db: Db; salt: string }> | undefined;
  const storage = () => ready ??= (async () => {
    const db = await prepare(await open());
    await db.run("insert into settings (name, value) values ('salt', $1) on conflict (name) do nothing", [randomBytes(16).toString('hex')]);
    return { db, salt: String((await db.run("select value from settings where name = 'salt'"))[0].value) };
  })().catch((error) => { ready = undefined; throw error; });

  /** Counts one try, and refuses when there were too many. Addresses are only kept scrambled, and for a day. */
  async function limit(what: string, visitor: Visitor, most: number, minutes: number) {
    const { db, salt } = await storage();
    const bucket = `${what}:${sha(salt + visitor.ip).slice(0, 32)}`, at = now();
    await db.run('delete from attempts where made_at < $1', [at - 24 * 60 * MINUTE]);
    await db.run('insert into attempts (bucket, made_at) values ($1, $2)', [bucket, at]);
    const [row] = await db.run('select count(*) as made from attempts where bucket = $1 and made_at > $2', [bucket, at - minutes * MINUTE]);
    if (Number(row.made) > most) throw new Refusal(429, 'many');
    return () => db.run('delete from attempts where bucket = $1', [bucket]);
  }

  async function guest(request: Request, wedding: Wedding, visitor: Visitor) {
    if (request.method === 'GET') {
      const key = request.headers.get('x-reply-key') ?? '';
      if (!/^[0-9a-f]{32}$/.test(key)) throw new Refusal(422, 'invalid', { fields: ['key'] });
      const { db } = await storage();
      const [row] = await db.run('select * from replies where wedding = $1 and key_hash = $2', [wedding.slug, sha(key)]);
      return answer(200, { reply: row ? mine(row) : null });
    }
    if (request.method !== 'POST') throw new Refusal(405, 'method');
    const body = await readBody(request);
    const { key, revision } = body;
    if (typeof key !== 'string' || !/^[0-9a-f]{32}$/.test(key) || !Number.isSafeInteger(revision) || (revision as number) < 1) throw new Refusal(422, 'invalid', { fields: ['key'] });
    const read = readReply(body, wedding);
    if ('wrong' in read) throw new Refusal(422, 'invalid', { fields: read.wrong });
    if (now() > closes(wedding)) throw new Refusal(403, 'closed');
    await limit(`reply:${wedding.slug}`, visitor, 60, 10);

    const { db } = await storage();
    const { reply } = read, at = now(), keyHash = sha(key);
    const [found] = await db.run('select count(*) as held, max(case when key_hash = $2 then 1 else 0 end) as known from replies where wedding = $1', [wedding.slug, keyHash]);
    if (Number(found.held) >= 5000 && !Number(found.known)) throw new Refusal(429, 'many');
    // The key belongs to one guest's browser. The same send twice changes nothing, and an old one that arrives late cannot undo a newer one.
    const [saved] = await db.run(`insert into replies (id, wedding, key_hash, revision, name, name_key, attending, party, events, message, language, created_at, updated_at)
      values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $12)
      on conflict (wedding, key_hash) do update set revision = excluded.revision, name = excluded.name, name_key = excluded.name_key, attending = excluded.attending,
        party = excluded.party, events = excluded.events, message = excluded.message, language = excluded.language, updated_at = excluded.updated_at
      where excluded.revision > replies.revision returning *`, [
      randomUUID(), wedding.slug, keyHash, revision as number, reply.name, reply.name.toLocaleLowerCase('en').replace(/[^\p{L}\p{M}]/gu, ''),
      reply.attending ? 1 : 0, reply.party, reply.events.join(','), reply.message, reply.language, at]);
    const row = saved ?? (await db.run('select * from replies where wedding = $1 and key_hash = $2', [wedding.slug, keyHash]))[0];
    return answer(saved && Number(saved.created_at) === at ? 201 : 200, { reply: mine(row) });
  }

  async function host(request: Request, wedding: Wedding, path: string[], visitor: Visitor) {
    const { db } = await storage();
    const cookie = `host-${wedding.slug}`;
    const setCookie = (value: string, seconds: number) => `${cookie}=${value}; Path=/api/host/${wedding.slug}; HttpOnly; SameSite=Strict; Max-Age=${seconds}${visitor.secure ? '; Secure' : ''}`;
    const token = request.headers.get('cookie')?.split(/; */).find((part) => part.startsWith(`${cookie}=`))?.slice(cookie.length + 1) ?? '';
    const route = `${request.method} ${path[0] ?? ''}`;

    if (route === 'POST session') {
      const { passcode } = await readBody(request);
      if (typeof passcode !== 'string' || passcode.length > 200) throw new Refusal(422, 'invalid');
      const forget = await limit(`host:${wedding.slug}`, visitor, 8, 15);
      const result = await checkPasscode(db, wedding.slug, passcode);
      if (result === 'unset') throw new Refusal(409, 'unset');
      if (result === 'wrong') throw new Refusal(401, 'wrong');
      await forget();
      const fresh = randomBytes(32).toString('hex');
      await db.run('delete from sessions where expires_at < $1', [now()]);
      await db.run('insert into sessions (token_hash, wedding, expires_at) values ($1, $2, $3)', [sha(fresh), wedding.slug, now() + SESSION]);
      return answer(200, { ok: true }, { 'set-cookie': setCookie(fresh, SESSION / 1000) });
    }

    // The wedding is part of the question, so a session for one wedding opens nothing of another.
    const [session] = /^[0-9a-f]{64}$/.test(token) ? await db.run('select 1 as ok from sessions where token_hash = $1 and wedding = $2 and expires_at > $3', [sha(token), wedding.slug, now()]) : [];
    if (!session) throw new Refusal(401, 'signed-out');

    if (route === 'DELETE session') {
      await db.run('delete from sessions where token_hash = $1', [sha(token)]);
      return answer(200, { ok: true }, { 'set-cookie': setCookie('', 0) });
    }
    if (route === 'DELETE replies' && path[1]) {
      const gone = await db.run('delete from replies where id = $1 and wedding = $2 returning id', [path[1], wedding.slug]);
      if (!gone.length) throw new Refusal(404, 'missing');
      return answer(200, { ok: true });
    }
    const rows = () => db.run('select * from replies where wedding = $1 order by updated_at desc, id', [wedding.slug]);
    if (route === 'GET replies' && !path[1]) {
      const all = await rows();
      const names = new Map<string, number>();
      for (const { name_key } of all) names.set(String(name_key), (names.get(String(name_key)) ?? 0) + 1);
      const coming = all.filter((row) => row.attending);
      const people = (list: Row[]) => list.reduce((sum, row) => sum + Number(row.party), 0);
      return answer(200, {
        totals: {
          yes: coming.length, no: all.length - coming.length, people: people(coming),
          events: Object.fromEntries(wedding.events.map(({ id }) => [id, people(coming.filter((row) => String(row.events).split(',').includes(id)))])),
        },
        replies: all.map((row) => ({ id: row.id, ...mine(row), createdAt: Number(row.created_at), sameName: names.get(String(row.name_key))! > 1 })),
      });
    }
    if (route === 'GET replies.csv') {
      const day = format(now(), wedding.timezone, 'en', { year: 'numeric', month: '2-digit', day: '2-digit' }).split('/').reverse().join('-');
      return new Response(spreadsheet(wedding, await rows()), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${wedding.slug}-replies-${day}.csv"`, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
    }
    throw new Refusal(404, 'missing');
  }

  return async function handle(request: Request, visitor: Visitor): Promise<Response> {
    try {
      const [, area, slug, ...path] = new URL(request.url).pathname.split('/').filter(Boolean);
      if (area === 'health' && !slug) {
        const { db } = await storage();
        await db.run('select 1 as ok');
        return answer(200, { ok: true, storage: db.kind });
      }
      const wedding = weddings.find((each) => each.slug === slug);
      if (!wedding) throw new Refusal(404, 'missing');
      const origin = request.headers.get('origin');
      if (request.method !== 'GET' && origin && (!URL.canParse(origin) || new URL(origin).host !== visitor.host)) throw new Refusal(403, 'origin');
      if (area === 'weddings' && path[0] === 'reply' && path.length === 1) return await guest(request, wedding, visitor);
      if (area === 'host') return await host(request, wedding, path, visitor);
      throw new Refusal(404, 'missing');
    } catch (error) {
      if (error instanceof Refusal) return answer(error.status, { error: error.code, ...error.more });
      // Only the reason goes to the log, never what a guest wrote.
      console.error(`[api] ${new Date().toISOString()} ${error instanceof Error ? `${error.name}: ${error.message.split('\n')[0].slice(0, 200)}` : 'unknown'}`);
      return answer(503, { error: 'storage' });
    }
  };
}
export type App = ReturnType<typeof createApp>;

// The invitation's own small server. Replies are kept in data/replies.json and never leave this folder.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const MEALS = ['', 'Vegetarian', 'Non-vegetarian', 'Vegan'];

/** Used by Vite, by its preview and by the production server. */
export function createApi(folder = process.env.DATA_DIR || fileURLToPath(new URL('../data/', import.meta.url))) {
  const file = `${folder.replace(/[\\/]$/, '')}/replies.json`;
  let store = { replies: {}, fireflies: 0 };
  try {
    store = { ...store, ...JSON.parse(readFileSync(file, 'utf8')) };
  } catch (error) {
    // A missing file is a fresh start. A damaged one must not be overwritten.
    if (error.code !== 'ENOENT') throw error;
  }
  const save = () => {
    mkdirSync(folder, { recursive: true });
    writeFileSync(`${file}.new`, JSON.stringify(store, null, 2));
    renameSync(`${file}.new`, file);
  };
  /** Only totals are shared with guests. */
  const totals = () => ({ boats: Object.values(store.replies).filter((reply) => reply.coming).length, fireflies: store.fireflies });

  const recent = new Map();
  const tooMany = (who) => {
    const now = Date.now();
    if (recent.size > 5000) recent.clear();
    const times = (recent.get(who) ?? []).filter((at) => now - at < 60_000);
    times.push(now);
    recent.set(who, times);
    return times.length > 40;
  };

  const text = (value, longest) => (typeof value === 'string' ? value.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, longest) : '');
  const actions = {
    reply(body) {
      const name = text(body.name, 80);
      if (!/^[0-9a-f]{32}$/.test(body.id) || !name || typeof body.coming !== 'boolean') return false;
      if (!store.replies[body.id] && Object.keys(store.replies).length >= 5000) return false;
      const { coming } = body;
      store.replies[body.id] = {
        name, coming,
        guests: coming ? Math.min(10, Math.max(1, Math.round(Number(body.guests)) || 1)) : 0,
        celebrations: coming && Array.isArray(body.celebrations) ? body.celebrations.slice(0, 12).map((c) => text(c, 60)).filter(Boolean) : [],
        meal: coming && MEALS.includes(body.meal) ? body.meal : '',
        note: text(body.note, 600),
        at: new Date().toISOString(),
      };
      return true;
    },
    fireflies(body) {
      const count = Math.round(Number(body.count));
      if (!(count > 0)) return false;
      store.fireflies += Math.min(60, count);
      return true;
    },
  };

  return (request, response, next) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    if (!pathname.startsWith('/api/')) return next();
    const answer = (status, body) => {
      response.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      response.end(JSON.stringify(body));
    };
    const action = pathname.slice(5);
    if (action === 'shared' && request.method === 'GET') return answer(200, totals());
    if (!Object.hasOwn(actions, action) || request.method !== 'POST') return answer(404, { error: 'Not found' });
    if (!String(request.headers['content-type']).startsWith('application/json')) return answer(415, { error: 'Send JSON' });
    if (tooMany(request.socket.remoteAddress)) return answer(429, { error: 'Too many requests. Try again in a minute.' });
    let raw = '';
    request.setEncoding('utf8');
    request.on('data', (piece) => {
      raw += piece;
      if (raw.length > 8000) { answer(413, { error: 'Too long' }); request.destroy(); }
    });
    request.on('end', () => {
      if (response.writableEnded) return;
      try {
        const body = JSON.parse(raw);
        if (!body || typeof body !== 'object' || !actions[action](body)) return answer(400, { error: 'Something is missing' });
        save();
        answer(200, totals());
      } catch (error) {
        if (error instanceof SyntaxError) return answer(400, { error: 'Not JSON' });
        console.error(error);
        answer(500, { error: 'The reply could not be saved' });
      }
    });
  };
}

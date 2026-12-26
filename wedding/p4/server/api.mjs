import http from 'node:http';
import https from 'node:https';

// Used by Vite, preview and the production server.
export function createApi(base = process.env.P1_API_URL || 'http://127.0.0.1:4000') {
  const target = new URL(base);
  const client = target.protocol === 'https:' ? https : http;
  return (request, response, next) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    if (!pathname.startsWith('/api/')) return next();
    if (!/^\/api\/(shared|wish|reply|blessings)$/.test(pathname)) {
      response.writeHead(404).end();
      return;
    }
    const upstream = client.request(target, {
      path: '/api/p4/' + pathname.slice(5),
      method: request.method,
      headers: { 'content-type': 'application/json' },
    }, result => {
      response.writeHead(result.statusCode, {
        'content-type': result.headers['content-type'] || 'application/json',
        'cache-control': 'no-store',
      });
      result.pipe(response);
    });
    upstream.setTimeout(10000, () => upstream.destroy(new Error('P1 timeout')));
    upstream.on('error', () => {
      if (response.headersSent) return response.destroy();
      response.writeHead(502, { 'content-type': 'application/json' });
      response.end(JSON.stringify({ error: 'P1 backend unavailable' }));
    });
    request.pipe(upstream);
  };
}

import type { IncomingMessage, ServerResponse } from 'node:http';
import { Readable } from 'node:stream';
import type { ReadableStream } from 'node:stream/web';
import type { App } from './app.ts';

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)?.split(',')[0].trim();

/** Lets Node's own server, Vite and Vercel all use the same backend. Set `proxied` only behind a proxy that writes these headers itself. */
export async function serve(app: App, request: IncomingMessage, response: ServerResponse, proxied: boolean) {
  const { headers, method = 'GET' } = request;
  const secure = (proxied && first(headers['x-forwarded-proto']) === 'https') || 'encrypted' in request.socket;
  const host = (proxied && first(headers['x-forwarded-host'])) || headers.host || 'localhost';
  const list = Object.entries(headers).filter(([name]) => !name.startsWith(':')).map(([name, value]) => [name, Array.isArray(value) ? value.join(', ') : value ?? ''] as [string, string]);
  const answer = await app(new Request(new URL(request.url ?? '/', `http${secure ? 's' : ''}://${host}`), {
    method, headers: list,
    ...(method === 'GET' || method === 'HEAD' ? {} : { body: Readable.toWeb(request) as ReadableStream<Uint8Array>, duplex: 'half' }),
  } as RequestInit), { ip: (proxied && first(headers['x-forwarded-for'])) || request.socket.remoteAddress || '', secure, host });
  response.writeHead(answer.status, Object.fromEntries(answer.headers));
  response.end(Buffer.from(await answer.arrayBuffer()));
}

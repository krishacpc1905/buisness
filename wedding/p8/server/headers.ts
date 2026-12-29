import { createHash } from 'node:crypto';
import { FIRST } from '../tools/pages.ts';

const POLICY = [
  "default-src 'self'", `script-src 'self' 'sha256-${createHash('sha256').update(FIRST).digest('base64')}'`,
  // The small coloured squares beside "Wear" carry their colour in the page.
  "style-src 'self' 'unsafe-inline'", "img-src 'self' data:", "font-src 'self'", "connect-src 'self'",
  // The map, once a guest asks for it.
  'frame-src https://www.google.com', "frame-ancestors 'none'", "base-uri 'none'", "form-action 'self'", "object-src 'none'",
].join('; ');

/** What every page is sent with. */
export const PAGE_HEADERS: Record<string, string> = {
  'content-security-policy': POLICY, 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin', 'permissions-policy': 'camera=(), microphone=(), geolocation=()',
};

export interface Reply {
  name: string;
  coming: boolean;
  guests: number;
  celebrations: string[];
  meal: string;
  note: string;
}

export interface Shared {
  /** Petals showered by every guest so far. */
  blessings: number;
  /** Replies that said yes. */
  lamps: number;
  wall: string[];
}

/** What all guests share. Undefined until the server has answered. */
export const shared: { now?: Shared } = {};

const KEY = 'lake-palace-reply';

const read = <T>(key: string): T | undefined => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? undefined;
  } catch {
    return undefined;
  }
};

export const savedReply = () => read<{ id: string; reply: Reply }>(KEY);

async function call(path: string, body?: unknown) {
  const response = await fetch(`/api/${path}`, body === undefined ? {} : {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`The server answered ${response.status}`);
  shared.now = (await response.json()) as Shared;
}

export const loadShared = () => call('shared').catch(() => undefined);

/** Resolves only when the server has the reply. Sending again changes the same reply. */
export async function sendReply(reply: Reply) {
  const id = savedReply()?.id ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
  await call('reply', { id, ...reply });
  try {
    localStorage.setItem(KEY, JSON.stringify({ id, reply }));
  } catch {
    // Private windows may refuse. The reply is on the server all the same.
  }
}

export const sendWish = (text: string) => call('wish', { text });

let waiting = 0;
let timer = 0;
/** Counts petals at once and tells the server in small batches. */
export function countBlessing() {
  waiting++;
  if (timer) return;
  timer = window.setTimeout(() => {
    timer = 0;
    const count = waiting;
    waiting = 0;
    call('blessings', { count }).catch(() => undefined);
  }, 1200);
}

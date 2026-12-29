export interface Reply {
  name: string;
  coming: boolean;
  guests: number;
  celebrations: string[];
  meal: string;
  note: string;
}

export interface Shared {
  /** Replies that said yes: one lamp on the river for each. */
  lamps: number;
}

/** A copy to look at, without a server: nothing a visitor writes is sent or saved. */
export const demo: boolean = import.meta.env.DEMO;

/** What all guests share. Undefined until the server has answered. */
export const shared: { now?: Shared } = {};

const KEY = 'ayodhya-reply';

const read = <T>(key: string): T | undefined => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? undefined;
  } catch {
    return undefined;
  }
};

interface Saved { id: string; reply: Reply }
/** Also kept here, for private windows that refuse to store it. */
let mine = demo ? undefined : read<Saved>(KEY);
export const savedReply = () => mine;

const listeners: ((reply: Reply) => void)[] = [];
/** Hears when the guest's reply has reached the server. */
export const onReply = (heard: (reply: Reply) => void) => { listeners.push(heard); };

async function call(path: string, body?: unknown) {
  const response = await fetch(`/api/${path}`, body === undefined ? {} : {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`The server answered ${response.status}`);
  shared.now = (await response.json()) as Shared;
}

export const loadShared = async () => { if (!demo) await call('shared').catch(() => undefined); };

const id = mine?.id ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

/** Resolves only when the server has the reply. Sending again changes the same reply. */
export async function sendReply(reply: Reply) {
  if (!demo) await call('reply', { id, ...reply });
  mine = { id, reply };
  try {
    if (!demo) localStorage.setItem(KEY, JSON.stringify(mine));
  } catch {
    // Private windows may refuse. The reply is on the server all the same.
  }
  listeners.forEach((heard) => heard(reply));
}

import type { Lang } from '../content/types.ts';
import type { Words } from '../content/words.ts';

export const $ = <E extends HTMLElement = HTMLElement>(selector: string, inside: ParentNode = document) => inside.querySelector<E>(selector)!;
export const $$ = <E extends HTMLElement = HTMLElement>(selector: string, inside: ParentNode = document) => [...inside.querySelectorAll<E>(selector)];
export const root = document.documentElement;

export interface Info {
  slug: string; lang: Lang; words: Words; zone: string; closes: number; maxParty: number; names: string[]; ends: number; demo: boolean;
  main: { title: string; start: number; end: number; time: string; venue: string; map: string };
  events: Record<string, string>;
}
const read = (): Info => JSON.parse($('#wedding').textContent!);
/** What the page knows about the wedding, in the language it shows now. */
export let info = read();
const listeners: (() => void)[] = [];
/** Runs now, and again whenever the language changes. */
export function always(run: () => void) { listeners.push(run); run(); }
export function changed() { info = read(); for (const run of listeners) run(); }

/** While working on the site, ?now=2028-02-14T09:00 shows the page as it will be then. */
const shift = import.meta.env.DEV && new URLSearchParams(location.search).get('now');
const ahead = shift ? Date.parse(shift) - Date.now() : 0;
export const now = () => Date.now() + ahead;

const less = matchMedia('(prefers-reduced-motion: reduce)');
/** True when a guest asked their phone, or this page, for less motion. */
export const calm = () => less.matches || root.classList.contains('still');

/** Remembers small things. A browser that forbids it only forgets them. */
const box = (kind: 'localStorage' | 'sessionStorage') => ({
  get(name: string): string | null { try { return window[kind].getItem(`press:${info.slug}:${name}`); } catch { return null; } },
  set(name: string, value: string | null) { try { if (value === null) window[kind].removeItem(`press:${info.slug}:${name}`); else window[kind].setItem(`press:${info.slug}:${name}`, value); } catch { /* Private windows may refuse. */ } },
});
export const kept = box('localStorage'), draft = box('sessionStorage');

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, more: Partial<Record<string, string>> = {}, ...inside: (Node | string)[]) {
  const made = document.createElement(tag);
  for (const [name, value] of Object.entries(more)) if (value !== undefined) made.setAttribute(name, value);
  made.append(...inside);
  return made;
}

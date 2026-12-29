import assert from 'node:assert/strict';
import { test } from 'node:test';
import { weddings } from '../content/index.ts';
import { guestPages } from '../tools/pages.ts';

// The language switch puts the words of one page into the other by their order.
for (const wedding of weddings) test(`${wedding.slug}: the pages in all languages have the same pieces in the same order`, () => {
  const shape = (html: string) => [...html.matchAll(/<([a-z0-9]+)\b[^>]*?\sdata-(t|a)\b(?:="([^"]*)")?[^>]*>/g)].map(([, tag, kind, names = '']) => `${tag} ${kind} ${names}`);
  const [first, ...others] = guestPages(wedding, '').map((page) => ({ lang: page.lang, shape: shape(page.body) }));
  assert.ok(first.shape.length > 40);
  for (const other of others) assert.deepEqual(other.shape, first.shape, `${other.lang} differs from ${first.lang}`);
});

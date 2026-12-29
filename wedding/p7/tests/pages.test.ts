import assert from 'node:assert/strict';
import { test } from 'node:test';
import { weddings } from '../content/index.ts';
import { wordsFor } from '../content/words.ts';
import { guestPages } from '../tools/pages.ts';

// The language switch puts the words of one page into the other by their order.
for (const wedding of weddings) for (const demo of [false, true]) test(`${wedding.slug}: the ${demo ? 'demo ' : ''}pages in all languages have the same pieces in the same order`, () => {
  const shape = (html: string) => [...html.matchAll(/<([a-z0-9]+)\b[^>]*?\sdata-(t|a)\b(?:="([^"]*)")?[^>]*>/g)].map(([, tag, kind, names = '']) => `${tag} ${kind} ${names}`);
  const [first, ...others] = guestPages(wedding, '', demo).map((page) => ({ lang: page.lang, shape: shape(page.body) }));
  assert.ok(first.shape.length > 40);
  for (const other of others) assert.deepEqual(other.shape, first.shape, `${other.lang} differs from ${first.lang}`);
});

test('a demo never says that a reply is kept, and the real page never says that it is not', () => {
  for (const lang of ['en', 'hi'] as const) {
    const real = wordsFor(lang), demo = wordsFor(lang, true);
    for (const name of ['replyBy', 'privateNote', 'savedYes', 'savedNo', 'savedYesLine', 'savedOneLine', 'savedNoLine'] as const) assert.notEqual(demo[name], real[name], `${lang} ${name}`);
    const page = (isDemo: boolean) => guestPages(weddings[0], '', isDemo).find((each) => each.lang === lang)!.body;
    assert.ok(page(true).includes(demo.replyBy) && !page(true).includes(real.privateNote));
    assert.ok(!page(false).includes(demo.replyBy) && page(false).includes(real.privateNote));
  }
});

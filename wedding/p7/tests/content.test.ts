import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calendarFile } from '../content/calendar.ts';
import { weddings } from '../content/index.ts';
import { closes, moment, timesOf } from '../content/time.ts';
import type { Wedding } from '../content/types.ts';
import { problems } from '../content/validate.ts';

const [first, second] = weddings;
const broken = (change: (wedding: Wedding) => void) => { const copy = structuredClone(first); change(copy); return problems(copy, ['marigold']).join('\n'); };

test('both records are complete', () => { for (const wedding of weddings) assert.deepEqual(problems(wedding, ['marigold']), []); });
test('mistakes in a record are named', () => {
  assert.match(broken((w) => { w.events[0].start = '2028-02-30T10:00'; }), /"2028-02-30T10:00" is not a time/);
  assert.match(broken((w) => { w.events[1].id = 'mehendi'; }), /"mehendi" is used twice/);
  assert.match(broken((w) => { w.events[1].venue = 'moon'; }), /at "moon", which is not one of the venues/);
  assert.match(broken((w) => { w.venues[0].map = 'maps.google.com'; }), /is not an https link/);
  assert.match(broken((w) => { w.primary = 'party'; }), /primary event "party"/);
  assert.match(broken((w) => { delete w.couple[1].name.hi; }), /Name 2 has no text in "hi"/);
  assert.match(broken((w) => { w.events[0].end = '2028-02-12T15:00'; }), /ends before it starts/);
  assert.match(broken((w) => { w.rsvp.deadline = '2028-02-14'; }), /replies close after/);
  assert.match(broken((w) => { w.rsvp.deadline = 'soon'; }), /"soon" is not a day/);
  assert.match(broken((w) => { w.timezone = 'Jaipur'; }), /"Jaipur" is not a timezone/);
  assert.match(broken((w) => { w.theme = 'stars'; }), /no theme "stars"/);
  assert.match(problems(first, ['marigold'], () => false).join(), /palace\.webp does not exist/);
});
test('local times become the right moments, also when the clocks change', () => {
  assert.equal(moment('2028-02-14T10:30', 'Asia/Kolkata'), Date.parse('2028-02-14T05:00:00Z'));
  assert.equal(moment('2028-03-26T02:30', 'Europe/London'), Date.parse('2028-03-26T01:30:00Z'));
  assert.equal(moment('2028-07-01T09:00', 'America/New_York'), Date.parse('2028-07-01T13:00:00Z'));
  assert.equal(new Date(closes(first)).toISOString(), '2028-01-20T18:29:59.999Z');
});
test('calendar files hold the same times as the page', () => {
  for (const wedding of [first, second]) for (const lang of wedding.languages) {
    const file = calendarFile(wedding, wedding.events, lang);
    assert.ok(file.split('\r\n').every((line) => new TextEncoder().encode(line).length <= 75));
    const starts = [...file.matchAll(/DTSTART(;TZID=[^:]+)?:(\d{8}T\d{6})(Z?)/g)].filter(([, , at]) => !at.startsWith('1970'));
    assert.equal(starts.length, wedding.events.length);
    starts.forEach(([, zone, at, utc], i) => {
      const iso = at.replace(/(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)/, '$1-$2-$3T$4:$5');
      assert.equal(utc ? Date.parse(`${iso}Z`) : moment(iso, zone.slice(6)), timesOf(wedding.events[i], wedding).start);
    });
    assert.equal(new Set(file.match(/UID:.*/g)).size, wedding.events.length);
  }
});

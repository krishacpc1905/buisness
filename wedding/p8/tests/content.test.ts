import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calendarFile } from '../content/calendar.ts';
import { weddings } from '../content/index.ts';
import { moon } from '../content/moon.ts';
import { closes, moment, timesOf } from '../content/time.ts';
import type { Wedding } from '../content/types.ts';
import { problems } from '../content/validate.ts';
import { dayInStars } from '../themes/stars/figures.ts';

const [first, second] = weddings;
const broken = (change: (wedding: Wedding) => void) => { const copy = structuredClone(first); change(copy); return problems(copy, ['stars']).join('\n'); };

test('both records are complete', () => { for (const wedding of weddings) assert.deepEqual(problems(wedding, ['stars']), []); });
test('mistakes in a record are named', () => {
  assert.match(broken((w) => { w.events[0].start = '2028-02-30T10:00'; }), /"2028-02-30T10:00" is not a time/);
  assert.match(broken((w) => { w.events[1].id = 'supper'; }), /"supper" is used twice/);
  assert.match(broken((w) => { w.events[1].venue = 'mars'; }), /at "mars", which is not one of the venues/);
  assert.match(broken((w) => { w.venues[0].map = 'maps.google.com'; }), /is not an https link/);
  assert.match(broken((w) => { w.primary = 'party'; }), /primary event "party"/);
  assert.match(broken((w) => { delete w.couple[1].name.hi; }), /Name 2 has no text in "hi"/);
  assert.match(broken((w) => { w.events[0].end = '2027-12-10T15:00'; }), /ends before it starts/);
  assert.match(broken((w) => { w.rsvp.deadline = '2027-12-12'; }), /replies close after/);
  assert.match(broken((w) => { w.rsvp.deadline = 'soon'; }), /"soon" is not a day/);
  assert.match(broken((w) => { w.timezone = 'Bhuj'; }), /"Bhuj" is not a timezone/);
  assert.match(broken((w) => { w.theme = 'sea'; }), /no theme "sea"/);
  assert.match(problems(first, ['stars'], () => false).join(), /shore\.webp does not exist/);
});
test('local times become the right moments, also when the clocks change', () => {
  assert.equal(moment('2028-02-14T10:30', 'Asia/Kolkata'), Date.parse('2028-02-14T05:00:00Z'));
  assert.equal(moment('2028-03-26T02:30', 'Europe/London'), Date.parse('2028-03-26T01:30:00Z'));
  assert.equal(moment('2028-07-01T09:00', 'America/New_York'), Date.parse('2028-07-01T13:00:00Z'));
  assert.equal(new Date(closes(first)).toISOString(), '2027-11-07T18:29:59.999Z');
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
test('the moon is as full as it really was', () => {
  const at = (iso: string) => moon(Date.parse(iso));
  assert.ok(at('2024-12-15T09:02:00Z').lit > 0.995 && at('2024-12-01T06:21:00Z').lit < 0.005);
  assert.ok(Math.abs(at('2024-12-08T15:27:00Z').lit - 0.5) < 0.02 && at('2024-12-08T15:27:00Z').growing);
  assert.ok(Math.abs(at('2024-12-22T22:18:00Z').lit - 0.5) < 0.02 && !at('2024-12-22T22:18:00Z').growing);
});
test('every day of a month can be drawn: on the moon, in the middle, with stars a finger can tell apart', () => {
  for (let day = 1; day <= 31; day++) {
    const strokes = dayInStars(day), points = strokes.flat(), stars = [...new Map(points.map((point) => [point.join(), point])).values()];
    assert.equal(strokes.length, String(day).length);
    for (const [x, y] of points) assert.ok(Math.hypot(x - 50, y - 50) < 43, `${day}: ${x}, ${y} is too near the edge`);
    for (const [i, a] of stars.entries()) for (const b of stars.slice(i + 1)) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 7.5, `${day}: ${a} and ${b} touch`);
    const across = points.map(([x]) => x); assert.ok(Math.abs((Math.min(...across) + Math.max(...across)) / 2 - 50) < 3, `${day} is not in the middle`);
  }
});

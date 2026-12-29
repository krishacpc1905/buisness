import { offsetAt } from '../content/time.ts';
import { fill } from '../content/words.ts';
import { $, $$, always, info, now } from './dom.ts';

/** The two midnights around the wedding day, where the wedding is. Working out a time zone is slow, so it is done once and not every second. */
let midnights: [number, number] | undefined;
function weddingDay() {
  const DAY = 864e5, local = (at: number) => at + offsetAt(at, info.zone) * 60_000, first = Math.floor(local(info.main.start) / DAY) * DAY;
  // The clocks may change during the day itself, so each midnight is worked out with its own offset.
  const midnight = (at: number) => at - offsetAt(at - offsetAt(info.main.start, info.zone) * 60_000, info.zone) * 60_000;
  return [midnight(first), midnight(first + DAY)] as [number, number];
}
export function state(): 'before' | 'today' | 'after' {
  const at = now(), [from, until] = (midnights ??= weddingDay());
  return at > info.ends || (at >= until && at > info.main.end) ? 'after' : at >= from ? 'today' : 'before';
}

/** The countdown, the day itself and the time after. It returns what fills in the words. */
export function setUpWhen() {
  const count = $('.count'), line = $('.day-line'), link = $<HTMLAnchorElement>('#day-link'), title = $('#date-title');
  const units = Object.fromEntries($$('[data-unit]').map((each) => [each.dataset.unit, each]));
  let shown = '';
  function tick() {
    const left = Math.max(0, Math.floor((info.main.start - now()) / 1000));
    const parts: Record<string, number> = { days: Math.floor(left / 86400), hours: Math.floor(left / 3600) % 24, minutes: Math.floor(left / 60) % 60, seconds: left % 60 };
    for (const [unit, value] of Object.entries(parts)) { const text = unit === 'days' ? String(value) : String(value).padStart(2, '0'); if (units[unit].textContent !== text) units[unit].textContent = text; }
    if (state() !== shown) words();
  }
  function words() {
    shown = state();
    const { words: w, main } = info;
    count.hidden = shown !== 'before';
    line.hidden = shown === 'before' || (shown === 'today' && now() > main.start);
    title.textContent = shown === 'before' ? w.saved : shown === 'today' ? w.today : w.after;
    $('#count-title').textContent = fill(w.countdown, { event: main.title });
    line.textContent = shown === 'after' ? w.afterLine : fill(w.todayLine, { event: main.title, time: main.time, venue: main.venue });
    link.parentElement!.hidden = shown === 'after';
    if (shown === 'today') { link.href = main.map; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = w.getThere; }
  }
  always(words);
  tick();
  let timer = 0;
  // Counts only while the guest can see it.
  new IntersectionObserver(([entry]) => { clearInterval(timer); if (entry.isIntersecting) { tick(); timer = window.setInterval(tick, 1000); } }).observe($('#date'));
  return words;
}

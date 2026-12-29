import { format, inOrder, say } from '../content/time.ts';
import type { Wedding } from '../content/types.ts';
import type { Row } from './db.ts';

/** A spreadsheet would run a cell that begins like a formula, so those get an apostrophe. */
const cell = (value: unknown) => {
  const text = String(value ?? '');
  return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
};

export function spreadsheet(wedding: Wedding, rows: Row[]) {
  const lang = wedding.languages[0], events = inOrder(wedding);
  const when = (at: unknown) => format(Number(at), wedding.timezone, 'en', { dateStyle: 'medium', timeStyle: 'short' });
  const lines = [
    ['Name', 'Coming', 'People', ...events.map((event) => say(event.title, lang)), 'Message', 'Language', 'First sent', 'Last changed'],
    ...rows.map((row) => {
      const chosen = String(row.events).split(',');
      return [row.name, row.attending ? 'Yes' : 'No', row.party, ...events.map((event) => (chosen.includes(event.id) ? row.party : '')), row.message, row.language, when(row.created_at), when(row.updated_at)];
    }),
  ];
  // The mark at the start tells Excel that names may be in Hindi.
  return '\ufeff' + lines.map((line) => line.map(cell).join(',')).join('\r\n') + '\r\n';
}

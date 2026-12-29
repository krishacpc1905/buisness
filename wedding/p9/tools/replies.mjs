// Prints every reply as a table for a spreadsheet: node tools/replies.mjs > replies.csv
import { readFileSync } from 'node:fs';

let replies = {};
const file = process.env.DATA_DIR ? `${process.env.DATA_DIR.replace(/[\\/]$/, '')}/replies.json` : new URL('../data/replies.json', import.meta.url);
try { replies = JSON.parse(readFileSync(file, 'utf8')).replies; } catch (error) {
  // A missing file means no replies yet. A damaged one must not look like that.
  if (error.code !== 'ENOENT') throw error;
}
// A quote in front keeps a spreadsheet from running a reply as a formula.
const cell = (value) => `"${String(value).replace(/^[=+\-@\t\r]/, "'$&").replaceAll('"', '""')}"`;
console.log(['Name', 'Coming', 'Guests', 'Celebrations', 'Meal', 'Note', 'Sent'].map(cell).join(','));
for (const r of Object.values(replies)) console.log([r.name, r.coming ? 'yes' : 'no', r.guests, r.celebrations.join('; '), r.meal, r.note, r.at].map(cell).join(','));

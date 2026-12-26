// Prints every reply as a table for a spreadsheet: node tools/replies.mjs > replies.csv
import { readFileSync } from 'node:fs';

let replies = {};
try { replies = JSON.parse(readFileSync(new URL('../data/replies.json', import.meta.url), 'utf8')).replies; } catch { /* no replies yet */ }
// A quote in front keeps a spreadsheet from running a reply as a formula.
const cell = (value) => `"${String(value).replace(/^[=+\-@\t\r]/, "'$&").replaceAll('"', '""')}"`;
console.log(['Name', 'Coming', 'Guests', 'Celebrations', 'Meal', 'Note', 'Sent'].map(cell).join(','));
for (const r of Object.values(replies)) console.log([r.name, r.coming ? 'yes' : 'no', r.guests, r.celebrations.join('; '), r.meal, r.note, r.at].map(cell).join(','));

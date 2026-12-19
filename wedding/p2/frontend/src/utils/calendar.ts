import type { Lang, WeddingEvent } from '../types/wedding';

export function downloadIcsFile(event: WeddingEvent, lang: Lang) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Rhea & Kabir Royal Wedding//EN',
    'BEGIN:VEVENT',
    `UID:${event.id}-rhea-kabir-2027@royalwedding.local`,
    `DTSTART;TZID=Asia/Kolkata:${event.isoStart}`,
    `DTEND;TZID=Asia/Kolkata:${event.isoEnd}`,
    `SUMMARY:${event.title[lang]} — Rhea & Kabir Wedding`,
    `DESCRIPTION:${event.description[lang]} | Dress Code: ${event.dressCode[lang]}`,
    `LOCATION:${event.venue[lang]}, ${event.address[lang]}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Rhea-Kabir-${event.id}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

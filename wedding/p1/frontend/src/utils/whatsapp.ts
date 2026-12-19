import { EVENTS } from '../data/events';
import { FAMILY_CONTACTS } from '../data/contacts';
import type { RsvpRecord } from '../types/rsvp';
import type { Lang } from '../types/wedding';

export function buildRsvpWhatsappUrl(record: RsvpRecord, lang: Lang, recipientSide: 'bride' | 'groom' = 'bride') {
  const contact = FAMILY_CONTACTS.find((c) => c.sideKey === recipientSide) || FAMILY_CONTACTS[0];
  const eventLabels = EVENTS.filter((ev) => record.functions.includes(ev.id))
    .map((ev) => ev.title[lang])
    .join(', ');

  const lines = [
    '*Wedding RSVP — Aanya & Vivaan*',
    `Confirmation: ${record.confirmationCode}`,
    `Name: ${record.name}`,
    `Mobile: ${record.phone}`,
    `Status: ${record.attending === 'yes' ? 'Joyfully Attending' : 'Unable to Attend'}`,
    record.attending === 'yes' ? `Guests: ${record.guests}` : null,
    record.attending === 'yes' && eventLabels ? `Ceremonies: ${eventLabels}` : null,
    record.dietaryNotes ? `Dietary Note: ${record.dietaryNotes}` : null,
    record.message ? `Blessings: ${record.message}` : null,
  ].filter(Boolean);

  return `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildShareInviteUrl(text: string) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

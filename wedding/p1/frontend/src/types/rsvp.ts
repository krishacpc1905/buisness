import type { EventId, Lang } from './wedding';

export type AttendingStatus = 'yes' | 'no';
export type FamilySide = 'bride' | 'groom' | 'both';

export interface RsvpPayload {
  name: string;
  phone: string;
  attending: AttendingStatus;
  guests: number;
  functions: EventId[];
  familySide: FamilySide;
  language: Lang;
  dietaryNotes?: string;
  message?: string;
  isPublicWish?: boolean;
  honeypot?: string;
}

export interface RsvpRecord extends Omit<RsvpPayload, 'honeypot'> {
  id: string;
  confirmationCode: string;
  editToken?: string;
  source: 'web' | 'qr' | 'whatsapp';
  createdAt: string;
  updatedAt: string;
}

export interface RsvpStats {
  totalSubmissions: number;
  attendingResponses: number;
  declinedResponses: number;
  totalGuests: number;
  byEvent: Record<EventId, number>;
  bySide: Record<FamilySide, number>;
}

export interface WishItem {
  id: string;
  name: string;
  familySide: FamilySide;
  message: string;
  createdAt: string;
}

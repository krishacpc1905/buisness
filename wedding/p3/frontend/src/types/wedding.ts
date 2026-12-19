export type Lang = 'en' | 'gu' | 'hi';

export interface LocalizedText {
  en: string;
  gu: string;
  hi: string;
}

export interface DressSwatch {
  name: string;
  hex: string;
}

export type EventId = 'haldi' | 'garba' | 'saatak' | 'wedding';
export type EventAccent = 'amber' | 'rose' | 'emerald' | 'maroon';

export interface WeddingEvent {
  id: EventId;
  accent: EventAccent;
  icon: 'sun' | 'music' | 'sparkles' | 'heart';
  isoStart: string;
  isoEnd: string;
  mapUrl: string;
  title: LocalizedText;
  date: LocalizedText;
  day: LocalizedText;
  time: LocalizedText;
  venue: LocalizedText;
  address: LocalizedText;
  dressCode: LocalizedText;
  swatches: DressSwatch[];
  description: LocalizedText;
  highlights: LocalizedText[];
}

export interface Venue {
  id: string;
  isMain: boolean;
  name: LocalizedText;
  eventsTag: LocalizedText;
  address: LocalizedText;
  mapUrl: string;
  embedUrl: string;
  parking: LocalizedText;
}

export type GalleryCategory = 'all' | 'portraits' | 'prewedding' | 'candid' | 'stationery';

export interface GalleryPhoto {
  id: number;
  src: string;
  category: Exclude<GalleryCategory, 'all'>;
  caption: LocalizedText;
  sublabel?: LocalizedText;
  isCanvaAsset?: boolean;
}

export interface StoryMilestone {
  id: string;
  year: string;
  title: LocalizedText;
  location: LocalizedText;
  summary: LocalizedText;
  icon: 'sparkles' | 'compass' | 'heart' | 'crown';
}

export interface FamilyContact {
  id: string;
  sideKey: 'bride' | 'groom';
  phone: string;
  displayPhone: string;
  whatsapp: string;
  side: LocalizedText;
  names: LocalizedText;
}

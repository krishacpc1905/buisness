import type { Lang } from '../types/wedding';

export const SITE_CONFIG = {
  coupleMonogram: 'M&A',
  coupleShort: 'Meera & Aarav',
  weddingDateIso: '2027-12-12T19:00:00+05:30',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api',
  siteUrl: import.meta.env.VITE_SITE_URL || (typeof window !== 'undefined' ? window.location.href : 'http://localhost:5175'),
  canvaLinks: {
    invitation: 'https://canva.link/nad187m4kyw761q',
    editInvitation: 'https://canva.link/a8u38x59iu7ybqx',
  },
  storageKeys: {
    rsvp: 'meera_aarav_rsvp_v1',
    lang: 'meera_aarav_lang_v1',
  },
} as const;

export const LANGUAGES: Array<{ code: Lang; label: string; short: string }> = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'gu', label: 'ગુજરાતી', short: 'ગુજ' },
  { code: 'hi', label: 'हिंदी', short: 'हिं' },
];

export const NAV_SECTIONS = [
  'home',
  'story',
  'events',
  'gallery',
  'family',
  'venue',
  'rsvp',
  'wishes',
  'contact',
] as const;

export type NavSectionId = (typeof NAV_SECTIONS)[number];

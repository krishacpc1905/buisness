import type { Lang } from '../types/wedding';

export const SITE_CONFIG = {
  coupleMonogram: 'R&K',
  coupleShort: 'Rhea & Kabir',
  weddingDateIso: '2027-11-24T18:30:00+05:30',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api',
  siteUrl: import.meta.env.VITE_SITE_URL || (typeof window !== 'undefined' ? window.location.href : 'http://localhost:5174'),
  canvaLinks: {
    invitation: 'https://canva.link/eysnict535psvk0',
    editInvitation: 'https://canva.link/e86dn82f6h1sao5',
  },
  storageKeys: {
    rsvp: 'rhea_kabir_rsvp_v1',
    lang: 'rhea_kabir_lang_v1',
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

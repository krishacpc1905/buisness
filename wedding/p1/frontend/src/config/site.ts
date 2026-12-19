import type { Lang } from '../types/wedding';

export const SITE_CONFIG = {
  coupleMonogram: 'A&V',
  coupleShort: 'Aanya & Vivaan',
  weddingDateIso: '2027-02-18T20:00:00+05:30',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api',
  siteUrl: import.meta.env.VITE_SITE_URL || (typeof window !== 'undefined' ? window.location.href : 'http://localhost:5173'),
  canvaLinks: {
    invitation: 'https://www.canva.com/d/ADYbrZTKjiytAeI',
    editInvitation: 'https://www.canva.com/d/lEnyw0a3MWimJF5',
  },
  storageKeys: {
    rsvp: 'aanya_vivaan_rsvp_v1',
    lang: 'aanya_vivaan_lang_v1',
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

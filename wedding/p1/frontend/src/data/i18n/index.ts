import { en, type TranslationDict } from './en';
import { gu } from './gu';
import { hi } from './hi';
import type { Lang } from '../../types/wedding';

export const TRANSLATIONS: Record<Lang, TranslationDict> = { en, gu, hi };
export type { TranslationDict };

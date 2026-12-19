import type { FamilyContact } from '../types/wedding';

export const FAMILY_CONTACTS: FamilyContact[] = [
  {
    id: 'bride-family',
    sideKey: 'bride',
    phone: '9829100112',
    displayPhone: '+91 98291 00112',
    whatsapp: '919829100112',
    side: {
      en: "Bride's Family · Malhotra",
      gu: 'કન્યાપક્ષ · મેહરા પરિવાર',
      hi: 'वधू पक्ष · मेहरा परिवार',
    },
    names: {
      en: 'Sanjay Mehra & Family',
      gu: 'રાજેશભાઈ મેહરા અને પરિવાર',
      hi: 'राजेश मेहरा एवं परिवार',
    },
  },
  {
    id: 'groom-family',
    sideKey: 'groom',
    phone: '9829100445',
    displayPhone: '+91 98291 00445',
    whatsapp: '919829100445',
    side: {
      en: "Groom's Family · Desai",
      gu: 'વરપક્ષ · મલિક પરિવાર',
      hi: 'वर पक्ष · मलिक परिवार',
    },
    names: {
      en: 'Vikram Malik & Family',
      gu: 'મહેશભાઈ મલિક અને પરિવાર',
      hi: 'महेश मलिक एवं परिवार',
    },
  },
];

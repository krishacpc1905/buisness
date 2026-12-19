import type { FamilyContact } from '../types/wedding';

export const FAMILY_CONTACTS: FamilyContact[] = [
  {
    id: 'bride-family',
    sideKey: 'bride',
    phone: '9825011223',
    displayPhone: '+91 98250 11223',
    whatsapp: '919825011223',
    side: {
      en: "Bride's Family · Malhotra",
      gu: 'કન્યાપક્ષ · મલ્હોત્રા પરિવાર',
      hi: 'वधू पक्ष · मल्होत्रा परिवार',
    },
    names: {
      en: 'Rajesh Malhotra & Family',
      gu: 'રાજેશભાઈ મલ્હોત્રા અને પરિવાર',
      hi: 'राजेश मल्होत्रा एवं परिवार',
    },
  },
  {
    id: 'groom-family',
    sideKey: 'groom',
    phone: '9825044556',
    displayPhone: '+91 98250 44556',
    whatsapp: '919825044556',
    side: {
      en: "Groom's Family · Desai",
      gu: 'વરપક્ષ · દેસાઈ પરિવાર',
      hi: 'वर पक्ष · देसाई परिवार',
    },
    names: {
      en: 'Mahesh Desai & Family',
      gu: 'મહેશભાઈ દેસાઈ અને પરિવાર',
      hi: 'महेश देसाई एवं परिवार',
    },
  },
];

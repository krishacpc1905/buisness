import type { FamilyContact } from '../types/wedding';

export const FAMILY_CONTACTS: FamilyContact[] = [
  {
    id: 'bride-family',
    sideKey: 'bride',
    phone: '9828011224',
    displayPhone: '+91 98280 11224',
    whatsapp: '919828011224',
    side: {
      en: "Bride's Family · Malhotra",
      gu: 'કન્યાપક્ષ · શર્મા પરિવાર',
      hi: 'वधू पक्ष · शर्मा परिवार',
    },
    names: {
      en: 'Devendra Sharma & Family',
      gu: 'રાજેશભાઈ શર્મા અને પરિવાર',
      hi: 'राजेश शर्मा एवं परिवार',
    },
  },
  {
    id: 'groom-family',
    sideKey: 'groom',
    phone: '9828055667',
    displayPhone: '+91 98280 55667',
    whatsapp: '919828055667',
    side: {
      en: "Groom's Family · Desai",
      gu: 'વરપક્ષ · રાઠોડ પરિવાર',
      hi: 'वर पक्ष · राठौड़ परिवार',
    },
    names: {
      en: 'Harshvardhan Rathore & Family',
      gu: 'મહેશભાઈ રાઠોડ અને પરિવાર',
      hi: 'महेश राठौड़ एवं परिवार',
    },
  },
];

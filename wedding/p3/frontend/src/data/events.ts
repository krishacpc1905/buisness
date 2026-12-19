import type { EventAccent, WeddingEvent } from '../types/wedding';

export const EVENT_THEMES: Record<
  EventAccent,
  {
    headerBg: string;
    badgeBg: string;
    badgeBorder: string;
    badgeText: string;
    iconBg: string;
    iconColor: string;
    border: string;
    detailBg: string;
    isGrand: boolean;
  }
> = {
  amber: {
    headerBg: 'linear-gradient(135deg, #744002 0%, #b87108 55%, #e2a225 100%)',
    badgeBg: 'rgba(255, 245, 214, 0.2)',
    badgeBorder: 'rgba(255, 236, 179, 0.56)',
    badgeText: '#fff8e2',
    iconBg: 'linear-gradient(135deg, #fbe28d, #c68006)',
    iconColor: '#3a1f00',
    border: 'rgba(217, 155, 24, 0.48)',
    detailBg: 'linear-gradient(135deg, rgba(255, 247, 224, 0.92), rgba(249, 236, 199, 0.72))',
    isGrand: false,
  },
  rose: {
    headerBg: 'linear-gradient(135deg, #4f0725 0%, #8a1345 55%, #bc2a63 100%)',
    badgeBg: 'rgba(255, 234, 242, 0.18)',
    badgeBorder: 'rgba(255, 205, 224, 0.46)',
    badgeText: '#fff2f7',
    iconBg: 'linear-gradient(135deg, #f8bfd4, #b4225b)',
    iconColor: '#fffdf9',
    border: 'rgba(184, 41, 98, 0.4)',
    detailBg: 'linear-gradient(135deg, rgba(255, 245, 248, 0.94), rgba(248, 232, 238, 0.75))',
    isGrand: false,
  },
  emerald: {
    headerBg: 'linear-gradient(135deg, #053525 0%, #0d5d42 55%, #16805b 100%)',
    badgeBg: 'rgba(220, 255, 242, 0.16)',
    badgeBorder: 'rgba(182, 242, 218, 0.46)',
    badgeText: '#ecfff7',
    iconBg: 'linear-gradient(135deg, #abeed3, #117552)',
    iconColor: '#052c1e',
    border: 'rgba(23, 130, 93, 0.4)',
    detailBg: 'linear-gradient(135deg, rgba(242, 252, 248, 0.94), rgba(231, 246, 239, 0.76))',
    isGrand: false,
  },
  maroon: {
    headerBg: 'linear-gradient(135deg, #210309 0%, #5c0a19 52%, #a85f6c 100%)',
    badgeBg: 'rgba(251, 240, 207, 0.16)',
    badgeBorder: 'rgba(242, 211, 200, 0.65)',
    badgeText: '#fbece7',
    iconBg: 'linear-gradient(135deg, #fbece7, #c9927e)',
    iconColor: '#4a212a',
    border: 'rgba(227, 181, 165, 0.68)',
    detailBg: 'linear-gradient(135deg, rgba(255, 251, 240, 0.09), rgba(255, 248, 224, 0.03))',
    isGrand: true,
  },
};

export const EVENTS: WeddingEvent[] = [
  {
    id: 'haldi',
    accent: 'amber',
    icon: 'sun',
    isoStart: '20270217T100000',
    isoEnd: '20270217T130000',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Athwa+Lines+Jaipur+Gujarat+395001',
    title: {
      en: 'Haldi Ceremony',
      gu: 'હલ્દી રસમ',
      hi: 'हल्दी समारोह',
    },
    date: {
      en: '11 December 2027',
      gu: '૧૧ ડિસેમ્બર ૨૦૨૭',
      hi: '11 दिसंबर 2027',
    },
    day: {
      en: 'Wednesday',
      gu: 'બુધવાર',
      hi: 'बुधवार',
    },
    time: {
      en: '10:00 AM – 1:00 PM',
      gu: 'સવારે ૧૦:૦૦ – બપોરે ૧:૦૦',
      hi: 'सुबह 10:00 – दोपहर 1:00 बजे',
    },
    venue: {
      en: 'Sandstone Courtyard',
      gu: 'રાઠોડ હેરિટેજ કોર્ટયાર્ડ',
      hi: 'राठौड़ हेरिटेज कोर्टयार्ड',
    },
    address: {
      en: 'Athwa Lines, Near Parle Point, Jaipur, Rajasthan 395001',
      gu: 'અઠવા લાઇન્સ, પાર્લે પોઇન્ટ નજીક, જયપુર, ગુજરાત ૩૯૫૦૦૧',
      hi: 'अठवा लाइन्स, पार्ले पॉइंट के पास, जयपुर, गुजरात 395001',
    },
    dressCode: {
      en: 'Sunlit Yellow, Marigold & Ivory',
      gu: 'પીળા, ગલગોટા અને આઇવરી વસ્ત્રો',
      hi: 'पीला, गेंदा और आइवरी पारंपरिक परिधान',
    },
    swatches: [
      { name: 'Marigold', hex: '#E5A21A' },
      { name: 'Saffron', hex: '#C77A08' },
      { name: 'Ivory', hex: '#FAF3E3' },
      { name: 'Sage', hex: '#88996B' },
    ],
    description: {
      en: 'A sunlit morning draped in marigold garlands, turmeric blessings, brass urulis, and joyful folk songs.',
      gu: 'ગલગોટાના ફૂલો, હળદરના શુભ લેપ, લોકગીતો અને પરિવારના આનંદ સાથેની મંગલ સવાર.',
      hi: 'गेंदे के फूलों की वर्षा, हल्दी की शुभ रस्म और मंगल गीतों से सजी सुनहरी सुबह।',
    },
    highlights: [
      { en: 'Phoolon Ki Holi', gu: 'ફૂલોની હોળી', hi: 'फूलों की होली' },
      { en: 'Live Dhol & Folk', gu: 'લાઇવ ઢોલ અને લોકગીત', hi: 'लाइव ढोल एवं लोकगीत' },
      { en: 'Gujarati Brunch', gu: 'ગુજરાતી બ્રંચ', hi: 'गुजराती ब्रंच' },
    ],
  },
  {
    id: 'garba',
    accent: 'rose',
    icon: 'music',
    isoStart: '20270217T193000',
    isoEnd: '20270217T233000',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Athwa+Lines+Jaipur+Gujarat+395001',
    title: {
      en: 'Garba & Sangeet Night',
      gu: 'ગરબા અને સંગીત સંધ્યા',
      hi: 'गरबा और संगीत संध्या',
    },
    date: {
      en: '11 December 2027',
      gu: '૧૧ ડિસેમ્બર ૨૦૨૭',
      hi: '11 दिसंबर 2027',
    },
    day: {
      en: 'Wednesday',
      gu: 'બુધવાર',
      hi: 'बुधवार',
    },
    time: {
      en: '7:30 PM onwards',
      gu: 'રાત્રે ૭:૩૦ કલાકથી',
      hi: 'रात्रि 7:30 बजे से',
    },
    venue: {
      en: 'Sandstone Courtyard',
      gu: 'રાઠોડ હેરિટેજ કોર્ટયાર્ડ',
      hi: 'राठौड़ हेरिटेज कोर्टयार्ड',
    },
    address: {
      en: 'Athwa Lines, Near Parle Point, Jaipur, Rajasthan 395001',
      gu: 'અઠવા લાઇન્સ, પાર્લે પોઇન્ટ નજીક, જયપુર, ગુજરાત ૩૯૫૦૦૧',
      hi: 'अठवा लाइन्स, पार्ले पॉइंट के पास, जयपुर, गुजरात 395001',
    },
    dressCode: {
      en: 'Mirror-work Chaniya Choli & Festive Kurta',
      gu: 'રંગબેરંગી ચણિયા ચોળી અને ઉત્સવી કુર્તા',
      hi: 'मिरर-वर्क चनिया चोली एवं उत्सवी कुर्ता',
    },
    swatches: [
      { name: 'Rani Pink', hex: '#A81E56' },
      { name: 'Plum', hex: '#540B2D' },
      { name: 'Peacock', hex: '#0F6270' },
      { name: 'Gold', hex: '#D4A63D' },
    ],
    description: {
      en: 'Dance beneath suspended golden chandeliers to live Gujarati Garba beats, dandiya rhythms, and family performances.',
      gu: 'ઝગમગતા ઝુમ્મર નીચે ઢોલ-દાંડિયાના તાલે અને પરિવારની નૃત્ય પ્રસ્તુતિઓ સાથેની રંગીન રાત.',
      hi: 'झूमरों की रोशनी में लाइव गरबा, डांडिया और पारिवारिक प्रस्तुतियों के साथ जश्न भरी शाम।',
    },
    highlights: [
      { en: 'Live Garba Troupe', gu: 'લાઇવ ગરબા ગ્રુપ', hi: 'लाइव गरबा मंडली' },
      { en: 'Family Showcase', gu: 'પરિવાર પર્ફોર્મન્સ', hi: 'पारिवारिक नृत्य' },
      { en: 'Live Street Chaat', gu: 'લાઇવ ચાટ કાઉન્ટર', hi: 'लाइव चाट कॉर्नर' },
    ],
  },
  {
    id: 'saatak',
    accent: 'emerald',
    icon: 'sparkles',
    isoStart: '20270218T093000',
    isoEnd: '20270218T123000',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Vesu+Jaipur+Gujarat+395007',
    title: {
      en: 'Mandap Mahurat & Saatak',
      gu: 'મંડપ મુહૂર્ત અને સાતક',
      hi: 'मंडप मुहूर्त एवं सातक',
    },
    date: {
      en: '12 December 2027',
      gu: '૧૨ ડિસેમ્બર ૨૦૨૭',
      hi: '12 दिसंबर 2027',
    },
    day: {
      en: 'Thursday',
      gu: 'ગુરુવાર',
      hi: 'गुरुवार',
    },
    time: {
      en: '9:30 AM – 12:30 PM',
      gu: 'સવારે ૯:૩૦ – બપોરે ૧૨:૩૦',
      hi: 'सुबह 9:30 – दोपहर 12:30 बजे',
    },
    venue: {
      en: 'Lotus Heritage Palace',
      gu: 'ધ રોયલ રજવાડા પેવિલિયન',
      hi: 'द रॉयल रजवाड़ा पैवेलियन',
    },
    address: {
      en: 'VIP Road, Amer Road, Jaipur, Gujarat 395007',
      gu: 'વીઆઈપી રોડ, વેસુ, જયપુર, ગુજરાત ૩૯૫૦૦૭',
      hi: 'वीआईपी रोड, वेसु, जयपुर, गुजरात 395007',
    },
    dressCode: {
      en: 'Pastel Emerald, Cream & Antique Gold',
      gu: 'પેસ્ટલ ગ્રીન, ક્રીમ અને ગોલ્ડન પરંપરાગત',
      hi: 'पेस्टल ग्रीन, क्रीम और एंटीक गोल्ड',
    },
    swatches: [
      { name: 'Emerald', hex: '#0E6045' },
      { name: 'Mint', hex: '#9DD5BE' },
      { name: 'Pearl', hex: '#F9F3E6' },
      { name: 'Champagne', hex: '#E0C070' },
    ],
    description: {
      en: 'Sacred Vedic chants, Ganesh Sthapna, and blessings from elders as the wedding pavilion is sanctified.',
      gu: 'પવિત્ર વૈદિક મંત્રોચ્ચાર, ગણેશ સ્થાપન અને વડીલોના શુભ આશીર્વાદ સાથેનો માંગલિક પ્રસંગ.',
      hi: 'पावन वैदिक मंत्रों, गणेश स्थापना और बड़ों के आशीर्वाद से मंडप पूजन एवं सातक।',
    },
    highlights: [
      { en: 'Ganesh Sthapna', gu: 'ગણેશ સ્થાપન', hi: 'गणेश स्थापना' },
      { en: 'Mameru Ceremony', gu: 'મામેરું રસમ', hi: 'मामेरा रस्म' },
      { en: 'Royal Thali Lunch', gu: 'રાજવી થાળી ભોજન', hi: 'शाही थाली भोज' },
    ],
  },
  {
    id: 'wedding',
    accent: 'maroon',
    icon: 'heart',
    isoStart: '20270218T200000',
    isoEnd: '20270219T000000',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Vesu+Jaipur+Gujarat+395007',
    title: {
      en: 'Shubh Vivah & Reception',
      gu: 'શુભ વિવાહ અને સ્વાગત',
      hi: 'शुभ विवाह एवं स्वागत समारोह',
    },
    date: {
      en: '12 December 2027',
      gu: '૧૨ ડિસેમ્બર ૨૦૨૭',
      hi: '12 दिसंबर 2027',
    },
    day: {
      en: 'Thursday',
      gu: 'ગુરુવાર',
      hi: 'गुरुवार',
    },
    time: {
      en: '8:00 PM onwards',
      gu: 'રાત્રે ૮:૦૦ કલાકથી',
      hi: 'रात्रि 8:00 बजे से',
    },
    venue: {
      en: 'Lotus Heritage Palace',
      gu: 'ધ રોયલ રજવાડા પેવિલિયન',
      hi: 'द रॉयल रजवाड़ा पैवेलियन',
    },
    address: {
      en: 'VIP Road, Amer Road, Jaipur, Gujarat 395007',
      gu: 'વીઆઈપી રોડ, વેસુ, જયપુર, ગુજરાત ૩૯૫૦૦૭',
      hi: 'वीआईपी रोड, वेसु, जयपुर, गुजरात 395007',
    },
    dressCode: {
      en: 'Royal Indian Couture — Blush Lotus, Gold & Ivory',
      gu: 'શાહી ભારતીય પહેરવેશ — મરૂન, ગોલ્ડ અને આઇવરી',
      hi: 'शाही भारतीय परिधान — महरून, गोल्ड एवं आइवरी',
    },
    swatches: [
      { name: 'Blush Lotus', hex: '#560B19' },
      { name: 'Antique Gold', hex: '#D4A63D' },
      { name: 'Silk Ivory', hex: '#FCF5E6' },
      { name: 'Rosewood', hex: '#8F3142' },
    ],
    description: {
      en: 'Baraat procession, Varmala beneath jasmine canopies, Hastamelap, and Mangalpheras as two families unite forever.',
      gu: 'જાન આગમન, વરમાળા, હસ્તમેળાપ અને મંગળફેરા સાથે મીરા અને આરવના નવજીવનનો શુભારંભ.',
      hi: 'बारात स्वागत, वरमाला, हस्तमेलाप और मंगल फेरों के साथ मीरा और आरव के पावन बंधन की शुरुआत।',
    },
    highlights: [
      { en: 'Royal Baraat 7:30 PM', gu: 'શાહી જાન ૭:૩૦', hi: 'शाही बारात 7:30' },
      { en: 'Varmala & Pheras', gu: 'વરમાળા અને ફેરા', hi: 'वरमाला एवं फेरे' },
      { en: 'Grand Gala Dinner', gu: 'ભવ્ય ભોજન સમારોહ', hi: 'भव्य रात्रि भोज' },
    ],
  },
];

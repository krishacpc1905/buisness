import type { Wedding } from '../types.ts';

const map = (place: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;

/** A made-up couple. Copy this file for a real one, change the slug, and add it to content/index.ts. */
export const taraIshaan: Wedding = {
  slug: 'tara-ishaan',
  theme: 'stars',
  languages: ['en', 'hi'],
  couple: [
    { name: { en: 'Tara', hi: 'तारा' }, family: { en: 'Daughter of Meghna and Nikhil Vyas', hi: 'सुपुत्री श्रीमती मेघना एवं श्री निखिल व्यास' } },
    { name: { en: 'Ishaan', hi: 'ईशान' }, family: { en: 'Son of Renuka and Arvind Mehta', hi: 'सुपुत्र श्रीमती रेणुका एवं श्री अरविंद मेहता' } },
  ],
  monogram: 'T & I',
  city: { en: 'Dhordo, Kutch', hi: 'धोरडो, कच्छ' },
  welcome: {
    en: 'Tara means star. Her grandmother chose the name on a rooftop in Bhuj, looking up. We met on that same roof, at somebody else’s wedding, and stayed until morning. Come and stand in the white desert with us, on a night when the moon is almost full.',
    hi: 'तारा का नाम उसकी दादी ने भुज की एक छत पर, ऊपर देखते हुए चुना था। उसी छत पर हम मिले, किसी और की शादी में, और सुबह तक वहीं रहे। आइए, सफ़ेद रण में हमारे साथ खड़े होइए, उस रात जब चाँद लगभग पूरा होगा।',
  },
  primary: 'wedding',
  timezone: 'Asia/Kolkata',
  events: [
    {
      id: 'supper', stamp: 'telescope', venue: 'vyas-house', start: '2027-12-10T19:30', end: '2027-12-10T22:30',
      title: { en: 'Supper on the roof', hi: 'छत पर रात का खाना' },
      line: { en: 'Hot dabeli, too many blankets and a borrowed telescope.', hi: 'गरम दाबेली, ढेर सारे कंबल और उधार की एक दूरबीन।' },
      attire: { text: { en: 'Something warm; the roof is colder than the house', hi: 'कुछ गरम; छत घर से ठंडी है' }, colours: ['#2b3c7a', '#8a97bd', '#d9c9b4'] },
    },
    {
      id: 'mehendi', stamp: 'paisley', venue: 'camp', start: '2027-12-11T14:30', end: '2027-12-11T17:30',
      title: { en: 'Mehendi', hi: 'मेहंदी' },
      line: { en: 'Henna while the sun is up, and singers from the next village.', hi: 'धूप रहते मेहंदी, और पास के गाँव के गायक।' },
      pickup: { en: 'A bus leaves Hotel Sagar Niwas in Bhuj at 11:30 am.', hi: 'बस सुबह 11:30 बजे भुज के होटल सागर निवास से चलेगी।' },
    },
    {
      id: 'sangeet', stamp: 'drum', venue: 'camp', start: '2027-12-11T19:30', end: '2027-12-11T23:00',
      title: { en: 'Sangeet', hi: 'संगीत' },
      line: { en: 'Both families have been practising in secret. Neither has kept it.', hi: 'दोनों परिवार छिपकर अभ्यास कर रहे हैं। यह बात किसी से छिपी नहीं।' },
      attire: { text: { en: 'Mirrors, sequins, anything that catches light', hi: 'शीशे, सितारे, जो भी रोशनी पकड़े' }, colours: ['#1c2a66', '#c3cbe0', '#f5f2ee'] },
    },
    {
      id: 'wedding', stamp: 'flame', venue: 'rann', start: '2027-12-12T17:00', end: '2027-12-12T19:30',
      title: { en: 'The wedding', hi: 'विवाह' },
      line: { en: 'The baraat crosses the salt at five. The moon will be up already, and the sun sets during the pheras.', hi: 'बारात पाँच बजे नमक के मैदान को पार करेगी। चाँद निकल चुका होगा, और सूरज फेरों के बीच डूबेगा।' },
      attire: { text: { en: 'Any colour but white; the desert is wearing it', hi: 'सफ़ेद छोड़कर कोई भी रंग; सफ़ेद तो रण ने पहना है' }, colours: ['#7c2338', '#1f4a5c', '#b98a3a'] },
      pickup: { en: 'Carts leave the camp at 4:15 pm and come back after the ceremony.', hi: 'गाड़ियाँ शाम 4:15 बजे कैंप से चलेंगी और रस्मों के बाद लौटेंगी।' },
    },
    {
      id: 'dinner', stamp: 'lantern', venue: 'camp', start: '2027-12-12T20:00', end: '2027-12-12T23:30',
      title: { en: 'Dinner by starlight', hi: 'तारों तले भोज' },
      line: { en: 'One long table. At ten we put out every lamp, so that everyone can look up.', hi: 'एक लंबी मेज़। दस बजे हम सारे दीये बुझा देंगे, ताकि सब ऊपर देख सकें।' },
    },
  ],
  venues: [
    {
      id: 'vyas-house', map: map('Bhuj Kutch Gujarat 370001'), find: 'Bhuj, Kutch, Gujarat 370001',
      name: { en: 'Vyas House', hi: 'व्यास निवास' },
      address: { en: 'Old town, Bhuj, Kutch, Gujarat 370001', hi: 'पुराना शहर, भुज, कच्छ, गुजरात 370001' },
    },
    {
      id: 'camp', map: map('Dhordo Kutch Gujarat 370510'), find: 'Dhordo, Kutch, Gujarat 370510',
      name: { en: 'Chandni Camp', hi: 'चाँदनी कैंप' },
      address: { en: 'Dhordo, Kutch, Gujarat 370510', hi: 'धोरडो, कच्छ, गुजरात 370510' },
    },
    {
      id: 'rann', map: map('White Rann Dhordo Kutch Gujarat'), find: 'White Rann, Dhordo, Kutch, Gujarat',
      name: { en: 'The white desert', hi: 'सफ़ेद रण' },
      address: { en: 'White Rann, beyond Dhordo, Kutch, Gujarat 370510', hi: 'सफ़ेद रण, धोरडो से आगे, कच्छ, गुजरात 370510' },
    },
  ],
  photos: [
    { file: 'shore.webp', alt: { en: 'The couple walking barefoot through shallow waves', hi: 'उथली लहरों में नंगे पाँव चलते दोनों' }, caption: { en: 'Shoes somewhere behind us', hi: 'जूते कहीं पीछे छूट गए' } },
    { file: 'jetty.webp', alt: { en: 'The couple sitting on a wooden jetty by a misty lake', hi: 'धुंध भरी झील के किनारे लकड़ी के घाट पर बैठे दोनों' }, caption: { en: 'Awake since four for this', hi: 'इसी के लिए सुबह चार बजे से जागे थे' } },
    { file: 'palace.webp', alt: { en: 'The couple on the steps of a carved sandstone arcade', hi: 'नक्काशीदार बलुआ पत्थर के बरामदे की सीढ़ियों पर दोनों' }, caption: { en: 'Practising being dressed up', hi: 'सजने-सँवरने का अभ्यास' } },
    { file: 'road.webp', alt: { en: 'The couple walking along an empty road between hills', hi: 'पहाड़ियों के बीच सूनी सड़क पर चलते दोनों' }, caption: { en: 'Not where the map said', hi: 'नक्शे में यह जगह नहीं थी' } },
    { file: 'hills.webp', alt: { en: 'The couple close together above a wooded valley', hi: 'जंगल से भरी घाटी के ऊपर एक-दूसरे के क़रीब दोनों' }, caption: { en: 'The evening we decided', hi: 'जिस शाम हमने तय किया' } },
  ],
  travel: {
    arrive: {
      en: 'Fly or take the train to Bhuj. Dhordo is about two hours further by road, and there is very little on the way, so fill the tank. December nights in the desert are cold. Bring a coat you can dance in.',
      hi: 'भुज तक हवाई जहाज़ या ट्रेन से आइए। वहाँ से धोरडो सड़क से लगभग दो घंटे है और रास्ते में बहुत कम कुछ मिलता है, इसलिए टंकी भरवा लीजिए। दिसंबर में रण की रातें ठंडी होती हैं। ऐसा कोट लाइए जिसमें नाच सकें।',
    },
    hotels: [
      { name: { en: 'Chandni Camp, Dhordo', hi: 'चाँदनी कैंप, धोरडो' }, note: { en: 'Tents with proper beds are held for you on 11 and 12 December. Tell us if you need one on another night.', hi: '11 और 12 दिसंबर को आपके लिए अच्छे बिस्तर वाले तंबू रखे हैं। किसी और रात चाहिए तो बताइए।' } },
      { name: { en: 'Hotel Sagar Niwas, Bhuj', hi: 'होटल सागर निवास, भुज' }, note: { en: 'For the first night. It is a ten minute walk from Vyas House, and the bus leaves from its gate.', hi: 'पहली रात के लिए। व्यास निवास से पैदल दस मिनट, और बस इसके गेट से चलती है।' } },
    ],
  },
  gifts: {
    en: 'Nothing, please. If you own a telescope, bring it.',
    hi: 'कुछ नहीं, बस आप आइए। दूरबीन हो तो साथ ले आइए।',
  },
  contacts: [
    { name: { en: 'Meghna Vyas', hi: 'मेघना व्यास' }, phone: '+91 00000 00001' },
    { name: { en: 'Arvind Mehta', hi: 'अरविंद मेहता' }, phone: '+91 00000 00002' },
  ],
  rsvp: { deadline: '2027-11-07', maxParty: 6 },
  closing: { en: 'Until then, we are looking at the same sky.', hi: 'तब तक, हम एक ही आसमान देख रहे हैं।' },
};

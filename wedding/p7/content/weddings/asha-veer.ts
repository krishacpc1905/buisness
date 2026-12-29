import type { Wedding } from '../types.ts';

const neemBagh = 'https://www.google.com/maps/search/?api=1&query=Amer+Road+Jaipur+Rajasthan+302002';
const chhatri = 'https://www.google.com/maps/search/?api=1&query=Brahmpuri+Jaipur+Rajasthan+302002';

/** A made-up couple. Copy this file for a real one, change the slug, and add it to content/index.ts. */
export const ashaVeer: Wedding = {
  slug: 'asha-veer',
  theme: 'marigold',
  languages: ['en', 'hi'],
  couple: [
    { name: { en: 'Asha', hi: 'आशा' }, family: { en: 'Daughter of Kavita and Harish Mathur', hi: 'सुपुत्री श्रीमती कविता एवं श्री हरीश माथुर' } },
    { name: { en: 'Veer', hi: 'वीर' }, family: { en: 'Son of Sunita and Mohan Rathore', hi: 'सुपुत्र श्रीमती सुनीता एवं श्री मोहन राठौड़' } },
  ],
  monogram: 'A & V',
  city: { en: 'Jaipur', hi: 'जयपुर' },
  welcome: {
    en: 'Our mothers settled the menu and our fathers settled the music. We were allowed to choose the flowers, so there will be marigolds. A great many marigolds. Please come and stand under them with us.',
    hi: 'खाने की सूची हमारी माँओं ने तय की और संगीत हमारे पिताओं ने। हमें बस फूल चुनने दिए गए, इसलिए गेंदे होंगे। ढेर सारे गेंदे। आइए, उनकी छाँव में हमारे साथ खड़े होइए।',
  },
  primary: 'wedding',
  timezone: 'Asia/Kolkata',
  events: [
    {
      id: 'mehendi', stamp: 'mehendi', venue: 'chhatri', start: '2028-02-12T16:00', end: '2028-02-12T20:00',
      title: { en: 'Mehendi', hi: 'मेहंदी' },
      line: { en: 'Henna, hot kachoris and nobody able to use their hands.', hi: 'मेहंदी, गरम कचौरियाँ और किसी के हाथ खाली नहीं।' },
      attire: { text: { en: 'Greens you can sit on the floor in', hi: 'हरे रंग, जिनमें आप आराम से बैठ सकें' }, colours: ['#6b7a2a', '#a7b04a', '#f0c25a'] },
    },
    {
      id: 'haldi', stamp: 'haldi', venue: 'neem-bagh', start: '2028-02-13T10:00', end: '2028-02-13T12:30',
      title: { en: 'Haldi', hi: 'हल्दी' },
      line: { en: 'Turmeric to the elbows, then breakfast.', hi: 'कोहनियों तक हल्दी, फिर नाश्ता।' },
      attire: { text: { en: 'Yellow, and nothing you would miss', hi: 'पीला, और ऐसा कुछ जो ख़राब हो जाए तो ग़म न हो' }, colours: ['#efae24', '#f7d774', '#fff7e0'] },
    },
    {
      id: 'sangeet', stamp: 'dhol', venue: 'neem-bagh', start: '2028-02-13T19:00', end: '2028-02-13T23:00',
      title: { en: 'Sangeet', hi: 'संगीत' },
      line: { en: 'Both families have been rehearsing. Be kind.', hi: 'दोनों परिवार अभ्यास कर रहे हैं। ज़रा नरमी बरतिएगा।' },
      attire: { text: { en: 'Anything that spins', hi: 'जो भी घूमने पर खिल उठे' }, colours: ['#a62f4c', '#e0652a', '#2f3c6e'] },
      pickup: { en: 'A bus leaves Hotel Kesar Mahal at 6:30 pm and returns at 11:15 pm.', hi: 'बस शाम 6:30 बजे होटल केसर महल से चलेगी और रात 11:15 बजे लौटेगी।' },
    },
    {
      id: 'wedding', stamp: 'kalash', venue: 'neem-bagh', start: '2028-02-14T10:30', end: '2028-02-14T13:00',
      title: { en: 'The wedding', hi: 'विवाह' },
      line: { en: 'Come for the baraat and stay for the pheras.', hi: 'बारात के साथ आइए, फेरों तक रुकिए।' },
      attire: { text: { en: 'Reds, oranges and pinks, the brighter the better', hi: 'लाल, नारंगी और गुलाबी, जितना चटख उतना अच्छा' }, colours: ['#b3341f', '#ea7a1e', '#d8567a'] },
      pickup: { en: 'A bus leaves Hotel Kesar Mahal at 9:45 am.', hi: 'बस सुबह 9:45 बजे होटल केसर महल से चलेगी।' },
    },
    {
      id: 'lunch', stamp: 'thali', venue: 'neem-bagh', start: '2028-02-14T13:00', end: '2028-02-14T16:00',
      title: { en: 'The long lunch', hi: 'दोपहर का भोज' },
      line: { en: 'Dal baati churma under the neem trees, until the light goes.', hi: 'नीम के पेड़ों तले दाल बाटी चूरमा, जब तक धूप रहे।' },
    },
  ],
  venues: [
    {
      id: 'chhatri', map: chhatri, find: 'Brahmpuri, Jaipur, Rajasthan 302002',
      name: { en: 'Mathur House', hi: 'माथुर निवास' },
      address: { en: 'Brahmpuri, Jaipur, Rajasthan 302002', hi: 'ब्रह्मपुरी, जयपुर, राजस्थान 302002' },
    },
    {
      id: 'neem-bagh', map: neemBagh, find: 'Amer Road, Jaipur, Rajasthan 302002',
      name: { en: 'Neem Bagh', hi: 'नीम बाग़' },
      address: { en: 'Amer Road, Jaipur, Rajasthan 302002', hi: 'आमेर रोड, जयपुर, राजस्थान 302002' },
    },
  ],
  photos: [
    { file: 'palace.webp', alt: { en: 'The couple on the steps of a carved sandstone arcade', hi: 'नक्काशीदार बलुआ पत्थर के बरामदे की सीढ़ियों पर दोनों' }, caption: { en: 'The day we booked the garden', hi: 'जिस दिन हमने बाग़ चुना' } },
    { file: 'meadow.webp', alt: { en: 'The couple holding hands in tall summer grass', hi: 'ऊँची घास में हाथ थामे दोनों' }, caption: { en: 'Learning one dance step', hi: 'नाच का एक क़दम सीखते हुए' } },
    { file: 'road.webp', alt: { en: 'The couple walking along an empty road between hills', hi: 'पहाड़ियों के बीच सूनी सड़क पर चलते दोनों' }, caption: { en: 'The car had stopped. We had not.', hi: 'गाड़ी रुक गई थी। हम नहीं।' } },
    { file: 'jetty.webp', alt: { en: 'The couple sitting on a wooden jetty by a misty lake', hi: 'धुंध भरी झील के किनारे लकड़ी के घाट पर बैठे दोनों' }, caption: { en: 'Cold feet, both kinds', hi: 'ठंडे पाँव और थोड़ी घबराहट' } },
    { file: 'hills.webp', alt: { en: 'The couple close together above a wooded valley', hi: 'जंगल से भरी घाटी के ऊपर एक-दूसरे के क़रीब दोनों' }, caption: { en: 'Five minutes after yes', hi: 'हाँ के पाँच मिनट बाद' } },
  ],
  travel: {
    arrive: {
      en: 'Jaipur airport is about 40 minutes from Neem Bagh by car, and Jaipur Junction about 25. Mornings in February are cold, so bring a shawl.',
      hi: 'जयपुर हवाई अड्डा नीम बाग़ से गाड़ी से लगभग 40 मिनट और जयपुर जंक्शन लगभग 25 मिनट दूर है। फ़रवरी की सुबहें ठंडी होती हैं, शॉल साथ रखिए।',
    },
    hotels: [
      { name: { en: 'Hotel Kesar Mahal', hi: 'होटल केसर महल' }, note: { en: 'Rooms are held in the family name until 10 January. Every bus leaves from here.', hi: '10 जनवरी तक परिवार के नाम से कमरे सुरक्षित हैं। सभी बसें यहीं से चलेंगी।' } },
      { name: { en: 'Gulab Niwas Guest House', hi: 'गुलाब निवास अतिथि गृह' }, note: { en: 'Smaller and quieter, a ten minute walk from Mathur House.', hi: 'छोटा और शांत, माथुर निवास से पैदल दस मिनट।' } },
    ],
  },
  gifts: {
    en: 'Please bring yourselves and an appetite. If you would like to give something, plant a tree and tell us where it is.',
    hi: 'बस आप आइए और भूख साथ लाइए। कुछ देना ही चाहें तो एक पेड़ लगाइए और हमें बताइए कि वह कहाँ है।',
  },
  contacts: [
    { name: { en: 'Kavita Mathur', hi: 'कविता माथुर' }, phone: '+91 00000 00001' },
    { name: { en: 'Mohan Rathore', hi: 'मोहन राठौड़' }, phone: '+91 00000 00002' },
  ],
  rsvp: { deadline: '2028-01-20', maxParty: 8 },
  closing: { en: 'We will keep a garland for you.', hi: 'आपके लिए एक माला सँभालकर रखेंगे।' },
};

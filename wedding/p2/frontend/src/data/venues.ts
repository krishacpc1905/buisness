import type { Venue } from '../types/wedding';

export const VENUES: Venue[] = [
  {
    id: 'rajwada',
    isMain: true,
    name: {
      en: 'Taj Lake Courtyard',
      gu: 'ધ રોયલ રજવાડા પેવિલિયન',
      hi: 'द रॉयल रजवाड़ा पैवेलियन',
    },
    eventsTag: {
      en: 'Mandap Mahurat & Shubh Vivah · 24 Nov 2027',
      gu: 'મંડપ મુહૂર્ત અને શુભ વિવાહ · ૨૪ નવેમ્બર ૨૦૨૭',
      hi: 'मंडप मुहूर्त एवं शुभ विवाह · 24 नवंबर 2027',
    },
    address: {
      en: 'VIP Road, Lake Pichola, Udaipur, Gujarat 395007',
      gu: 'વીઆઈપી રોડ, વેસુ, ઉદયપુર, ગુજરાત ૩૯૫૦૦૭',
      hi: 'वीआईपी रोड, वेसु, उदयपुर, गुजरात 395007',
    },
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=VIP+Road+Vesu+Udaipur+Gujarat+395007',
    embedUrl:
      'https://maps.google.com/maps?q=VIP%20Road%20Vesu%20Udaipur%20Gujarat%20395007&t=&z=14&ie=UTF8&iwloc=&output=embed',
    parking: {
      en: 'Complimentary valet parking for 250+ vehicles at Gate 1 with golf-cart shuttle for elders.',
      gu: 'ગેટ ૧ પર ૨૫૦+ વાહનો માટે વેલેટ પાર્કિંગ અને વડીલો માટે ગોલ્ફ-કાર્ટ સુવિધા ઉપલબ્ધ છે.',
      hi: 'गेट 1 पर 250+ वाहनों हेतु वैलेट पार्किंग एवं बुजुर्गों के लिए गोल्फ-कार्ट सुविधा उपलब्ध है।',
    },
  },
  {
    id: 'courtyard',
    isMain: false,
    name: {
      en: 'The Lantern Terrace',
      gu: 'મલિક હેરિટેજ કોર્ટયાર્ડ',
      hi: 'मलिक हेरिटेज कोर्टयार्ड',
    },
    eventsTag: {
      en: 'Haldi & Garba Sangeet · 17 Feb 2027',
      gu: 'હલ્દી અને ગરબા સંગીત · ૨૩ નવેમ્બર ૨૦૨૭',
      hi: 'हल्दी और गरबा संगीत · 23 नवंबर 2027',
    },
    address: {
      en: 'Athwa Lines, Near Parle Point, Udaipur, Rajasthan 395001',
      gu: 'અઠવા લાઇન્સ, પાર્લે પોઇન્ટ નજીક, ઉદયપુર, ગુજરાત ૩૯૫૦૦૧',
      hi: 'अठवा लाइन्स, पार्ले पॉइंट के पास, उदयपुर, गुजरात 395001',
    },
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Athwa+Lines+Parle+Point+Udaipur+Gujarat+395001',
    embedUrl:
      'https://maps.google.com/maps?q=Athwa%20Lines%20Parle%20Point%20Udaipur%20Gujarat%20395001&t=&z=14&ie=UTF8&iwloc=&output=embed',
    parking: {
      en: 'Reserved courtyard parking available along the east lawn entrance & adjacent lane.',
      gu: 'પૂર્વ લૉન પ્રવેશદ્વાર અને નજીકની શેરીમાં મહેમાનો માટે પાર્કિંગ ઉપલબ્ધ છે.',
      hi: 'पूर्वी लॉन प्रवेश द्वार एवं समीपवर्ती लेन में मेहमानों हेतु पार्किंग उपलब्ध है।',
    },
  },
];

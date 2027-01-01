import { type Language } from '../types/health';

export interface FestivalEntry {
  id: string;
  month: number; // 1-12
  day: number;
  name: Record<Language, string>;
  message: Record<Language, string>;
}

export const FESTIVAL_CALENDAR: FestivalEntry[] = [
  {
    id: 'new_year',
    month: 1,
    day: 1,
    name: { en: 'New Year', te: 'నూతన సంవత్సరం', hi: 'नया साल' },
    message: {
      en: 'New year, same great you — focus on steady habits, not extreme rules!',
      te: 'కొత్త సంవత్సరం! కఠిన నియమాల కంటే స్థిరమైన మంచి అలవాట్లపై దృష్టి పెట్టండి.',
      hi: 'नया साल मुबारक! सख्त नियमों के बजाय छोटे और टिकाऊ कदम उठाएं।',
    },
  },
  {
    id: 'sankranti',
    month: 1,
    day: 14,
    name: { en: 'Sankranti / Pongal', te: 'సంక్రాంతి', hi: 'मकर संक्रांति' },
    message: {
      en: "Enjoy your festive food. Don't forget to stay hydrated!",
      te: 'పండుగ వంటకాలను ఆస్వాదించండి. మధ్యమధ్యలో తగినంత నీరు తాగడం మర్చిపోకండి!',
      hi: 'त्योहार के व्यंजनों का आनंद लें। बीच-बीच में पानी पीना न भूलें!',
    },
  },
  {
    id: 'holi',
    month: 3,
    day: 14,
    name: { en: 'Holi', te: 'హోలీ', hi: 'होली' },
    message: {
      en: 'Enjoy the colors and festive snacks — balance makes health sustainable!',
      te: 'రంగులు, పండుగ రుచులను ఆస్వాదించండి — సమతుల్యతే అసలు ఆరోగ్య రహస్యం!',
      hi: 'रंगों और त्योहार का मज़ा लें — संतुलन ही असली सेहत है!',
    },
  },
  {
    id: 'ugadi',
    month: 3,
    day: 30,
    name: { en: 'Ugadi', te: 'ఉగాది', hi: 'उगादी' },
    message: {
      en: 'Life is a mix of sweet, sour, and steady effort. Wishing you a healthy year ahead!',
      te: 'ఉగాది పచ్చడిలా ఆరోగ్య ప్రయాణం కూడా సమతుల్యంగా సాగాలని ఆకాంక్షిస్తున్నాము!',
      hi: 'स्वस्थ और खुशहाल नए साल की शुभकामनाएं!',
    },
  },
  {
    id: 'diwali',
    month: 11,
    day: 8,
    name: { en: 'Diwali', te: 'దీపావళి', hi: 'दिवाली' },
    message: {
      en: 'Enjoy your sweets! Remember, balance is the real fitness secret!',
      te: 'స్వీట్లను ఆస్వాదించండి! గుర్తుంచుకోండి, సమతుల్యతే అసలు ఫిట్‌నెస్ రహస్యం!',
      hi: 'मिठाइयों का आनंद लें! याद रखें, संतुलन ही असली फिटनेस का राज है!',
    },
  },
  {
    id: 'christmas',
    month: 12,
    day: 25,
    name: { en: 'Christmas', te: 'క్రిస్మస్', hi: 'क्रिसमस' },
    message: {
      en: 'Enjoy your cake. Your fitness journey will still be waiting tomorrow!',
      te: 'కేక్ ఆస్వాదించండి. మీ ఫిట్‌నెస్ ప్రయాణం రేపు కూడా మీ కోసం వేచి ఉంటుంది!',
      hi: 'केक का मज़ा लें। आपकी फिटनेस यात्रा कल भी यहीं इंतज़ार करेगी!',
    },
  },
];

export const MOTIVATIONAL_QUOTES: Record<Language, string[]> = {
  en: [
    'Small daily habits quietly build remarkable long-term results.',
    'Progress is not perfection — logging honestly is already a win.',
    'One glass of water and one short walk beat waiting for the ideal Monday.',
    'Your pace is valid. Consistency always outperforms intensity.',
    'Nourish your body like someone you plan to keep around for decades.',
    'Track to learn about yourself, never to judge yourself.',
    'Energy follows action — even ten minutes of movement counts.',
  ],
  te: [
    'చిన్న రోజువారీ అలవాట్లు దీర్ఘకాలంలో అద్భుతమైన ఫలితాలను ఇస్తాయి.',
    'సంపూర్ణత కాదు, స్థిరత్వమే ముఖ్యం — నిజాయితీగా నమోదు చేయడమే ఒక విజయం.',
    'ఒక గ్లాసు నీరు, చిన్న నడక — ఈరోజే మంచి ఆరంభం.',
    'మీ వేగంతో సాగండి. తీవ్రత కంటే నిరంతర ప్రయత్నమే గొప్పది.',
    'మిమ్మల్ని మీరు అర్థం చేసుకోవడానికే ట్రాక్ చేయండి, విమర్శించుకోవడానికి కాదు.',
  ],
  hi: [
    'छोटी रोज़ाना की आदतें ही लंबे समय में बड़े बदलाव लाती हैं।',
    'पूर्णता नहीं, निरंतरता ज़रूरी है — ईमानदारी से लॉग करना भी एक जीत है।',
    'एक गिलास पानी और थोड़ी सी सैर आज के लिए बेहतरीन शुरुआत है।',
    'अपनी रफ़्तार से चलें। लगातार प्रयास हमेशा तेज़ी से बेहतर होता है।',
    'खुद को आंकने के लिए नहीं, समझने के लिए ट्रैक करें।',
  ],
};

export const STREAK_RECOVERY_MESSAGES: Record<Language, { title: string; body: string }> = {
  en: {
    title: 'Welcome back — no pressure, just one small step',
    body: 'It has been a couple of days since your last log, and that is completely okay. Your past achievements are safe. Log one glass of water or meal today to restart your rhythm.',
  },
  te: {
    title: 'మళ్లీ స్వాగతం — ఒత్తిడి వద్దు, ఒక్క చిన్న అడుగు చాలు',
    body: 'మీరు చివరిసారిగా నమోదు చేసి రెండు రోజులు అయింది. పర్వాలేదు! మీ పాత విజయాలు భద్రంగా ఉన్నాయి. ఈరోజు ఒక గ్లాసు నీరు లేదా భోజనం నమోదు చేసి మళ్లీ ప్రారంభించండి.',
  },
  hi: {
    title: 'वापसी पर स्वागत है — कोई दबाव नहीं, बस एक छोटा कदम',
    body: 'पिछली प्रविष्टि को कुछ दिन हो गए हैं, और यह बिल्कुल सामान्य है। आपकी पुरानी उपलब्धियाँ सुरक्षित हैं। आज एक गिलास पानी या भोजन जोड़कर फिर शुरुआत करें।',
  },
};

export function getDailyQuote(lang: Language): string {
  const list = MOTIVATIONAL_QUOTES[lang] || MOTIVATIONAL_QUOTES.en;
  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
  return list[dayOfYear % list.length];
}

export function getActiveFestival(date = new Date()): FestivalEntry | null {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  return FESTIVAL_CALENDAR.find((f) => f.month === month && Math.abs(f.day - day) <= 2) ?? null;
}

export function getWeekendMessage(lang: Language): string | null {
  const day = new Date().getDay();
  if (day !== 0 && day !== 6) return null;
  const map: Record<Language, string> = {
    en: 'Weekend rhythm: enjoy time with family, stay hydrated, and take a relaxed walk.',
    te: 'వారాంతం శుభాకాంక్షలు! కుటుంబంతో ఆనందించండి, తగినంత నీరు తాగండి, చిన్న నడక వేయండి.',
    hi: 'सप्ताहांत की शुभकामनाएं! परिवार के साथ समय बिताएं, पानी पिएं और हल्की सैर करें।',
  };
  return map[lang];
}

export interface BadgeDefinition {
  id: string;
  category: 'consistency' | 'nutrition' | 'hydration' | 'activity' | 'weight';
  title: Record<Language, string>;
  description: Record<Language, string>;
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'first_log',
    category: 'consistency',
    title: { en: 'First Step', te: 'మొదటి అడుగు', hi: 'पहला कदम' },
    description: { en: 'Logged your very first entry.', te: 'మొదటి ఎంట్రీ నమోదు చేశారు.', hi: 'पहली प्रविष्टि दर्ज की।' },
  },
  {
    id: 'week_streak',
    category: 'consistency',
    title: { en: 'First Completed Week', te: 'మొదటి వారం పూర్తి', hi: 'पहला सप्ताह पूरा' },
    description: { en: 'Tracked across 7 distinct days.', te: '7 రోజులు నమోదు చేశారు.', hi: '7 अलग-अलग दिन ट्रैक किया।' },
  },
  {
    id: 'month_consistent',
    category: 'consistency',
    title: { en: 'Consistent Month', te: 'ఒక నెల స్థిరత్వం', hi: 'लगातार एक महीना' },
    description: { en: 'Recorded entries on 30 days.', te: '30 రోజులు నమోదు చేశారు.', hi: '30 दिन प्रविष्टियाँ दर्ज कीं।' },
  },
  {
    id: 'hydration_goal',
    category: 'hydration',
    title: { en: 'Hydration Target', te: 'నీటి లక్ష్యం పూర్తి', hi: 'पानी लक्ष्य पूरा' },
    description: { en: 'Reached your daily water target.', te: 'రోజువారీ నీటి లక్ష్యం చేరుకున్నారు.', hi: 'दैनिक पानी लक्ष्य पूरा किया।' },
  },
  {
    id: 'step_milestone',
    category: 'activity',
    title: { en: 'Step Goal Hit', te: 'అడుగుల లక్ష్యం', hi: 'कदम लक्ष्य पूरा' },
    description: { en: 'Reached your daily step target.', te: 'రోజువారీ అడుగుల లక్ష్యం చేరుకున్నారు.', hi: 'दैनिक कदम लक्ष्य पूरा किया।' },
  },
  {
    id: 'exercise_consistency',
    category: 'activity',
    title: { en: 'Movement Builder', te: 'వ్యాయామ అలవాటు', hi: 'व्यायाम निरंतरता' },
    description: { en: 'Completed 5 or more exercise sessions.', te: '5 లేదా అంతకంటే ఎక్కువ వ్యాయామాలు పూర్తి చేశారు.', hi: '5 या अधिक व्यायाम सत्र पूरे किए।' },
  },
  {
    id: 'weight_1kg',
    category: 'weight',
    title: { en: 'First 1 kg Progress', te: 'మొదటి 1 కేజీ పురోగతి', hi: 'पहला 1 किलो बदलाव' },
    description: { en: 'Moved at least 1 kg toward your goal weight.', te: 'లక్ష్య బరువు దిశగా కనీసం 1 కేజీ పురోగతి.', hi: 'लक्ष्य वजन की ओर कम से कम 1 किलो प्रगति।' },
  },
  {
    id: 'progress_25',
    category: 'weight',
    title: { en: '25% Milestone', te: '25% లక్ష్యం', hi: '25% मील का पत्थर' },
    description: { en: 'Reached 25% of your weight target.', te: 'లక్ష్యంలో 25% చేరుకున్నారు.', hi: 'वजन लक्ष्य का 25% पूरा किया।' },
  },
  {
    id: 'progress_50',
    category: 'weight',
    title: { en: '50% Halfway There', te: '50% సగం దూరం', hi: '50% आधा सफ़र' },
    description: { en: 'Reached 50% of your weight target.', te: 'లక్ష్యంలో సగం చేరుకున్నారు.', hi: 'वजन लक्ष्य का 50% पूरा किया।' },
  },
  {
    id: 'progress_75',
    category: 'weight',
    title: { en: '75% Strong Finish Ahead', te: '75% లక్ష్యానికి దగ్గరలో', hi: '75% लक्ष्य के करीब' },
    description: { en: 'Reached 75% of your weight target.', te: 'లక్ష్యంలో 75% చేరుకున్నారు.', hi: 'वजन लक्ष्य का 75% पूरा किया।' },
  },
  {
    id: 'progress_100',
    category: 'weight',
    title: { en: '100% Target Achieved', te: '100% లక్ష్యం సాధించారు', hi: '100% लक्ष्य प्राप्त' },
    description: { en: 'Reached your configured target weight.', te: 'మీ లక్ష్య బరువును చేరుకున్నారు.', hi: 'आपने अपना लक्ष्य वजन प्राप्त कर लिया।' },
  },
];

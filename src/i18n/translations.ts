import { type Language } from '../types/health';

export interface TranslationDict {
  nav: {
    dashboard: string;
    body_3d: string;
    food_diary: string;
    nutrition: string;
    water: string;
    activity: string;
    steps: string;
    weight: string;
    measurements: string;
    analytics: string;
    coach: string;
    achievements: string;
    calendar: string;
    settings: string;
  };
  mobileNav: {
    home: string;
    food: string;
    activity: string;
    progress: string;
    profile: string;
  };
  common: {
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    add: string;
    close: string;
    search: string;
    today: string;
    previous: string;
    next: string;
    quickAdd: string;
    installApp: string;
    offlineNotice: string;
    estimatesNote: string;
    noDataYet: string;
    loading: string;
    grams: string;
    kcal: string;
    protein: string;
    carbs: string;
    fat: string;
    fiber: string;
    sugar: string;
    remaining: string;
    consumed: string;
    burned: string;
    target: string;
    streak: string;
    days: string;
  };
  greeting: {
    morning: string;
    afternoon: string;
    evening: string;
  };
  meals: {
    breakfast: string;
    lunch: string;
    dinner: string;
    snack: string;
  };
  dashboard: {
    title: string;
    calorieSummary: string;
    healthScore: string;
    healthScoreNote: string;
    weeklyCalories: string;
    waterIntake: string;
    stepCounter: string;
    exerciseSeparate: string;
    weightProgress: string;
    todaysMeals: string;
    coachHighlights: string;
    logFood: string;
    logWater: string;
    logSteps: string;
    logExercise: string;
    logWeight: string;
  };
  food: {
    addFood: string;
    searchPlaceholder: string;
    indianTab: string;
    internationalTab: string;
    oilsTab: string;
    favouritesTab: string;
    recipesTab: string;
    customTab: string;
    copyPreviousDay: string;
    photoEstimate: string;
    barcodeScan: string;
    createCustom: string;
    createRecipe: string;
  };
  settings: {
    title: string;
    profileSection: string;
    appearanceSection: string;
    languageLabel: string;
    themeLabel: string;
    accentLabel: string;
    fontSizeLabel: string;
    routineSection: string;
    remindersSection: string;
    privacySection: string;
    exportJson: string;
    exportCsv: string;
    exportPdf: string;
    encryptedBackup: string;
    restoreBackup: string;
    deleteAll: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationDict> = {
  en: {
    nav: {
      dashboard: 'Dashboard',
      body_3d: '3D Core',
      food_diary: 'Food Diary',
      nutrition: 'Nutrition',
      water: 'Water',
      activity: 'Activity',
      steps: 'Steps',
      weight: 'Weight',
      measurements: 'Body Measurements',
      analytics: 'Analytics',
      coach: 'Fitness Coach',
      achievements: 'Achievements',
      calendar: 'Calendar',
      settings: 'Settings',
    },
    mobileNav: {
      home: 'Home',
      food: 'Food',
      activity: 'Activity',
      progress: 'Progress',
      profile: 'Profile',
    },
    common: {
      save: 'Save',
      cancel: 'Cancel',
      delete: 'Delete',
      edit: 'Edit',
      add: 'Add',
      close: 'Close',
      search: 'Search',
      today: 'Today',
      previous: 'Previous',
      next: 'Next',
      quickAdd: 'Quick Add',
      installApp: 'Install App',
      offlineNotice: 'Offline mode — records save safely to this device.',
      estimatesNote: 'Nutrition, calorie, and energy figures are estimates and not medical advice.',
      noDataYet: 'No records yet',
      loading: 'Loading...',
      grams: 'g',
      kcal: 'kcal',
      protein: 'Protein',
      carbs: 'Carbs',
      fat: 'Fat',
      fiber: 'Fiber',
      sugar: 'Sugar',
      remaining: 'Remaining',
      consumed: 'Consumed',
      burned: 'Exercise burn',
      target: 'Target',
      streak: 'Streak',
      days: 'days',
    },
    greeting: {
      morning: 'Good morning',
      afternoon: 'Good afternoon',
      evening: 'Good evening',
    },
    meals: {
      breakfast: 'Breakfast',
      lunch: 'Lunch',
      dinner: 'Dinner',
      snack: 'Snacks',
    },
    dashboard: {
      title: 'Dashboard',
      calorieSummary: "Today's Calorie Summary",
      healthScore: 'Daily Tracking Score',
      healthScoreNote: 'Habit completeness indicator — not a medical or clinical score.',
      weeklyCalories: '7-Day Calorie Trend',
      waterIntake: 'Water Intake',
      stepCounter: 'Step Counter',
      exerciseSeparate: 'Exercise (tracked separately)',
      weightProgress: 'Weight Progress',
      todaysMeals: "Today's Food Diary",
      coachHighlights: 'Fitness Journey Insights',
      logFood: 'Log Food',
      logWater: 'Add Water',
      logSteps: 'Log Steps',
      logExercise: 'Log Exercise',
      logWeight: 'Log Weight',
    },
    food: {
      addFood: 'Add Food',
      searchPlaceholder: 'Search rice, idli, dal, paneer, oats, banana...',
      indianTab: 'Indian',
      internationalTab: 'International',
      oilsTab: 'Oils & Ghee',
      favouritesTab: 'Favourites',
      recipesTab: 'Recipes',
      customTab: 'Custom',
      copyPreviousDay: 'Copy Previous Day',
      photoEstimate: 'Estimate from Photo',
      barcodeScan: 'Scan Barcode',
      createCustom: 'New Custom Food',
      createRecipe: 'Build Recipe',
    },
    settings: {
      title: 'Settings & Privacy',
      profileSection: 'Profile & Targets',
      appearanceSection: 'Appearance & Brand',
      languageLabel: 'Language',
      themeLabel: 'Theme',
      accentLabel: 'Accent Color',
      fontSizeLabel: 'Text Size',
      routineSection: 'Daily Routine Schedule',
      remindersSection: 'Reminders & Notifications',
      privacySection: 'Privacy, Backup & Exports',
      exportJson: 'Export JSON',
      exportCsv: 'Export Food CSV',
      exportPdf: 'Download PDF Report',
      encryptedBackup: 'Encrypted Backup',
      restoreBackup: 'Restore Backup',
      deleteAll: 'Delete All Local Data',
    },
  },
  te: {
    nav: {
      dashboard: 'డ్యాష్‌బోర్డ్',
      body_3d: '3D కోర్',
      food_diary: 'ఆహార డైరీ',
      nutrition: 'పోషకాలు',
      water: 'నీరు',
      activity: 'వ్యాయామం',
      steps: 'అడుగులు',
      weight: 'బరువు',
      measurements: 'శరీర కొలతలు',
      analytics: 'విశ్లేషణ',
      coach: 'ఫిట్‌నెస్ కోచ్',
      achievements: 'విజయాలు',
      calendar: 'క్యాలెండర్',
      settings: 'సెట్టింగ్‌లు',
    },
    mobileNav: {
      home: 'హోమ్',
      food: 'ఆహారం',
      activity: 'వ్యాయామం',
      progress: 'పురోగతి',
      profile: 'ప్రొఫైల్',
    },
    common: {
      save: 'సేవ్ చేయి',
      cancel: 'రద్దు చేయి',
      delete: 'తొలగించు',
      edit: 'సవరించు',
      add: 'జోడించు',
      close: 'మూసివేయి',
      search: 'వెతకండి',
      today: 'ఈరోజు',
      previous: 'మునుపటిది',
      next: 'తదుపరి',
      quickAdd: 'త్వరగా జోడించు',
      installApp: 'యాప్ ఇన్‌స్టాల్ చేయి',
      offlineNotice: 'ఆఫ్‌లైన్ మోడ్ — మీ డేటా ఈ పరికరంలో భద్రంగా సేవ్ అవుతోంది.',
      estimatesNote: 'క్యాలరీ మరియు పోషక విలువలు అంచనాలు మాత్రమే — వైద్య సలహా కాదు.',
      noDataYet: 'ఇంకా నమోదులు లేవు',
      loading: 'లోడ్ అవుతోంది...',
      grams: 'గ్రా',
      kcal: 'kcal',
      protein: 'ప్రోటీన్',
      carbs: 'కార్బ్స్',
      fat: 'కొవ్వు',
      fiber: 'ఫైబర్',
      sugar: 'చక్కెర',
      remaining: 'మిగిలినవి',
      consumed: 'తీసుకున్నవి',
      burned: 'వ్యాయామం ద్వారా ఖర్చు',
      target: 'లక్ష్యం',
      streak: 'స్థిరత్వం',
      days: 'రోజులు',
    },
    greeting: {
      morning: 'శుభోదయం',
      afternoon: 'శుభ మధ్యాహ్నం',
      evening: 'శుభ సాయంత్రం',
    },
    meals: {
      breakfast: 'అల్పాహారం',
      lunch: 'మధ్యాహ్న భోజనం',
      dinner: 'రాత్రి భోజనం',
      snack: 'స్నాక్స్',
    },
    dashboard: {
      title: 'డ్యాష్‌బోర్డ్',
      calorieSummary: 'ఈరోజు క్యాలరీ సారాంశం',
      healthScore: 'రోజువారీ ట్రాకింగ్ స్కోర్',
      healthScoreNote: 'అలవాటు పూర్తి సూచిక మాత్రమే — వైద్య పరీక్ష కాదు.',
      weeklyCalories: '7-రోజుల క్యాలరీ ధోరణి',
      waterIntake: 'తాగిన నీరు',
      stepCounter: 'అడుగుల లెక్క',
      exerciseSeparate: 'వ్యాయామం (ప్రత్యేకంగా)',
      weightProgress: 'బరువు పురోగతి',
      todaysMeals: 'ఈరోజు ఆహార డైరీ',
      coachHighlights: 'ఫిట్‌నెస్ సూచనలు',
      logFood: 'ఆహారం నమోదు',
      logWater: 'నీరు జోడించు',
      logSteps: 'అడుగులు నమోదు',
      logExercise: 'వ్యాయామం నమోదు',
      logWeight: 'బరువు నమోదు',
    },
    food: {
      addFood: 'ఆహారం జోడించు',
      searchPlaceholder: 'రైస్, ఇడ్లీ, పప్పు, పనీర్, ఓట్స్ వెతకండి...',
      indianTab: 'భారతీయ',
      internationalTab: 'అంతర్జాతీయ',
      oilsTab: 'నూనె & నెయ్యి',
      favouritesTab: 'ఇష్టమైనవి',
      recipesTab: 'వంటకాలు',
      customTab: 'స్వంతం',
      copyPreviousDay: 'నిన్నటి భోజనం కాపీ చేయి',
      photoEstimate: 'ఫోటో నుండి అంచనా',
      barcodeScan: 'బార్‌కోడ్ స్కాన్',
      createCustom: 'కొత్త ఆహారం',
      createRecipe: 'వంటకం తయారుచేయి',
    },
    settings: {
      title: 'సెట్టింగ్‌లు & గోప్యత',
      profileSection: 'ప్రొఫైల్ & లక్ష్యాలు',
      appearanceSection: 'థీమ్ & బ్రాండ్',
      languageLabel: 'భాష',
      themeLabel: 'థీమ్',
      accentLabel: 'ప్రధాన రంగు',
      fontSizeLabel: 'అక్షర పరిమాణం',
      routineSection: 'రోజువారీ దినచర్య',
      remindersSection: 'రిమైండర్‌లు & నోటిఫికేషన్‌లు',
      privacySection: 'గోప్యత, బ్యాకప్ & ఎగుమతులు',
      exportJson: 'JSON ఎగుమతి',
      exportCsv: 'CSV ఎగుమతి',
      exportPdf: 'PDF నివేదిక',
      encryptedBackup: 'ఎన్‌క్రిప్ట్ బ్యాకప్',
      restoreBackup: 'బ్యాకప్ పునరుద్ధరించు',
      deleteAll: 'మొత్తం డేటా తొలగించు',
    },
  },
  hi: {
    nav: {
      dashboard: 'डैशबोर्ड',
      body_3d: '3D कोर',
      food_diary: 'फ़ूड डायरी',
      nutrition: 'पोषण',
      water: 'पानी',
      activity: 'व्यायाम',
      steps: 'कदम',
      weight: 'वजन',
      measurements: 'शरीर के माप',
      analytics: 'विश्लेषण',
      coach: 'फिटनेस कोच',
      achievements: 'उपलब्धियाँ',
      calendar: 'कैलेंडर',
      settings: 'सेटिंग्स',
    },
    mobileNav: {
      home: 'होम',
      food: 'भोजन',
      activity: 'व्यायाम',
      progress: 'प्रगति',
      profile: 'प्रोफ़ाइल',
    },
    common: {
      save: 'सहेजें',
      cancel: 'रद्द करें',
      delete: 'हटाएं',
      edit: 'संपादित करें',
      add: 'जोड़ें',
      close: 'बंद करें',
      search: 'खोजें',
      today: 'आज',
      previous: 'पिछला',
      next: 'अगला',
      quickAdd: 'त्वरित जोड़ें',
      installApp: 'ऐप इंस्टॉल करें',
      offlineNotice: 'ऑफ़लाइन मोड — आपका डेटा इस डिवाइस पर सुरक्षित है।',
      estimatesNote: 'कैलोरी और पोषण मान केवल अनुमान हैं — चिकित्सीय सलाह नहीं।',
      noDataYet: 'अभी कोई रिकॉर्ड नहीं',
      loading: 'लोड हो रहा है...',
      grams: 'ग्रा',
      kcal: 'kcal',
      protein: 'प्रोटीन',
      carbs: 'कार्ब्स',
      fat: 'वसा',
      fiber: 'फाइबर',
      sugar: 'चीनी',
      remaining: 'शेष',
      consumed: 'सेवन किया',
      burned: 'व्यायाम से खर्च',
      target: 'लक्ष्य',
      streak: 'लगातार दिन',
      days: 'दिन',
    },
    greeting: {
      morning: 'सुप्रभात',
      afternoon: 'नमस्कार',
      evening: 'शुभ संध्या',
    },
    meals: {
      breakfast: 'नाश्ता',
      lunch: 'दोपहर का भोजन',
      dinner: 'रात का भोजन',
      snack: 'स्नैक्स',
    },
    dashboard: {
      title: 'डैशबोर्ड',
      calorieSummary: 'आज का कैलोरी सारांश',
      healthScore: 'दैनिक ट्रैकिंग स्कोर',
      healthScoreNote: 'आदत पूर्णता संकेतक — चिकित्सीय माप नहीं।',
      weeklyCalories: '7-दिन कैलोरी रुझान',
      waterIntake: 'पानी का सेवन',
      stepCounter: 'कदम गिनती',
      exerciseSeparate: 'व्यायाम (अलग ट्रैक किया गया)',
      weightProgress: 'वजन प्रगति',
      todaysMeals: 'आज की फ़ूड डायरी',
      coachHighlights: 'फिटनेस सुझाव',
      logFood: 'भोजन जोड़ें',
      logWater: 'पानी जोड़ें',
      logSteps: 'कदम जोड़ें',
      logExercise: 'व्यायाम जोड़ें',
      logWeight: 'वजन जोड़ें',
    },
    food: {
      addFood: 'भोजन जोड़ें',
      searchPlaceholder: 'चावल, इडली, दाल, पनीर, ओट्स खोजें...',
      indianTab: 'भारतीय',
      internationalTab: 'अंतर्राष्ट्रीय',
      oilsTab: 'तेल व घी',
      favouritesTab: 'पसंदीदा',
      recipesTab: 'रेसिपी',
      customTab: 'कस्टम',
      copyPreviousDay: 'पिछला दिन कॉपी करें',
      photoEstimate: 'फ़ोटो से अनुमान',
      barcodeScan: 'बारकोड स्कैन',
      createCustom: 'नया कस्टम भोजन',
      createRecipe: 'रेसिपी बनाएं',
    },
    settings: {
      title: 'सेटिंग्स और गोपनीयता',
      profileSection: 'प्रोफ़ाइल और लक्ष्य',
      appearanceSection: 'थीम और ब्रांड',
      languageLabel: 'भाषा',
      themeLabel: 'थीम',
      accentLabel: 'मुख्य रंग',
      fontSizeLabel: 'फ़ॉन्ट आकार',
      routineSection: 'दैनिक दिनचर्या',
      remindersSection: 'रिमाइंडर और सूचनाएं',
      privacySection: 'गोपनीयता, बैकअप और एक्सपोर्ट',
      exportJson: 'JSON एक्सपोर्ट',
      exportCsv: 'CSV एक्सपोर्ट',
      exportPdf: 'PDF रिपोर्ट',
      encryptedBackup: 'एन्क्रिप्टेड बैकअप',
      restoreBackup: 'बैकअप पुनर्स्थापित करें',
      deleteAll: 'सभी स्थानीय डेटा हटाएं',
    },
  },
};

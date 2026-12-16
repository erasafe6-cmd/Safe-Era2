import type { AppLang } from './types';

export const UI_STRINGS: Record<AppLang, {
  nav: {
    brandSubtitle: string;
    home: string;
    courses: string;
    insights: string;
    standards: string;
    aiHub: string;
    verify: string;
    dashboardMain: string;
    certVault: string;
    learningProgress: string;
    helmetPassport: string;
    myStickers: string;
    launchMonitor: string;
    testDataset: string;
    signOut: string;
    signIn: string;
    memberArea: string;
    adminTools: string;
    closeMenu: string;
    notifications: string;
    darkMode: string;
    lightMode: string;
    profileSettings: string;
    idLabel: string;
  };
  hero: {
    kicker: string;
    title: string;
    badges: [string, string, string, string];
    subtitle: string;
    ctaPrimary: string;
    ctaSecondary: string;
    stickersTitle: string;
    stickersAction: string;
    pillars: Array<{ title: string; desc: string }>;
  };
  whyChoose: {
    kicker: string;
    headingPrefix: string;
    headingSuffix: string;
    subtitle: string;
    cta: string;
    cards: Array<{ title: string; enTag: string; desc: string }>;
  };
  stats: {
    kicker: string;
    title: string;
    subtitle: string;
    items: [
      { label: string; sublabel: string },
      { label: string; sublabel: string },
      { label: string; sublabel: string },
      { label: string; sublabel: string },
    ];
  };
  founder: {
    kicker: string;
    name: string;
    role: string;
    paragraphs: string[];
    signature: string;
    stat1Label: string;
    stat1Value: string;
    stat1Desc: string;
    stat2Label: string;
    stat2Desc: string;
    stat3Label: string;
    stat3Value: string;
    stat3Desc: string;
    portraitCaptionRole: string;
  };
  community: {
    titlePrefix: string;
    titleSuffix: string;
    desc: string;
    btn: string;
  };
  stickersPromo: {
    badge: string;
    title: string;
    desc: string;
    btn: string;
  };
  catalog: {
    heading: string;
    searchPlaceholder: string;
    noResults: string;
    audioCachedLabel: string;
    pause: string;
    listen: string;
    downloadMp3: string;
    publishTelegram: string;
    publishedTelegram: string;
    speed: string;
    showTranscript: string;
    hideTranscript: string;
    hoursUnit: string;
    listenFree: string;
    openCourseGateway: string;
    viewStudyPack: string;
    takeQuiz: string;
    retryQuiz: string;
    issueCredential: string;
    viewCredential: string;
    detailsReviews: string;
    freeLabel: string;
    selfPaced: string;
    liveTrack: string;
    pendingPayment: string;
    passedBadge: string;
    aiBotLabel: string;
  };
  generators: {
    kicker: string;
    title: string;
    subtitle: string;
    types: {
      jsa: string;
      ppe: string;
      incident: string;
      toolbox_talk: string;
    };
    activityLabel: string;
    activityPlaceholder: string;
    siteTypeLabel: string;
    equipmentLabel: string;
    workforceLabel: string;
    extraNotesLabel: string;
    generateBtn: string;
    generatingBtn: string;
    saveBtn: string;
    savedBadge: string;
    printBtn: string;
    signInPrompt: string;
  };
  aiMeeting: {
    kicker: string;
    title: string;
    subtitle: string;
    safetyPlanBtn: string;
    emergencyPlanBtn: string;
    facilityPlaceholder: string;
    voiceOn: string;
    voiceOff: string;
    inputPlaceholder: string;
    sendBtn: string;
    buildPlanBtn: string;
    savePlanBtn: string;
    savedPlanBadge: string;
    printBtn: string;
    welcomeMsg: string;
  };
  wallet: {
    kicker: string;
    title: string;
    subtitle: string;
    openDashboardBtn: string;
    openMembershipBtn: string;
    editProfileBtn: string;
    signInPromptBtn: string;
    sampleBadge: string;
    certsTab: string;
    docsTab: string;
    incompleteTab: string;
    noCertsYet: string;
    noDocsYet: string;
    viewBtn: string;
    downloadPdfBtn: string;
    resumeQuizBtn: string;
  };
  footer: {
    brand: string;
    payments: string;
    verifyLink: string;
    privacyLink: string;
    termsLink: string;
  };
}> = {
  ar: {
    nav: {
      brandSubtitle: 'منصة السلامة المهنية',
      home: 'الرئيسية',
      courses: 'البودكاست والكورسات',
      insights: 'مركز المعرفة والحوادث',
      standards: 'المواصفات والتحديثات',
      aiHub: 'المساعد ولوحة العضو',
      verify: 'تحقق الشركات',
      dashboardMain: 'لوحة العضو الرئيسية',
      certVault: 'خزنة شهاداتي المعتمدة',
      learningProgress: 'تقدم التعلم والمسار المهني',
      helmetPassport: 'جواز خوذة السلامة',
      myStickers: 'استيكرات الخوذة',
      launchMonitor: 'مراقبة الإطلاق',
      testDataset: 'بيانات الاختبار',
      signOut: 'تسجيل الخروج',
      signIn: 'تسجيل الدخول / التسجيل',
      memberArea: 'لوحة العضو والشهادات',
      adminTools: 'أدوات الإدارة والتحكم',
      closeMenu: 'إغلاق القائمة',
      notifications: 'الإشعارات',
      darkMode: 'الوضع الليلي',
      lightMode: 'الوضع النهاري',
      profileSettings: 'إدارة الملف الشخصي للشهادات',
      idLabel: 'الكود التعريفي',
    },
    hero: {
      kicker: 'أول منصة تعلم متكاملة للسلامة والصحة المهنية تجمع بين البودكاست والتدريب والذكاء الاصطناعي في الوطن العربي',
      title: 'منصة Safe Era لتأهيل واعتماد كوادر السلامة والصحة المهنية',
      badges: ['🟢 6 دورات مجانية', '🟢 50+ موضوع توعوي', '🟢 OSHA Learning Path', '🟢 ISO 45001 Resources'],
      subtitle:
        'استمع للبودكاست المهني واختبر معرفتك مجاناً، وصحّح أي نقطة تخطئ فيها لاحقاً، واحصل تلقائياً على الشهادة المعتمدة وكارنيه الاعتماد واستيكر الخوذة مع أدوات تحليل المخاطر واجتماعات الذكاء الاصطناعي لخطط السلامة والطوارئ.',
      ctaPrimary: 'استكشف البودكاست والكورسات',
      ctaSecondary: 'جرب مساعد السلامة الذكي',
      stickersTitle: 'استيكرات الكفاءة المعتمدة على الخوذة (9 Official Safety Stickers)',
      stickersAction: 'استعرض خوذة المهارات ←',
      pillars: [
        {
          title: 'تعلّم بالبودكاست والكورسات',
          desc: 'برامج لماذا السلامة وبوابتك للمجال والتأهيل الفني بصوت دائم وبث مباشر عبر تليغرام.',
        },
        {
          title: 'تحقيق الحوادث ومركز المعرفة',
          desc: 'تحليلات أسبوعية موثقة للحوادث وتحديثات OSHA و ISO 45001 و NFPA.',
        },
        {
          title: 'طوّر بتحليل المخاطر والمواصفات',
          desc: 'مولدات هندسية لتحليل مخاطر العمل JSA / HIRA ومصفوفة PPE ومكتبة المواصفات.',
        },
        {
          title: 'قد باجتماعات الذكاء الاصطناعي والاعتماد',
          desc: 'جلسات استشارية لتوليد خطط السلامة مع إصدار الشهادة وكارنيه Safe Era واستيكر الخوذة.',
        },
      ],
    },
    whyChoose: {
      kicker: 'WHY CHOOSE SAFE ERA?',
      headingPrefix: 'لماذا تختار منصة',
      headingSuffix: '؟',
      subtitle: 'منظومة تعليمية وتطبيقية متكاملة تجمع بين الوعي السمعي والتأهيل العملي والاعتماد المهني الموثق.',
      cta: 'ابدأ التعلّم اليوم · Start Learning Today',
      cards: [
        {
          title: 'التعلّم من أي مكان',
          enTag: 'Learn Anywhere',
          desc: 'وصول مرن من هاتفك أو حاسوبك أثناء العمل أو التنقل أو في المنزل دون قيود زمنية.',
        },
        {
          title: 'بودكاست السلامة العملي',
          enTag: 'Practical Safety Podcasts',
          desc: 'أول بودكاست عربي متخصص يحوّل معقدات اللوائح إلى حلقات سمعية تطبيقية واضحة.',
        },
        {
          title: 'مسارات تعلّم مهنية',
          enTag: 'Professional Learning Paths',
          desc: 'محتوى منهجي مبني وفق معايير OSHA و ISO 45001 و NFPA ومتطلبات المواقع الحديثة.',
        },
        {
          title: 'اختبارات تفاعلية',
          enTag: 'Interactive Assessments',
          desc: 'اختبار مجاني فوري يحدد نقاط الخطأ بدقة مع إتاحة تصحيحها لاحقاً لترسيخ الكفاءة.',
        },
        {
          title: 'شهادات واعتمادات رقمية',
          enTag: 'Digital Certificates',
          desc: 'إصدار تلقائي موحد للشهادة المعتمدة وكارنيه Safe Era واستيكر الخوذة برمز تحقق QR.',
        },
        {
          title: 'دراسات حالة من مواقع العمل',
          enTag: 'Real Workplace Case Studies',
          desc: 'تحليلات واقعية ومولدات مخاطر مستمدة من تحديات المصانع ومواقع الإنشاءات والمستودعات.',
        },
      ],
    },
    stats: {
      kicker: 'أرقام وإنجازات منصة Safe Era',
      title: 'إحصائيات المنصة والتدريب المباشرة',
      subtitle: 'بيانات حية تعكس حجم المجتمع المهني والبرامج المقدمة وساعات التأهيل والاعتمادات الموثقة.',
      items: [
        { label: 'عدد المشتركين', sublabel: 'عضو مسجل على المنصة' },
        { label: 'الكورسات والبرامج المقدمة', sublabel: 'برنامج تدريبي وحلقة متخصصة' },
        { label: 'عدد ساعات التدريب', sublabel: 'ساعة محتوى وتأهيل عملي' },
        { label: 'الشهادات الصادرة', sublabel: 'شهادة وكارنيه واستيكر معتمد' },
      ],
    },
    founder: {
      kicker: 'تعرّف على المؤسس · Meet the Founder',
      name: 'محمد زين العابدين',
      role: 'متخصص ومدرب في السلامة والصحة المهنية · Occupational Safety & Health Professional and Trainer',
      paragraphs: [
        'بدأت رحلتي في مجال السلامة والصحة المهنية من مواقع العمل الحقيقية، حيث رأيت كيف يمكن لمعلومة بسيطة أن تمنع حادثًا خطيرًا أو تنقذ حياة شخص.',
        'خلال سنوات عملي كمتخصص ومدرب في السلامة والصحة المهنية، لاحظت وجود فجوة كبيرة بين المعلومات النظرية التي يحصل عليها الكثير من العاملين وبين الواقع العملي داخل مواقع العمل والمصانع والمشروعات.',
        'من هنا جاءت فكرة Safe Era.',
        'لم أكن أريد إنشاء منصة لبيع الكورسات فقط، بل أردت بناء مجتمع مهني يساعد الجميع على تعلم السلامة بطريقة سهلة وعملية من خلال البودكاست، الفيديوهات التوعوية، الدورات التدريبية، والاختبارات التفاعلية.',
        'رسالتي هي جعل ثقافة السلامة متاحة لكل شخص، في أي مكان، وفي أي وقت.',
        'لأن السلامة ليست مجرد لوائح وإجراءات، بل أسلوب حياة ومسؤولية مشتركة.',
      ],
      signature: 'محمد زين العابدين',
      stat1Label: 'Years of Experience',
      stat1Value: '+10 سنوات',
      stat1Desc: 'خبرة ميدانية وتدريبية في المواقع والمصانع',
      stat2Label: 'Training Programs',
      stat2Desc: 'برامج تطبيقية ومسارات اعتماد متكاملة',
      stat3Label: 'Safety Mission',
      stat3Value: 'ثقافة حياة',
      stat3Desc: 'نشر الوعي العملي والوقاية قبل وقوع الخطر',
      portraitCaptionRole: 'مؤسس منصة Safe Era للسلامة والصحة المهنية',
    },
    community: {
      titlePrefix: 'انضم إلى قناة',
      titleSuffix: 'الرسمية على تليجرام',
      desc: 'تابع أحدث حلقات البودكاست المهني، وتنبيهات السلامة الميدانية، وتحديثات المعايير العالمية مباشرة عبر قناتنا الرسمية.',
      btn: 'الانتقال إلى قناة التليجرام',
    },
    stickersPromo: {
      badge: 'نظام الاعتماد الميداني واستيكرات الخوذة (9 Official Stickers)',
      title: '🦺 استيكرات الكفاءة المعتمدة للخوذة',
      desc: 'أكمل البرامج التدريبية واجمع استيكرات السلامة التسعة الرسمية من Safe Era، وابنِ جواز مهارات الخوذة الخاص بك لعرض كفاءاتك الموثقة في مواقع العمل.',
      btn: 'عرض استيكراتي المهنية (My Safety Stickers)',
    },
    catalog: {
      heading: 'البودكاست والكورسات المتخصصة',
      searchPlaceholder: 'ابحث بالاسم أو المعيار (OSHA, LOTO)...',
      noResults: 'لا توجد برامج مطابقة لعبارة البحث الحالية.',
      audioCachedLabel: 'ملف صوتي محفوظ في الجلسة والمنصة',
      pause: 'إيقاف مؤقت',
      listen: 'اسمع',
      downloadMp3: 'تحميل MP3',
      publishTelegram: 'نشر في تليجرام',
      publishedTelegram: 'تم النشر ✅',
      speed: 'السرعة',
      showTranscript: 'عرض النص المكتوب',
      hideTranscript: 'إخفاء النص المكتوب',
      hoursUnit: 'ساعة تدريبية',
      listenFree: 'استمع مجاناً',
      openCourseGateway: 'تفاصيل الكورس والتسجيل',
      viewStudyPack: 'المادة العلمية والبطاقات',
      takeQuiz: 'ابدأ الاختبار المجاني',
      retryQuiz: 'تصحيح أخطاء الاختبار',
      issueCredential: 'إصدار الشهادة والاعتماد',
      viewCredential: 'عرض الشهادة والكارنيه',
      detailsReviews: 'التفاصيل والتقييمات',
      freeLabel: 'مجاني',
      selfPaced: 'تعلّم ذاتي',
      liveTrack: 'مباشر أونلاين',
      pendingPayment: 'قيد المراجعة',
      passedBadge: 'ناجح',
      aiBotLabel: 'اسأل المساعد الذكي حول الحلقة',
    },
    generators: {
      kicker: 'المولدات الهندسية الذكية · OSHA & ISO 45001',
      title: 'مولدات تحليل المخاطر JSA / HIRA ومصفوفة PPE وتقارير الحوادث',
      subtitle: 'أدخل تفاصيل النشاط الميداني ليقوم المستشار الهندسي بتوليد مصفوفة مخاطر متكاملة وضوابط وقائية جاهزة للطباعة والحفظ في ملفك.',
      types: {
        jsa: 'تحليل أمان الوظيفة JSA & HIRA',
        ppe: 'مصفوفة مهمات الوقاية PPE',
        incident: 'تحقيق حادث وأسباب جذرية RCA',
        toolbox_talk: 'محاضرة سلامة ميدانية Toolbox Talk',
      },
      activityLabel: 'وصف النشاط أو المهمة الميدانية *',
      activityPlaceholder: 'مثال: لحام وقطع أنابيب في مكان مرتفع أو صيانة لوحة كهرباء رئيسية...',
      siteTypeLabel: 'نوع الموقع / المنشأة',
      equipmentLabel: 'المعدات والمواد المستخدمة',
      workforceLabel: 'عدد العمالة',
      extraNotesLabel: 'ملاحظات أو ظروف إضافية',
      generateBtn: 'توليد التحليل الهندسي الآن',
      generatingBtn: 'جارٍ إعداد التحليل الهندسي...',
      saveBtn: 'حفظ في خزنة وثائقي',
      savedBadge: 'تم الحفظ في ملفك ✅',
      printBtn: 'طباعة / PDF',
      signInPrompt: 'يرجى تسجيل الدخول لتشغيل المولد الهندسي وحفظ التقرير',
    },
    aiMeeting: {
      kicker: 'غرفة اجتماعات السلامة الاستشارية بالذكاء الاصطناعي',
      title: 'مساعد Safe Era التفاعلي لبناء خطط السلامة والطوارئ',
      subtitle: 'حوار استشاري نصي وصوتي خطوة بخطوة لإعداد خطة السلامة المهنية (HSE Plan) أو خطة الطوارئ والإخلاء وفق NFPA & ISO 45001.',
      safetyPlanBtn: 'خطة السلامة العامة (HSE Plan)',
      emergencyPlanBtn: 'خطة الطوارئ والإخلاء (ERP)',
      facilityPlaceholder: 'اسم المنشأة أو المشروع...',
      voiceOn: 'الرد الصوتي مفعّل',
      voiceOff: 'الرد الصوتي صامت',
      inputPlaceholder: 'اكتب تفاصيل موقعك أو سؤالك للمستشار الذكي...',
      sendBtn: 'إرسال',
      buildPlanBtn: 'اعتماد وتوليد الخطة النهائية',
      savePlanBtn: 'حفظ الخطة في ملفك',
      savedPlanBadge: 'تم حفظ الخطة ✅',
      printBtn: 'طباعة الخطة',
      welcomeMsg:
        'مرحباً بك في غرفة الاجتماعات الاستشارية لمنصة Safe Era. أخبرني بنشاط منشأتك أو مشروعك وعدد العاملين وأبرز المعدات أو المواد الموجودة لنبني معاً خطة معتمدة خطوة بخطوة.',
    },
    wallet: {
      kicker: 'لوحة العضو والاعتمادات الثلاثية الموحدة',
      title: 'خزنة الشهادات، كارنيه العضوية، واستيكرات الخوذة',
      subtitle: 'استعرض جميع شهاداتك المعتمدة وفق OSHA و ISO 45001 و NFPA، واطبع كارنيه Safe Era وتقارير تحليل المخاطر المحفوظة.',
      openDashboardBtn: 'فتح لوحة العضو الكاملة',
      openMembershipBtn: 'عرض كارنيه العضوية',
      editProfileBtn: 'تعديل بيانات الشهادة والصورة',
      signInPromptBtn: 'سجّل الدخول لعرض شهاداتك ووثائقك',
      sampleBadge: 'نموذج توضيحي للاعتماد الثلاثي',
      certsTab: 'الشهادات المعتمدة',
      docsTab: 'الخطط والتقارير المحفوظة',
      incompleteTab: 'اختبارات قيد الاستكمال',
      noCertsYet: 'لم تصدر أي شهادة بعد. اجتز اختبار أي بودكاست أو كورس لإصدار الشهادة والكارنيه واستيكر الخوذة.',
      noDocsYet: 'لا توجد تقارير أو خطط محفوظة بعد. استخدم المولدات الذكية أو غرفة الاجتماعات لحفظ أول وثيقة.',
      viewBtn: 'معاينة وطباعة',
      downloadPdfBtn: 'تحميل PDF',
      resumeQuizBtn: 'استكمال / تصحيح الاختبار',
    },
    footer: {
      brand: 'Safe Era — منصة السلامة والصحة المهنية في مصر والوطن العربي',
      payments: 'الدفع المعتمد: إنستا باي (InstaPay) · المحافظ الإلكترونية (كاش)',
      verifyLink: 'بوابة التحقق للشركات والأفراد',
      privacyLink: 'سياسة الخصوصية',
      termsLink: 'شروط الخدمة',
    },
  },
  en: {
    nav: {
      brandSubtitle: 'Occupational Safety Platform',
      home: 'Home',
      courses: 'Podcasts & Courses',
      insights: 'Knowledge & Incidents',
      standards: 'Standards & Updates',
      aiHub: 'AI Tools & Member Hub',
      verify: 'Company Verification',
      dashboardMain: 'Member Dashboard',
      certVault: 'Certified Certificate Vault',
      learningProgress: 'Learning Progress & Path',
      helmetPassport: 'Safety Helmet Passport',
      myStickers: 'Helmet Safety Stickers',
      launchMonitor: 'Launch Monitor',
      testDataset: 'Test Dataset',
      signOut: 'Sign Out',
      signIn: 'Sign In / Register',
      memberArea: 'Member Area & Credentials',
      adminTools: 'Administration & Control',
      closeMenu: 'Close Menu',
      notifications: 'Notifications',
      darkMode: 'Dark Mode',
      lightMode: 'Light Mode',
      profileSettings: 'Certificate Profile Settings',
      idLabel: 'Member Code',
    },
    hero: {
      kicker: 'First integrated Occupational Safety & Health learning platform combining podcasts, technical courses, and AI risk tools',
      title: 'Safe Era Platform for Qualifying & Accrediting Occupational Safety & Health Professionals',
      badges: ['🟢 6 Free Courses', '🟢 50+ Safety Topics', '🟢 OSHA Learning Path', '🟢 ISO 45001 Resources'],
      subtitle:
        'Listen to specialist HSE podcasts, take free assessments and review your mistakes, and automatically receive your accredited certificate, Safe Era ID card, and helmet sticker—alongside AI tools for JSA/HIRA and emergency planning.',
      ctaPrimary: 'Explore Podcasts & Courses',
      ctaSecondary: 'Try AI Safety Assistant',
      stickersTitle: 'Accredited Helmet Competency Stickers (9 Official Safety Stickers)',
      stickersAction: 'View Skill Helmet →',
      pillars: [
        {
          title: 'Learn via Podcasts & Courses',
          desc: 'Why Safety, Gateway to HSE, and Technical Qualification tracks with permanent audio and Telegram broadcasts.',
        },
        {
          title: 'Incident Investigations & Knowledge',
          desc: 'Verified weekly incident root-cause analyses and official OSHA, ISO 45001 & NFPA updates.',
        },
        {
          title: 'Risk Analysis & Standards Library',
          desc: 'Engineering generators for JSA / HIRA, PPE matrices, and searchable OSHA/ISO/NFPA clauses.',
        },
        {
          title: 'AI Consultation & Triple Credentials',
          desc: 'Interactive AI planning sessions plus unified issuance of Certificate, ID Card, and Helmet Sticker.',
        },
      ],
    },
    whyChoose: {
      kicker: 'WHY CHOOSE SAFE ERA?',
      headingPrefix: 'Why Choose',
      headingSuffix: '?',
      subtitle: 'An integrated learning and applied safety ecosystem uniting audio awareness, hands-on training, and verified accreditation.',
      cta: 'Start Learning Today',
      cards: [
        {
          title: 'Learn Anywhere',
          enTag: 'Flexible Access',
          desc: 'Access from your phone or desktop on-site, during your commute, or at home with zero schedule limits.',
        },
        {
          title: 'Practical Safety Podcasts',
          enTag: 'Audio Field Guides',
          desc: 'First specialized safety podcast turning complex regulations into clear, practical field episodes.',
        },
        {
          title: 'Professional Learning Paths',
          enTag: 'OSHA · ISO 45001 · NFPA',
          desc: 'Structured curriculum built on international OSHA, ISO 45001, and NFPA standards for modern workplaces.',
        },
        {
          title: 'Interactive Assessments',
          enTag: 'Instant Feedback',
          desc: 'Free immediate quizzes that pinpoint gaps accurately and let you correct errors to master competencies.',
        },
        {
          title: 'Digital Certificates & QR ID',
          enTag: 'Triple Accreditation',
          desc: 'Unified issuance of your verified certificate, Safe Era membership ID card, and helmet sticker with QR verification.',
        },
        {
          title: 'Real Workplace Case Studies',
          enTag: 'Field Case Studies',
          desc: 'Practical incident analyses and risk generators drawn from factories, construction sites, and warehouses.',
        },
      ],
    },
    stats: {
      kicker: 'Safe Era Milestones & Reach',
      title: 'Live Platform & Training Statistics',
      subtitle: 'Real-time figures reflecting our professional HSE community, training programs, hours delivered, and verified credentials.',
      items: [
        { label: 'Registered Members', sublabel: 'Active HSE professionals & learners' },
        { label: 'Courses & Episodes', sublabel: 'Specialized programs & podcasts' },
        { label: 'Training Hours', sublabel: 'Hours of applied HSE content' },
        { label: 'Issued Credentials', sublabel: 'Certificates, ID cards & stickers' },
      ],
    },
    founder: {
      kicker: 'Meet the Founder',
      name: 'Mohamed Zain El Abdeen',
      role: 'Occupational Safety and Health Professional and Trainer',
      paragraphs: [
        'My journey in Occupational Safety and Health began on real worksites, where I witnessed firsthand how a single practical piece of knowledge can prevent a severe accident or save a human life.',
        'Throughout years of working as an OSH specialist and trainer, I noticed a wide gap between theoretical classroom material and the daily realities inside factories, construction sites, and industrial projects.',
        'That is why Safe Era was born.',
        'I did not want to build just another course marketplace—I wanted to build a professional safety community that helps everyone learn safety easily and practically through podcasts, awareness media, specialized training, and interactive quizzes.',
        'My mission is to make safety culture accessible to everyone, everywhere, at any time.',
        'Because safety is not merely regulations and checklists—it is a way of life and a shared responsibility.',
      ],
      signature: 'Mohamed Zain El Abdeen',
      stat1Label: 'Years of Experience',
      stat1Value: '+10 Years',
      stat1Desc: 'Field & training experience across sites & plants',
      stat2Label: 'Training Programs',
      stat2Desc: 'Applied programs & integrated accreditation tracks',
      stat3Label: 'Safety Mission',
      stat3Value: 'Culture of Life',
      stat3Desc: 'Spreading practical awareness before hazards strike',
      portraitCaptionRole: 'Founder of Safe Era Occupational Safety & Health Platform',
    },
    community: {
      titlePrefix: 'Join the Official',
      titleSuffix: 'Telegram Channel',
      desc: 'Follow the latest HSE podcast episodes, field safety alerts, and international standards updates directly on our official channel.',
      btn: 'Open Telegram Channel',
    },
    stickersPromo: {
      badge: 'Field Accreditation & Helmet Stickers System (9 Official Stickers)',
      title: '🦺 Earn Recognized Safety Stickers',
      desc: 'Complete training programs, collect the 9 official Safe Era Safety Skills Stickers, build your helmet Skill Passport, and showcase verified competencies across industrial workplaces.',
      btn: 'View My Safety Stickers',
    },
    catalog: {
      heading: 'Specialized Podcasts & Technical Courses',
      searchPlaceholder: 'Search by title or standard (OSHA, LOTO)...',
      noResults: 'No programs match your current search.',
      audioCachedLabel: 'Audio saved in session & platform library',
      pause: 'Pause',
      listen: 'Listen',
      downloadMp3: 'Download Audio',
      publishTelegram: 'Publish to Telegram',
      publishedTelegram: 'Published ✅',
      speed: 'Speed',
      showTranscript: 'Show Script',
      hideTranscript: 'Hide Script',
      hoursUnit: 'Training Hours',
      listenFree: 'Listen Free',
      openCourseGateway: 'Course Details & Enrollment',
      viewStudyPack: 'Study Material & Flashcards',
      takeQuiz: 'Take Free Quiz',
      retryQuiz: 'Review & Fix Mistakes',
      issueCredential: 'Issue Certificate & ID',
      viewCredential: 'View Certificate & ID',
      detailsReviews: 'Details & Reviews',
      freeLabel: 'Free',
      selfPaced: 'Self-Paced',
      liveTrack: 'Live Online',
      pendingPayment: 'Under Review',
      passedBadge: 'Passed',
      aiBotLabel: 'Ask AI Assistant about this episode',
    },
    generators: {
      kicker: 'Engineering AI Generators · OSHA & ISO 45001',
      title: 'JSA / HIRA Risk Analysis, PPE Matrix & Incident RCA Generators',
      subtitle: 'Enter your field activity details to generate a complete engineering risk matrix and preventive controls ready to print or save.',
      types: {
        jsa: 'JSA & HIRA Risk Analysis',
        ppe: 'PPE Matrix Generator',
        incident: 'Incident Investigation & RCA',
        toolbox_talk: 'Field Toolbox Talk',
      },
      activityLabel: 'Activity or Task Description *',
      activityPlaceholder: 'Example: Pipe welding at height or main electrical panel maintenance...',
      siteTypeLabel: 'Site / Facility Type',
      equipmentLabel: 'Equipment & Materials Used',
      workforceLabel: 'Workforce Count',
      extraNotesLabel: 'Additional Notes or Site Conditions',
      generateBtn: 'Generate Engineering Analysis',
      generatingBtn: 'Generating Engineering Matrix...',
      saveBtn: 'Save to My Vault',
      savedBadge: 'Saved to Profile ✅',
      printBtn: 'Print / PDF',
      signInPrompt: 'Please sign in to run the AI generator and save reports',
    },
    aiMeeting: {
      kicker: 'AI Safety Consultation Meeting Room',
      title: 'Interactive Safe Era Advisor for Safety & Emergency Plans',
      subtitle: 'Step-by-step text & voice consultation to build an accredited HSE Management Plan or Emergency Evacuation Plan aligned with NFPA & ISO 45001.',
      safetyPlanBtn: 'General HSE Plan',
      emergencyPlanBtn: 'Emergency & Evacuation Plan (ERP)',
      facilityPlaceholder: 'Facility or project name...',
      voiceOn: 'Voice Reply On',
      voiceOff: 'Voice Reply Muted',
      inputPlaceholder: 'Describe your site operations or ask the safety advisor...',
      sendBtn: 'Send',
      buildPlanBtn: 'Generate Final Accredited Plan',
      savePlanBtn: 'Save Plan to Profile',
      savedPlanBadge: 'Plan Saved ✅',
      printBtn: 'Print Plan',
      welcomeMsg:
        'Welcome to the Safe Era AI Consultation Room. Tell me about your facility or project, workforce size, and key equipment or hazards so we can build your accredited plan step by step.',
    },
    wallet: {
      kicker: 'Member Hub & Unified Triple Accreditation',
      title: 'Certificate Vault, Membership ID Card & Helmet Stickers',
      subtitle: 'View your OSHA, ISO 45001, and NFPA accredited certificates, print your Safe Era ID card, and access saved risk assessments.',
      openDashboardBtn: 'Open Full Member Dashboard',
      openMembershipBtn: 'View Membership ID Card',
      editProfileBtn: 'Edit Certificate Name & Photo',
      signInPromptBtn: 'Sign in to view your certificates and saved documents',
      sampleBadge: 'Triple Accreditation Preview Sample',
      certsTab: 'Issued Certificates',
      docsTab: 'Saved Plans & Reports',
      incompleteTab: 'Quizzes in Progress',
      noCertsYet: 'No certificates issued yet. Pass any podcast or course quiz to issue your certificate, ID card, and helmet sticker.',
      noDocsYet: 'No saved reports or plans yet. Use the AI Generators or Consultation Room to save your first document.',
      viewBtn: 'Preview & Print',
      downloadPdfBtn: 'Download PDF',
      resumeQuizBtn: 'Resume / Fix Quiz',
    },
    footer: {
      brand: 'Safe Era — Occupational Safety & Health Academy & Registry',
      payments: 'Accepted Payments: InstaPay · Mobile Wallets',
      verifyLink: 'Employer & Member Verification Portal',
      privacyLink: 'Privacy Policy',
      termsLink: 'Terms of Service',
    },
  },
  fr: {
    nav: {
      brandSubtitle: 'Plateforme Santé & Sécurité',
      home: 'Accueil',
      courses: 'Podcasts & Cours',
      insights: 'Savoir & Incidents',
      standards: 'Normes & Mises à jour',
      aiHub: 'Outils IA & Membre',
      verify: 'Vérification Entreprises',
      dashboardMain: 'Tableau de Bord Membre',
      certVault: 'Coffre de Certificats',
      learningProgress: 'Progression d’Apprentissage',
      helmetPassport: 'Passeport Casque de Sécurité',
      myStickers: 'Autocollants Casque',
      launchMonitor: 'Moniteur de Lancement',
      testDataset: 'Données Test',
      signOut: 'Se Déconnecter',
      signIn: 'Connexion / Inscription',
      memberArea: 'Espace Membre & Certificats',
      adminTools: 'Administration & Contrôle',
      closeMenu: 'Fermer le Menu',
      notifications: 'Notifications',
      darkMode: 'Mode Sombre',
      lightMode: 'Mode Clair',
      profileSettings: 'Paramètres du Profil Certificat',
      idLabel: 'Code Membre',
    },
    hero: {
      kicker: 'Première plateforme intégrée de Santé et Sécurité au Travail combinant podcasts, formation technique et outils IA',
      title: 'Plateforme Safe Era pour la Qualification et l’Accréditation des Professionnels HSE',
      badges: ['🟢 6 Cours Gratuits', '🟢 50+ Sujets Prévention', '🟢 Parcours OSHA', '🟢 Ressources ISO 45001'],
      subtitle:
        'Écoutez les podcasts HSE spécialisés, passez des évaluations gratuites avec correction guidée et obtenez automatiquement votre certificat accrédité, votre carte Safe Era et votre autocollant de casque, avec générateurs JSA/HIRA.',
      ctaPrimary: 'Explorer Podcasts & Cours',
      ctaSecondary: 'Essayer l’Assistant IA Sécurité',
      stickersTitle: 'Autocollants de Compétence Certifiés pour Casque (9 Official Safety Stickers)',
      stickersAction: 'Voir le Casque de Compétences →',
      pillars: [
        {
          title: 'Apprendre via Podcasts & Cours',
          desc: 'Parcours Pourquoi la Sécurité, Passerelle HSE et Qualification Technique avec audio permanent.',
        },
        {
          title: 'Enquêtes Incidents & Savoir',
          desc: 'Analyses hebdomadaires vérifiées des causes racines et mises à jour OSHA, ISO 45001 & NFPA.',
        },
        {
          title: 'Analyse des Risques & Normes',
          desc: 'Générateurs d’ingénierie JSA / HIRA, matrices PPE et bibliothèque de clauses OSHA/ISO/NFPA.',
        },
        {
          title: 'Conseil IA & Triple Accréditation',
          desc: 'Sessions de planification IA et délivrance unifiée Certificat, Carte Membre et Autocollant.',
        },
      ],
    },
    whyChoose: {
      kicker: 'POURQUOI CHOISIR SAFE ERA ?',
      headingPrefix: 'Pourquoi choisir',
      headingSuffix: ' ?',
      subtitle: 'Un écosystème complet unissant sensibilisation audio, formation appliquée et accréditation vérifiée.',
      cta: 'Commencer Aujourd’hui',
      cards: [
        {
          title: 'Apprendre Partout',
          enTag: 'Accès Flexible',
          desc: 'Accédez depuis votre mobile ou ordinateur sur chantier, en déplacement ou chez vous sans contrainte.',
        },
        {
          title: 'Podcasts Sécurité Pratiques',
          enTag: 'Guides Audio Terrain',
          desc: 'Des épisodes audio clairs transformant les réglementations complexes en réflexes concrets de terrain.',
        },
        {
          title: 'Parcours Professionnels',
          enTag: 'OSHA · ISO 45001 · NFPA',
          desc: 'Contenu structuré conforme aux référentiels internationaux OSHA, ISO 45001 et NFPA.',
        },
        {
          title: 'Évaluations Interactives',
          enTag: 'Retour Immédiat',
          desc: 'Quiz gratuits identifiant précisément les erreurs avec possibilité de correction pour ancrer les acquis.',
        },
        {
          title: 'Certificats Numériques & QR',
          enTag: 'Triple Accréditation',
          desc: 'Émission automatique du certificat, de la carte Safe Era et de l’autocollant casque vérifiable par QR.',
        },
        {
          title: 'Études de Cas Réelles',
          enTag: 'Retours d’Expérience',
          desc: 'Analyses d’accidents et générateurs de risques issus des défis d’usines, chantiers et entrepôts.',
        },
      ],
    },
    stats: {
      kicker: 'Chiffres & Portée Safe Era',
      title: 'Statistiques en Direct de la Plateforme',
      subtitle: 'Données en temps réel reflétant notre communauté HSE, les programmes proposés, les heures de formation et les accréditations.',
      items: [
        { label: 'Membres Inscrits', sublabel: 'Professionnels et apprenants HSE' },
        { label: 'Cours & Épisodes', sublabel: 'Programmes et podcasts spécialisés' },
        { label: 'Heures de Formation', sublabel: 'Heures de contenu HSE appliqué' },
        { label: 'Certificats Délivrés', sublabel: 'Certificats, cartes et autocollants' },
      ],
    },
    founder: {
      kicker: 'Rencontrer le Fondateur',
      name: 'Mohamed Zain El Abdeen',
      role: 'Spécialiste et Formateur en Santé et Sécurité au Travail',
      paragraphs: [
        'Mon parcours en Santé et Sécurité au Travail a commencé sur de véritables chantiers, où j’ai constaté comment une simple information pratique peut prévenir un accident grave ou sauver une vie.',
        'Au fil de mes années d’expérience comme spécialiste et formateur SST, j’ai observé un grand écart entre les cours théoriques et la réalité quotidienne des usines et chantiers.',
        'C’est ainsi qu’est née l’idée de Safe Era.',
        'Je ne voulais pas créer une simple plateforme de cours, mais bâtir une communauté professionnelle permettant à chacun d’apprendre la sécurité simplement via podcasts, vidéos, formations et quiz interactifs.',
        'Ma mission est de rendre la culture sécurité accessible à tous, partout et à tout moment.',
        'Car la sécurité n’est pas qu’une suite de règlements, mais un mode de vie et une responsabilité partagée.',
      ],
      signature: 'Mohamed Zain El Abdeen',
      stat1Label: 'Années d’Expérience',
      stat1Value: '+10 Ans',
      stat1Desc: 'Expérience terrain et formation industrielle',
      stat2Label: 'Programmes de Formation',
      stat2Desc: 'Parcours appliqués et accréditation intégrée',
      stat3Label: 'Mission Sécurité',
      stat3Value: 'Culture de Vie',
      stat3Desc: 'Diffuser la prévention pratique avant le danger',
      portraitCaptionRole: 'Fondateur de la plateforme Safe Era SST / HSE',
    },
    community: {
      titlePrefix: 'Rejoignez la Chaîne Officielle',
      titleSuffix: 'sur Telegram',
      desc: 'Suivez les derniers épisodes du podcast HSE, les alertes terrain et les mises à jour des normes internationales.',
      btn: 'Accéder à la Chaîne Telegram',
    },
    stickersPromo: {
      badge: 'Accréditation Terrain & Autocollants Casque (9 Official Stickers)',
      title: '🦺 Obtenez des Autocollants de Sécurité Reconnus',
      desc: 'Complétez les formations, collectionnez les 9 autocollants officiels Safe Era et construisez votre passeport compétences sur casque.',
      btn: 'Voir Mes Autocollants Sécurité',
    },
    catalog: {
      heading: 'Podcasts & Cours Techniques Spécialisés',
      searchPlaceholder: 'Rechercher par titre ou norme (OSHA, LOTO)...',
      noResults: 'Aucun programme ne correspond à votre recherche.',
      audioCachedLabel: 'Audio enregistré dans la session et la bibliothèque',
      pause: 'Pause',
      listen: 'Écouter',
      downloadMp3: 'Télécharger Audio',
      publishTelegram: 'Publier sur Telegram',
      publishedTelegram: 'Publié ✅',
      speed: 'Vitesse',
      showTranscript: 'Afficher le Script',
      hideTranscript: 'Masquer le Script',
      hoursUnit: 'Heures de formation',
      listenFree: 'Écouter Gratuitement',
      openCourseGateway: 'Détails & Inscription',
      viewStudyPack: 'Support Scientifique & Fiches',
      takeQuiz: 'Passer le Quiz Gratuit',
      retryQuiz: 'Corriger les Erreurs',
      issueCredential: 'Émettre Certificat & Carte',
      viewCredential: 'Voir Certificat & Carte',
      detailsReviews: 'Détails & Avis',
      freeLabel: 'Gratuit',
      selfPaced: 'Auto-rythmé',
      liveTrack: 'En Direct',
      pendingPayment: 'En Révision',
      passedBadge: 'Réussi',
      aiBotLabel: 'Poser une question à l’IA sur cet épisode',
    },
    generators: {
      kicker: 'Générateurs d’Ingénierie IA · OSHA & ISO 45001',
      title: 'Générateurs JSA / HIRA, Matrice PPE & Enquête Incidents RCA',
      subtitle: 'Saisissez les détails de votre activité terrain pour générer une matrice des risques et mesures de prévention prête à imprimer.',
      types: {
        jsa: 'Analyse de Risques JSA & HIRA',
        ppe: 'Matrice des Équipements PPE',
        incident: 'Analyse d’Accident & Causes RCA',
        toolbox_talk: 'Causerie Sécurité Toolbox Talk',
      },
      activityLabel: 'Description de l’activité ou tâche *',
      activityPlaceholder: 'Exemple : Soudage en hauteur ou maintenance d’armoire électrique...',
      siteTypeLabel: 'Type de Site / Installation',
      equipmentLabel: 'Équipements et Matériaux Utilisés',
      workforceLabel: 'Effectif Impliqué',
      extraNotesLabel: 'Notes ou Conditions Supplémentaires',
      generateBtn: 'Générer l’Analyse Technique',
      generatingBtn: 'Génération en cours...',
      saveBtn: 'Enregistrer dans Mon Coffre',
      savedBadge: 'Enregistré ✅',
      printBtn: 'Imprimer / PDF',
      signInPrompt: 'Veuillez vous connecter pour utiliser le générateur IA et sauvegarder',
    },
    aiMeeting: {
      kicker: 'Salle de Réunion Consultative IA Sécurité',
      title: 'Conseiller Interactif Safe Era pour Plans HSE & Urgence',
      subtitle: 'Consultation guidée texte et voix pour bâtir un plan HSE ou un plan d’évacuation d’urgence conforme NFPA & ISO 45001.',
      safetyPlanBtn: 'Plan HSE Général',
      emergencyPlanBtn: 'Plan d’Urgence & Évacuation (ERP)',
      facilityPlaceholder: 'Nom de l’établissement ou du projet...',
      voiceOn: 'Réponse Vocale Active',
      voiceOff: 'Réponse Vocale Muet',
      inputPlaceholder: 'Décrivez votre site ou posez votre question au conseiller IA...',
      sendBtn: 'Envoyer',
      buildPlanBtn: 'Générer le Plan Final Accrédité',
      savePlanBtn: 'Enregistrer le Plan',
      savedPlanBadge: 'Plan Enregistré ✅',
      printBtn: 'Imprimer le Plan',
      welcomeMsg:
        'Bienvenue dans la salle de consultation IA Safe Era. Décrivez votre activité, vos effectifs et vos équipements clés afin d’élaborer votre plan accrédité étape par étape.',
    },
    wallet: {
      kicker: 'Espace Membre & Triple Accréditation Unifiée',
      title: 'Coffre de Certificats, Carte Membre & Autocollants Casque',
      subtitle: 'Consultez vos certificats OSHA, ISO 45001 et NFPA, imprimez votre carte Safe Era et accédez à vos rapports enregistrés.',
      openDashboardBtn: 'Ouvrir le Tableau de Bord Complet',
      openMembershipBtn: 'Voir la Carte de Membre',
      editProfileBtn: 'Modifier Nom & Photo du Certificat',
      signInPromptBtn: 'Connectez-vous pour accéder à vos certificats et documents',
      sampleBadge: 'Aperçu Exemple Triple Accréditation',
      certsTab: 'Certificats Délivrés',
      docsTab: 'Plans & Rapports Enregistrés',
      incompleteTab: 'Quiz en Cours',
      noCertsYet: 'Aucun certificat émis pour le moment. Réussissez un quiz pour délivrer votre certificat, carte et autocollant.',
      noDocsYet: 'Aucun rapport enregistré pour le moment. Utilisez les générateurs IA ou la salle de réunion pour créer votre premier document.',
      viewBtn: 'Aperçu & Imprimer',
      downloadPdfBtn: 'Télécharger PDF',
      resumeQuizBtn: 'Reprendre / Corriger le Quiz',
    },
    footer: {
      brand: 'Safe Era — Académie et Registre de Santé & Sécurité au Travail',
      payments: 'Paiements Acceptés : InstaPay · Portefeuilles Mobiles',
      verifyLink: 'Portail de Vérification Entreprises & Membres',
      privacyLink: 'Politique de confidentialité',
      termsLink: "Conditions d'utilisation",
    },
  },
};

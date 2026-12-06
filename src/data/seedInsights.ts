import constructionCover from '../assets/images/construction_site_hazards_1796465988790.jpg';
import podcastCover from '../assets/images/safety_podcast_mobile_1796465988287.jpg';
import inspectionCover from '../assets/images/site_ppe_inspection_1796465989152.jpg';
import excavationCover from '../assets/images/excavation_incident_cover_1796554795828.jpg';
import craneCover from '../assets/images/crane_lifting_cover_1796554795334.jpg';
import heightsCover from '../assets/images/heights_fall_cover_1796554796524.jpg';
import confinedCover from '../assets/images/confined_space_cover_1796554796952.jpg';
import standardsCover from '../assets/images/standards_compliance_cover_1796554797036.jpg';
import statisticsCover from '../assets/images/safety_statistics_cover_1796554798336.jpg';
import type {
  AlertCategory,
  AlertPriority,
  InsightCategory,
  InsightIndustryFilter,
  KnowledgeInsight,
  RoleImplications,
  WatchInterest,
} from '../types/platform';

export const INSIGHT_CATEGORY_META: Record<
  InsightCategory,
  { label: string; badgeIcon: string; description: string }
> = {
  incidents: {
    label: 'الحوادث والتحقيقات',
    badgeIcon: '🚨',
    description: 'تحقيقات رسمية وتحليل الأسباب الجذرية وخطوط الزمن للحوادث الميدانية',
  },
  standards: {
    label: 'المعايير والمواصفات العالمية',
    badgeIcon: '📚',
    description: 'تعديلات ومقارنات مواصفات OSHA و ISO 45001 و ISO 14001 و NFPA و ILO',
  },
  regulations: {
    label: 'التشريعات والقوانين',
    badgeIcon: '⚖️',
    description: 'القرارات التنظيمية والتشريعية ومتطلبات الامتثال الرسمية ومواعيدها',
  },
  case_studies: {
    label: 'دراسات حالة واقعية',
    badgeIcon: '🏭',
    description: 'تطبيقات صناعية وإنشائية واقعية وإعادة تصميم ضوابط السلامة',
  },
  lessons: {
    label: 'الدروس المستفادة',
    badgeIcon: '🔍',
    description: 'الخلاصات الوقائية العملية القابلة للتنفيذ في مواقع العمل اليومية',
  },
  statistics: {
    label: 'الإحصائيات والتقارير',
    badgeIcon: '📊',
    description: 'مؤشرات الحوادث والامتثال العالمية الصادرة عن الهيئات الرسمية',
  },
};

export const INDUSTRY_LABELS: Record<InsightIndustryFilter, string> = {
  construction: 'الإنشاءات والمقاولات',
  manufacturing: 'التصنيع والإنتاج',
  oil_gas: 'النفط والغاز',
  electrical: 'الأعمال الكهربائية',
  fire_safety: 'الوقاية من الحريق',
  lifting: 'عمليات الرفع والونش',
  excavation: 'الحفر والخنادق',
  confined_space: 'الأماكن المحصورة',
  chemical_safety: 'السلامة الكيميائية',
};

export const ALERT_CATEGORY_LABELS: Record<AlertCategory, { label: string; icon: string }> = {
  major_incident: { label: 'حادث صناعي جسيم', icon: '🚨' },
  osha_update: { label: 'تحديث OSHA رسمي', icon: '📜' },
  iso_update: { label: 'تحديث مواصفات ISO', icon: '📚' },
  nfpa_update: { label: 'تعديل كود NFPA', icon: '🔥' },
  labor_law: { label: 'تشريع وقانون عمل', icon: '⚖️' },
  chemical_alert: { label: 'تنبيه مخاطر كيميائية', icon: '☣️' },
  construction_alert: { label: 'تنبيه مواقع الإنشاءات', icon: '🏗️' },
  electrical_alert: { label: 'تنبيه سلامة كهربائية', icon: '⚡' },
  global_bulletin: { label: 'نشرة سلامة دولية', icon: '🌐' },
};

export const WATCH_INTEREST_LABELS: Record<WatchInterest, string> = {
  construction: 'الإنشاءات والمرتفعات',
  manufacturing: 'التصنيع والماكينات',
  oil_gas: 'النفط والغاز والعمليات',
  fire_safety: 'مكافحة الحريق والطوارئ',
  electrical: 'الطاقة والكهرباء (LOTO)',
  environmental: 'البيئة والاستدامة (ISO 14001)',
  occupational_health: 'الصحة المهنية والإجهاد الحراري',
  iso_standards: 'معايير ISO 45001 / 14001',
  osha_standards: 'معايير وتشريعات OSHA',
  nfpa_updates: 'تحديثات أكواد NFPA',
  accident_investigations: 'تحقيقات الحوادث الجسيمة',
  safety_bulletins: 'نشرات السلامة والوقاية',
  legal_regulatory: 'التعديلات القانونية والتشريعية',
};

export interface OfficialAlertFeedConfig {
  key: WatchInterest;
  label: string;
  enLabel: string;
  matcher: (insight: KnowledgeInsight) => boolean;
}

export const OFFICIAL_ALERT_FEEDS: OfficialAlertFeedConfig[] = [
  {
    key: 'osha_standards',
    label: 'تحديثات OSHA',
    enLabel: 'OSHA Updates',
    matcher: (ins) =>
      ins.alertCategory === 'osha_update' ||
      ins.interests.includes('osha_standards') ||
      ins.standardDiff?.standard === 'OSHA' ||
      ins.sources.some((s) => /osha\.gov|osha/i.test(`${s.name} ${s.url}`)),
  },
  {
    key: 'iso_standards',
    label: 'تحديثات ISO',
    enLabel: 'ISO Updates',
    matcher: (ins) =>
      ins.alertCategory === 'iso_update' ||
      ins.interests.includes('iso_standards') ||
      ins.standardDiff?.standard === 'ISO 45001' ||
      ins.standardDiff?.standard === 'ISO 14001' ||
      ins.sources.some((s) => /iso\.org|\biso\b/i.test(`${s.name} ${s.url}`)),
  },
  {
    key: 'nfpa_updates',
    label: 'تحديثات NFPA',
    enLabel: 'NFPA Updates',
    matcher: (ins) =>
      ins.alertCategory === 'nfpa_update' ||
      ins.interests.includes('nfpa_updates') ||
      ins.standardDiff?.standard === 'NFPA' ||
      ins.sources.some((s) => /nfpa\.org|\bnfpa\b/i.test(`${s.name} ${s.url}`)),
  },
  {
    key: 'accident_investigations',
    label: 'تحقيقات الحوادث',
    enLabel: 'Accident Investigations',
    matcher: (ins) =>
      ins.category === 'incidents' ||
      ins.isWeeklyIncident ||
      ins.alertCategory === 'major_incident' ||
      ins.interests.includes('accident_investigations'),
  },
  {
    key: 'safety_bulletins',
    label: 'نشرات السلامة',
    enLabel: 'Safety Bulletins',
    matcher: (ins) =>
      ins.category === 'lessons' ||
      ins.category === 'case_studies' ||
      ins.category === 'statistics' ||
      ins.alertCategory === 'global_bulletin' ||
      ins.interests.includes('safety_bulletins'),
  },
  {
    key: 'legal_regulatory',
    label: 'التعديلات القانونية والتشريعية',
    enLabel: 'Legal & Regulatory Changes',
    matcher: (ins) =>
      ins.category === 'regulations' ||
      ins.alertCategory === 'labor_law' ||
      ins.interests.includes('legal_regulatory'),
  },
];

export const PRIORITY_META: Record<
  AlertPriority,
  { label: string; dot: string; badgeClass: string }
> = {
  critical: {
    label: 'حرج وعاجل',
    dot: '🔴',
    badgeClass: 'bg-red-50 text-red-700 border-red-200',
  },
  important: {
    label: 'هام',
    dot: '🟠',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  informational: {
    label: 'معلوماتي',
    dot: '🟢',
    badgeClass: 'bg-emerald-50 text-[#064E3B] border-emerald-200',
  },
};

// Dynamic Visual Intelligence: Automatic category & hazard-context cover resolution
export function resolveInsightCoverImage(insight: KnowledgeInsight): string {
  const haystack = `${insight.headline} ${insight.summary} ${insight.whatHappened || ''} ${(insight.industries || []).join(' ')}`.toLowerCase();

  // Specific hazard sub-scenes (excavation, crane failures, falls from height, confined space)
  if (
    insight.industries?.includes('excavation') ||
    /خندق|حفر|trench|excavat|cave-in/.test(haystack)
  ) {
    return excavationCover;
  }
  if (
    insight.industries?.includes('lifting') ||
    /رافعة|ونش|أحمال|رفع|crane|rigging|loler|hoist/.test(haystack)
  ) {
    return craneCover;
  }
  if (/مرتفع|سقال|سقوط|fall|scaffold|harness|1926\.501/.test(haystack)) {
    return heightsCover;
  }
  if (
    insight.industries?.includes('confined_space') ||
    /محصور|خزان|مانهول|confined|gas monitor/.test(haystack)
  ) {
    return confinedCover;
  }

  // Category-level automatic visual routing
  switch (insight.category) {
    case 'statistics':
      return statisticsCover;
    case 'standards':
      return standardsCover;
    case 'regulations':
      return inspectionCover;
    case 'lessons':
      return podcastCover;
    case 'case_studies':
      return constructionCover;
    case 'incidents':
      return excavationCover;
    default:
      if (insight.coverImage && (insight.coverImage.startsWith('/') || insight.coverImage.startsWith('http'))) {
        return insight.coverImage;
      }
      return standardsCover;
  }
}

export function extractSourceBadges(insight: KnowledgeInsight): string[] {
  const badges: string[] = [];
  const pushUnique = (badge: string) => {
    if (!badges.includes(badge)) badges.push(badge);
  };
  const corpus = [
    ...insight.sources.map((s) => `${s.name} ${s.url} ${s.authorityType || ''}`),
    insight.standardDiff?.standard || '',
    ...(insight.impactAnalysis?.relatedStandards || []),
  ]
    .join(' ')
    .toLowerCase();

  if (/osha\.europa\.eu|eu-osha/.test(corpus)) pushUnique('EU-OSHA');
  if (/osha\.gov|\bosha\b/.test(corpus)) pushUnique('OSHA');
  if (/nfpa\.org|\bnfpa\b/.test(corpus)) pushUnique('NFPA');
  if (/iso\.org|\biso\b/.test(corpus)) pushUnique('ISO');
  if (/ilo\.org|\bilo\b/.test(corpus)) pushUnique('ILO');
  if (/niosh|cdc\.gov\/niosh/.test(corpus)) pushUnique('NIOSH');
  if (/hse\.gov\.uk|hse uk|loler/.test(corpus)) pushUnique('HSE UK');
  if (/csb\.gov|\bcsb\b/.test(corpus)) pushUnique('CSB');
  if (/manpower\.gov\.eg|وزارة العمل/.test(corpus)) pushUnique('وزارة العمل');

  return badges.slice(0, 5);
}

export function estimateReadingMinutes(insight: KnowledgeInsight): number {
  if (typeof insight.readingMinutes === 'number' && insight.readingMinutes >= 1) {
    return insight.readingMinutes;
  }
  const wordCount = [
    insight.summary,
    insight.whatHappened,
    insight.analysis,
    ...(insight.facts || []),
    ...(insight.lessonsLearned || []),
    ...(insight.preventiveActions || []),
  ]
    .join(' ')
    .trim()
    .split(/\s+/).length;
  return Math.max(2, Math.min(8, Math.round(wordCount / 95)));
}

export function getVerificationStatusLabel(insight: KnowledgeInsight): {
  label: string;
  toneClass: string;
} {
  if (insight.trustScore >= 85 && insight.sources.length >= 2) {
    return {
      label: 'موثّق ومتحقق منه (مصادر رسمية متعددة)',
      toneClass: 'text-[#064E3B] bg-emerald-50 border-emerald-200',
    };
  }
  if (insight.trustScore >= 80) {
    return {
      label: 'متحقق منه ومعتمد للنشر',
      toneClass: 'text-[#064E3B] bg-emerald-50 border-emerald-200',
    };
  }
  return {
    label: 'معلومة أولية قيد التحقق',
    toneClass: 'text-amber-800 bg-amber-50 border-amber-200',
  };
}

export function resolveRoleImplications(insight: KnowledgeInsight): RoleImplications {
  if (insight.roleImplications) {
    return insight.roleImplications;
  }
  const primaryAction =
    insight.impactAnalysis?.requiredActions?.[0] ||
    insight.preventiveActions?.[0] ||
    'مراجعة الضوابط الهندسية والإدارية ذات الصلة فوراً.';
  const corrective =
    insight.correctiveActions?.[0] || 'التحقق الميداني من تفعيل نقاط الفحص قبل التشغيل.';
  const deadlineText = insight.impactAnalysis?.deadline || 'فوراً';
  const standardsText = insight.impactAnalysis?.relatedStandards?.join(' / ') || 'OSHA & ISO 45001';

  return {
    safetyEngineers: `حدّث تقييم المخاطر (HIRA/JSA) وفق ${standardsText} وتأكد من تنفيذ: ${primaryAction}`,
    projectManagers: `راجع الجدول الزمني للموقع وأدرج متطلبات الامتثال (${deadlineText}) دون التنازل عن بوابات التوقف الآمن.`,
    contractors: `التزم بتوفير المعدات والتدعيم ومهمات الوقاية المعتمدة وتأمين تصاريح العمل قبل نزول الفرق الميدانية.`,
    supervisors: `نفّذ فحص ما قبل الوردية وتابع التزام العمالة ميدانياً بـ: ${corrective}`,
    companyManagement: `اعتمد الموارد والميزانية اللازمة لإغلاق فجوات الامتثال وتابع تقارير المراجعة الدورية لتجنب التوقف أو الغرامات.`,
  };
}

export function buildPodcastTierScripts(insight: KnowledgeInsight): {
  oneMin: string;
  threeMin: string;
  full: string;
} {
  const exec = insight.executiveSummary;
  const roles = resolveRoleImplications(insight);
  const oneMin = [
    `ملخص دقيقة واحدة من Safe Era حول: ${insight.headline}.`,
    `أهم مستجد: ${exec.keyChange}.`,
    `الأثر العملي: ${exec.businessImpact}.`,
    `الإجراء الفوري المطلوب: ${exec.requiredAction}.`,
  ].join(' ');

  const threeMin = [
    `أهلاً بكم في الموجز المهني من مركز معرفة Safe Era.`,
    `نستعرض اليوم: ${insight.headline}.`,
    insight.summary,
    insight.facts.length ? `أبرز الوقائع المؤكدة: ${insight.facts.slice(0, 3).join('، ')}.` : '',
    `التحليل الهندسي: ${insight.analysis}`,
    `ماذا يعني ذلك للمشرفين ومهندسي السلامة؟ ${roles.safetyEngineers}، وعلى المشرفين: ${roles.supervisors}.`,
    insight.lessonsLearned[0] ? `الدرس الذهبي المستفاد: ${insight.lessonsLearned[0]}` : '',
  ]
    .filter(Boolean)
    .join(' ');

  const full = [
    insight.podcastScript || threeMin,
    insight.whatHappened ? `تفاصيل السرد الميداني: ${insight.whatHappened}` : '',
    insight.directCauses.length ? `الأسباب المباشرة: ${insight.directCauses.join('؛ ')}.` : '',
    insight.preventiveActions.length
      ? `الإجراءات الوقائية المعتمدة لمنع التكرار: ${insight.preventiveActions.join('؛ ')}.`
      : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  return { oneMin, threeMin, full };
}

export const SEED_INSIGHTS: KnowledgeInsight[] = [
  {
    id: 'ins-weekly-trench-2026',
    slug: 'osha-excavation-trench-collapse-analysis-2026',
    metaTitle: 'تحقيق حادث الأسبوع: انهيار خندق حفر بعمق ٣.٢ متر والدروس الوقائية | Safe Era',
    metaDescription:
      'تحليل هندسي موثق لحادث انهيار جدران خندق صرف صناعي دون تدعيم، مع مخطط الأسباب الجذرية والوقائع والفرضيات ومتطلبات OSHA 1926 Subpart P.',
    headline: 'تحقيق حادث الأسبوع: انهيار مفاجئ في خندق حفر بعمق ٣.٢ متر أثناء تمديد خطوط الخدمات',
    summary:
      'تحليل شامل لحادث انهيار تربة رملية غير مدعّمة أدى إلى احتجاز عاملين، يستعرض خط الزمن والأسباب الجذرية وفق معيار OSHA 1926 Subpart P وخطة منع التكرار.',
    coverImage: excavationCover,
    category: 'incidents',
    industries: ['excavation', 'construction'],
    interests: ['construction', 'osha_standards', 'accident_investigations'],
    readingMinutes: 5,
    roleImplications: {
      safetyEngineers: 'اعتماد تصريح حفر منفصل لكل قطاع يتجاوز ١.٢ م ومراجعة نوع التربة وحسابات التدعيم يومياً.',
      projectManagers: 'تأمين صناديق الحماية والسلالم ضمن خطة توريد الموقع قبل موعد بدء الحفر لمنع ضغط الجدول الزمني.',
      contractors: 'الامتناع التام عن إنزال أي عامل في خندق غير مدعّم وتحديد مسار حركة المعدات بعيداً عن الحافة.',
      supervisors: 'فحص جدران الخندق بعد كل هطول أمطار أو اهتزازات وتوثيق قائمة فحص الشخص المختص قبل الوردية.',
      companyManagement: 'تفعيل صلاحية إيقاف العمل الفوري (Stop Work Authority) وحماية المشرفين عند رفض البدء دون تدعيم.',
    },
    publishDate: '2026-05-18',
    lastUpdatedAt: '2026-05-20',
    status: 'published',
    scheduledAt: null,
    isFeatured: true,
    isWeeklyIncident: true,
    relatedPodcastId: 'ws-01',
    trustScore: 96,
    confidenceLevel: 'high',
    preliminaryNotice: '',
    rejectedLowTrust: false,
    sources: [
      {
        name: 'OSHA Trenching and Excavation Safety Bulletin (29 CFR 1926 Subpart P)',
        publishDate: '2026-05-12',
        url: 'https://www.osha.gov/trenching-excavation',
        authorityType: 'هيئة تنظيمية رسمية (الولايات المتحدة)',
      },
      {
        name: 'NIOSH Preventing Deaths and Injuries from Excavation Cave-Ins',
        publishDate: '2026-05-15',
        url: 'https://www.cdc.gov/niosh/topics/trenching/',
        authorityType: 'معهد بحثي حكومي للصحة المهنية',
      },
    ],
    reviewerName: 'م. طارق المنشاوي — رئيس تحرير السلامة',
    facts: [
      'وقع الانهيار في قطاع طوله ٧ أمتار وعمقه ٣.٢ متر في تربة مصنفة من النوع C ضعيفة التماسك.',
      'لم يتم تركيب صندوق خندق (Trench Box) أو نظام تدعيم (Shoring) أو تشكيل ميول جانبية قبل نزول العمال.',
      'تحرّكت شاحنة نقل مواد ثقيلة على مسافة ١.١ متر فقط من حافة الخندق قبل الانهيار مباشرة.',
      'أشار التقرير التفتيشي الرسمي إلى غياب تفتيش "الشخص المختص" (Competent Person) بعد هطول أمطار خفيفة في الليلة السابقة.',
    ],
    analysis:
      'تشير المؤشرات الهندسية إلى أن اجتماع ضعف تماسك التربة (النوع C) مع تسرب الرطوبة والأحمال الديناميكية الناتجة عن حركة المعدات الثقيلة قرب الحافة، ضاعف الضغط الجانبي على جدران الخندق متجاوزاً قدرة التماسك القصي للتربة، بينما غاب الحاجز الإداري والهندسي المتمثل في صندوق التدعيم وفحص الشخص المختص.',
    hypotheses: [
      'احتمال وجود اهتزازات إضافية من دكاك التربة في القطاع المجاور زادت من سرعة تشقق الحافة العلوية (قيد التحقق الفني).',
      'احتمال تأخر تسليم صناديق التدعيم للموقع ما دفع المشرف الميداني للبدء بالعمل لتفادي تأخير الجدول الزمني.',
    ],
    whatHappened:
      'أثناء قيام فريق مكون من عاملين بضبط وصلات أنابيب داخل خندق عمقه ٣.٢ متر، انهار الجدار الشرقي للخندق بشكل مفاجئ بطول ٤ أمتار نتيجة تشبع جزئي بالرطوبة مع مرور معدة نقل ثقيلة بالقرب من الحافة دون وجود تدعيم أو سلم خروج مأمون على مسافة قريبة.',
    timeline: [
      '٠٧:٣٠ صباحاً — بدء الحفر دون توثيق نموذج فحص التربة اليومي للشخص المختص.',
      '٠٩:١٥ صباحاً — وصول عمق الحفر إلى ٣.٢ متر ونزول عاملين لتركيب الوصلات.',
      '٠٩:٤٢ صباحاً — مرور شاحنة محملة بالردم على مسافة ١.١ متر من حافة الخندق.',
      '٠٩:٤٤ صباحاً — تشقق الحافة وانهيار نحو ٤.٥ طن من التربة داخل الخندق.',
      '٠٩:٤٦ صباحاً — تفعيل استدعاء الطوارئ وإيقاف العمل الفوري وتأمين الموقع لإخراج المحتجزين.',
    ],
    directCauses: [
      'الدخول إلى خندق يتجاوز عمقه ١.٥ متر دون نظام حماية (تدعيم / صناديق حماية / ميول قياسية).',
      'تشغيل وحركة مركبات ثقيلة داخل منطقة التأثير المباشر لحافة الحفر (< ١.٨ متر).',
    ],
    contributingFactors: [
      'غياب الفحص اليومي الموثق من الشخص المختص (Competent Person) بعد تغير الأحوال الجوية.',
      'تكديس ناتج الحفر (Spoil Pile) على مسافة تقل عن ٠.٦ متر من حافة الخندق.',
      'غياب سلم خروج آمن ضمن نطاق ٧.٦ متر (٢٥ قدماً) من موقع العمل.',
    ],
    rootCauseNodes: [
      {
        id: 'rc-1',
        level: 'event',
        label: 'انهيار جدار خندق ٣.٢ متر واحتجاز عاملين',
        detail: 'حدث جسيم عالي الخطورة',
      },
      {
        id: 'rc-2',
        level: 'direct',
        label: 'انعدام نظام الحماية الجانبية + أحمال حركة المعدات بالحافة',
        detail: 'تجاوز إجهاد القص في تربة النوع C',
      },
      {
        id: 'rc-3',
        level: 'contributing',
        label: 'غياب فحص الشخص المختص + قرب ناتج الحفر للحافة',
        detail: 'قصور في تطبيق تصريح الحفر',
      },
      {
        id: 'rc-4',
        level: 'root',
        label: 'ثغرة في نظام حوكمة تصاريح الحفر وتوفير مستلزمات التدعيم مسبقاً',
        detail: 'غياب بوابة منع بدء العمل (Stop Work Authority) عند نقص المعدات',
      },
    ],
    correctiveActions: [
      'إيقاف كافة أعمال الحفر في الموقع فوراً وإخلاء الأفراد من محيط ٣ أمتار.',
      'توفير وتثبيت صناديق حماية الخنادق (Trench Shields) المعتمدة قبل استئناف أي نشاط.',
      'إبعاد أكوام الأتربة والمعدات مسافة لا تقل عن متر واحد على الأقل عن الحافة.',
    ],
    preventiveActions: [
      'تفعيل بوابة توقف إجباري في تصريح العمل (PTW) تمنع الحفر أعمق من ١.٢ متر دون توقيع الشخص المختص وتأكيد نظام التدعيم.',
      'وضع حواجز مادية تحدد المسار الآمن لحركة الشاحنات بعيداً عن نطاق انهيار التربة.',
      'تدريب المشرفين والعمال على التعرف الفوري على شقوق التوتر (Tension Cracks) وصلاحية إيقاف العمل.',
    ],
    lessonsLearned: [
      'التربة المتر مكعب الواحد يزن نحو ١.٣ إلى ١.٥ طن؛ لذا لا توجد "لحظات سريعة آمنة" داخل خندق غير مدعّم.',
      'الفحص بعد الأمطار أو اهتزازات المعدات إلزامي حتى لو تم فحص الخندق في بداية الوردية.',
      'إبعاد ناتج الحفر ٦٠ سم على الأقل (أو أكثر حسب العمق) يحمي من الأحمال الزائدة وسقوط الكتل.',
    ],
    executiveSummary: {
      keyChange: 'إلزامية التحقق من تدعيم الخنادق أعمق من ١.٥ متر وفصل حركة المعدات عن الحافة.',
      businessImpact: 'الامتناع عن التدعيم يضاعف احتمالية التوقف الإلزامي للمشروع والغرامات والمساءلة الجنائية.',
      requiredAction: 'اعتماد قائمة فحص الحفر اليومية قبل كل وردية وتوفير صناديق التدعيم قبل بدء الحفر.',
    },
    shortBulletin:
      'نشرة حادث الأسبوع: انهيار خندق ٣.٢ متر يجدد التشديد على تطبيق معيار OSHA 1926 Subpart P وتثبيت التدعيم وإبعاد ناتج الحفر والمعدات عن الحافة.',
    podcastScript:
      'أهلاً بكم في نشرة حوادث Safe Era. حادث الأسبوع يسلط الضوء على أخطر فخ في مواقع الإنشاءات: النزول لدقائق معدودة في خندق بعمق ثلاثة أمتار دون تدعيم...',
    telegramPost:
      '🚨 حادث الأسبوع والتحليل الجذري:\nانهيار خندق ٣.٢ م في تربة رملية خلال ثوانٍ معدودة.\n✅ القاعدة الذهبية: لا نزول أعمق من ١.٥ متر دون تدعيم أو صندوق حماية وفحص الشخص المختص.',
    socialSummary:
      'التربة لا تعطي إنذاراً قبل الانهيار. تعرف على خط الزمن ومخطط الأسباب الجذرية لحادث الخندق الأسبوعي وكيف تحمي فريقك وفق OSHA 1926.',
    alertCategory: 'construction_alert',
    alertPriority: 'critical',
    watchStatus: 'active',
    impactAnalysis: {
      whatChanged: 'تشديد حملات التفتيش الميداني على مواقع الحفر الأعمق من ١.٥ متر والتحقق من تأهيل الشخص المختص.',
      whoAffected: 'شركات المقاولات، مشاريع البنية التحتية، فرق الصيانة الأرضية ومهندسو المواقع.',
      requiredActions: [
        'التأكد من وجود نموذج فحص خنادق موقّع يومياً قبل النزول',
        'توفير سلالم خروج كل ٧.٦ متر داخل الخندق',
        'تحديد مسافة أمان مرسومة للمعدات الثقيلة بعيداً عن الحافة',
      ],
      deadline: 'تطبيق فوري قبل بدء أي وردية حفر',
      nonComplianceRisks: 'إصابات قاتلة بالاختناق والانضغاط + إيقاف فوري للمشروع + غرامات تنظيمية مشددة.',
      relatedStandards: ['OSHA 29 CFR 1926 Subpart P', 'ISO 45001 (8.1.2)'],
    },
    standardDiff: null,
    weeklyQuiz: [
      {
        id: 'wq-trench-1',
        question: 'عند أي عمق تصبح أنظمة الحماية (التدعيم أو الصناديق أو الميول) إلزامية وفق معيار OSHA 1926 Subpart P؟',
        options: [
          'بدءاً من عمق ٥ أقدام (١.٥ متر تقريباً) ما لم يكن الحفر في صخر مستقر بالكامل',
          'فقط عند تجاوز عمق ٤ أمتار',
          'عند وجود مياه جوفية غزيرة فقط',
        ],
        correctIndex: 0,
        explanation: 'تُلزم مواصفة OSHA 1926.652 بتوفير نظام حماية معتمد لأي خندق يبلغ عمقه ١.٥ متر فأكثر.',
      },
      {
        id: 'wq-trench-2',
        question: 'ما الحد الأدنى لمسافة إبعاد ناتج الحفر والأتربة (Spoil Pile) عن حافة الخندق؟',
        options: [
          '٠.٦ متر (قدمان) على الأقل من الحافة',
          '١٠ سنتيمترات تكفي لتثبيت الحافة',
          'لا توجد مسافة محددة طالما التربة جافة',
        ],
        correctIndex: 0,
        explanation: 'يجب إبعاد ناتج الحفر والمواد مسافة لا تقل عن ٦٠ سم (قدمان) لتجنب زيادة الحمل الجانبي وسقوط الكتل.',
      },
      {
        id: 'wq-trench-3',
        question: 'ما هي أقصى مسافة أفقية مسموح بها بين العامل وأقرب سلم خروج آمن داخل الخندق؟',
        options: [
          '٧.٦ متر (٢٥ قدماً) من الحركة الأفقية',
          '٢٥ متراً في نهاية الخندق فقط',
          '٥٠ متراً إذا كان الخندق واسعاً',
        ],
        correctIndex: 0,
        explanation: 'تشترط المواصفة توفير وسيلة خروج آمنة (سلم أو منحدر) على بُعد لا يتجاوز ٧.٦ متر من كل عامل.',
      },
    ],
    revisionHistory: [
      {
        updatedAt: '2026-05-20',
        reason: 'إضافة بيانات الفحص التكميلي لناتج الحفر ومخطط الأسباب الجذرية المعتمد',
        reviewerName: 'م. طارق المنشاوي',
        previousSummary: 'ملخص أولي للحادث دون إدراج المسافة الدقيقة لناتج الحفر.',
      },
    ],
  },
  {
    id: 'ins-osha-heat-standard-2026',
    slug: 'osha-heat-illness-prevention-regulatory-update',
    metaTitle: 'تحديث تشريعي OSHA: قواعد الوقاية من الإجهاد الحراري في بيئات العمل | Safe Era',
    metaDescription:
      'تفاصيل التحديث التنظيمي لمشروع معيار OSHA للوقاية من الإصابات والأمراض الحرارية في المواقع المفتوحة والمنشآت المغلقة، والأثر والمواعيد النهائية.',
    headline: '📜 تحديث OSHA التنظيمي: التزامات جديدة لخطط الوقاية من الإجهاد الحراري في بيئات العمل الداخلية والخارجية',
    summary:
      'مراجعة شاملة لمتطلبات عتبات الحرارة المفعّلة (٨٠°F و ٩٠°F) وبرامج التأقلم التدريجي، مع جدول مقارنة المتطلب السابق والجديد وأثره على المصانع والمواقع.',
    coverImage: standardsCover,
    category: 'standards',
    industries: ['construction', 'manufacturing', 'oil_gas'],
    interests: ['osha_standards', 'occupational_health', 'construction', 'safety_bulletins'],
    readingMinutes: 4,
    roleImplications: {
      safetyEngineers: 'إعداد وثيقة HIIPP مكتوبة وربط تنبيهات الوردية بقراءات مؤشر الحرارة عند ٨٠°F و ٩٠°F.',
      projectManagers: 'جدولة الأعمال الشاقة في الساعات الصباحية المبكرة وتخصيص ميزانية لمظلات التبريد ومياه الشرب.',
      contractors: 'تطبيق برنامج التأقلم التدريجي (٧–١٤ يوماً) للعمالة الجديدة وتوفير مراقبة متبادلة للأعراض.',
      supervisors: 'تفعيل استراحات كل ساعتين عند تجاوز ٩٠°F ومراقبة علامات الإعياء الحراري لدى الطاقم الجدد.',
      companyManagement: 'اعتماد سياسة الإيقاف المؤقت للأعمال المكشوفة وقت الذروة وتوفير وحدات تبريد وإسعاف أولي سريع.',
    },
    publishDate: '2026-05-14',
    lastUpdatedAt: '2026-05-19',
    status: 'published',
    scheduledAt: null,
    isFeatured: false,
    isWeeklyIncident: false,
    relatedPodcastId: 'ws-02',
    trustScore: 98,
    confidenceLevel: 'high',
    preliminaryNotice: '',
    rejectedLowTrust: false,
    sources: [
      {
        name: 'OSHA Heat Injury and Illness Prevention Rulemaking',
        publishDate: '2026-05-10',
        url: 'https://www.osha.gov/heat-exposure/rulemaking',
        authorityType: 'مستند تشريعي رسمي — وزارة العمل الأمريكية',
      },
      {
        name: 'U.S. Department of Labor Official News Release',
        publishDate: '2026-05-11',
        url: 'https://www.dol.gov/newsroom/releases/osha',
        authorityType: 'وزارة العمل الأمريكية (DoL)',
      },
    ],
    reviewerName: 'د. نادر حسان — مستشار الصحة المهنية',
    facts: [
      'يحدد المعيار التنظيمي المقترح والمحدّث عتبتين عمليتين استناداً إلى مؤشر الحرارة (Heat Index): الأولى عند ٨٠ فهرنهايت (٢٦.٧° م) والثانية للحرارة المرتفعة عند ٩٠ فهرنهايت (٣٢.٢° م).',
      'عند الوصول للعتبة الأولى، يُلزم صاحب العمل بتوفير مياه شرب باردة ومناطق ظل أو تبريد ومراقبة الأعراض.',
      'عند الوصول للعتبة الثانية (٩٠°F)، تصبح فترات الراحة المدفوعة كل ساعتين ونظام المراقبة المتبادل للعمال إلزامية.',
    ],
    analysis:
      'انتقلت أطر التفتيش من الاعتماد العام على "بند الواجب العام" (General Duty Clause) إلى عتبات رقمية قياسية قابلة للتدقيق في كل من الأعمال الإنشائية المكشوفة والمصانع ذات الأفران والغلايات المغلقة، مما يتطلب دمج قراءات مؤشر الحرارة في تقييم المخاطر اليومي.',
    hypotheses: [
      'من المتوقع توسيع نطاق التفتيش الصيفي المسبق في الأنشطة الزراعية واللوجستية خلال الربع الثالث.',
    ],
    whatHappened:
      'أصدرت الجهة التنظيمية إرشادات تحديث معيار الوقاية من الإجهاد الحراري (HIIPP) لتوحيد الضوابط الإلزامية في المنشآت الداخلية والخارجية ذات التعرض الحراري.',
    timeline: [
      'نشر المسودة التنظيمية المفصلة للمراجعة العامة.',
      'إطلاق إرشادات التأقلم التدريجي للعمال الجدد والعائدين من إجازات (> ٤ أيام).',
      'تحديث قوائم التفتيش الرسمية لتشمل توافر خطة مكتوبة عند وجود > ١٠ عمال.',
    ],
    directCauses: [
      'ارتفاع إحصائيات الإصابات الحرارية القابلة للمنع خلال أشهر الذروة بسبب غياب جداول التأقلم الموثقة.',
    ],
    contributingFactors: [
      'الاعتماد السابق على تقديرات غير رقمية للراحة وشرب المياه.',
      'نقص الوعي بأعراض ضربة الشمس المبكرة لدى العمال الجدد خلال الأسبوع الأول.',
    ],
    rootCauseNodes: [
      {
        id: 'ht-1',
        level: 'event',
        label: 'تحديث معيار الوقاية من الإجهاد الحراري (OSHA)',
        detail: 'عتبات ٢٦.٧° م و ٣٢.٢° م',
      },
      {
        id: 'ht-2',
        level: 'direct',
        label: 'إلزامية خطة الوقاية المكتوبة والراحة الدورية',
        detail: 'بناءً على مؤشر الحرارة الفعلي',
      },
      {
        id: 'ht-3',
        level: 'contributing',
        label: 'الحاجة لبرنامج تأقلم ٧–١٤ يوماً للعمال الجدد',
        detail: 'تقليل مخاطر الأسبوع الأول بنسبة ٧٠٪',
      },
      {
        id: 'ht-4',
        level: 'root',
        label: 'الانتقال من التوجيه التقديري إلى معيار امتثال قياسي قابل للتفتيش',
        detail: 'توحيد الحماية في المواقع المفتوحة والمغلقة',
      },
    ],
    correctiveActions: [
      'قياس مؤشر الحرارة (Heat Index / WBGT) يومياً في مناطق العمل المكشوفة وحول الأفران.',
      'تثبيت نقاط مياه مبردة ومظلات تهوية في نطاق قريب من فرق العمل.',
    ],
    preventiveActions: [
      'إعداد خطة مكتوبة للوقاية من الإجهاد الحراري (HIIPP) وتدريب المشرفين على إجراءات التبريد الإسعافي الفوري.',
      'تطبيق جدول تأقلم تدريجي (٢٠٪ حمل حراري في اليوم الأول مع زيادة ٢٠٪ يومياً).',
    ],
    lessonsLearned: [
      'الغالبية العظمى من وفيات الإجهاد الحراري تحدث في الأيام الثلاثة الأولى قبل حدوث التأقلم الفسيولوجي.',
      'توفير الظل والماء دون مراقبة متبادلة لا يكفي لاكتشاف حالات الارتباك العقلي المبكرة.',
    ],
    executiveSummary: {
      keyChange: 'تفعيل إجراءات إلزامية للراحة والترطيب ومراقبة الأعراض فور بلوغ مؤشر الحرارة ٨٠°F ثم ٩٠°F.',
      businessImpact: 'تجنب توقف الإنتاج المفاجئ في أوقات الذروة والحد من حوادث الإغماء وفقدان الوعي.',
      requiredAction: 'تجهيز خطة HIIPP مكتوبة واعتماد نظام قياس يومي لمؤشر الحرارة وتدريب المشرفين.',
    },
    shortBulletin:
      'تحديث OSHA الحراري: عتبات ٢٦.٧° م و ٣٢.٢° م تفرض التزامات واضحة للماء والظل والراحة الدورية والتأقلم للعمال الجدد.',
    podcastScript:
      'تحديث تنظيمي مهم لمديري السلامة في المواقع الحارة والمصانع: معيار OSHA الجديد يضع أرقاماً دقيقة لبدء الراحة والترطيب والتأقلم...',
    telegramPost:
      '📜 تحديث تشريعي من OSHA:\nتحديد عتبات الحرارة (80°F / 90°F) لتطبيق خطة الوقاية من الإجهاد الحراري، بما يشمل الراحة الإلزامية وتأقلم العمال الجدد.',
    socialSummary:
      'هل خطة موقعك جاهزة لصيف ٢٠٢٦؟ تعرّف على الفرق بين المتطلب السابق وتحديث OSHA الحراري الجديد وكيفية الامتثال في ٤ خطوات.',
    alertCategory: 'osha_update',
    alertPriority: 'important',
    watchStatus: 'active',
    impactAnalysis: {
      whatChanged: 'تحديد عتبات رقمية واضحة للتدخل الإداري والهندسي وتوثيق خطة الوقاية الحرارية.',
      whoAffected: 'إدارات السلامة في المقاولات، المصانع المعدنية والزجاجية، ومشاريع الطاقة.',
      requiredActions: [
        'إصدار وثيقة HIIPP معتمدة للمنشأة',
        'جدولة استراحات كل ساعتين عند تجاوز ٩٠ فهرنهايت',
        'تخصيص مراقب أعراض مدرب لكل مجموعة عمل',
      ],
      deadline: '2026-07-01',
      nonComplianceRisks: 'مخالفات تحت بند الواجب العام وارتفاع معدلات الغياب وإصابات الإعياء الحراري.',
      relatedStandards: ['OSHA Heat Rule', 'NIOSH Criteria for Occupational Exposure to Hot Environments'],
    },
    standardDiff: {
      standard: 'OSHA',
      previousRequirement: 'الاعتماد العام على بند الواجب العام (General Duty Clause) دون عتبات رقمية موحدة للراحة.',
      newUpdate: 'تطبيق عتبتين رقميتين (٨٠°F و ٩٠°F) مع خطة مكتوبة إلزامية وجدول تأقلم تدريجي للعمالة الجديدة.',
      workplaceImpact: 'يتوجب على مسؤولي HSE توثيق قراءات الحرارة وتحديث جداول الورديات الصيفية والمناطق الساخنة.',
    },
    revisionHistory: [
      {
        updatedAt: '2026-05-19',
        reason: 'إضافة جدول المقارنة مع المتطلب السابق وتاريخ الالتزام المستهدف',
        reviewerName: 'د. نادر حسان',
      },
    ],
  },
  {
    id: 'ins-iso-climate-amendment-2026',
    slug: 'iso-45001-14001-climate-change-amendment-compliance',
    metaTitle: 'تحديث مواصفتي ISO 45001 و ISO 14001: دمج تغير المناخ في السياق وتوقعات الأطراف | Safe Era',
    metaDescription:
      'شرح عملي لتعديلات مواصفات ISO 45001 (البند 4.1 و 4.2) و ISO 14001 بشأن تغير المناخ وأثره على تدقيق الشهادات وتقييم المخاطر.',
    headline: '📚 تحديث ISO 45001 و ISO 14001: كيف تدمج مخاطر تغير المناخ في نظام إدارة السلامة والبيئة قبل التدقيق القادم؟',
    summary:
      'تفكيك عملي لتعديلات البنود ٤.١ و ٤.٢ في مواصفات الأيزو لإلزام المنشآت بتقييم أثر الظواهر المناخية المتطرفة على سلامة العاملين واستمرارية الأعمال.',
    coverImage: standardsCover,
    category: 'standards',
    industries: ['manufacturing', 'oil_gas', 'construction'],
    interests: ['iso_standards', 'environmental', 'occupational_health'],
    readingMinutes: 4,
    roleImplications: {
      safetyEngineers: 'تحديث وثيقة تحليل السياق (٤.١) وسجل الأطراف المعنية (٤.٢) ومصفوفة المخاطر بالمخاطر المناخية.',
      projectManagers: 'إدراج سيناريوهات الطقس المتطرف والعواصف وانقطاع التبريد في خطط استمرارية المشروع.',
      contractors: 'مواءمة خطط الطوارئ الميدانية مع اشتراطات المنشأة الخاصة بالعواصف والسيول والحرارة المرتفعة.',
      supervisors: 'تنفيذ مناورات الاستجابة لحالات الطقس المفاجئة والتحقق من جاهزية نقاط التجمع الآمنة.',
      companyManagement: 'إدراج تقييم مرونة تغير المناخ في جدول أعمال مراجعة الإدارة العليا السنوية (Clause 9.3).',
    },
    publishDate: '2026-05-09',
    lastUpdatedAt: '2026-05-17',
    status: 'published',
    scheduledAt: null,
    isFeatured: false,
    isWeeklyIncident: false,
    relatedPodcastId: 'bg-01',
    trustScore: 95,
    confidenceLevel: 'high',
    preliminaryNotice: '',
    rejectedLowTrust: false,
    sources: [
      {
        name: 'ISO Official Climate Change Amendments to Management System Standards',
        publishDate: '2026-04-28',
        url: 'https://www.iso.org/standard/63787.html',
        authorityType: 'المنظمة الدولية للمعايير (ISO)',
      },
      {
        name: 'ISO 14001 Environmental Management Updates',
        publishDate: '2026-05-02',
        url: 'https://www.iso.org/standard/60857.html',
        authorityType: 'المنظمة الدولية للمعايير (ISO)',
      },
    ],
    reviewerName: 'م. سلمى الشاذلي — مدقق رئيسي ISO 45001',
    facts: [
      'أدخل التعديل فقرة إلزامية في البند ٤.١ (فهم المنظمة وسياقها) تلزم المنشأة بتحديد ما إذا كان تغير المناخ قضية ذات صلة.',
      'أضاف التعديل ملاحظة في البند ٤.٢ تؤكد أن الأطراف المعنية قد تضع متطلبات متعلقة بتغير المناخ.',
      'يشمل التعديل جميع مواصفات نظم الإدارة بما فيها ISO 45001 و ISO 14001.',
    ],
    analysis:
      'لم يعد مقبولاً في تدقيق الطرف الثالث فصل مخاطر الفيضانات أو العواصف الرملية أو موجات الحرارة عن سجل مخاطر السلامة المهنية؛ إذ ينظر المدققون الآن في ربط مخاطر المناخ بمصفوفة المخاطر وخطط الطوارئ.',
    hypotheses: [
      'ارتفاع نسبة حالات عدم المطابقة البسيطة (Minor NC) أثناء التدقيق إذا اقتصر السجل على عبارات عامة دون إثبات تقييم السياق.',
    ],
    whatHappened:
      'أصبح البند المناخي جزءاً أصيلاً من تدقيق المطابقة لمواصفات ISO 45001 و ISO 14001 لجميع المؤسسات الحاصلة على الشهادة أو الساعية لها.',
    timeline: [
      'اعتماد التعديل المشترك (Amendment 1) ضمن الهيكل الموحد لمواصفات ISO.',
      'تعميم إرشادات التدقيق على هيئات المنح والاعتماد الدولية.',
      'إدراج البند في قوائم المراجعة الدورية لإدارة المنشآت الصناعية.',
    ],
    directCauses: [
      'تزايد الحوادث التشغيلية المرتبطة بالطقس المتطرف والانبعاثات والحرائق الصناعية.',
    ],
    contributingFactors: [
      'حصر تقييم المناخ سابقاً في تقارير الاستدامة المنفصلة عن فريق السلامة المهنية.',
    ],
    rootCauseNodes: [
      {
        id: 'iso-1',
        level: 'event',
        label: 'تعديل بند ٤.١ و ٤.٢ في ISO 45001 & 14001',
        detail: 'إدراج تغير المناخ في تحليل السياق',
      },
      {
        id: 'iso-2',
        level: 'direct',
        label: 'إلزامية فحص صلة المخاطر المناخية بنظام HSE',
        detail: 'تقييم الأثر على العمالة والمعدات',
      },
      {
        id: 'iso-3',
        level: 'contributing',
        label: 'ربط مخرجات السياق بخطط الطوارئ (8.2)',
        detail: 'تحديث سيناريوهات الإخلاء والطقس',
      },
      {
        id: 'iso-4',
        level: 'root',
        label: 'مواءمة استدامة الأعمال والمرونة المناخية مع سلامة العاملين',
        detail: 'متطلب حوكمة شاملة للإدارة العليا',
      },
    ],
    correctiveActions: [
      'تحديث وثيقة "تحليل السياق والأطراف المعنية" بإضافة بند تقييم تغير المناخ ومبرراته.',
      'مراجعة مصفوفة المخاطر لإضافة موجات الحر والعواصف وانقطاع التبريد الكهربائي.',
    ],
    preventiveActions: [
      'إدراج بند تغير المناخ في جدول أعمال مراجعة الإدارة العليا السنوية (Clause 9.3).',
    ],
    lessonsLearned: [
      'توثيق القرار (حتى لو خلصت المنشأة لمحدودية الأثر) يحمي المنظمة من ملاحظات التدقيق.',
    ],
    executiveSummary: {
      keyChange: 'إضافة تقييم تغير المناخ إلزامياً في بندي ٤.١ و ٤.٢ من ISO 45001 و ISO 14001.',
      businessImpact: 'شرط أساسي لاجتياز تدقيق تجديد أو منح شهادات ISO دون ملاحظات عدم مطابقة.',
      requiredAction: 'تحديث مصفوفة السياق (PESTLE/SWOT) وإضافة سيناريوهات الطقس المتطرف لخطط الطوارئ.',
    },
    shortBulletin:
      'تعديل مواصفات ISO 45001 و 14001 يُلزم جميع المنشآت بتضمين تغير المناخ ضمن تحليل السياق (٤.١) ومتطلبات الأطراف المعنية (٤.٢).',
    podcastScript:
      'تحديث جوهري لكل حامل لشهادة ISO 45001 أو ISO 14001: المواصفة الآن تسألك مباشرة خلال التدقيق عن تقييمك لمخاطر تغير المناخ...',
    telegramPost:
      '📚 تحديث ISO 45001 & 14001:\nتم تفعيل التعديل الخاص بتغير المناخ ضمن البنود 4.1 و 4.2.\nتأكد من تحديث سجل السياق ومصفوفة المخاطر قبل التدقيق القادم!',
    socialSummary:
      'بندان صغيران في ISO 45001 قد يصنعان الفارق في التدقيق القادم: كيف تدمج تغير المناخ في نظام السلامة والبيئة بذكاء؟',
    alertCategory: 'iso_update',
    alertPriority: 'important',
    watchStatus: 'active',
    impactAnalysis: {
      whatChanged: 'توسيع البند ٤.١ و ٤.٢ ليشمل تحديد صلة تغير المناخ بالسياق وتوقعات الأطراف المعنية.',
      whoAffected: 'جميع المصانع والشركات الحاصلة على ISO 45001 و ISO 14001 ومكاتب الجودة والسلامة.',
      requiredActions: [
        'تحديث سجل السياق الداخلي والخارجي',
        'توثيق توقعات العملاء والمشرّعين البيئية في سجل ٤.٢',
        'ربط المخاطر المناخية بخطة الطوارئ (8.2)',
      ],
      deadline: '2026-08-15',
      nonComplianceRisks: 'تسجيل حالة عدم مطابقة أثناء تدقيق المراقبة أو التجديد.',
      relatedStandards: ['ISO 45001:2018 + Amd 1', 'ISO 14001:2015 + Amd 1'],
    },
    standardDiff: {
      standard: 'ISO 45001',
      previousRequirement: 'تحليل القضايا الداخلية والخارجية وتوقعات الأطراف المعنية دون نص صريح على تغير المناخ.',
      newUpdate: 'نص إلزامي صريح بتحديد ما إذا كان تغير المناخ قضية ذات صلة في البند ٤.١ وإدراجه بملاحظة البند ٤.٢.',
      workplaceImpact: 'تحديث وثائق السياق، مراجعة الإدارة، وخطط الطوارئ الخاصة بالظواهر الجوية والحرارية.',
    },
    revisionHistory: [
      {
        updatedAt: '2026-05-17',
        reason: 'توضيح خطوات التحديث لوثائق التدقيق في نظام ISO 14001 أيضاً',
        reviewerName: 'م. سلمى الشاذلي',
      },
    ],
  },
  {
    id: 'ins-nfpa-electrical-loto-2026',
    slug: 'nfpa-70e-arc-flash-loto-verification-update',
    metaTitle: 'تحديث NFPA 70E و LOTO: بروتوكول التحقق من انعدام الجهد الكهربائي وأنظمة القوس الكهربائي | Safe Era',
    metaDescription:
      'مراجعة تحديثات كود NFPA للسلامة الكهربائية في مواقع العمل، ضوابط القوس الكهربائي Arc Flash، وفحص انعدام الجهد قبل الصيانة.',
    headline: '🔥 تحديث NFPA للسلامة الكهربائية ومكافحة حرائق القوس الكهربائي: أولوية العزل على العمل تحت الجهد',
    summary:
      'تفاصيل تعديلات NFPA 70E حول إلزامية وضع العمل المفرغ من الطاقة (ESWC) ومتطلبات تقييم القوس الكهربائي واللباس العازل قبل فتح اللوحات الصناعية.',
    coverImage: inspectionCover,
    category: 'case_studies',
    industries: ['electrical', 'fire_safety', 'manufacturing'],
    interests: ['electrical', 'fire_safety', 'nfpa_updates', 'safety_bulletins'],
    readingMinutes: 4,
    roleImplications: {
      safetyEngineers: 'مراجعة ملصقات Arc Flash على كافة اللوحات وتشديد إجراءات تصريح العمل الساخن الاستثنائي EEWP.',
      projectManagers: 'تخصيص نوافذ إغلاق كهربائية مخططة أثناء الصيانة بدلاً من مطالبة الفنيين بالفحص تحت الجهد.',
      contractors: 'تزويد الفنيين بأدوات معزولة ١٠٠٠ فولت وأجهزة فحص CAT III/IV وبدلات مقاومة القوس وفق Cal/cm².',
      supervisors: 'التأكد من تطبيق القفل والتعليق الشخصي LOTO واختبار Live-Dead-Live قبل فتح أي لوحة.',
      companyManagement: 'الاستثمار في تركيب نوافذ الفحص الحراري (IR Windows) لتقليل تعريض الفنيين لخطر القوس الكهربائي.',
    },
    publishDate: '2026-05-05',
    lastUpdatedAt: '2026-05-16',
    status: 'published',
    scheduledAt: null,
    isFeatured: false,
    isWeeklyIncident: false,
    relatedPodcastId: 'tech-01',
    trustScore: 94,
    confidenceLevel: 'high',
    preliminaryNotice: '',
    rejectedLowTrust: false,
    sources: [
      {
        name: 'NFPA 70E Standard for Electrical Safety in the Workplace Overview',
        publishDate: '2026-04-20',
        url: 'https://www.nfpa.org/codes-and-standards/nfpa-70e-standard-development/70e',
        authorityType: 'الجمعية الوطنية للحماية من الحرائق (NFPA)',
      },
      {
        name: 'NIOSH Electrical Safety Research & Arc Flash Bulletins',
        publishDate: '2026-05-01',
        url: 'https://www.cdc.gov/niosh/topics/electrical/',
        authorityType: 'NIOSH — المعهد الوطني للسلامة والصحة المهنية',
      },
    ],
    reviewerName: 'م. كريم الفقي — مهندس وقاية كهربائية',
    facts: [
      'تشترط تحديثات NFPA 70E استكمال خطوات التحقق من حالة العمل الآمن كهربائياً (ESWC) قبل ملامسة أي موصل.',
      'تؤكد القواعد أن استخدام أجهزة قياس اختبار انعدام الجهد يجب أن يتبع قاعدة (Live-Dead-Live) بفحص الجهاز قبل وبعد الاختبار.',
      'يجب تحديث ملصقات حدود القوس الكهربائي (Arc Flash Labels) على اللوحات فور تعديل سعة المحولات أو قواطع الحماية.',
    ],
    analysis:
      'أكثر من ٦٠٪ من حوادث الصعق وحروق القوس الكهربائي في المصانع تقع خلال أعمال "الفحص التشخيصي" وليس الصيانة الثقيلة، نتيجة التهاون في ارتداء مهمات الوقاية أو التسرع في فتح أغطية اللوحات دون عزل كامل.',
    hypotheses: [
      'استبدال المفاتيح القديمة بنوافذ فحص حراري (IR Windows) يقلل الحاجة لفتح اللوحات تحت الجهد بنسبة تتجاوز ٨٠٪.',
    ],
    whatHappened:
      'دراسة حالة في مصنع تعبئة شهدت وميض قوس كهربائي (Arc Flash) محدود أثناء اختبار لوحة ٤٨٠ فولت نتيجة سقوط مفك غير معزول، ونجاة الفني بفضل التحول الكامل لنظام LOTO ونوافذ الفحص المعزولة.',
    timeline: [
      'رصد ارتفاع حرارة قاطع رئيسي باللوحة الفرعية.',
      'عزل اللوحة وتطبيق الأقفال الشخصية والبطاقات التعريفية (LOTO).',
      'اختبار انعدام الجهد وفق اختبار Live-Dead-Live.',
      'تركيب نافذة فحص حراري لتلافي فتح الأبواب مستقبلاً.',
    ],
    directCauses: [
      'استخدام أدوات يدوية غير معزولة في صيانة سابقة تسبب في ارتخاء توصيلة.',
    ],
    contributingFactors: [
      'تأخر تحديث ملصقات طاقة القوس الكهربائي على اللوحة بعد توسعة خطوط الإنتاج.',
    ],
    rootCauseNodes: [
      {
        id: 'nf-1',
        level: 'event',
        label: 'حريق ووميض قوس كهربائي بلوحة ٤٨٠ فولت',
        detail: 'حادث وشيك عالي الطاقة',
      },
      {
        id: 'nf-2',
        level: 'direct',
        label: 'ارتخاء نقطة ربط + غياب العزل في مراحل الفحص الأولى',
        detail: 'تماس كهربائي عالي التيار',
      },
      {
        id: 'nf-3',
        level: 'contributing',
        label: 'نقص ملصقات طاقة السقوط الحراري ومحدودية أجهزة الفحص المعزولة',
        detail: 'ضعف برامج الصيانة التنبؤية',
      },
      {
        id: 'nf-4',
        level: 'root',
        label: 'عدم دمج إجراءات NFPA 70E ضمن تصاريح الصيانة الدورية',
        detail: 'ضرورة فرض ESWC قبل أي فحص',
      },
    ],
    correctiveActions: [
      'فحص عزم الربط لجميع لوحات التوزيع الرئيسية وإلزام الفنيين بالأدوات المعزولة حتى ١٠٠٠ فولت.',
    ],
    preventiveActions: [
      'إعادة حساب طاقة القوس الكهربائي وتثبيت الملصقات القياسية على كافة اللوحات.',
      'فرض تصريح العمل الكهربائي الساخن (EEWP) وموافقة الإدارة العليا كاستثناء ضيق فقط.',
    ],
    lessonsLearned: [
      'العزل الكهربائي LOTO هو خط الدفاع الأول، ومهمات الوقاية ضد القوس الكهربائي ليست بديلاً عن فصل الطاقة.',
    ],
    executiveSummary: {
      keyChange: 'تشديد قاعدة أولوية التفريغ الكهربائي (ESWC) والتحقق بطريقة Live-Dead-Live وتحديث ملصقات اللوحات.',
      businessImpact: 'حماية الأصول الكهربائية الحرجة ومنع توقف خطوط الإنتاج الناجم عن احتراق اللوحات.',
      requiredAction: 'مراجعة ملصقات Arc Flash في المصنع وتعميم بروتوكول LOTO المحدث لفنيي الكهرباء.',
    },
    shortBulletin:
      'تحديث NFPA 70E يؤكد أن العزل التام والتحقق عبر Live-Dead-Live هما القاعدة الصارمة قبل فتح اللوحات الكهربائية.',
    podcastScript:
      'لماذا تقع معظم حوادث الكهرباء أثناء الفحص السريع؟ نناقش اليوم دراسة حالة عملية لتطبيق نظام NFPA 70E و LOTO...',
    telegramPost:
      '⚡🔥 تحديث السلامة الكهربائية (NFPA 70E):\nتأكد من تحديث ملصقات Arc Flash على لوحات التوزيع، والتزم دائماً باختبار Live-Dead-Live بعد تركيب قفل LOTO.',
    socialSummary:
      'درس عملي من داخل لوحات ٤٨٠ فولت: لماذا لا تكفي القفازات وحدها وكيف تحميك قاعدة ESWC من حروق القوس الكهربائي.',
    alertCategory: 'nfpa_update',
    alertPriority: 'important',
    watchStatus: 'active',
    impactAnalysis: {
      whatChanged: 'تعزيز أولوية الإغلاق التام وتوثيق تقييم المخاطر الكهربائية في الأعمال التشخيصية.',
      whoAffected: 'مهندسو الكهرباء، فرق الصيانة الصناعية، ومديرو المرافق والطاقة.',
      requiredActions: [
        'تدقيق أجهزة الفولتميتر وضمان مطابقتها فئة CAT III/IV',
        'تحديث ملصقات حدود القوس الكهربائي في غرف المحولات',
        'مراجعة مخزون أقفال LOTO الشخصية للكهربائيين',
      ],
      deadline: '2026-09-01',
      nonComplianceRisks: 'حروق قوس كهربائي قاتلة وتلف كامل في لوحات التوزيع الرئيسية.',
      relatedStandards: ['NFPA 70E', 'OSHA 1910.147 (LOTO)'],
    },
    standardDiff: {
      standard: 'NFPA',
      previousRequirement: 'تركيز عام على تصاريح العمل تحت الجهد مع تفاوت في توثيق الفحص التشخيصي.',
      newUpdate: 'تشديد إلزامية التحقق من حالة العمل الآمن المفرغ من الطاقة (ESWC) وتطبيق تقييم مخاطر الصدمة والقوس قبل كل فتح لوحة.',
      workplaceImpact: 'تعديل إجراءات LOTO وإضافة نوافذ فحص حراري ومعدات وقاية Arc-Rated متوافقة مع قيمة Cal/cm² الفعلية.',
    },
    revisionHistory: [
      {
        updatedAt: '2026-05-16',
        reason: 'إضافة جدول فرق الكود وربط خطوات التصحيح بمواصفة LOTO',
        reviewerName: 'م. كريم الفقي',
      },
    ],
  },
  {
    id: 'ins-ilo-chemical-stats-2026',
    slug: 'ilo-chemical-safety-global-statistics-lessons',
    metaTitle: 'تقرير إحصائي ILO و EU-OSHA: التعرض الكيميائي والمواد الخطرة وأولويات الوقاية ٢٠٢٦ | Safe Era',
    metaDescription:
      'إحصائيات منظمة العمل الدولية ILO حول التعرض للمواد الخطرة والأمراض المهنية، ودروس التحكم الهندسي والتهوية والاستبدال وفق ISO و ILO.',
    headline: '📊 إحصائيات منظمة العمل الدولية (ILO): مؤشرات التعرض الكيميائي والوقاية بالاستبدال والتهوية الموضعية',
    summary:
      'قراءة رقمية في تقارير ILO و EU-OSHA حول الأمراض التنفسية والكيميائية في الصناعة، وتوصيات تطبيق هرم السيطرة وبطاقات السلامة SDS المحدثة.',
    coverImage: statisticsCover,
    category: 'statistics',
    industries: ['chemical_safety', 'confined_space', 'manufacturing'],
    interests: ['environmental', 'occupational_health', 'oil_gas', 'safety_bulletins'],
    readingMinutes: 3,
    roleImplications: {
      safetyEngineers: 'جرد المواد الكيميائية وربطها بنشرات SDS من ١٦ قسماً ومراجعة قياسات حدود التعرض المهني OEL.',
      projectManagers: 'تفعيل بوابة مراجعة HSE على طلبات شراء الكيماويات لاختيار البدائل المائية الأقل سمية.',
      contractors: 'تأمين فحص أجهزة قياس الغازات والمعايرة اليومية وتوفير مهمات الوقاية التنفسية المناسبة لنوع البخار.',
      supervisors: 'التأكد من تشغيل أنظمة السحب الموضعي LEV قبل بدء الطلاء أو الخلط وإتاحة ملخصات SDS باللغة العربية.',
      companyManagement: 'تمويل تحديث وحدات التهوية الصناعية وإدراج مؤشرات الصحة المهنية الدورية في لوحة قياس الأداء.',
    },
    publishDate: '2026-05-01',
    lastUpdatedAt: '2026-05-14',
    status: 'published',
    scheduledAt: null,
    isFeatured: false,
    isWeeklyIncident: false,
    relatedPodcastId: 'ws-03',
    trustScore: 93,
    confidenceLevel: 'high',
    preliminaryNotice: '',
    rejectedLowTrust: false,
    sources: [
      {
        name: 'ILO Safe and Healthy Working Environment Global Data & Chemical Safety',
        publishDate: '2026-04-28',
        url: 'https://www.ilo.org/topics/safety-and-health-work',
        authorityType: 'منظمة العمل الدولية (ILO)',
      },
      {
        name: 'EU-OSHA Dangerous Substances Workplace Prevention Observatory',
        publishDate: '2026-04-25',
        url: 'https://osha.europa.eu/en/themes/dangerous-substances',
        authorityType: 'الوكالة الأوروبية للسلامة والصحة في العمل',
      },
    ],
    reviewerName: 'د. نادر حسان — مستشار الصحة المهنية',
    facts: [
      'تشير بيانات منظمة العمل الدولية إلى أن التعرض للمواد الخطرة يمثل الحصة الأكبر من الأمراض المهنية المزمنة مقارنة بالحوادث الميكانيكية الحادة.',
      'توصي تقارير EU-OSHA بالانتقال إلى البدائل الأقل سمية والتهوية الموضعية الساحبة (LEV) قبل الاعتماد على الكمامات التنفسية.',
    ],
    analysis:
      'لا تظهر آثار المذيبات والأبخرة الكيميائية فورياً في موقع العمل، ما يجعل كثير من المنشآت تتراخى في صيانة أنظمة السحب الموضعي وتحديث بطاقات بيانات السلامة SDS، رغم أن التكلفة طويلة الأجل للإصابات المهنية تفوق بكثير تكلفة الاستبدال الهندسي المبكر.',
    hypotheses: [
      'التشريعات المرتبطة بحدود التعرض المهني (OEL) للمركبات العضوية المتطايرة تتجه نحو خفض العتبات المسموح بها بنسب تتراوح بين ١٥٪ و ٣٠٪.',
    ],
    whatHappened:
      'نشر مؤشرات سنوية جديدة تؤكد ضرورة تحديث سجلات المواد الكيميائية في المصانع والمستودعات وربطها بنظام الفحص الدوري للتهوية والغازات.',
    timeline: [
      'صدور التقرير المحدّث لمؤشرات الصحة والسلامة المهنية في جنيف.',
      'تعميم توصيات تقليل التعرض المزمن في الصناعات التحويلية والدهانات.',
    ],
    directCauses: [
      'ضعف كفاءة أنظمة التهوية الموضعية أو استخدام مذيبات عطرية بدلاً من البدائل المائية.',
    ],
    contributingFactors: [
      'عدم قراءة القسم ٨ و ١١ من نشرات السلامة الكيميائية SDS بلغة مفهومة للعمال.',
    ],
    rootCauseNodes: [
      {
        id: 'ilo-1',
        level: 'event',
        label: 'ارتفاع حصة الأمراض المهنية الناتجة عن التعرض الكيميائي',
        detail: 'مؤشر إحصائي عالمي ILO',
      },
      {
        id: 'ilo-2',
        level: 'direct',
        label: 'تعرض مزمن لأبخرة ومذيبات فوق الحدود المسموح بها',
        detail: 'ضعف السحب الموضعي LEV',
      },
      {
        id: 'ilo-3',
        level: 'contributing',
        label: 'الاعتماد على الكمامات كبديل عن الهندسة والتهوية',
        detail: 'مخالفة هرم السيطرة',
      },
      {
        id: 'ilo-4',
        level: 'root',
        label: 'غياب مراجعة المشتريات الكيميائية وفق معيار الاستبدال الآمن',
        detail: 'مطلوب بوابة اعتماد HSE قبل شراء أي مادة جديدة',
      },
    ],
    correctiveActions: [
      'جرد كافة المواد الكيميائية في المنشأة والتأكد من توافر ملف SDS محدث من ١٦ قسماً لكل مادة.',
    ],
    preventiveActions: [
      'تفعيل موافقة قسم السلامة المسبقة على طلبات شراء المواد الكيميائية لاختيار البدائل الأقل خطورة.',
      'فحص سرعة السحب لأنظمة التهوية الموضعية (LEV) كل ٦ أشهر.',
    ],
    lessonsLearned: [
      'أرخص وأقوى تحكم كيميائي يحدث في إدارة المشتريات قبل دخول العبوة بوابة المصنع.',
    ],
    executiveSummary: {
      keyChange: 'تركيز دولي متزايد على رصد التعرض الكيميائي المزمن وتطبيق الاستبدال والتهوية الموضعية.',
      businessImpact: 'خفض معدلات الأمراض المهنية والالتزام الاستباقي بحدود التعرض المحدّثة.',
      requiredAction: 'مراجعة سجل المواد الكيميائية وتفعيل فحص أنظمة التهوية الموضعية بانتظام.',
    },
    shortBulletin:
      'إحصائيات ILO تبرز أولوية التحكم الهندسي والاستبدال الآمن للمذيبات والكيماويات بديلاً عن الاكتفاء بمهمات الوقاية التنفسية.',
    podcastScript:
      'هل تعلم أن أخطر مخاطر العمل لا تصدر صوتاً ولا تسبب سقوطاً فورياً؟ نستعرض اليوم أحدث أرقام منظمة العمل الدولية حول السلامة الكيميائية...',
    telegramPost:
      '📊🧪 إحصائيات منظمة العمل الدولية ILO:\nالتعرض للمواد الخطرة يتصدر مسببات الأمراض المهنية.\nالحل يبدأ ببوابة اعتماد المشتريات الكيميائية وفحص التهوية الموضعية LEV.',
    socialSummary:
      'أرقام ILO الجديدة تدعو لإعادة ترتيب أولويات الصحة المهنية: الاستبدال والتهوية قبل الكمامات.',
    alertCategory: 'chemical_alert',
    alertPriority: 'informational',
    watchStatus: 'active',
    impactAnalysis: {
      whatChanged: 'تحديث منهجية تقارير الصحة المهنية للتركيز على التعرض المزمن وتطوير حدود OEL.',
      whoAffected: 'مديرو المصانع، مشرفو المخازن الكيميائية، وفرق الصحة المهنية.',
      requiredActions: [
        'تحديث أرشيف ملفات SDS وربطها برمز QR على العبوات',
        'جدولة قياس تراكيز الأبخرة في خطوط الطلاء والخلط',
      ],
      deadline: '2026-10-01',
      nonComplianceRisks: 'مخاطر صحية طويلة الأمد وتعويضات مهنية وإغلاق خطوط إنتاج.',
      relatedStandards: ['ILO Convention 170', 'ISO 45001', 'OSHA HazCom (GHS)'],
    },
    standardDiff: {
      standard: 'ILO',
      previousRequirement: 'تسجيل إصابات العمل الحادة فقط في كثير من المنشآت دون تتبع التعرضات الكيميائية التراكمية.',
      newUpdate: 'تشديد مؤشرات الإبلاغ والرصد الاستباقي للأمراض التنفسية والكيماويات مع أولوية التهوية الموضعية.',
      workplaceImpact: 'إدراج قياسات جودة الهواء الداخلي وفحوصات الصحة الدورية في لوحة قياس أداء HSE.',
    },
    revisionHistory: [
      {
        updatedAt: '2026-05-14',
        reason: 'ربط الإحصائيات بقائمة فحص التهوية الموضعية LEV',
        reviewerName: 'د. نادر حسان',
      },
    ],
  },
  {
    id: 'ins-hse-lifting-preliminary-2026',
    slug: 'hse-uk-crane-rigging-preliminary-bulletin',
    metaTitle: 'تنبيه أولي قيد التحقق: حادث انقطاع سلك رافعة برجية أثناء رفع حمولة غير متوازنة | Safe Era',
    metaDescription:
      'معلومة أولية قيد التحقق مستندة إلى تنبيه HSE UK حول فحص نقاط الرفع ومحددات الأحمال والحبال السلكية قبل التشغيل.',
    headline: '🔍 الدروس المستفادة (تنبيه أولي): فحص حبال الرفع والتأكد من مركز الثقل قبل رفع الأحمال الثقيلة',
    summary:
      'نشرة دروس مستفادة وتحذير ميداني من حوادث سقوط الأحمال المعلقة، موثقة بمصدر رسمي أولي وتوضح ضوابط منطقة الخطر المحظورة أسفل الونش.',
    coverImage: craneCover,
    category: 'lessons',
    industries: ['lifting', 'construction', 'oil_gas'],
    interests: ['construction', 'osha_standards', 'accident_investigations', 'safety_bulletins'],
    readingMinutes: 3,
    roleImplications: {
      safetyEngineers: 'تدقيق خطط الرفع الحرجة (Lift Plans) وشهادات الفحص الدوري LOLER لأشرطة وأسلاك الرفع.',
      projectManagers: 'تحديد أوقات ومناطق الرفع الثقيل بعيداً عن ساعات ذروة مرور العمالة داخل الموقع.',
      contractors: 'توفير واقيات الحواف الحادة (Edge Protectors) وحبال التوجيه Tag Lines واستبعاد أي حبل متآكل فوراً.',
      supervisors: 'فرض عزل منطقة السقوط أسفل الحمل المعلق (Line of Fire) ومنع أي عامل من الوقوف أسفل الونش.',
      companyManagement: 'التعاقد مع جهات فحص معتمدة لمعدات الرفع وفرض تدريب وتأهيل إلزامي لعمال التصبين Riggers.',
    },
    publishDate: '2026-05-19',
    lastUpdatedAt: '2026-05-19',
    status: 'published',
    scheduledAt: null,
    isFeatured: false,
    isWeeklyIncident: false,
    relatedPodcastId: 'ws-01',
    trustScore: 74,
    confidenceLevel: 'developing',
    preliminaryNotice: 'معلومة أولية قيد التحقق',
    rejectedLowTrust: false,
    sources: [
      {
        name: 'HSE UK Lifting Operations and Lifting Equipment Regulations (LOLER)',
        publishDate: '2026-05-18',
        url: 'https://www.hse.gov.uk/work-equipment-machinery/loler.htm',
        authorityType: 'هيئة الصحة والسلامة البريطانية (HSE UK)',
      },
    ],
    reviewerName: 'م. طارق المنشاوي — رئيس تحرير السلامة',
    facts: [
      'أصدر التنبيه التفتيشي تذكيراً فورياً بضرورة الفحص البصري اليومي للحبال السلكية والخطافات قبل بدء عمليات الرفع.',
      'تؤكد أنظمة LOLER و OSHA 1926.1400 منع تواجد أي فرد داخل منطقة سقوط الحمل المعلق (Line of Fire).',
    ],
    analysis:
      'في انتظار صدور تقرير الفحص الميتالورجي النهائي للحبل، تبقى القاعدة التشغيلية الحاسمة هي عزل محيط الرفع بالكامل واستخدام حبال التوجيه (Tag Lines) ومنع رفع أي حمولة تفتقر لشهادة فحص حديثة أو توازن معتمد.',
    hypotheses: [
      'تأكل داخلي في أسلاك الرفع أو تحميل صدمي مفاجئ (Shock Loading) نتيجة عدم توازن مركز ثقل الطرد (ما يزال قيد التحقق الفني الرسمي).',
    ],
    whatHappened:
      'حادث سقوط حمولة فولاذية أثناء عملية نقل أفقي في موقع إنشائي دون وقوع إصابات بشرية بفضل إخلاء المنطقة المسبق وتطبيق منطقة الحظر.',
    timeline: [
      'بدء رفع الحمولة دون حدوث تأرجح مبدئي.',
      'انزلاق وإفلات مفاجئ لطرف التثبيت عند ارتفاع ٤ أمتار.',
      'سقوط الحمولة داخل المنطقة المعزولة دون إصابات.',
    ],
    directCauses: [
      'عدم ثبات التثبيت حول زوايا الحمل الحادة دون استخدام واقيات الحواف (Softeners/Edge Protectors).',
    ],
    contributingFactors: [
      'الاعتماد على التقدير البصري لوزن القطعة دون التحقق من قائمة الشحن.',
    ],
    rootCauseNodes: [
      {
        id: 'lf-1',
        level: 'event',
        label: 'سقوط حمولة معلقة أثناء النقل',
        detail: 'حادث وشيك عالي الخطورة',
      },
      {
        id: 'lf-2',
        level: 'direct',
        label: 'تلف موضعي في أداة التثبيت على حافة حادة',
        detail: 'غياب واقيات الحواف',
      },
      {
        id: 'lf-3',
        level: 'contributing',
        label: 'عدم مراجعة خطة الرفع وتأكيد وزن ومركز الثقل',
        detail: 'قصور في دور مشرف الرفع (Rigger)',
      },
      {
        id: 'lf-4',
        level: 'root',
        label: 'عدم اشتراط اعتماد خطة الرفع (Lift Plan) قبل عمليات الرفع الحرجة',
        detail: 'مطلوب فحص دوري معتمد لأدوات الرفع',
      },
    ],
    correctiveActions: [
      'استبعاد كافة أشرطة وأحبال الرفع التي تظهر عليها علامات تآكل أو كسر أسلاك وإتلافها فوراً.',
    ],
    preventiveActions: [
      'توفير واقيات الحواف الحادة وتدريب عمال التصبين (Riggers) على حساب زوايا التحميل.',
      'إبقاء منطقة السقوط معزولة بأشرطة وتحذيرات واضحة طوال زمن الرفع.',
    ],
    lessonsLearned: [
      'إخلاء منطقة الخطر أسفل الحمل أنقذ حياة الفريق عندما حدث الفشل الميكانيكي.',
    ],
    executiveSummary: {
      keyChange: 'نشرة وقائية لتشديد فحص الحبال السلكية وواقيات الحواف ومنع الوقوف في خط الخطر.',
      businessImpact: 'منع الحوادث الكارثية وتلف المعدات الثقيلة في عمليات الرفع.',
      requiredAction: 'فحص شهادات LOLER لأدوات الرفع وتطبيق الحظر المكاني أسفل الونش.',
    },
    shortBulletin:
      'درس مستفاد في عمليات الرفع: واقيات الحواف وإخلاء خط النار أسفل الحمولة يحولان الحادث الكارثي إلى حادث وشيك بلا إصابات.',
    podcastScript:
      'في عمليات الرفع، خطأ صغير في تثبيت حافة حادة قد يقطع شريط الرفع في ثوانٍ. تعرف على قاعدة عزل منطقة الرفع وواقيات الحواف...',
    telegramPost:
      '🏗️🔍 معلومة أولية قيد التحقق | سلامة الرفع:\nاستخدم دائماً واقيات الحواف الحادة (Edge Protectors) وعزل محيط الرفع بالكامل.\nمؤشر الثقة: 74/100 (بانتظار التقرير النهائي).',
    socialSummary:
      'لماذا نجا العمال رغم سقوط حمولة فولاذية من ارتفاع ٤ أمتار؟ السر في احترام منطقة الحظر أسفل الرافعة.',
    alertCategory: 'major_incident',
    alertPriority: 'important',
    watchStatus: 'active',
    impactAnalysis: {
      whatChanged: 'التشديد على توفير واقيات الحواف الحادة ومراجعة تفتيش أدوات الرفع.',
      whoAffected: 'سائقو الأوناش، فرق الرفع والتصبين، ومهندسو المواقع الثقيلة.',
      requiredActions: [
        'جرد أحبال وأشرطة الرفع وتجنيب التالف منها',
        'تأكيد استخدام حبال التوجيه Tag Lines في كافة الرفعات',
      ],
      deadline: 'تطبيق فوري في جميع عمليات الرفع',
      nonComplianceRisks: 'سقوط أحمال قاتل وإتلاف للمنشآت ووقف تصاريح المعدات الثقيلة.',
      relatedStandards: ['HSE UK LOLER', 'OSHA 1926 Subpart CC'],
    },
    standardDiff: null,
    revisionHistory: [
      {
        updatedAt: '2026-05-19',
        reason: 'نشر التنبيه الأولي بانتظار التقرير الميتالورجي الرسمي',
        reviewerName: 'م. طارق المنشاوي',
      },
    ],
  },
  {
    id: 'ins-labor-law-compliance-2026',
    slug: 'egypt-labor-law-osh-committee-compliance-2026',
    metaTitle: '⚖️ التشريعات والقوانين: التزامات لجان السلامة والصحة المهنية وخطط الطوارئ المحدثة | Safe Era',
    metaDescription:
      'ملخص التزامات التشريعات المحلية والإقليمية الخاصة بتشكيل لجان السلامة والصحة المهنية والفحص الطبي الدوري وتوثيق سجلات الحوادث.',
    headline: '⚖️ التشريعات والقوانين: تحديث متطلبات لجان السلامة المهنية وتدريبات الإخلاء نصف السنوية في المنشآت',
    summary:
      'دليل عملي للمديرين القانونيين ومسؤولي HSE حول متطلبات التوثيق الإلزامي لاجتماعات لجنة السلامة، القياسات البيئية، وتدريب فرق الإخلاء.',
    coverImage: inspectionCover,
    category: 'regulations',
    industries: ['manufacturing', 'construction', 'fire_safety', 'oil_gas'],
    interests: ['legal_regulatory', 'fire_safety', 'manufacturing', 'occupational_health'],
    readingMinutes: 4,
    roleImplications: {
      safetyEngineers: 'إعداد ملف القياسات البيئية ومحاضر لجنة السلامة الشهرية وتوثيق زمن مناورات الإخلاء نصف السنوية.',
      projectManagers: 'جدولة تجارب الإخلاء ومراجعات الامتثال التشريعي ضمن تقويم المشروع دون تأجيل.',
      contractors: 'إلزام ممثلي المقاولين بحضور اجتماعات لجنة السلامة وتقديم إحصائيات الإصابات الشهرية بانتظام.',
      supervisors: 'تدريب فرق الطوارئ داخل كل قسم على مسارات الهروب ونقاط التجمع وتحديث لوحات الأرقام الطارئة.',
      companyManagement: 'رئاسة اجتماع لجنة السلامة العليا وضمان إغلاق الملاحظات التشريعية لحماية التراخيص التشغيلية.',
    },
    publishDate: '2026-05-03',
    lastUpdatedAt: '2026-05-15',
    status: 'published',
    scheduledAt: null,
    isFeatured: false,
    isWeeklyIncident: false,
    relatedPodcastId: 'ws-02',
    trustScore: 95,
    confidenceLevel: 'high',
    preliminaryNotice: '',
    rejectedLowTrust: false,
    sources: [
      {
        name: 'وزارة العمل المصرية — تشريعات وإرشادات السلامة والصحة المهنية',
        publishDate: '2026-04-29',
        url: 'https://www.manpower.gov.eg/',
        authorityType: 'جهة تشريعية ورقابية رسمية',
      },
      {
        name: 'ILO National Profile on Occupational Safety & Health Framework',
        publishDate: '2026-05-01',
        url: 'https://www.ilo.org/topics/safety-and-health-work',
        authorityType: 'منظمة العمل الدولية (ILO)',
      },
    ],
    reviewerName: 'م. طارق المنشاوي — رئيس تحرير السلامة',
    facts: [
      'يُلزم القانون المنشآت التي توظف ٥٠ عاملاً فأكثر بتشكيل لجنة سلامة وصحة مهنية تجتمع شهرياً على الأقل.',
      'يجب الاحتفاظ بسجلات القياسات البيئية (الضوضاء، الإضاءة، الغازات، الحرارة) ومناورات الإخلاء الدورية لعرضها عند التفتيش.',
      'يجب الإبلاغ الرسمي عن الحوادث الجسيمة خلال المدة القانونية المحددة وفتح تحقيق داخلي موثق.',
    ],
    analysis:
      'يركز مفتشو العمل والسلامة الميدانيون بشكل متزايد على فعالية تدريب اللجان وتنفيذ توصيات الاجتماعات السابقة بدلاً من الاكتفاء بوجود محاضر ورقية شكلية.',
    hypotheses: [
      'ربط السجلات الرقمية للسلامة المهنية بتجديد التراخيص الصناعية سيزيد من أهمية وجود أرشيف إلكتروني منتظم للمنشأة.',
    ],
    whatHappened:
      'دليل تنظيمي يذكّر بالالتزامات التشريعية النصف سنوية والسنوية الخاصة بلجان السلامة وتوثيق خطط الطوارئ والتدريب العملي.',
    timeline: [
      'اجتماع لجنة السلامة الشهري وإغلاق الملاحظات الميدانية.',
      'تنفيذ تجربة الإخلاء نصف السنوية وتوثيق زمن الاستجابة.',
      'إرسال الإحصائية النصف سنوية لإصابات العمل للجهات المختصة.',
    ],
    directCauses: [
      'تراكم الملاحظات دون إغلاق أو تأخر تقديم التقارير الدورية عن مواعيدها.',
    ],
    contributingFactors: [
      'غياب تقويم امتثال إلكتروني ينبه الإدارة قبل مواعيد التجديد والتفتيش.',
    ],
    rootCauseNodes: [
      {
        id: 'reg-1',
        level: 'event',
        label: 'مخالفات تفتيش العمل في ملفات السلامة',
        detail: 'ثغرات إدارية متكررة',
      },
      {
        id: 'reg-2',
        level: 'direct',
        label: 'نقص محاضر لجان السلامة أو انتهاء صلاحية القياسات البيئية',
        detail: 'سجلات غير محدثة',
      },
      {
        id: 'reg-3',
        level: 'contributing',
        label: 'غياب التتبع الزمني للتجديدات وتدريبات الإخلاء',
        detail: 'أعمال يومية تستهلك الفريق',
      },
      {
        id: 'reg-4',
        level: 'root',
        label: 'عدم استخدام تقويم امتثال دوري مربوط بتوصيات الإدارة العليا',
        detail: 'ضرورة الأتمتة والتذكير المبكر',
      },
    ],
    correctiveActions: [
      'مراجعة ملف السلامة القانوني للمنشأة وتحديث محاضر اللجان وتجربة الإخلاء الدورية.',
    ],
    preventiveActions: [
      'استخدام تقويم الامتثال في مركز المعرفة بـ Safe Era لجدولة جميع مواعيد التسليم والقياسات البيئية.',
    ],
    lessonsLearned: [
      'التوثيق المنظم والجدولة الاستباقية يحميان المنشأة من الغرامات ويعززان ثقافة الشفافية مع العاملين.',
    ],
    executiveSummary: {
      keyChange: 'التحول نحو التدقيق على الأثر الفعلي لمحاضر اللجان وتدريبات الإخلاء الموثقة.',
      businessImpact: 'استدامة التراخيص التشغيلية وتجنب المحاضر والغرامات التشريعية.',
      requiredAction: 'عقد اجتماع اللجنة الشهري وتحديث خطة الطوارئ وسجلات التدريب.',
    },
    shortBulletin:
      'تذكير تشريعي: التزام المنشآت باجتماعات لجان السلامة الشهرية وتجارب الإخلاء نصف السنوية والقياسات البيئية الدورية.',
    podcastScript:
      'ما الذي ينظر إليه مفتش السلامة أولاً عند زيارة مصنعك؟ نستعرض في هذه الحلقة الملف التشريعي الكامل للجان السلامة والطوارئ...',
    telegramPost:
      '⚖️ تنبيه الامتثال التشريعي:\nراجع جدولك النصف سنوي للسلامة: محاضر اللجنة الشهرية، تجربة الإخلاء، والقياسات البيئية في تقويم الامتثال.',
    socialSummary:
      'الامتثال القانوني يبدأ من تقويم واضح ومنظم: إليك قائمة المتطلبات الدورية لأي منشأة تضم ٥٠ عاملاً فأكثر.',
    alertCategory: 'labor_law',
    alertPriority: 'critical',
    watchStatus: 'active',
    impactAnalysis: {
      whatChanged: 'تشديد متابعة إثبات التنفيذ الفعلي لتوصيات لجان السلامة وتجارب الإخلاء.',
      whoAffected: 'جميع المنشآت الصناعية والتجارية والإنشائية الخاضعة لقانون العمل.',
      requiredActions: [
        'توثيق اجتماع اللجنة الشهري بتوقيع الأعضاء',
        'تنفيذ تجربة إخلاء وتقييم زمن الوصول لنقطة التجمع',
        'تجهيز ملف القياسات البيئية السنوي',
      ],
      deadline: '2026-06-30',
      nonComplianceRisks: 'تحرير محاضر مخالفة إدارية وتعليق بعض التصاريح التشغيلية.',
      relatedStandards: ['قانون العمل — باب السلامة والصحة المهنية', 'ISO 45001 (9.1.2)'],
    },
    standardDiff: null,
    revisionHistory: [
      {
        updatedAt: '2026-05-15',
        reason: 'ربط المتطلبات التشريعية بموعد التقرير النصف سنوي لإصابات العمل',
        reviewerName: 'م. طارق المنشاوي',
      },
    ],
  },
];

import { STICKER_CATALOG } from '../services/stickerAssetService';
import type { CatalogCategory } from '../data/seedCatalog';
import type {
  CareerAlertRecord,
  CareerAlertType,
  HseRoleCategory,
  MemberLevelTitle,
} from '../types/platform';
import type { CareerReadinessLevel } from '../services/resumeScoreService';
import type { JobMatchClassification } from '../services/jobMatchingService';

const COUNTRY_AR_MAP: Record<string, string> = {
  Egypt: 'مصر',
  'Saudi Arabia': 'المملكة العربية السعودية',
  UAE: 'الإمارات العربية المتحدة',
  Qatar: 'قطر',
  Kuwait: 'الكويت',
  Oman: 'عُمان',
  Bahrain: 'البحرين',
  Jordan: 'الأردن',
  Iraq: 'العراق',
  'Remote / International': 'عن بُعد / دولي',
  Remote: 'عن بُعد',
  International: 'دولي',
  'United Arab Emirates': 'الإمارات العربية المتحدة',
  'United States': 'الولايات المتحدة',
  USA: 'الولايات المتحدة',
  'United Kingdom': 'المملكة المتحدة',
  UK: 'المملكة المتحدة',
};

export function translateCountryAr(country?: string | null): string {
  if (!country) return '';
  const trimmed = country.trim();
  return COUNTRY_AR_MAP[trimmed] || trimmed;
}

const INDUSTRY_AR_MAP: Record<string, string> = {
  'Oil, Gas & Petrochemicals': 'النفط والغاز والبتروكيماويات',
  'Mega Construction & EPC Infrastructure': 'الإنشاءات الكبرى ومشاريع EPC والبنية التحتية',
  'Industrial Manufacturing & Logistics': 'التصنيع الصناعي واللوجستيات',
  'Energy & Utilities': 'الطاقة والمرافق',
  'Marine & Ports Operations': 'العمليات البحرية والموانئ',
  'Construction & Infrastructure': 'الإنشاءات والبنية التحتية',
  'Oil & Gas': 'النفط والغاز',
  Petrochemicals: 'البتروكيماويات',
  Manufacturing: 'التصنيع الصناعي',
  Logistics: 'اللوجستيات',
};

export function translateIndustryAr(industry?: string | null): string {
  if (!industry) return '';
  const trimmed = industry.trim();
  return INDUSTRY_AR_MAP[trimmed] || trimmed;
}

export function translateMembershipLevelAr(level?: MemberLevelTitle | string | null): string {
  if (level === 'Safety Learner') return 'متعلم سلامة';
  if (level === 'Certified Professional') return 'محترف معتمد';
  if (level === 'Safety Expert') return 'خبير سلامة';
  return level ? String(level) : '—';
}

export function translateMembershipDescAr(level?: MemberLevelTitle | string | null): string {
  if (level === 'Safety Learner') return 'عضو في مجتمع Safe Era التعليمي';
  if (level === 'Certified Professional') return 'عضو محترف معتمد';
  if (level === 'Safety Expert') return 'عضو خبير متقدم في السلامة';
  return '';
}

export function translateRecognitionLevelAr(raw?: string | null): string {
  if (!raw) return '—';
  let tierLabel = '';
  if (/Tier III|Expert/i.test(raw)) {
    tierLabel = 'المستوى الثالث — خبير';
  } else if (/Tier II|Professional/i.test(raw)) {
    tierLabel = 'المستوى الثاني — احترافي';
  } else if (/Tier I|Foundational/i.test(raw)) {
    tierLabel = 'المستوى الأول — تأسيسي';
  }

  const countMatch = raw.match(/(\d+\s*\/\s*\d+)/);
  if (tierLabel && countMatch) {
    return `${tierLabel} (${countMatch[1].replace(/\s+/g, '')} ملصقات)`;
  }
  if (tierLabel) return tierLabel;
  return raw.replace(/Stickers/gi, 'ملصقات');
}

const STICKER_CATEGORY_AR_MAP: Record<string, string> = {
  'Core HSE': 'أساسيات HSE',
  Emergency: 'الطوارئ والإخلاء',
  'High Risk': 'مخاطر عالية',
  'Heavy Operations': 'عمليات ثقيلة',
  Technical: 'فني',
  Management: 'إدارة المخاطر',
  'Hazardous Materials': 'مواد خطرة',
  'Auditing & Standards': 'التدقيق والمعايير',
};

export function translateStickerCategoryAr(cat?: string | null): string {
  if (!cat) return '';
  return STICKER_CATEGORY_AR_MAP[cat] || cat;
}

export function getStickerArabicName(keyOrName: string): string {
  const byKey = STICKER_CATALOG.find((s) => s.key === keyOrName || s.name === keyOrName);
  return byKey ? byKey.arabicName : keyOrName;
}

export function translateScoreBandAr(label: string): string {
  switch (label) {
    case 'Excellent ATS & HSE Alignment':
      return 'توافق ممتاز مع أنظمة ATS ومعايير HSE';
    case 'Strong Professional Resume':
      return 'سيرة ذاتية احترافية قوية';
    case 'Developing Profile':
      return 'ملف قيد التطوير';
    case 'Needs Completion':
      return 'يحتاج إلى استكمال';
    default:
      return label;
  }
}

export function translateCareerReadinessAr(level: CareerReadinessLevel): string {
  switch (level) {
    case 'Deployment Ready':
      return 'جاهز للتوظيف الفوري';
    case 'Market Ready':
      return 'جاهز لسوق العمل';
    case 'Building Readiness':
      return 'قيد بناء الجاهزية';
    case 'Foundational Stage':
      return 'المرحلة التأسيسية';
    default:
      return level;
  }
}

export function translateCareerReadinessSummaryAr(level: CareerReadinessLevel): string {
  switch (level) {
    case 'Deployment Ready':
      return 'سيرة ذاتية مكتملة ومتوافقة مع أنظمة ATS ومعززة باعتمادات موثقة من Safe Era. جاهز لأدوار HSE القيادية والتخصصية الإقليمية.';
    case 'Market Ready':
      return 'ملف HSE تنافسي مزود باعتمادات موثقة على المنصة. استكمال الملصقات المتبقية أو توسيع تفاصيل الخبرة سيرفع جاهزيتك لأعلى مستوى.';
    case 'Building Readiness':
      return 'هويتك الأساسية في Safe Era نشطة. استكمل أقسام السيرة الذاتية المتبقية واكسب ملصقات السلامة المستهدفة لرفع درجة جاهزيتك.';
    case 'Foundational Stage':
      return 'أكمل أول دورة HSE للحصول على شهادة وملصق موثق، ثم املأ أقسام منشئ السيرة الذاتية.';
    default:
      return '';
  }
}

export function translateResumeCategoryAr(
  id: 'credentials' | 'experience' | 'education' | 'skills' | 'completeness',
  detail: string,
): { label: string; detail: string } {
  switch (id) {
    case 'credentials': {
      const m = detail.match(/(\d+)\s+certificate[s]?\s*·\s*(\d+\/\d+)/i);
      return {
        label: 'الاعتمادات الموثقة',
        detail: m
          ? `${m[1]} شهادة · ${m[2]} ملصقات سلامة`
          : detail,
      };
    }
    case 'experience': {
      if (/No work experience/i.test(detail)) {
        return { label: 'الخبرة العملية', detail: 'لم يتم توثيق خبرات عملية بعد' };
      }
      const m = detail.match(/(\d+)\s+role/i);
      return {
        label: 'الخبرة العملية',
        detail: m ? `تم توثيق ${m[1]} خبرة عملية` : detail,
      };
    }
    case 'education': {
      if (/Add degree/i.test(detail)) {
        return {
          label: 'التعليم والمؤهلات',
          detail: 'أضف الدرجة العلمية أو دبلوم السلامة أو المؤهل الأكاديمي',
        };
      }
      const m = detail.match(/(\d+)\s+academic/i);
      return {
        label: 'التعليم والمؤهلات',
        detail: m ? `${m[1]} مؤهلات أكاديمية` : detail,
      };
    }
    case 'skills': {
      const m = detail.match(/(\d+)\s+technical\s*·\s*(\d+)\s+software\s*·\s*(\d+)\s+language/i);
      return {
        label: 'المهارات',
        detail: m ? `${m[1]} فنية · ${m[2]} برامج · ${m[3]} لغات` : detail,
      };
    }
    case 'completeness': {
      const parts = detail.split('·').map((p) => p.trim());
      const photoPart = /Photo ready/i.test(parts[0] || '')
        ? 'الصورة جاهزة'
        : 'الصورة مفقودة';
      const titlePart = /Missing job title/i.test(parts[1] || '')
        ? 'المسمى الوظيفي مفقود'
        : parts[1] || 'المسمى الوظيفي مفقود';
      return {
        label: 'اكتمال الملف الشخصي',
        detail: `${photoPart} · ${titlePart}`,
      };
    }
  }
}

export function translateChecklistItemAr(
  id: string,
  completed: boolean,
  fallbackLabel: string,
  fallbackHint: string,
): { label: string; hint: string } {
  switch (id) {
    case 'chk-photo':
      return {
        label: 'إضافة الصورة الشخصية',
        hint: completed
          ? 'تم التحقق من صورة العضو للعرض على الاعتمادات.'
          : 'ارفع صورة شخصية احترافية في لوحة العضو أو منشئ السيرة الذاتية.',
      };
    case 'chk-headline-summary':
      return {
        label: 'تحديد المسمى الوظيفي في HSE والملخص المهني',
        hint: 'اذكر المسمى الوظيفي المستهدف، والمعايير (ISO 45001 / OSHA)، ونطاق السلامة القابل للقياس.',
      };
    case 'chk-experience':
      return {
        label: 'إضافة الخبرة العملية مع المهام والتواريخ',
        hint: /satisfies ATS/i.test(fallbackHint)
          ? 'سجل الخبرة العملية يستوفي معايير مراجعة ATS.'
          : 'أضف دورين على الأقل أو وسّع مهام التدقيق الميداني للوصول للدرجة الكاملة.',
      };
    case 'chk-education':
      return {
        label: 'إضافة تفاصيل التعليم',
        hint: 'وثّق درجتك الهندسية أو العلمية أو دبلوم NEBOSH / HSE.',
      };
    case 'chk-skills':
      return {
        label: 'إضافة مهارات HSE الفنية والبرامج واللغات',
        hint: 'أدرج 3+ كفاءات فنية، و2+ أدوات برمجية، ولغتين على الأقل.',
      };
    case 'chk-risk-sticker':
      return {
        label: 'الحصول على ملصق تقييم المخاطر',
        hint: 'أكمل برنامج تحديد المخاطر وتقييمها HIRA.',
      };
    case 'chk-iso-sticker':
      return {
        label: 'الحصول على ملصق ISO 45001',
        hint: 'أكمل تأهيل المراجع الداخلي لنظام السلامة والصحة المهنية ISO 45001.',
      };
    case 'chk-contact-country':
      return {
        label: 'إضافة الدولة وملف LinkedIn في منشئ السيرة الذاتية',
        hint: 'الموقع الموثق ورابط LinkedIn يعززان ثقة أصحاب الأعمال.',
      };
    default:
      return { label: fallbackLabel, hint: fallbackHint };
  }
}

export function translateImprovementActionAr(action: {
  id: string;
  title: string;
  impactLabel: string;
  pointsAvailable: number;
  actionLabel: string;
}): { title: string; impactLabel: string; actionLabel: string } {
  const ptsText = `+${action.pointsAvailable} نقاط`;
  switch (action.id) {
    case 'complete-profile-photo':
      return {
        title: 'أكمل الصورة الشخصية لتعزيز بطاقة العضوية واكتمال ملف ATS',
        impactLabel: '+3 نقاط',
        actionLabel: 'رفع الصورة',
      };
    case 'add-education-details':
      return {
        title: 'أضف تفاصيل التعليم (الدرجة العلمية، المؤسسة التعليمية وسنة التخرج)',
        impactLabel: '+13 نقطة',
        actionLabel: 'إضافة التعليم',
      };
    case 'expand-education-details':
      return {
        title: 'أضف سنة التخرج أو مؤهل HSE إضافي في قسم التعليم',
        impactLabel: ptsText,
        actionLabel: 'تحديث التعليم',
      };
    case 'add-more-experience':
      return {
        title: /document your HSE roles/i.test(action.title)
          ? 'أضف خبراتك العملية: وثّق أدوارك ومسؤولياتك في HSE'
          : 'أضف خبرات عملية إضافية أو وسّع المهام الميدانية والتواريخ',
        impactLabel: ptsText,
        actionLabel: 'إضافة خبرة',
      };
    case 'complete-summary':
      return {
        title: /Add your current HSE Job Title/i.test(action.title)
          ? 'أضف المسمى الوظيفي الحالي في HSE والملخص التنفيذي'
          : 'وسّع الملخص المهني بكلمات مفتاحية مثل ISO 45001 وOSHA',
        impactLabel: ptsText,
        actionLabel: 'تعديل السيرة الذاتية',
      };
    case 'complete-skills':
      return {
        title: 'أدرج 3 مهارات فنية في HSE، وبرنامجين، ولغتين على الأقل',
        impactLabel: ptsText,
        actionLabel: 'تحديث المهارات',
      };
    case 'earn-risk-assessment-sticker':
      return {
        title: 'احصل على ملصق تقييم المخاطر عبر اعتماد HIRA وحوكمة المخاطر',
        impactLabel: '+4 نقاط وملصق',
        actionLabel: 'عرض الدورة',
      };
    case 'earn-iso-45001-sticker':
      return {
        title: 'احصل على ملصق ISO 45001 للتأهل لوظائف التدقيق والمناصب القيادية في HSE',
        impactLabel: '+5 نقاط وملصق',
        actionLabel: 'عرض دورة ISO',
      };
    case 'unlock-next-membership-tier': {
      const m = action.title.match(/Unlock\s+(.+?)\s+tier by earning\s+(\d+)/i);
      const tierAr = m ? translateMembershipLevelAr(m[1]) : 'المستوى التالي';
      const rem = m ? m[2] : '1';
      return {
        title: `ارتقِ إلى مستوى ${tierAr} باكتساب ${rem} ملصق سلامة إضافي`,
        impactLabel: 'ترقية المستوى',
        actionLabel: 'عرض الخوذة',
      };
    }
    case 'set-preferred-countries':
      return {
        title: 'اختر دولة مفضلة واحدة على الأقل لاستهداف فرص HSE الإقليمية',
        impactLabel: '+4 جاهزية',
        actionLabel: 'اختيار الدول',
      };
    default: {
      if (action.id.startsWith('earn-') && action.id.endsWith('-sticker')) {
        const key = action.id.slice(5, -8);
        const stickerName = getStickerArabicName(key);
        return {
          title: `احصل على ملصق ${stickerName}`,
          impactLabel: ptsText,
          actionLabel: 'استكشاف الدورات',
        };
      }
      return {
        title: action.title,
        impactLabel: action.impactLabel,
        actionLabel: action.actionLabel,
      };
    }
  }
}

export function translateCatalogCategoryAr(cat: CatalogCategory): string {
  if (cat === 'advanced_course') return 'دبلوم فني متقدم';
  if (cat === 'paid_podcast') return 'ماستر كلاس صوتي متخصص';
  return 'أساسيات HSE المجانية';
}

export function translateMatchClassificationAr(cls: JobMatchClassification): string {
  switch (cls) {
    case 'Strong Match':
      return 'تطابق قوي';
    case 'Good Match':
      return 'تطابق جيد';
    case 'Growth Opportunity':
      return 'فرصة للنمو';
    default:
      return cls;
  }
}

export function translateWorkModeAr(mode?: string | null): string {
  if (mode === 'On-Site') return 'حضوري (بالموقع)';
  if (mode === 'Hybrid') return 'هجين';
  if (mode === 'Remote') return 'عن بُعد';
  return mode || '';
}

export function translateEmploymentTypeAr(type?: string | null): string {
  if (type === 'Full-Time') return 'دوام كامل';
  if (type === 'Part-Time') return 'دوام جزئي';
  if (type === 'Contract') return 'تعاقد';
  if (type === 'Project-Based') return 'حسب المشروع';
  return type || '';
}

export function translateSourceTypeAr(type?: string | null): string {
  if (!type || type === 'Global API') return 'API عالمي';
  if (type === 'Legacy') return 'وظائف أرشيفية';
  if (type === 'Egypt' || type === 'Egypt Source') return 'بوابات مصر';
  if (type === 'Gulf' || type === 'Gulf Source') return 'بوابات الخليج';
  if (type === 'EmployerDirect' || type === 'Employer Direct') return 'مباشر من صاحب العمل';
  if (type === 'PartnerSource') return 'مصدر شريك';
  return type;
}

const ROLE_CATEGORY_AR_MAP: Record<HseRoleCategory, string> = {
  'Safety Officer': 'مسؤول سلامة',
  'HSE Officer': 'مسؤول HSE',
  'Safety Supervisor': 'مشرف سلامة',
  'Safety Engineer': 'مهندس سلامة',
  'HSE Engineer': 'مهندس HSE',
  'QHSE Engineer': 'مهندس QHSE',
  'EHS Engineer': 'مهندس EHS',
  'Fire Safety Engineer': 'مهندس سلامة الحريق',
  'Fire Protection Engineer': 'مهندس الوقاية من الحريق',
  'Environmental Engineer': 'مهندس بيئة',
  'Occupational Health Specialist': 'أخصائي صحة مهنية',
  'Permit To Work Coordinator': 'منسق تصاريح العمل PTW',
  'Risk Assessment Specialist': 'أخصائي تقييم المخاطر',
  'ISO 45001 Internal Auditor': 'مراجع داخلي ISO 45001',
  'Safety Trainer': 'مدرب سلامة',
  'Safety Manager': 'مدير سلامة',
  'HSE Manager': 'مدير HSE',
  'Corporate HSE Lead': 'رئيس HSE المؤسسي',
  'QHSE Manager': 'مدير QHSE',
};

export function translateRoleCategoryAr(role?: string | null): string {
  if (!role) return '';
  return ROLE_CATEGORY_AR_MAP[role as HseRoleCategory] || role;
}

export function translateAlertTypeAr(alertType: CareerAlertType): string {
  switch (alertType) {
    case 'Job Alerts':
      return 'تنبيهات الوظائف';
    case 'Opportunity Alerts':
      return 'تنبيهات الفرص';
    case 'Skill Gap Alerts':
      return 'تنبيهات فجوة المهارات';
    case 'Career Alerts':
      return 'تنبيهات المسار المهني';
    default:
      return alertType;
  }
}

export function translateAlertReasonAr(alert: CareerAlertRecord): string {
  const r = alert.triggerReason;
  const countryAr = translateCountryAr(alert.country);
  if (r.startsWith('Match Score ')) {
    const cls = r.includes('Strong Match')
      ? 'تطابق قوي'
      : r.includes('Good Match')
        ? 'تطابق جيد'
        : 'فرصة للنمو';
    return `نسبة التطابق ${alert.matchScore}% (${cls}) في ${countryAr}`;
  }
  const oppMatch = r.match(/^New\s+(.+?)\s+opening in preferred country.*matching\s+(.+)$/i);
  if (oppMatch) {
    return `فرصة جديدة (${translateRoleCategoryAr(oppMatch[1])}) في الدولة المفضلة (${countryAr}) متوافقة مع مستوى ${translateMembershipLevelAr(oppMatch[2])}`;
  }
  const gapMatch = r.match(/^1 missing sticker \((.+?)\) away from Strong Match$/i);
  if (gapMatch) {
    return `يفصلك ملصق واحد (${getStickerArabicName(gapMatch[1])}) عن التطابق القوي`;
  }
  const careerMatch = r.match(/^Matches your\s+(.+?)\s+tier and verified Helmet Stickers$/i);
  if (careerMatch) {
    return `يتوافق مع مستوى ${translateMembershipLevelAr(careerMatch[1])} وملصقات الخوذة الموثقة`;
  }
  return r;
}

export function translateCompetencyBadgeAr(raw: string): string {
  const stickerMatched = raw.match(/^(.+?)\s+Sticker\s*\(([^)]+)\)$/i);
  if (stickerMatched) {
    return `ملصق ${getStickerArabicName(stickerMatched[1])} (${stickerMatched[2]})`;
  }
  if (raw.startsWith('Sticker: ')) {
    const name = raw.slice(9).trim();
    return `ملصق: ${getStickerArabicName(name)}`;
  }
  if (raw.startsWith('Credential: ')) {
    return `اعتماد: ${raw.slice(12).trim()}`;
  }
  if (raw.startsWith('Membership Level: ')) {
    return `مستوى العضوية: ${translateMembershipLevelAr(raw.slice(18).trim())}`;
  }
  if (raw.startsWith('Membership Tier: ')) {
    return `مستوى العضوية المطلوب: ${translateMembershipLevelAr(raw.slice(17).trim())}`;
  }
  const expMatch = raw.match(/^([\d.]+)\+\s*yrs HSE Experience$/i);
  if (expMatch) {
    return `خبرة HSE أكثر من ${expMatch[1]} سنوات`;
  }
  return raw;
}

export function translateNextMilestoneAr(raw: string): string {
  const advMatch = raw.match(/^Advance to\s+(.+?)\s+membership tier$/i);
  if (advMatch) {
    return `الترقي إلى مستوى عضوية ${translateMembershipLevelAr(advMatch[1])}`;
  }
  const earnMatch = raw.match(/^Earn\s+(.+?)\s+Sticker\s*\(([^)]+)\)$/i);
  if (earnMatch) {
    return `اكتسب ملصق ${getStickerArabicName(earnMatch[1])} (${earnMatch[2]})`;
  }
  const applyMatch = raw.match(/^Apply directly as\s+(.+)$/i);
  if (applyMatch) {
    return `التقديم المباشر لوظيفة ${translateRoleCategoryAr(applyMatch[1])}`;
  }
  return raw;
}

export function translateLearningPathStepAr(raw: string): string {
  const pathwayMatch = raw.match(/^Complete\s+(.+?)\s+pathway to unlock missing Helmet Passport stickers\.$/i);
  if (pathwayMatch) {
    const names = pathwayMatch[1]
      .split('+')
      .map((p) => getStickerArabicName(p.trim()))
      .join(' + ');
    return `أكمل مسار (${names}) لفتح ملصقات جواز الخوذة المفقودة.`;
  }
  const credMatch = raw.match(/^Earn Safe Era verified credentials covering:\s*(.+)\.$/i);
  if (credMatch) {
    return `احصل على اعتمادات Safe Era الموثقة التي تغطي: ${credMatch[1]}.`;
  }
  const docMatch = raw.match(/^Document\s+([\d.]+)\+?\s+additional years of HSE field responsibilities/i);
  if (docMatch) {
    return `وثّق ${docMatch[1]}+ سنوات إضافية من مهام HSE الميدانية في منشئ السيرة الذاتية.`;
  }
  if (/align strongly with this position/i.test(raw)) {
    return 'جواز الخوذة والشهادات والخبرة لديك تتوافق بقوة مع هذه الوظيفة.';
  }
  return raw;
}

export function translateExperienceLabelAr(
  label?: string | null,
  years?: number,
): string {
  const raw = (label || '').trim();
  if (!raw) {
    return `${years ?? 0}+ سنوات`;
  }
  if (/^\d+\s*\+\s*years?$/i.test(raw)) {
    return raw.replace(/\s*years?$/i, ' سنوات');
  }
  if (/^\d+\s*[-–]\s*\d+\s*years?$/i.test(raw)) {
    return raw.replace(/\s*years?$/i, ' سنوات');
  }
  if (/^1\s*year$/i.test(raw)) {
    return 'سنة واحدة';
  }
  if (/^\d+\s*years?$/i.test(raw)) {
    return raw.replace(/\s*years?$/i, ' سنوات');
  }
  return raw
    .replace(/\byears\b/gi, 'سنوات')
    .replace(/\byear\b/gi, 'سنة')
    .replace(/\byrs\b/gi, 'سنوات');
}

export function translateSalaryAr(salary?: string | null): string {
  if (!salary) return 'تنافسي حسب السوق';
  return salary
    .replace(/\/\s*month/gi, '/ شهر')
    .replace(/\/\s*year/gi, '/ سنة')
    .replace(/\bCompetitive\b/gi, 'تنافسي حسب السوق');
}


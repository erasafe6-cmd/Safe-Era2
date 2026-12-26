import type {
  ContentLanguage,
  ContentTemplateRecord,
  ContentType,
  FacebookCtaType,
  FacebookTeaserPayload,
  PublishedContentItem,
} from '../types/platform.ts';
import { PUBLIC_BASE_URL } from '../config/site.config.ts';

export const DEFAULT_CONTENT_TEMPLATES: ContentTemplateRecord[] = [
  {
    templateId: 'tpl_course_announcement',
    name: 'Course Announcement — Bilingual Safety Training',
    contentType: 'Course Announcement',
    languageMode: 'bilingual',
    facebookPublishingMode: 'teaser',
    ctaType: 'View Course Details',
    headlineEn: 'New Safe Era Certification: {{title}}',
    headlineAr: 'دورة تدريبية جديدة من Safe Era: {{title}}',
    summaryEn:
      '{{summary}} Advance your verified HSE competencies and unlock an official Helmet Safety Sticker.',
    summaryAr:
      '{{summary}} طوّر كفاءاتك المعتمدة في السلامة المهنية واحصل على ملصق الخوذة الموثق.',
    curiosityTriggerEn: 'Earn a new Safety Sticker and verify your field readiness.',
    curiosityTriggerAr: 'احصل على ملصق سلامة جديد ووثّق جاهزيتك الميدانية.',
    ctaEn: 'View Course Details',
    ctaAr: 'عرض تفاصيل الدورة',
    bannerTextEn: 'Verified HSE Training · Earn Helmet Sticker',
    bannerTextAr: 'تدريب معتمد للسلامة · احصل على ملصق الخوذة',
    hashtagsEn: ['#SafeEra', '#HSETraining', '#SafetyCertification', '#SafetyCulture'],
    hashtagsAr: ['#SafeEra', '#السلامة_المهنية', '#تدريب_HSE', '#شهادات_معتمدة'],
    platformUrlPath: '/#catalog',
    updatedAt: '2026-12-14T23:00:00.000Z',
  },
  {
    templateId: 'tpl_podcast_announcement',
    name: 'Podcast Announcement — HSE Leadership Dialogue',
    contentType: 'Podcast Announcement',
    languageMode: 'bilingual',
    facebookPublishingMode: 'teaser',
    ctaType: 'Listen To Full Podcast',
    headlineEn: 'Safe Era Podcast: {{title}}',
    headlineAr: 'بودكاست Safe Era: {{title}}',
    summaryEn: '{{summary}} Practical insights for HSE leaders across Egypt and the Gulf.',
    summaryAr: '{{summary}} حوار عملي مع خبراء السلامة المهنية في مصر والخليج.',
    curiosityTriggerEn: '3 practical field takeaways HSE directors apply on high-risk sites.',
    curiosityTriggerAr: '٣ دروس ميدانية عملية يطبقها قادة السلامة في المشاريع الكبرى.',
    ctaEn: 'Listen To Full Podcast',
    ctaAr: 'استمع للحلقة كاملة',
    bannerTextEn: 'Safe Era Safety Leadership Podcast',
    bannerTextAr: 'بودكاست قيادة السلامة المهنية',
    hashtagsEn: ['#SafeEraPodcast', '#HSELeadership', '#WorkplaceSafety'],
    hashtagsAr: ['#بودكاست_SafeEra', '#قيادة_السلامة', '#السلامة_المهنية'],
    platformUrlPath: '/#insights',
    updatedAt: '2026-12-14T23:00:00.000Z',
  },
  {
    templateId: 'tpl_safety_incident',
    name: 'Safety Incident — Teaser Funnel & Educational Lessons',
    contentType: 'Safety Incident',
    languageMode: 'bilingual',
    facebookPublishingMode: 'teaser',
    ctaType: 'Read Full Investigation',
    headlineEn: 'Safety Briefing: {{title}}',
    headlineAr: 'ملخص توعوي لحادث سلامة: {{title}}',
    summaryEn: '{{summary}}',
    summaryAr: '{{summary}}',
    curiosityTriggerEn:
      'Investigation identified key contributing factors and preventive engineering controls.',
    curiosityTriggerAr: 'كشف التحليل عن أبرز العوامل المساهمة وضوابط الوقاية الهندسية.',
    ctaEn: 'Read Full Investigation',
    ctaAr: 'اقرأ التحليل والدروس المستفادة',
    bannerTextEn: 'Educational Incident Analysis · Non-Graphic Digest',
    bannerTextAr: 'تحليل توعوي للحوادث · الدروس المستفادة',
    hashtagsEn: ['#SafetyLessons', '#RootCauseAnalysis', '#ZeroIncidents', '#SafeEra'],
    hashtagsAr: ['#دروس_السلامة', '#الوقاية_من_الحوادث', '#SafeEra'],
    platformUrlPath: '/news/{{contentId}}',
    updatedAt: '2026-12-14T23:00:00.000Z',
  },
  {
    templateId: 'tpl_safety_alert',
    name: 'Safety Alert — Urgent Field Advisory',
    contentType: 'Safety Alert',
    languageMode: 'bilingual',
    facebookPublishingMode: 'teaser',
    ctaType: 'Read Full Report',
    headlineEn: 'Field Safety Advisory: {{title}}',
    headlineAr: 'تنبيه سلامة ميداني: {{title}}',
    summaryEn: '{{summary}}',
    summaryAr: '{{summary}}',
    curiosityTriggerEn: 'Critical pre-shift inspection checklist for {{industry}} teams.',
    curiosityTriggerAr: 'قائمة فحص وقائية عاجلة لفرق {{industry}} قبل بدء العمل.',
    ctaEn: 'Read Full Report',
    ctaAr: 'اقرأ التقرير الكامل',
    bannerTextEn: 'Preventive Safety Alert · Immediate Controls',
    bannerTextAr: 'تنبيه وقائي عاجل · إجراءات الحماية',
    hashtagsEn: ['#SafetyAlert', '#PreventiveControls', '#SafeEraHSE'],
    hashtagsAr: ['#تنبيه_سلامة', '#إجراءات_الوقاية', '#SafeEra'],
    platformUrlPath: '/news/{{contentId}}',
    updatedAt: '2026-12-14T23:00:00.000Z',
  },
  {
    templateId: 'tpl_standards_update',
    name: 'Standards Update — ISO 45001 / OSHA / NFPA Regulatory Brief',
    contentType: 'Standards Update',
    languageMode: 'bilingual',
    facebookPublishingMode: 'teaser',
    ctaType: 'Read Standards Analysis',
    headlineEn: 'Standards & Compliance Update: {{title}}',
    headlineAr: 'تحديث المعايير واللوائح: {{title}}',
    summaryEn: '{{summary}}',
    summaryAr: '{{summary}}',
    curiosityTriggerEn:
      'New regulatory update may impact site safety programs and audit readiness.',
    curiosityTriggerAr: 'تحديث تنظيمي جديد يؤثر على برامج السلامة وجاهزية التدقيق.',
    ctaEn: 'Read Standards Analysis',
    ctaAr: 'اقرأ تحليل المعيار الكامل',
    bannerTextEn: 'Regulatory & Standards Intelligence',
    bannerTextAr: 'تحديثات المعايير الدولية والامتثال',
    hashtagsEn: ['#ISO45001', '#OSHA', '#NFPA', '#SafetyCompliance'],
    hashtagsAr: ['#ISO45001', '#معايير_السلامة', '#الامتثال_المهني'],
    platformUrlPath: '/news/{{contentId}}',
    updatedAt: '2026-12-14T23:00:00.000Z',
  },
  {
    templateId: 'tpl_news_article',
    name: 'News Article — Global HSE Intelligence Digest',
    contentType: 'News Article',
    languageMode: 'bilingual',
    facebookPublishingMode: 'teaser',
    ctaType: 'Read Full Report',
    headlineEn: '{{title}}',
    headlineAr: '{{title}}',
    summaryEn: '{{summary}}',
    summaryAr: '{{summary}}',
    curiosityTriggerEn: 'Explore full technical breakdown and linked Safe Era training.',
    curiosityTriggerAr: 'استعرض التفاصيل الكاملة والمسارات التدريبية المرتبطة على المنصة.',
    ctaEn: 'Read Full Report',
    ctaAr: 'اقرأ التقرير على المنصة',
    bannerTextEn: 'Safe Era Global Safety Intelligence',
    bannerTextAr: 'مركز Safe Era لاستخبارات السلامة',
    hashtagsEn: ['#SafeEra', '#HSE', '#SafetyIntelligence'],
    hashtagsAr: ['#SafeEra', '#السلامة_المهنية', '#أخبار_السلامة'],
    platformUrlPath: '/news/{{contentId}}',
    updatedAt: '2026-12-14T23:00:00.000Z',
  },
  {
    templateId: 'tpl_job_opportunity',
    name: 'Job Opportunity — Egypt & Gulf HSE Career Center',
    contentType: 'Job Opportunity',
    languageMode: 'bilingual',
    facebookPublishingMode: 'teaser',
    ctaType: 'Explore Job Opportunity',
    headlineEn: 'Verified HSE Opportunity: {{title}}',
    headlineAr: 'فرصة وظيفية موثقة في السلامة المهنية: {{title}}',
    summaryEn:
      '{{summary}} Check your Career Match Score on Safe Era Egypt & Gulf Career Center.',
    summaryAr:
      '{{summary}} تحقق من نسبة توافقك المهني عبر مركز وظائف Safe Era لمصر والخليج.',
    curiosityTriggerEn: 'Verify competency match & apply directly via Safe Era Career Center.',
    curiosityTriggerAr: 'اكتشف نسبة التوافق الوظيفي وقدّم مباشرة عبر مركز التوظيف.',
    ctaEn: 'Explore Job Opportunity',
    ctaAr: 'استكشف الفرصة الوظيفية',
    bannerTextEn: 'Egypt & Gulf Verified HSE Career Center',
    bannerTextAr: 'مركز وظائف السلامة المهنية — مصر والخليج',
    hashtagsEn: ['#HSEJobs', '#EgyptCareers', '#GulfHSE', '#SafeEraCareers'],
    hashtagsAr: ['#وظائف_السلامة', '#وظائف_HSE', '#مصر_والخليج'],
    platformUrlPath: '/jobs',
    updatedAt: '2026-12-14T23:00:00.000Z',
  },
];

export function detectContentLanguage(text: string): ContentLanguage {
  const hasArabic = /[\u0600-\u06FF]/.test(text);
  const hasLatin = /[A-Za-z]{4,}/.test(text);
  if (hasArabic && hasLatin) return 'bilingual';
  if (hasArabic) return 'ar';
  return 'en';
}

export function resolveTemplateForType(
  contentType: ContentType | string,
  templates: ContentTemplateRecord[] = DEFAULT_CONTENT_TEMPLATES,
): ContentTemplateRecord {
  const normalized = contentType.toLowerCase();
  if (normalized.includes('course')) {
    return templates.find((t) => t.templateId === 'tpl_course_announcement') || templates[0];
  }
  if (normalized.includes('podcast')) {
    return templates.find((t) => t.templateId === 'tpl_podcast_announcement') || templates[1];
  }
  if (normalized.includes('job')) {
    return templates.find((t) => t.templateId === 'tpl_job_opportunity') || templates[6];
  }
  if (normalized.includes('standard') || normalized.includes('regulat')) {
    return templates.find((t) => t.templateId === 'tpl_standards_update') || templates[4];
  }
  if (normalized.includes('alert')) {
    return templates.find((t) => t.templateId === 'tpl_safety_alert') || templates[3];
  }
  if (
    normalized.includes('incident') ||
    normalized.includes('accident') ||
    normalized.includes('fire') ||
    normalized.includes('road') ||
    normalized.includes('env') ||
    normalized.includes('near miss') ||
    normalized.includes('investigation') ||
    normalized.includes('lesson')
  ) {
    return templates.find((t) => t.templateId === 'tpl_safety_incident') || templates[2];
  }
  return templates.find((t) => t.templateId === 'tpl_news_article') || templates[5];
}

export function buildCanonicalAndTrackingUrls(
  item: Pick<PublishedContentItem, 'contentId' | 'contentType' | 'externalUrl'>,
  origin = PUBLIC_BASE_URL,
): {
  canonicalUrl: string;
  trackingUrl: string;
  utm: { source: 'facebook'; medium: 'social'; campaign: string; content: string };
} {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const relativePath =
    item.externalUrl && item.externalUrl.startsWith('/')
      ? item.externalUrl
      : `/news/${item.contentId || 'latest'}`;

  const canonicalUrl = `${cleanOrigin}${relativePath}`;
  const campaignSlug = item.contentType
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '') || 'safety_intelligence';
  const contentRef = item.contentId || 'preview';

  const separator = canonicalUrl.includes('?') ? '&' : '?';
  const trackingUrl = `${canonicalUrl}${separator}utm_source=facebook&utm_medium=social&utm_campaign=${encodeURIComponent(
    campaignSlug,
  )}&utm_content=${encodeURIComponent(contentRef)}`;

  return {
    canonicalUrl,
    trackingUrl,
    utm: {
      source: 'facebook',
      medium: 'social',
      campaign: campaignSlug,
      content: contentRef,
    },
  };
}

function interpolateTemplate(
  raw: string,
  vars: { title: string; summary: string; industry: string; contentId: string },
): string {
  return raw
    .replace(/\{\{title\}\}/g, vars.title)
    .replace(/\{\{summary\}\}/g, vars.summary)
    .replace(/\{\{industry\}\}/g, vars.industry)
    .replace(/\{\{contentId\}\}/g, vars.contentId);
}

export function resolveAutomaticCta(contentType: ContentType | string): FacebookCtaType {
  const tpl = resolveTemplateForType(contentType);
  return tpl.ctaType;
}

export function buildFacebookTeaserPayload(
  item: Pick<
    PublishedContentItem,
    'contentId' | 'title' | 'titleAr' | 'contentType' | 'summary' | 'summaryAr' | 'industry' | 'language' | 'externalUrl'
  >,
  options?: {
    origin?: string;
    languageOverride?: ContentLanguage;
    templates?: ContentTemplateRecord[];
  },
): FacebookTeaserPayload {
  const tpl = resolveTemplateForType(item.contentType, options?.templates);
  const detectedLang = options?.languageOverride || item.language || detectContentLanguage(`${item.title} ${item.summary}`);
  const vars = {
    title: item.title || 'Safe Era Intelligence Briefing',
    summary: (item.summary || '').slice(0, 220),
    industry: item.industry || 'HSE Operations',
    contentId: item.contentId || 'preview',
  };

  const headlineEn = interpolateTemplate(tpl.headlineEn, vars);
  const headlineAr = interpolateTemplate(tpl.headlineAr, {
    ...vars,
    title: item.titleAr || vars.title,
  });

  const summaryEn = interpolateTemplate(tpl.summaryEn, vars).slice(0, 260);
  const summaryAr = interpolateTemplate(tpl.summaryAr, {
    ...vars,
    summary: item.summaryAr || vars.summary,
  }).slice(0, 260);

  const curiosityTrigger =
    detectedLang === 'ar'
      ? interpolateTemplate(tpl.curiosityTriggerAr, vars)
      : interpolateTemplate(tpl.curiosityTriggerEn, vars);

  const { canonicalUrl, trackingUrl, utm } = buildCanonicalAndTrackingUrls(item, options?.origin);

  const hashtags =
    detectedLang === 'ar'
      ? tpl.hashtagsAr
      : detectedLang === 'bilingual'
        ? Array.from(new Set([...tpl.hashtagsEn.slice(0, 3), ...tpl.hashtagsAr.slice(0, 2)]))
        : tpl.hashtagsEn;

  return {
    mode: 'teaser',
    language: detectedLang,
    headline: detectedLang === 'ar' ? headlineAr : headlineEn,
    headlineAr,
    summary: detectedLang === 'ar' ? summaryAr : summaryEn,
    summaryAr,
    keyTakeaway:
      detectedLang === 'ar'
        ? 'تم إعداد ملخص تنفيذي غير مصور يركز على الأسباب الجذرية وضوابط الوقاية عبر Safe Era.'
        : 'Non-graphic executive digest focused on root causes and preventive controls on Safe Era.',
    curiosityTrigger,
    ctaLabel: tpl.ctaType,
    ctaLabelAr: tpl.ctaAr,
    hashtags,
    canonicalUrl,
    trackingUrl,
    utm,
  };
}

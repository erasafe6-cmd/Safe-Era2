import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BellRing,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  Filter,
  Flame,
  Headphones,
  Radio,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  AlertPriority,
  InsightCategory,
  InsightIndustryFilter,
  KnowledgeInsight,
  ToolPrefillContext,
  WatchInterest,
} from '../types/platform';
import type { User } from '../lib/firebase';
import type { AppLang } from '../i18n/types';
import {
  ALERT_CATEGORY_I18N,
  INDUSTRY_LABELS_I18N,
  INSIGHT_CATEGORY_LABELS_I18N,
  PRIORITY_LABELS_I18N,
  WATCH_INTEREST_I18N,
  getLocalizedInsight,
} from '../i18n/insightsTranslations';
import {
  INSIGHT_CATEGORY_META,
  OFFICIAL_ALERT_FEEDS,
  PRIORITY_META,
  estimateReadingMinutes,
  extractSourceBadges,
  getVerificationStatusLabel,
  resolveInsightCoverImage,
} from '../data/seedInsights';
import {
  InsightInvestigationModal,
  downloadInsightSummaryHtml,
} from './InsightInvestigationModal';

interface InsightsCenterSectionProps {
  insights: KnowledgeInsight[];
  user: User | null;
  lang?: AppLang;
  subscribedInterests: WatchInterest[];
  savingInterests?: boolean;
  onSaveInterests: (interests: WatchInterest[]) => void;
  onSignInPrompt: () => void;
  onLaunchTool: (ctx: ToolPrefillContext) => void;
  onPlayLinkedPodcast: (podcastId?: string) => void;
  selectedInsight: KnowledgeInsight | null;
  onSelectInsight: (insight: KnowledgeInsight | null) => void;
}

const INSIGHTS_UI: Record<
  AppLang,
  {
    liveTicker: string;
    criticalPrefix: (count: number) => string;
    importantOne: string;
    importantMany: (count: number) => string;
    allStable: string;
    activeAlertsLabel: string;
    viewCriticalBtn: string;
    kicker: string;
    heading: string;
    subtitle: string;
    downloadDigestBtn: string;
    complianceWatchBtn: string;
    featuredBadge: string;
    trustLabel: string;
    documentedWith: string;
    officialSourcesReview: string;
    readFullBtn: string;
    weeklyTitle: string;
    weeklySubtitle: string;
    readingTimeLabel: (mins: number) => string;
    trustBadgeLabel: (score: number) => string;
    officialSourcesBadge: (count: number) => string;
    topIncidentLabel: string;
    noIncidentsFallback: string;
    readInvestigationLink: string;
    topOshaLabel: string;
    topOshaFallback: string;
    viewImpactLink: string;
    topIsoLabel: string;
    topIsoFallback: string;
    compareClausesLink: string;
    topLessonLabel: string;
    topLessonFallback: string;
    viewLessonsLink: string;
    weeklyIncidentKicker: string;
    viewRcaBtn: string;
    downloadIncidentBtn: string;
    linkedPodcastBtn: string;
    keyFindingsTitle: string;
    keyFactsTitle: string;
    quickQuizTitle: string;
    questionsCountLabel: (count: number) => string;
    explanationPrefix: string;
    checkAnswersBtn: string;
    yourScoreLabel: string;
    standardsDiffTitle: string;
    standardsDiffSub: string;
    prevReqLabel: string;
    newUpdateLabel: string;
    analyzeImpactBtn: string;
    alertSubTitle: string;
    alertSubDesc: string;
    activeFeedsLabel: (active: number, total: number) => string;
    signInToSaveAlerts: string;
    allTab: string;
    complianceTab: string;
    searchPlaceholder: string;
    filterByIndustry: string;
    allIndustries: string;
    customWatchTitle: string;
    customWatchDesc: string;
    selectedInterestsLabel: (count: number) => string;
    signInToSaveInterests: string;
    allPriorities: string;
    priorityCritical: string;
    priorityImportant: string;
    priorityInfo: string;
    statusActive: string;
    statusArchived: string;
    statusSuperseded: string;
    statusAll: string;
    calendarTitle: string;
    exportWeeklyBtn: string;
    targetDeadlineLabel: string;
    noResults: string;
    trustCardBadge: (score: number) => string;
    minReadSuffix: string;
    reviewPrefix: string;
    lastReviewPrefix: string;
    sourcesSuffix: string;
    audioLabel: string;
    audioTitle: string;
  }
> = {
  ar: {
    liveTicker: 'بث السلامة المباشر',
    criticalPrefix: (c) => `تنبيه حرج صادر في القطاع (${c}):`,
    importantOne: 'تحديث امتثال هام واحد يتطلب المتابعة',
    importantMany: (c) => `${c} تحديثات امتثال هامة تتطلب المتابعة`,
    allStable: 'لا توجد تحديثات حرجة اليوم — مستوى الامتثال مستقر',
    activeAlertsLabel: 'التنبيهات النشطة:',
    viewCriticalBtn: 'عرض التنبيهات الحرجة',
    kicker: 'SAFE ERA INSIGHTS CENTER · منظومة المعرفة والامتثال الموثقة',
    heading: 'مركز المعرفة والتحليلات',
    subtitle:
      'منصة استخبارات السلامة المهنية (HSE): تحقيقات حوادث موثقة، تحديثات OSHA و ISO و NFPA، ومركز مراقبة الامتثال الرسمي بمصادر أولية معتمدة وفصل تام بين الوقائع والفرضيات.',
    downloadDigestBtn: 'تنزيل النشرة الأسبوعية الشاملة',
    complianceWatchBtn: 'مركز مراقبة التحديثات الرسمية',
    featuredBadge: 'التحليل الرئيسي المميز',
    trustLabel: 'مؤشر الثقة:',
    documentedWith: 'موثّق بعدد',
    officialSourcesReview: 'مصادر رسمية · مراجعة:',
    readFullBtn: 'قراءة التحليل الكامل',
    weeklyTitle: 'ملخص الأسبوع من Safe Era',
    weeklySubtitle: 'موجز تنفيذي تلقائي لأبرز حادث مهني، وتحديثات OSHA و ISO، وأهم درس وقائي خلال الأسبوع.',
    readingTimeLabel: (m) => `⏱️ وقت القراءة: ~${m} دقائق`,
    trustBadgeLabel: (s) => `🛡️ الثقة: ${s}/100`,
    officialSourcesBadge: (c) => `🏛️ ${c} مصادر رسمية`,
    topIncidentLabel: '🚨 أهم حادث',
    noIncidentsFallback: 'لا توجد حوادث مسجلة هذا الأسبوع',
    readInvestigationLink: 'قراءة التحقيق ←',
    topOshaLabel: '📜 أهم تحديث OSHA',
    topOshaFallback: 'متابعة مستمرة لتحديثات OSHA',
    viewImpactLink: 'عرض الأثر ←',
    topIsoLabel: '📚 أهم تحديث ISO',
    topIsoFallback: 'متابعة مواصفات ISO 45001 / 14001',
    compareClausesLink: 'مقارنة البنود ←',
    topLessonLabel: '🔍 أهم درس مستفاد',
    topLessonFallback: 'تطبيق التحقق الميداني قبل كل وردية عمل.',
    viewLessonsLink: 'عرض الدروس الوقائية ←',
    weeklyIncidentKicker: 'حادث الأسبوع والتحقيق الوقائي المتكامل',
    viewRcaBtn: 'عرض مخطط الأسباب الجذرية',
    downloadIncidentBtn: 'تحميل ملخص الحادث',
    linkedPodcastBtn: 'البودكاست المرتبط',
    keyFindingsTitle: 'أبرز خلاصات التحقيق',
    keyFactsTitle: 'الوقائع الأساسية:',
    quickQuizTitle: 'اختبار المعرفة السريع لحادث الأسبوع',
    questionsCountLabel: (c) => `${c} أسئلة تطبيقية`,
    explanationPrefix: 'التوضيح:',
    checkAnswersBtn: 'تحقق من إجاباتك فوراً',
    yourScoreLabel: 'نتيجتك:',
    standardsDiffTitle: 'مركز تحديثات المواصفات العالمية (OSHA · ISO · NFPA · ILO)',
    standardsDiffSub: 'مقارنة فورية: المتطلب السابق مقابل التحديث الجديد وأثره العملي',
    prevReqLabel: 'السابق:',
    newUpdateLabel: 'التحديث الجديد:',
    analyzeImpactBtn: 'تحليل الأثر على بيئات العمل ←',
    alertSubTitle: 'الاشتراك في تنبيهات التحديثات الرسمية (Official Alert Subscriptions)',
    alertSubDesc: 'اختر المسارات الرسمية التي ترغب بمتابعتها ليصلك تنبيه فوري عند اعتماد أي تحديث جديد.',
    activeFeedsLabel: (a, total) => `المسارات المفعلة: ${a} من ${total}`,
    signInToSaveAlerts: 'سجّل الدخول لحفظ اشتراكات التنبيه',
    allTab: 'الكل',
    complianceTab: 'مراقبة التحديثات وتقويم الامتثال',
    searchPlaceholder: 'ابحث في مكتبة المعرفة (حفر، كهرباء، ISO 45001، حريق، OSHA)...',
    filterByIndustry: 'تصفية حسب القطاع الصناعي:',
    allIndustries: 'جميع القطاعات',
    customWatchTitle: 'تخصيص تنبيهات السلامة والامتثال (٩ مجالات)',
    customWatchDesc: 'اختر مجالات تخصصك ليصلك إشعار فوري داخل جرس المنصة عند نشر أي تحديث تشريعي أو حادث مرتبط بها.',
    selectedInterestsLabel: (c) => `الاهتمامات المختارة: ${c}`,
    signInToSaveInterests: 'سجّل الدخول لحفظ تنبيهاتك المخصصة تلقائياً',
    allPriorities: 'كل الأولويات',
    priorityCritical: '🔴 حرج وعاجل',
    priorityImportant: '🟠 هام',
    priorityInfo: '🟢 معلوماتي',
    statusActive: 'نشط (Active)',
    statusArchived: 'مؤرشف',
    statusSuperseded: 'مستبدل بتحديث أحدث',
    statusAll: 'جميع الحالات',
    calendarTitle: 'تقويم الامتثال والمواعيد النهائية الرسمية (Compliance Calendar)',
    exportWeeklyBtn: 'تصدير التقرير الأسبوعي',
    targetDeadlineLabel: 'الموعد المستهدف',
    noResults: 'لا توجد مقالات أو تحليلات مطابقة لخيارات البحث الحالية.',
    trustCardBadge: (s) => `ثقة ${s}/100`,
    minReadSuffix: 'د قراءة',
    reviewPrefix: 'مراجعة:',
    lastReviewPrefix: 'آخر مراجعة:',
    sourcesSuffix: 'مصادر',
    audioLabel: 'صوتي',
    audioTitle: 'الاستماع للملخص الصوتي',
  },
  en: {
    liveTicker: 'LIVE SAFETY FEED',
    criticalPrefix: (c) => `Critical Sector Alert (${c}):`,
    importantOne: '1 important compliance update requires follow-up',
    importantMany: (c) => `${c} important compliance updates require follow-up`,
    allStable: 'No critical updates today — compliance status stable',
    activeAlertsLabel: 'Active Alerts:',
    viewCriticalBtn: 'View Critical Alerts',
    kicker: 'SAFE ERA INSIGHTS CENTER · VERIFIED KNOWLEDGE & COMPLIANCE',
    heading: 'Knowledge Center & Incident Investigations',
    subtitle:
      'Occupational Safety & Health (HSE) intelligence hub: verified root-cause incident investigations, OSHA, ISO & NFPA standard updates, and an official compliance watch separating facts from hypotheses.',
    downloadDigestBtn: 'Download Weekly Compliance Digest',
    complianceWatchBtn: 'Official Updates & Watch Center',
    featuredBadge: 'Featured Analysis',
    trustLabel: 'Trust Score:',
    documentedWith: 'Verified with',
    officialSourcesReview: 'official sources · Reviewed by:',
    readFullBtn: 'Read Full Analysis',
    weeklyTitle: 'Safe Era Weekly Summary',
    weeklySubtitle: 'Executive digest of the top workplace incident, OSHA & ISO updates, and key preventive lesson of the week.',
    readingTimeLabel: (m) => `⏱️ Read time: ~${m} min`,
    trustBadgeLabel: (s) => `🛡️ Trust: ${s}/100`,
    officialSourcesBadge: (c) => `🏛️ ${c} official sources`,
    topIncidentLabel: '🚨 Top Incident',
    noIncidentsFallback: 'No major incidents logged this week',
    readInvestigationLink: 'Read Investigation →',
    topOshaLabel: '📜 Top OSHA Update',
    topOshaFallback: 'Continuous tracking of OSHA updates',
    viewImpactLink: 'View Impact →',
    topIsoLabel: '📚 Top ISO Update',
    topIsoFallback: 'Tracking ISO 45001 / 14001 standards',
    compareClausesLink: 'Compare Clauses →',
    topLessonLabel: '🔍 Key Lesson Learned',
    topLessonFallback: 'Conduct pre-shift field safety verification before work starts.',
    viewLessonsLink: 'View Preventive Lessons →',
    weeklyIncidentKicker: 'Incident of the Week & Preventive Investigation',
    viewRcaBtn: 'View Root Cause Diagram',
    downloadIncidentBtn: 'Download Incident Brief',
    linkedPodcastBtn: 'Related Podcast',
    keyFindingsTitle: 'Key Investigation Findings',
    keyFactsTitle: 'Verified Facts:',
    quickQuizTitle: 'Weekly Incident Knowledge Check',
    questionsCountLabel: (c) => `${c} applied questions`,
    explanationPrefix: 'Explanation:',
    checkAnswersBtn: 'Check Your Answers Now',
    yourScoreLabel: 'Your Score:',
    standardsDiffTitle: 'Global Standards Update Center (OSHA · ISO · NFPA · ILO)',
    standardsDiffSub: 'Instant comparison: Previous requirement vs. new update and operational impact',
    prevReqLabel: 'Previous:',
    newUpdateLabel: 'New Update:',
    analyzeImpactBtn: 'Analyze Workplace Impact →',
    alertSubTitle: 'Official Regulatory Alert Subscriptions',
    alertSubDesc: 'Select the official regulatory tracks you follow to receive instant notifications on new adoptions.',
    activeFeedsLabel: (a, total) => `Active Feeds: ${a} of ${total}`,
    signInToSaveAlerts: 'Sign in to save alert subscriptions',
    allTab: 'All',
    complianceTab: 'Compliance Watch & Deadlines',
    searchPlaceholder: 'Search knowledge hub (excavation, electrical, ISO 45001, fire, OSHA)...',
    filterByIndustry: 'Filter by Industry Sector:',
    allIndustries: 'All Sectors',
    customWatchTitle: 'Customize Safety & Compliance Alerts',
    customWatchDesc: 'Select your specialty areas to receive instant notifications in your bell whenever relevant updates or incidents publish.',
    selectedInterestsLabel: (c) => `Selected Interests: ${c}`,
    signInToSaveInterests: 'Sign in to save your custom alerts automatically',
    allPriorities: 'All Priorities',
    priorityCritical: '🔴 Critical & Urgent',
    priorityImportant: '🟠 Important',
    priorityInfo: '🟢 Informational',
    statusActive: 'Active',
    statusArchived: 'Archived',
    statusSuperseded: 'Superseded',
    statusAll: 'All Statuses',
    calendarTitle: 'Official Compliance Calendar & Deadlines',
    exportWeeklyBtn: 'Export Weekly Report',
    targetDeadlineLabel: 'Target Deadline',
    noResults: 'No investigations or analyses match your current filters.',
    trustCardBadge: (s) => `Trust ${s}/100`,
    minReadSuffix: 'min read',
    reviewPrefix: 'Reviewed:',
    lastReviewPrefix: 'Updated:',
    sourcesSuffix: 'sources',
    audioLabel: 'Audio',
    audioTitle: 'Listen to Audio Summary',
  },
  fr: {
    liveTicker: 'FLUX SÉCURITÉ DIRECT',
    criticalPrefix: (c) => `Alerte Critique Secteur (${c}) :`,
    importantOne: '1 mise à jour conformité importante nécessite un suivi',
    importantMany: (c) => `${c} mises à jour importantes nécessitent un suivi`,
    allStable: 'Aucune alerte critique aujourd’hui — conformité stable',
    activeAlertsLabel: 'Alertes Actives :',
    viewCriticalBtn: 'Voir Alertes Critiques',
    kicker: 'SAFE ERA INSIGHTS CENTER · SAVOIR & CONFORMITÉ VÉRIFIÉS',
    heading: 'Centre de Savoir & Enquêtes Incidents',
    subtitle:
      'Veille Santé & Sécurité au Travail (HSE) : enquêtes incidents vérifiées, mises à jour OSHA, ISO & NFPA et veille réglementaire distinguant clairement faits et hypothèses.',
    downloadDigestBtn: 'Télécharger le Bulletin Hebdomadaire',
    complianceWatchBtn: 'Centre de Veille Réglementaire',
    featuredBadge: 'Analyse Principale à la Une',
    trustLabel: 'Indice Confiance :',
    documentedWith: 'Vérifié via',
    officialSourcesReview: 'sources officielles · Révision :',
    readFullBtn: 'Lire l’Analyse Complète',
    weeklyTitle: 'Synthèse Hebdomadaire Safe Era',
    weeklySubtitle: 'Résumé exécutif automatique du principal accident, des évolutions OSHA/ISO et de la leçon préventive clé.',
    readingTimeLabel: (m) => `⏱️ Lecture : ~${m} min`,
    trustBadgeLabel: (s) => `🛡️ Confiance : ${s}/100`,
    officialSourcesBadge: (c) => `🏛️ ${c} sources officielles`,
    topIncidentLabel: '🚨 Incident Principal',
    noIncidentsFallback: 'Aucun incident majeur enregistré cette semaine',
    readInvestigationLink: 'Lire l’Enquête →',
    topOshaLabel: '📜 Mise à jour OSHA Clé',
    topOshaFallback: 'Suivi continu des normes OSHA',
    viewImpactLink: 'Voir l’Impact →',
    topIsoLabel: '📚 Mise à jour ISO Clé',
    topIsoFallback: 'Suivi des normes ISO 45001 / 14001',
    compareClausesLink: 'Comparer les Clauses →',
    topLessonLabel: '🔍 Leçon Clé Retenue',
    topLessonFallback: 'Effectuer la vérification sécurité terrain avant chaque poste.',
    viewLessonsLink: 'Voir les Leçons Préventives →',
    weeklyIncidentKicker: 'Incident de la Semaine & Enquête Préventive',
    viewRcaBtn: 'Voir Arbre des Causes Racines',
    downloadIncidentBtn: 'Télécharger la Fiche Incident',
    linkedPodcastBtn: 'Podcast Associé',
    keyFindingsTitle: 'Principales Conclusions',
    keyFactsTitle: 'Faits Vérifiés :',
    quickQuizTitle: 'Quiz Rapide sur l’Incident de la Semaine',
    questionsCountLabel: (c) => `${c} questions pratiques`,
    explanationPrefix: 'Explication :',
    checkAnswersBtn: 'Vérifier Mes Réponses',
    yourScoreLabel: 'Votre Score :',
    standardsDiffTitle: 'Centre des Évolutions Normatives (OSHA · ISO · NFPA · OIT)',
    standardsDiffSub: 'Comparaison immédiate : exigence précédente vs. nouvelle règle et impact terrain',
    prevReqLabel: 'Précédent :',
    newUpdateLabel: 'Nouvelle Règle :',
    analyzeImpactBtn: 'Analyser l’Impact Chantier →',
    alertSubTitle: 'Abonnement aux Alertes Réglementaires Officielles',
    alertSubDesc: 'Sélectionnez les flux officiels à suivre pour être notifié dès l’adoption d’une nouveauté.',
    activeFeedsLabel: (a, total) => `Flux Actifs : ${a} sur ${total}`,
    signInToSaveAlerts: 'Connectez-vous pour enregistrer vos alertes',
    allTab: 'Tout',
    complianceTab: 'Veille & Calendrier Conformité',
    searchPlaceholder: 'Rechercher dans le centre de savoir (fouilles, électricité, ISO 45001, incendie, OSHA)...',
    filterByIndustry: 'Filtrer par Secteur :',
    allIndustries: 'Tous les Secteurs',
    customWatchTitle: 'Personnaliser les Alertes Sécurité & Conformité',
    customWatchDesc: 'Choisissez vos domaines d’expertise pour recevoir des alertes ciblées dans votre cloche.',
    selectedInterestsLabel: (c) => `Intérêts Sélectionnés : ${c}`,
    signInToSaveInterests: 'Connectez-vous pour sauvegarder vos préférences',
    allPriorities: 'Toutes Priorités',
    priorityCritical: '🔴 Critique & Urgent',
    priorityImportant: '🟠 Important',
    priorityInfo: '🟢 Informatif',
    statusActive: 'Actif',
    statusArchived: 'Archivé',
    statusSuperseded: 'Remplacé',
    statusAll: 'Tous les Statuts',
    calendarTitle: 'Calendrier Officiel de Conformité & Échéances',
    exportWeeklyBtn: 'Exporter Rapport Hebdo',
    targetDeadlineLabel: 'Échéance Cible',
    noResults: 'Aucun article ou enquête ne correspond à votre recherche actuelle.',
    trustCardBadge: (s) => `Confiance ${s}/100`,
    minReadSuffix: 'min lecture',
    reviewPrefix: 'Révisé :',
    lastReviewPrefix: 'MàJ :',
    sourcesSuffix: 'sources',
    audioLabel: 'Audio',
    audioTitle: 'Écouter le Résumé Audio',
  },
};

function downloadWeeklyComplianceDigest(insights: KnowledgeInsight[]) {
  const esc = (s: string) =>
    String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  const today = new Date().toISOString().slice(0, 10);
  const activeWatch = insights.filter((i) => i.watchStatus === 'active');

  const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>التقرير الأسبوعي للتحديثات الرسمية وحوادث السلامة — Safe Era (${today})</title>
  <style>
    body { font-family: 'IBM Plex Sans Arabic', Tahoma, Arial, sans-serif; color: #111827; padding: 36px; line-height: 1.75; }
    .hdr { border-bottom: 3px solid #C59B38; padding-bottom: 14px; margin-bottom: 24px; }
    h1 { font-size: 22px; color: #064E3B; margin: 6px 0; }
    .card { border: 1px solid #E2E8F0; border-radius: 10px; padding: 16px; margin-bottom: 14px; page-break-inside: avoid; }
    .pill { display: inline-block; padding: 2px 10px; border-radius: 6px; font-size: 11px; font-weight: bold; background: #EEF1F4; margin-left: 6px; }
  </style>
</head>
<body>
  <div class="hdr">
    <div style="font-size:12px;color:#475569;font-weight:bold;">SAFE ERA INSIGHTS & COMPLIANCE WATCH</div>
    <h1>النشرة الأسبوعية الموثقة للتحديثات الرسمية وتحليل الحوادث</h1>
    <div style="font-size:12px;color:#475569;">تاريخ الإصدار: ${today} · إجمالي التحديثات النشطة: ${activeWatch.length}</div>
  </div>
  ${activeWatch
    .map(
      (item) => `
    <div class="card">
      <div>
        <span class="pill">${esc(PRIORITY_META[item.alertPriority].dot)} ${esc(PRIORITY_META[item.alertPriority].label)}</span>
        <span class="pill">ثقة: ${item.trustScore}/100</span>
        <span class="pill">الموعد: ${esc(item.impactAnalysis.deadline || 'فوري')}</span>
      </div>
      <h2 style="font-size:16px;margin:8px 0 4px;">${esc(item.headline)}</h2>
      <p style="font-size:13px;color:#334155;margin:4px 0 8px;">${esc(item.shortBulletin || item.summary)}</p>
      <div style="font-size:12px;color:#064E3B;"><strong>المتطلب التنفيذي:</strong> ${esc(item.executiveSummary.requiredAction)}</div>
      <div style="font-size:11px;color:#64748B;margin-top:6px;">المصادر الرسمية: ${item.sources.map((s) => esc(s.name)).join(' · ')}</div>
    </div>`,
    )
    .join('')}
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `safe-era-weekly-compliance-digest-${today}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function InsightsCenterSection({
  insights,
  user,
  lang = 'ar',
  subscribedInterests,
  savingInterests = false,
  onSaveInterests,
  onSignInPrompt,
  onLaunchTool,
  onPlayLinkedPodcast,
  selectedInsight,
  onSelectInsight,
}: InsightsCenterSectionProps) {
  const t = INSIGHTS_UI[lang] || INSIGHTS_UI.ar;
  const isRtl = lang === 'ar';
  const catI18n = INSIGHT_CATEGORY_LABELS_I18N[lang] || INSIGHT_CATEGORY_LABELS_I18N.ar;
  const industryI18n = INDUSTRY_LABELS_I18N[lang] || INDUSTRY_LABELS_I18N.ar;
  const priorityI18n = PRIORITY_LABELS_I18N[lang] || PRIORITY_LABELS_I18N.ar;
  const alertCatI18n = ALERT_CATEGORY_I18N[lang] || ALERT_CATEGORY_I18N.ar;
  const watchI18n = WATCH_INTEREST_I18N[lang] || WATCH_INTEREST_I18N.ar;

  const [activeTab, setActiveTab] = useState<InsightCategory | 'all' | 'compliance_watch'>('all');
  const [selectedIndustry, setSelectedIndustry] = useState<InsightIndustryFilter | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<AlertPriority | 'all'>('all');
  const [watchFilter, setWatchFilter] = useState<'active' | 'archived' | 'superseded' | 'all'>('active');

  // Weekly Incident interactive quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizChecked, setQuizChecked] = useState(false);
  const [openAudioSectionOnModal, setOpenAudioSectionOnModal] = useState(false);

  // Live Safety Intelligence RSS + SQLite feed state
  const [liveTickerItems, setLiveTickerItems] = useState<
    Array<{
      id: number;
      incidentId: number;
      priority: 'critical' | 'important' | 'informational';
      badge: string;
      headlineAr: string;
      country: string;
      breakingScore: number;
      text?: string;
      sourceName: string;
      sourceUrl: string;
    }>
  >([]);
  const [liveIncidents, setLiveIncidents] = useState<
    Array<{
      id: number;
      sourceName: string;
      sourceUrl: string;
      titleEn: string;
      titleAr: string;
      summaryAr: string;
      country: string;
      city: string;
      category: string;
      industry: string;
      severity: string;
      severityScore: number;
      confidence: number;
      breakingScore: number;
      deaths: number;
      injuries: number;
      priority: 'critical' | 'important' | 'informational';
      trustScore: number;
      relevanceScore: number;
      facts: string[];
      rootCauses: string[];
      correctiveActions: string[];
      relatedStandards: string[];
      publishedAt: string;
    }>
  >([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/ticker?limit=20').then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('/api/incidents?limit=20').then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([tickerRes, incidentsRes]) => {
      if (!active) return;
      if (tickerRes?.ok && Array.isArray(tickerRes.items)) {
        setLiveTickerItems(tickerRes.items);
      }
      if (incidentsRes?.ok && Array.isArray(incidentsRes.items)) {
        setLiveIncidents(incidentsRes.items);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  function openLiveIncidentAsInsight(incId: number) {
    const found = liveIncidents.find((x) => x.id === incId);
    if (!found) return;
    const locationLabel = [found.city, found.country].filter(Boolean).join('، ') || 'Global';
    const casualtiesParts: string[] = [];
    if (found.deaths > 0) casualtiesParts.push(`الوفيات المسجلة: ${found.deaths}`);
    if (found.injuries > 0) casualtiesParts.push(`الإصابات المسجلة: ${found.injuries}`);
    const enrichedFacts = [
      `الموقع: ${locationLabel} · درجة العاجلية (Breaking Score): ${found.breakingScore}/100 · الثقة: ${found.confidence}%`,
      ...(casualtiesParts.length > 0 ? [casualtiesParts.join(' · ')] : []),
      ...found.facts,
    ];
    const mapped: KnowledgeInsight = {
      id: `live-inc-${found.id}`,
      slug: `live-incident-${found.id}`,
      metaTitle: found.titleAr,
      metaDescription: found.summaryAr,
      headline: found.titleAr,
      summary: found.summaryAr,
      category:
        found.category === 'standard_update'
          ? 'standards'
          : found.category === 'regulatory_alert'
            ? 'regulations'
            : 'incidents',
      industries: ['construction'],
      interests: ['osha_standards', 'accident_investigations'],
      publishDate: found.publishedAt.slice(0, 10),
      lastUpdatedAt: found.publishedAt.slice(0, 10),
      status: 'published',
      isFeatured: false,
      isWeeklyIncident: false,
      trustScore: found.trustScore,
      confidenceLevel: found.confidence >= 85 ? 'high' : 'medium',
      sources: [
        {
          name: found.sourceName,
          publishDate: found.publishedAt.slice(0, 10),
          url: found.sourceUrl,
          authorityType: 'جهة رسمية معتمدة',
        },
      ],
      reviewerName: 'Safe Era Safety Intelligence Engine',
      facts: enrichedFacts,
      analysis: found.summaryAr,
      hypotheses: found.rootCauses,
      whatHappened: `${found.summaryAr}${casualtiesParts.length > 0 ? ` (${casualtiesParts.join(' · ')})` : ''}`,
      timeline: [],
      directCauses: found.rootCauses,
      contributingFactors: [],
      rootCauseNodes: found.rootCauses.map((rc, idx) => ({
        id: `rc-${idx}`,
        level: idx === 0 ? 'direct' : 'root',
        label: rc,
      })),
      correctiveActions: found.correctiveActions,
      preventiveActions: found.correctiveActions,
      lessonsLearned: found.correctiveActions,
      executiveSummary: {
        keyChange: `${found.titleAr} (${locationLabel})`,
        businessImpact: `${found.industry} · ${locationLabel}`,
        requiredAction: found.correctiveActions[0] || found.summaryAr,
      },
      shortBulletin: found.summaryAr,
      podcastScript: `${found.titleAr}. ${found.summaryAr}`,
      telegramPost: `${found.titleAr}\n\n${found.summaryAr}`,
      socialSummary: found.summaryAr,
      alertCategory:
        found.priority === 'critical'
          ? 'major_incident'
          : found.category === 'standard_update'
            ? 'osha_update'
            : 'global_bulletin',
      alertPriority: found.priority,
      watchStatus: 'active',
      impactAnalysis: {
        whatChanged: found.summaryAr,
        whoAffected: `${found.industry} — ${locationLabel}`,
        requiredActions: found.correctiveActions,
        deadline: 'تطبيق فوري',
        nonComplianceRisks: 'مخاطر سلامة تشغيلية وعدم امتثال للمعايير الدولية',
        relatedStandards: found.relatedStandards,
      },
      revisionHistory: [],
    };
    openInsightModal(mapped);
  }

  function openInsightModal(insight: KnowledgeInsight, autoAudio = false) {
    setOpenAudioSectionOnModal(autoAudio);
    onSelectInsight(insight);
  }

  const publishedInsights = useMemo(
    () =>
      insights
        .filter((i) => i.status === 'published' && !i.rejectedLowTrust)
        .map((i) => getLocalizedInsight(i, lang)),
    [insights, lang],
  );

  const featuredInsight = useMemo(
    () => publishedInsights.find((i) => i.isFeatured) || publishedInsights[0] || null,
    [publishedInsights],
  );

  const weeklyIncident = useMemo(
    () =>
      publishedInsights.find((i) => i.isWeeklyIncident) ||
      publishedInsights.find((i) => i.category === 'incidents') ||
      null,
    [publishedInsights],
  );

  const standardUpdatesList = useMemo(
    () => publishedInsights.filter((i) => Boolean(i.standardDiff)),
    [publishedInsights],
  );

  const filteredInsights = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedInsights.filter((item) => {
      if (activeTab !== 'all' && activeTab !== 'compliance_watch' && item.category !== activeTab) {
        return false;
      }
      if (activeTab === 'compliance_watch') {
        if (watchFilter !== 'all' && item.watchStatus !== watchFilter) return false;
        if (priorityFilter !== 'all' && item.alertPriority !== priorityFilter) return false;
      }
      if (selectedIndustry !== 'all' && !item.industries.includes(selectedIndustry)) {
        return false;
      }
      if (q) {
        const hay = `${item.headline} ${item.summary} ${item.whatHappened} ${item.impactAnalysis.relatedStandards.join(' ')}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [publishedInsights, activeTab, selectedIndustry, searchQuery, watchFilter, priorityFilter]);

  const calendarDeadlines = useMemo(() => {
    return publishedInsights
      .filter((i) => i.watchStatus === 'active' && i.impactAnalysis?.deadline)
      .slice()
      .sort((a, b) =>
        String(a.impactAnalysis.deadline || '').localeCompare(String(b.impactAnalysis.deadline || '')),
      );
  }, [publishedInsights]);

  const tickerItems = useMemo(() => {
    const items = publishedInsights.slice(0, 8);
    return [...items, ...items];
  }, [publishedInsights]);

  const safetyStatusSummary = useMemo(() => {
    const activeItems = publishedInsights.filter((i) => i.watchStatus === 'active');
    const critical = activeItems.filter((i) => i.alertPriority === 'critical');
    const important = activeItems.filter((i) => i.alertPriority === 'important');
    return { activeCount: activeItems.length, critical, important };
  }, [publishedInsights]);

  const weeklySummaryDigest = useMemo(() => {
    const topIncident =
      publishedInsights.find((i) => i.isWeeklyIncident) ||
      publishedInsights.find((i) => i.category === 'incidents') ||
      null;
    const topOsha =
      publishedInsights.find(
        (i) =>
          i.standardDiff?.standard === 'OSHA' ||
          i.alertCategory === 'osha_update' ||
          i.interests.includes('osha_standards'),
      ) || null;
    const topIso =
      publishedInsights.find(
        (i) =>
          i.standardDiff?.standard === 'ISO 45001' ||
          i.standardDiff?.standard === 'ISO 14001' ||
          i.alertCategory === 'iso_update' ||
          i.interests.includes('iso_standards'),
      ) || null;
    const topLessonInsight =
      publishedInsights.find((i) => i.category === 'lessons' && i.lessonsLearned.length > 0) ||
      publishedInsights.find((i) => i.lessonsLearned.length > 0) ||
      null;

    const uniqueSummaryItems = Array.from(
      new Map(
        [topIncident, topOsha, topIso, topLessonInsight]
          .filter((x): x is KnowledgeInsight => Boolean(x))
          .map((x) => [x.id, x]),
      ).values(),
    );

    const avgTrust = uniqueSummaryItems.length
      ? Math.round(
          uniqueSummaryItems.reduce((acc, it) => acc + Number(it.trustScore || 0), 0) /
            uniqueSummaryItems.length,
        )
      : 92;

    const officialSourceCount = new Set(
      uniqueSummaryItems.flatMap((it) => it.sources.map((s) => s.url || s.name)),
    ).size;

    const totalReadingMinutes = Math.max(
      3,
      Math.min(
        10,
        Math.round(
          uniqueSummaryItems.reduce((acc, it) => acc + estimateReadingMinutes(it), 0) / 2,
        ) || 4,
      ),
    );

    return {
      topIncident,
      topOsha,
      topIso,
      topLessonInsight,
      avgTrust,
      officialSourceCount,
      totalReadingMinutes,
    };
  }, [publishedInsights]);

  const officialFeedCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const feed of OFFICIAL_ALERT_FEEDS) {
      counts[feed.key] = publishedInsights.filter(feed.matcher).length;
    }
    return counts;
  }, [publishedInsights]);

  function toggleInterest(key: WatchInterest) {
    if (!user) {
      onSignInPrompt();
      return;
    }
    const exists = subscribedInterests.includes(key);
    const next = exists
      ? subscribedInterests.filter((k) => k !== key)
      : [...subscribedInterests, key];
    onSaveInterests(next);
  }

  return (
    <section id="insights" className="border-t border-slate-200 bg-white">
      {/* 2) LIVE SAFETY NEWS TICKER (Top Horizontal Scrolling Strip) */}
      <div className="bg-[#0B1120] border-b border-[#C59B38]/35 text-white overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center gap-3 h-11">
          <div className="shrink-0 px-2.5 py-1 rounded bg-[#C59B38] text-[#0B1120] text-[11px] font-bold flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>{t.liveTicker}</span>
          </div>

          <div className="flex-1 overflow-hidden safe-era-ticker" dir={isRtl ? 'rtl' : 'ltr'}>
            <div className="safe-era-ticker-track items-center gap-6">
              {liveTickerItems.length > 0
                ? [...liveTickerItems, ...liveTickerItems].map((tk, idx) => (
                    <button
                      key={`live-${tk.id}-${idx}`}
                      type="button"
                      onClick={() => openLiveIncidentAsInsight(tk.incidentId)}
                      className="inline-flex items-center gap-2 text-xs text-slate-200 hover:text-[#E5C158] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>{tk.breakingScore > 80 || tk.priority === 'critical' ? '🔴' : '🟡'}</span>
                      <span className="font-semibold text-[#E5C158]">{tk.badge}:</span>
                      <span>
                        {tk.headlineAr}
                        {tk.country && tk.country !== 'Global' ? ` - ${tk.country}` : ''}
                      </span>
                      <span className="text-[10px] text-slate-400">({tk.sourceName})</span>
                      <span className="text-slate-600 mx-2">|</span>
                    </button>
                  ))
                : tickerItems.map((it, idx) => {
                    const aLabel = alertCatI18n[it.alertCategory];
                    return (
                      <button
                        key={`${it.id}-${idx}`}
                        type="button"
                        onClick={() => openInsightModal(it)}
                        className="inline-flex items-center gap-2 text-xs text-slate-200 hover:text-[#E5C158] transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>{it.alertPriority === 'critical' ? '🔴' : '🟡'}</span>
                        <span className="font-semibold text-[#E5C158]">{aLabel}:</span>
                        <span>{it.headline}</span>
                        <span className="text-slate-600 mx-2">|</span>
                      </button>
                    );
                  })}
            </div>
          </div>
        </div>
      </div>

      {/* ENHANCEMENT #2: COMPACT SAFETY STATUS BAR */}
      <div className="bg-[#F6F7F8] border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0 max-w-full flex-1">
            {safetyStatusSummary.critical.length > 0 ? (
              <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-1 font-bold text-red-700 min-w-0 max-w-full">
                <span className="shrink-0">🔴</span>
                <span className="shrink-0">
                  {t.criticalPrefix(safetyStatusSummary.critical.length)}
                </span>
                <button
                  type="button"
                  onClick={() => openInsightModal(safetyStatusSummary.critical[0])}
                  className="underline decoration-red-400 hover:text-red-900 truncate max-w-full min-w-0 font-semibold text-start cursor-pointer"
                >
                  {safetyStatusSummary.critical[0].headline}
                </button>
              </span>
            ) : safetyStatusSummary.important.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 font-bold text-amber-800">
                <span>🟠</span>
                <span>
                  {safetyStatusSummary.important.length === 1
                    ? t.importantOne
                    : t.importantMany(safetyStatusSummary.important.length)}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-bold text-[#064E3B]">
                <span>🟢</span>
                <span>{t.allStable}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0 text-[11px] text-slate-600">
            <span>
              {t.activeAlertsLabel}{' '}
              <strong className="font-mono-num text-slate-900">
                {safetyStatusSummary.activeCount}
              </strong>
            </span>
            {safetyStatusSummary.critical.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('compliance_watch');
                  setPriorityFilter('critical');
                }}
                className="px-2.5 py-0.5 rounded bg-red-50 border border-red-200 text-red-700 font-semibold hover:bg-red-100 transition-colors"
              >
                {t.viewCriticalBtn}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        {/* Module Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-[#064E3B] tracking-wide flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>{t.kicker}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              {t.heading}
            </h2>
            <p className="text-sm text-slate-600 max-w-3xl">
              {t.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadWeeklyComplianceDigest(publishedInsights)}
              className="px-4 py-2 rounded-lg bg-[#0F172A] text-[#E5C158] border border-[#C59B38]/50 text-xs font-semibold hover:bg-slate-800 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.downloadDigestBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('compliance_watch')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1.5 ${
                activeTab === 'compliance_watch'
                  ? 'bg-[#064E3B] text-white border-[#064E3B]'
                  : 'bg-[#EEF1F4] text-slate-800 border-slate-200 hover:bg-slate-200'
              }`}
            >
              <BellRing className="w-3.5 h-3.5 text-[#C59B38]" />
              <span>{t.complianceWatchBtn}</span>
            </button>
          </div>
        </div>

        {/* 1) FEATURED NEWS BANNER */}
        {featuredInsight && (
          <div className="rounded-2xl overflow-hidden bg-[#0B1120] border border-[#C59B38]/40 text-white shadow-xl grid lg:grid-cols-12">
            <div className="lg:col-span-5 relative min-h-[240px]">
              <img
                src={resolveInsightCoverImage(featuredInsight)}
                alt={featuredInsight.headline}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-l from-[#0B1120] via-[#0B1120]/35 to-transparent" />
              <div className={`absolute top-4 ${isRtl ? 'right-4' : 'left-4'} px-3 py-1 rounded-md bg-[#C59B38] text-[#0B1120] text-xs font-bold`}>
                {t.featuredBadge}
              </div>
            </div>

            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded bg-[#064E3B] text-white font-semibold">
                    {INSIGHT_CATEGORY_META[featuredInsight.category].badgeIcon}{' '}
                    {catI18n[featuredInsight.category].label}
                  </span>
                  <span className="text-slate-300 font-mono-num">
                    {featuredInsight.publishDate}
                  </span>
                  <span className="px-2.5 py-1 rounded bg-white/10 text-[#E5C158] font-mono-num font-semibold">
                    {t.trustLabel} {featuredInsight.trustScore}/100
                  </span>
                </div>

                <h3 className="text-xl sm:text-2xl font-bold leading-snug text-white">
                  {featuredInsight.headline}
                </h3>

                <p className="text-sm text-slate-300 leading-relaxed">
                  {featuredInsight.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                <div className="text-xs text-slate-400">
                  {t.documentedWith}{' '}
                  <strong className="text-white font-mono-num">
                    {featuredInsight.sources.length}
                  </strong>{' '}
                  {t.officialSourcesReview} {featuredInsight.reviewerName}
                </div>

                <button
                  type="button"
                  onClick={() => openInsightModal(featuredInsight)}
                  className="px-5 py-2.5 rounded-xl bg-[#C59B38] hover:bg-[#E5C158] text-[#0B1120] text-xs font-bold transition-colors flex items-center gap-2"
                >
                  <span>{t.readFullBtn}</span>
                  <ChevronLeft className={`w-4 h-4 ${!isRtl ? 'rotate-180' : ''}`} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ENHANCEMENT #4: WEEKLY SAFETY SUMMARY */}
        {publishedInsights.length > 0 && (
          <div className="rounded-2xl bg-[#F6F7F8] border border-[#C59B38]/40 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-[#064E3B] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#C59B38]" />
                  <span>{t.weeklyTitle}</span>
                </div>
                <p className="text-xs text-slate-600">
                  {t.weeklySubtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-700 font-semibold font-mono-num">
                  {t.readingTimeLabel(weeklySummaryDigest.totalReadingMinutes)}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-[#064E3B] font-semibold font-mono-num">
                  {t.trustBadgeLabel(weeklySummaryDigest.avgTrust)}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-[#0F172A] text-[#E5C158] font-semibold font-mono-num">
                  {t.officialSourcesBadge(weeklySummaryDigest.officialSourceCount)}
                </span>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <button
                type="button"
                disabled={!weeklySummaryDigest.topIncident}
                onClick={() =>
                  weeklySummaryDigest.topIncident && openInsightModal(weeklySummaryDigest.topIncident)
                }
                className={`${isRtl ? 'text-right' : 'text-left'} p-3.5 rounded-xl bg-white border border-slate-200 hover:border-[#064E3B]/45 transition-colors space-y-1.5 disabled:opacity-60`}
              >
                <div className="text-[11px] font-bold text-red-700">{t.topIncidentLabel}</div>
                <div className="font-bold text-slate-900 line-clamp-2 leading-snug">
                  {weeklySummaryDigest.topIncident?.headline || t.noIncidentsFallback}
                </div>
                {weeklySummaryDigest.topIncident && (
                  <div className="text-[11px] text-slate-500 font-mono-num">
                    {weeklySummaryDigest.topIncident.trustScore}/100 · {t.readInvestigationLink}
                  </div>
                )}
              </button>

              <button
                type="button"
                disabled={!weeklySummaryDigest.topOsha}
                onClick={() =>
                  weeklySummaryDigest.topOsha && openInsightModal(weeklySummaryDigest.topOsha)
                }
                className={`${isRtl ? 'text-right' : 'text-left'} p-3.5 rounded-xl bg-white border border-slate-200 hover:border-[#064E3B]/45 transition-colors space-y-1.5 disabled:opacity-60`}
              >
                <div className="text-[11px] font-bold text-[#064E3B]">{t.topOshaLabel}</div>
                <div className="font-bold text-slate-900 line-clamp-2 leading-snug">
                  {weeklySummaryDigest.topOsha?.headline || t.topOshaFallback}
                </div>
                {weeklySummaryDigest.topOsha && (
                  <div className="text-[11px] text-slate-500 font-mono-num">
                    {weeklySummaryDigest.topOsha.trustScore}/100 · {t.viewImpactLink}
                  </div>
                )}
              </button>

              <button
                type="button"
                disabled={!weeklySummaryDigest.topIso}
                onClick={() =>
                  weeklySummaryDigest.topIso && openInsightModal(weeklySummaryDigest.topIso)
                }
                className={`${isRtl ? 'text-right' : 'text-left'} p-3.5 rounded-xl bg-white border border-slate-200 hover:border-[#064E3B]/45 transition-colors space-y-1.5 disabled:opacity-60`}
              >
                <div className="text-[11px] font-bold text-[#0F172A]">{t.topIsoLabel}</div>
                <div className="font-bold text-slate-900 line-clamp-2 leading-snug">
                  {weeklySummaryDigest.topIso?.headline || t.topIsoFallback}
                </div>
                {weeklySummaryDigest.topIso && (
                  <div className="text-[11px] text-slate-500 font-mono-num">
                    {weeklySummaryDigest.topIso.trustScore}/100 · {t.compareClausesLink}
                  </div>
                )}
              </button>

              <button
                type="button"
                disabled={!weeklySummaryDigest.topLessonInsight}
                onClick={() =>
                  weeklySummaryDigest.topLessonInsight &&
                  openInsightModal(weeklySummaryDigest.topLessonInsight)
                }
                className={`${isRtl ? 'text-right' : 'text-left'} p-3.5 rounded-xl bg-emerald-50/70 border border-[#064E3B]/25 hover:border-[#064E3B]/55 transition-colors space-y-1.5 disabled:opacity-60`}
              >
                <div className="text-[11px] font-bold text-[#064E3B]">{t.topLessonLabel}</div>
                <div className="font-semibold text-slate-900 line-clamp-2 leading-snug">
                  {weeklySummaryDigest.topLessonInsight?.lessonsLearned[0] || t.topLessonFallback}
                </div>
                {weeklySummaryDigest.topLessonInsight && (
                  <div className="text-[11px] text-[#064E3B] font-semibold">
                    {t.viewLessonsLink}
                  </div>
                )}
              </button>
            </div>
          </div>
        )}

        {/* WEEKLY INCIDENT SPOTLIGHT + KNOWLEDGE TEST */}
        {weeklyIncident && (
          <div className="rounded-2xl bg-[#F6F7F8] border border-slate-200 p-6 sm:p-7 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-bold text-red-700 flex items-center gap-1.5">
                  <Flame className="w-4 h-4" />
                  <span>{t.weeklyIncidentKicker}</span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                  {weeklyIncident.headline}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openInsightModal(weeklyIncident)}
                  className="px-3.5 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857]"
                >
                  {t.viewRcaBtn}
                </button>
                <button
                  type="button"
                  onClick={() => downloadInsightSummaryHtml(weeklyIncident)}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-[#064E3B]" />
                  <span>{t.downloadIncidentBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onPlayLinkedPodcast(weeklyIncident.relatedPodcastId)}
                  className="px-3.5 py-2 rounded-lg bg-[#0F172A] text-[#E5C158] text-xs font-semibold hover:bg-slate-800 flex items-center gap-1.5"
                >
                  <Headphones className="w-3.5 h-3.5" />
                  <span>{t.linkedPodcastBtn}</span>
                </button>
              </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-6 items-start">
              {/* Root Cause Preview */}
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="text-xs font-bold text-slate-900">{t.keyFindingsTitle}</div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {weeklyIncident.whatHappened}
                </p>
                <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
                  <div className="font-bold text-[#064E3B]">{t.keyFactsTitle}</div>
                  {weeklyIncident.facts.slice(0, 2).map((f, idx) => (
                    <div key={idx} className="text-slate-700">
                      ✓ {f}
                    </div>
                  ))}
                </div>
              </div>

              {/* Interactive Weekly Knowledge Test */}
              {weeklyIncident.weeklyQuiz && weeklyIncident.weeklyQuiz.length > 0 && (
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-bold text-[#064E3B] flex items-center gap-1.5">
                      <ClipboardCheck className="w-4 h-4" />
                      <span>{t.quickQuizTitle}</span>
                    </div>
                    <span className="text-[11px] text-slate-500 font-mono-num">
                      {t.questionsCountLabel(weeklyIncident.weeklyQuiz.length)}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {weeklyIncident.weeklyQuiz.map((q, qIdx) => {
                      const picked = quizAnswers[q.id];
                      return (
                        <div
                          key={q.id}
                          className="p-3 rounded-lg bg-[#F6F7F8] border border-slate-200 space-y-2"
                        >
                          <div className="text-xs font-bold text-slate-900">
                            {qIdx + 1}. {q.question}
                          </div>
                          <div className="grid gap-1.5">
                            {q.options.map((opt, optIdx) => {
                              const selected = picked === optIdx;
                              const isCorrect = optIdx === q.correctIndex;
                              let cls = 'bg-white border-slate-200 text-slate-700';
                              if (quizChecked) {
                                if (isCorrect) {
                                  cls = 'bg-emerald-50 border-[#064E3B] text-[#064E3B] font-semibold';
                                } else if (selected && !isCorrect) {
                                  cls = 'bg-red-50 border-red-300 text-red-700';
                                }
                              } else if (selected) {
                                cls = 'bg-[#064E3B]/10 border-[#064E3B] text-slate-900 font-semibold';
                              }
                              return (
                                <button
                                  key={optIdx}
                                  type="button"
                                  onClick={() => {
                                    setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                                    setQuizChecked(false);
                                  }}
                                  className={`${isRtl ? 'text-right' : 'text-left'} px-3 py-1.5 rounded border text-xs transition-colors ${cls}`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                          {quizChecked && (
                            <div className="text-[11px] text-[#064E3B] font-medium pt-0.5">
                              {t.explanationPrefix} {q.explanation}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setQuizChecked(true)}
                      className="px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857]"
                    >
                      {t.checkAnswersBtn}
                    </button>

                    {quizChecked && (
                      <div className="text-xs font-bold text-[#064E3B]">
                        {t.yourScoreLabel}{' '}
                        <span className="font-mono-num">
                          {
                            weeklyIncident.weeklyQuiz.filter(
                              (q) => quizAnswers[q.id] === q.correctIndex,
                            ).length
                          }
                          /{weeklyIncident.weeklyQuiz.length}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* GLOBAL STANDARDS UPDATE CENTER (Diff Strip) */}
        {standardUpdatesList.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#064E3B]" />
                <span>{t.standardsDiffTitle}</span>
              </h3>
              <span className="text-xs text-slate-500">
                {t.standardsDiffSub}
              </span>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              {standardUpdatesList.slice(0, 3).map((item) => {
                const diff = item.standardDiff!;
                return (
                  <div
                    key={item.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[#064E3B]/40 transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded bg-[#0F172A] text-[#E5C158] font-mono-num text-xs font-bold">
                          {diff.standard}
                        </span>
                        <span className="text-[11px] text-slate-500 font-mono-num">
                          {item.publishDate}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 leading-snug">
                        {item.headline}
                      </h4>
                      <div className="space-y-2 text-xs">
                        <div className="p-2.5 rounded-lg bg-[#F6F7F8] border border-slate-200">
                          <span className="font-bold text-slate-500 block">{t.prevReqLabel}</span>
                          <span className="text-slate-700">{diff.previousRequirement}</span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-emerald-50 border border-[#064E3B]/25">
                          <span className="font-bold text-[#064E3B] block">{t.newUpdateLabel}</span>
                          <span className="text-slate-900">{diff.newUpdate}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openInsightModal(item)}
                      className="w-full py-2 rounded-lg border border-[#064E3B] text-[#064E3B] text-xs font-semibold hover:bg-[#064E3B]/5 transition-colors"
                    >
                      {t.analyzeImpactBtn}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ENHANCEMENT #3: LIGHTWEIGHT OFFICIAL ALERT SUBSCRIPTIONS BAR */}
        <div className="bg-[#F6F7F8] border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-[#064E3B] flex items-center gap-1.5">
                <BellRing className="w-4 h-4 text-[#C59B38]" />
                <span>{t.alertSubTitle}</span>
              </div>
              <p className="text-[11px] text-slate-600">
                {t.alertSubDesc}
              </p>
            </div>
            <span className="text-[11px] text-slate-600 font-medium">
              {user
                ? t.activeFeedsLabel(
                    OFFICIAL_ALERT_FEEDS.filter((f) => subscribedInterests.includes(f.key)).length,
                    OFFICIAL_ALERT_FEEDS.length,
                  )
                : t.signInToSaveAlerts}
            </span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {OFFICIAL_ALERT_FEEDS.map((feed) => {
              const active = subscribedInterests.includes(feed.key);
              const liveCount = officialFeedCounts[feed.key] ?? 0;
              return (
                <button
                  key={feed.key}
                  type="button"
                  disabled={savingInterests}
                  onClick={() => toggleInterest(feed.key)}
                  className={`px-3 py-2 rounded-lg border ${
                    isRtl ? 'text-right' : 'text-left'
                  } text-xs transition-colors flex items-center justify-between gap-2 ${
                    active
                      ? 'bg-[#064E3B] border-[#064E3B] text-white font-semibold'
                      : 'bg-white border-slate-200 text-slate-800 hover:border-[#064E3B]/45'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-[#C59B38] border-[#C59B38] text-[#0B1120]'
                          : 'border-slate-300 bg-[#F6F7F8]'
                      }`}
                    >
                      {active && <CheckCircle2 className="w-3 h-3" />}
                    </span>
                    <span className="truncate">{watchI18n[feed.key] || feed.label}</span>
                  </span>

                  <span
                    className={`px-2 py-0.5 rounded font-mono-num text-[11px] shrink-0 ${
                      active
                        ? 'bg-white/15 text-[#FDE68A]'
                        : 'bg-[#EEF1F4] text-slate-700'
                    }`}
                  >
                    {liveCount}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3) CATEGORY TABS + COMPLIANCE WATCH TAB */}
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === 'all'
                  ? 'bg-[#064E3B] text-white'
                  : 'bg-[#EEF1F4] text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t.allTab} ({publishedInsights.length})
            </button>

            {(Object.keys(INSIGHT_CATEGORY_META) as InsightCategory[]).map((catKey) => {
              const meta = INSIGHT_CATEGORY_META[catKey];
              const count = publishedInsights.filter((i) => i.category === catKey).length;
              return (
                <button
                  key={catKey}
                  type="button"
                  onClick={() => setActiveTab(catKey)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                    activeTab === catKey
                      ? 'bg-[#064E3B] text-white'
                      : 'bg-[#EEF1F4] text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <span>{meta.badgeIcon}</span>
                  <span>{catI18n[catKey].label}</span>
                  <span className="font-mono-num opacity-80">({count})</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setActiveTab('compliance_watch')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors flex items-center gap-1.5 ${
                activeTab === 'compliance_watch'
                  ? 'bg-[#0F172A] text-[#E5C158] border-[#C59B38]'
                  : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
              }`}
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>{t.complianceTab}</span>
            </button>
          </div>

          {/* Search Bar & 9 Industry Filters */}
          <div className="bg-[#F6F7F8] border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[240px]">
                <Search
                  className={`w-4 h-4 text-slate-400 absolute ${
                    isRtl ? 'right-3' : 'left-3'
                  } top-1/2 -translate-y-1/2`}
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className={`w-full ${
                    isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'
                  } py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:border-[#064E3B]`}
                />
              </div>

              <div className="flex items-center gap-1.5 text-xs text-slate-600">
                <Filter className="w-3.5 h-3.5 text-[#064E3B]" />
                <span>{t.filterByIndustry}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedIndustry('all')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                  selectedIndustry === 'all'
                    ? 'bg-[#064E3B] text-white border-[#064E3B]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {t.allIndustries}
              </button>
              {(Object.keys(industryI18n) as InsightIndustryFilter[]).map((indKey) => (
                <button
                  key={indKey}
                  type="button"
                  onClick={() => setSelectedIndustry(indKey)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                    selectedIndustry === indKey
                      ? 'bg-[#064E3B] text-white border-[#064E3B]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {industryI18n[indKey]}
                </button>
              ))}
            </div>
          </div>

          {/* COMPLIANCE WATCH SPECIFIC PANEL */}
          {activeTab === 'compliance_watch' && (
            <div className="grid lg:grid-cols-12 gap-6 items-start">
              {/* Personalized Interest Alert Subscriptions */}
              <div className="lg:col-span-5 bg-[#0B1120] text-white border border-[#C59B38]/35 rounded-2xl p-5 space-y-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-[#E5C158] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    <span>{t.customWatchTitle}</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {t.customWatchDesc}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(watchI18n) as WatchInterest[]).map((interestKey) => {
                    const active = subscribedInterests.includes(interestKey);
                    return (
                      <button
                        key={interestKey}
                        type="button"
                        disabled={savingInterests}
                        onClick={() => toggleInterest(interestKey)}
                        className={`p-2.5 rounded-lg border ${
                          isRtl ? 'text-right' : 'text-left'
                        } text-xs transition-colors flex items-center justify-between gap-2 ${
                          active
                            ? 'bg-[#064E3B] border-emerald-400/60 text-white font-semibold'
                            : 'bg-slate-900/70 border-slate-700 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <span className="truncate">{watchI18n[interestKey]}</span>
                        {active && <CheckCircle2 className="w-3.5 h-3.5 text-[#E5C158] shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-[11px] text-slate-400">
                  <span>
                    {user
                      ? t.selectedInterestsLabel(subscribedInterests.length)
                      : t.signInToSaveInterests}
                  </span>
                  <div className="flex items-center gap-2">
                    <select
                      value={priorityFilter}
                      onChange={(e) => setPriorityFilter(e.target.value as AlertPriority | 'all')}
                      aria-label={t.allPriorities}
                      className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-200 text-[11px]"
                    >
                      <option value="all">{t.allPriorities}</option>
                      <option value="critical">{t.priorityCritical}</option>
                      <option value="important">{t.priorityImportant}</option>
                      <option value="informational">{t.priorityInfo}</option>
                    </select>
                    <select
                      value={watchFilter}
                      onChange={(e) =>
                        setWatchFilter(
                          e.target.value as 'active' | 'archived' | 'superseded' | 'all',
                        )
                      }
                      aria-label={t.statusAll}
                      className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-200 text-[11px]"
                    >
                      <option value="active">{t.statusActive}</option>
                      <option value="archived">{t.statusArchived}</option>
                      <option value="superseded">{t.statusSuperseded}</option>
                      <option value="all">{t.statusAll}</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Compliance Calendar */}
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#064E3B]" />
                    <span>{t.calendarTitle}</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => downloadWeeklyComplianceDigest(publishedInsights)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-[#F6F7F8] text-slate-800 text-[11px] font-semibold hover:bg-slate-100 flex items-center gap-1"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#064E3B]" />
                    <span>{t.exportWeeklyBtn}</span>
                  </button>
                </div>

                <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {calendarDeadlines.map((item) => {
                    const pMeta = PRIORITY_META[item.alertPriority];
                    return (
                      <div
                        key={item.id}
                        onClick={() => openInsightModal(item)}
                        className="p-3 rounded-xl border border-slate-200 bg-[#F6F7F8] hover:border-[#064E3B]/40 cursor-pointer flex flex-wrap items-center justify-between gap-3 transition-colors"
                      >
                        <div className="space-y-0.5 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <span className={`px-2 py-0.5 rounded border font-semibold ${pMeta.badgeClass}`}>
                              {pMeta.dot} {priorityI18n[item.alertPriority]}
                            </span>
                            <span className="text-slate-500">
                              {alertCatI18n[item.alertCategory]}
                            </span>
                          </div>
                          <div className="text-xs font-bold text-slate-900 truncate">
                            {item.headline}
                          </div>
                        </div>

                        <div className={`${isRtl ? 'text-left' : 'text-right'} shrink-0`}>
                          <div className="text-[10px] text-slate-500">{t.targetDeadlineLabel}</div>
                          <div className="font-mono-num text-xs font-bold text-[#064E3B]">
                            {item.impactAnalysis.deadline}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* INSIGHTS CARDS GRID */}
          {filteredInsights.length === 0 ? (
            <div className="bg-[#F6F7F8] border border-slate-200 rounded-xl p-10 text-center space-y-2">
              <AlertCircle className="w-6 h-6 text-slate-400 mx-auto" />
              <p className="text-sm text-slate-600">
                {t.noResults}
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredInsights.map((insight) => {
                const cat = INSIGHT_CATEGORY_META[insight.category];
                const pMeta = PRIORITY_META[insight.alertPriority];
                const cover = resolveInsightCoverImage(insight);
                const sourceBadges = extractSourceBadges(insight);
                const readingMins = estimateReadingMinutes(insight);
                const verif = getVerificationStatusLabel(insight);
                const shortReviewer = insight.reviewerName.split('—')[0].trim();
                return (
                  <article
                    key={insight.id}
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#064E3B]/45 hover:shadow-md transition-all"
                  >
                    <div>
                      <div className="relative h-44 bg-[#0B1120] overflow-hidden">
                        <img
                          src={cover}
                          alt={insight.headline}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />
                        <div className={`absolute top-3 ${isRtl ? 'right-3' : 'left-3'} px-2.5 py-1 rounded bg-[#0B1120]/90 text-[#E5C158] text-[11px] font-bold border border-[#C59B38]/40`}>
                          {cat.badgeIcon} {catI18n[insight.category].label}
                        </div>
                        <div className={`absolute bottom-2.5 ${isRtl ? 'left-3' : 'right-3'} px-2 py-0.5 rounded bg-black/70 text-white text-[10px] font-mono-num`}>
                          {t.trustCardBadge(insight.trustScore)}
                        </div>
                      </div>

                      <div className="p-5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className={`px-2 py-0.5 rounded border font-semibold ${pMeta.badgeClass}`}>
                            {pMeta.dot} {priorityI18n[insight.alertPriority]}
                          </span>
                          <span className="text-slate-500 font-mono-num">
                            {insight.publishDate} · {readingMins} {t.minReadSuffix}
                          </span>
                        </div>

                        {/* ENHANCEMENT #9: SOURCE BADGES */}
                        {sourceBadges.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1">
                            {sourceBadges.map((badge) => (
                              <span
                                key={badge}
                                className="px-1.5 py-0.5 rounded bg-[#0F172A] text-[#E5C158] font-mono-num text-[10px] font-bold"
                              >
                                {badge}
                              </span>
                            ))}
                          </div>
                        )}

                        {insight.preliminaryNotice && (
                          <div className="px-2.5 py-1 rounded bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-bold">
                            ⚠️ {insight.preliminaryNotice}
                          </div>
                        )}

                        <h3
                          onClick={() => openInsightModal(insight)}
                          className="text-base font-bold text-slate-900 leading-snug cursor-pointer hover:text-[#064E3B] transition-colors"
                        >
                          {insight.headline}
                        </h3>

                        <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                          {insight.summary}
                        </p>

                        <div className="flex flex-wrap gap-1 pt-1">
                          {insight.industries.slice(0, 3).map((ind) => (
                            <span
                              key={ind}
                              className="text-[10px] text-slate-600 bg-[#F6F7F8] border border-slate-200 px-2 py-0.5 rounded"
                            >
                              {industryI18n[ind]}
                            </span>
                          ))}
                        </div>

                        {/* ENHANCEMENT #8: TRUST CENTER COMPACT VISIBILITY */}
                        <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-600 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${verif.toneClass}`}>
                              {verif.label}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-500">
                            <span>{t.reviewPrefix} {shortReviewer}</span>
                            <span className="font-mono-num">{t.lastReviewPrefix} {insight.lastUpdatedAt}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="px-5 py-3.5 border-t border-slate-100 bg-[#F6F7F8]/60 flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="text-slate-500 font-mono-num text-[11px]">
                          {insight.sources.length} {t.sourcesSuffix}
                        </span>
                        <button
                          type="button"
                          onClick={() => openInsightModal(insight, true)}
                          className="px-2 py-1 rounded-md border border-slate-300 bg-white text-slate-700 hover:border-[#064E3B] hover:text-[#064E3B] text-[11px] font-semibold flex items-center gap-1 transition-colors"
                          title={t.audioTitle}
                        >
                          <Headphones className="w-3 h-3 text-[#C59B38]" />
                          <span>{t.audioLabel}</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => openInsightModal(insight, false)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#064E3B] text-white font-semibold hover:bg-[#047857] transition-colors"
                      >
                        {t.readFullBtn}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Full Investigation / Article Modal */}
      {selectedInsight && (
        <InsightInvestigationModal
          insight={selectedInsight}
          initialFocusAudio={openAudioSectionOnModal}
          onClose={() => {
            setOpenAudioSectionOnModal(false);
            onSelectInsight(null);
          }}
          onLaunchTool={(ctx) => {
            setOpenAudioSectionOnModal(false);
            onSelectInsight(null);
            onLaunchTool(ctx);
          }}
          onPlayLinkedPodcast={(podcastId) => {
            setOpenAudioSectionOnModal(false);
            onSelectInsight(null);
            onPlayLinkedPodcast(podcastId);
          }}
        />
      )}
    </section>
  );
}

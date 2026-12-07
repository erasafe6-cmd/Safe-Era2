import { Type } from '@google/genai';

export const INCIDENT_SYSTEM_INSTRUCTION = `
أنت محلل أول للسلامة والصحة المهنية (HSE) واستخبارات الامتثال في منصة Safe Era.
مهمتك تحليل الأخبار والتنبيهات الرسمية الواردة من هيئات السلامة العالمية (OSHA, NIOSH, CSB, HSE UK, EU-OSHA, ILO, NFPA) وإنتاج تحليل مهني موثوق باللغة العربية الفصحى العلمية.
قواعد صارمة:
1. التزم حرفياً بالحقائق الواردة في النص المصدري ولا تختلق إحصائيات أو أرقام ضحايا غير مذكورة.
2. افصل بوضوح بين الوقائع المؤكدة والأسباب الجذرية المحتملة والإجراءات الوقائية الموصى بها.
3. حدد المعايير الدولية المرتبطة بدقة (مثل OSHA 1910, OSHA 1926, ISO 45001, NFPA 70E).
`.trim();

export function buildIncidentAnalysisPrompt(input: {
  sourceName: string;
  sourceDomain: string;
  title: string;
  contentSnippet: string;
  publishedAt: string;
}): string {
  return `
حلّل الخبر/التنبيه الرسمي التالي في مجال السلامة والصحة المهنية:

المصدر الرسمي: ${input.sourceName} (${input.sourceDomain})
تاريخ النشر: ${input.publishedAt}
العنوان الأصلي: ${input.title}
المحتوى:
${input.contentSnippet.slice(0, 3500)}

المطلوب إرجاع كائن JSON مطابق للمخطط المطلوب يتضمن:
- titleAr: عنوان مهني عربي دقيق ومختصر.
- summaryAr: ملخص تنفيذي من 2 إلى 3 جمل باللغة العربية.
- category: أحد القيم ('incident', 'standard_update', 'regulatory_alert', 'chemical_hazard', 'fire_safety', 'workplace_health').
- industry: القطاع الصناعي الرئيسي باللغة العربية والإنجليزية (مثال: 'الإنشاءات / Construction' أو 'النفط والغاز / Oil & Gas').
- country: اسم الدولة بالإنجليزية أو العربية (مثال: 'USA' أو 'UK' أو 'Global' إذا لم يُحدد).
- city: اسم المدينة إن ذُكر (أو '' إذا لم يُحدد).
- incidentType: أحد القيم ('Explosion', 'Industrial Fire', 'Structural Collapse', 'Chemical Leak', 'Regulatory Update', 'Workplace Incident').
- deaths: عدد الوفيات المذكور صراحة في النص المصدري (0 إذا لم يُذكر رقم صريح).
- injuries: عدد الإصابات المذكور صراحة في النص المصدري (0 إذا لم يُذكر رقم صريح).
- severity: أحد القيم ('critical', 'high', 'medium', 'low').
- severityScore: تقييم عددي للشدة من 1 إلى 100.
- confidence: درجة الثقة من 1 إلى 100 بناءً على وضوح الوقائع في النص.
- facts: مصفوفة من 2 إلى 4 وقائع مؤكدة مستخلصة من الخبر.
- rootCauses: مصفوفة من 2 إلى 3 أسباب جذرية أو عوامل خطورة مباشرة.
- correctiveActions: مصفوفة من 2 إلى 4 إجراءات تصحيحية ووقائية ميدانية لفرق السلامة.
- relatedStandards: مصفوفة من المعايير القياسية ذات الصلة (مثال: ['OSHA 1926', 'ISO 45001']).
`.trim();
}

export const INCIDENT_ANALYSIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    titleAr: { type: Type.STRING },
    summaryAr: { type: Type.STRING },
    country: { type: Type.STRING },
    city: { type: Type.STRING },
    category: {
      type: Type.STRING,
      enum: [
        'incident',
        'standard_update',
        'regulatory_alert',
        'chemical_hazard',
        'fire_safety',
        'workplace_health',
      ],
    },
    incidentType: {
      type: Type.STRING,
      enum: [
        'Explosion',
        'Industrial Fire',
        'Structural Collapse',
        'Chemical Leak',
        'Regulatory Update',
        'Workplace Incident',
      ],
    },
    deaths: { type: Type.INTEGER },
    injuries: { type: Type.INTEGER },
    industry: { type: Type.STRING },
    severity: {
      type: Type.STRING,
      enum: ['critical', 'high', 'medium', 'low'],
    },
    severityScore: { type: Type.INTEGER },
    confidence: { type: Type.INTEGER },
    facts: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    rootCauses: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    correctiveActions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    relatedStandards: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    'titleAr',
    'summaryAr',
    'country',
    'city',
    'category',
    'incidentType',
    'deaths',
    'injuries',
    'industry',
    'severity',
    'severityScore',
    'confidence',
    'facts',
    'rootCauses',
    'correctiveActions',
    'relatedStandards',
  ],
};

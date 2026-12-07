import { getSafetyGeminiClient, SAFETY_INTELLIGENCE_MODEL } from '../config/gemini.ts';
import {
  buildIncidentAnalysisPrompt,
  INCIDENT_ANALYSIS_SCHEMA,
  INCIDENT_SYSTEM_INSTRUCTION,
} from '../prompts/incidentPrompt.ts';
import type { FilteredRssCandidate } from './incidentFilter.ts';

export interface AnalyzedIncidentOutput {
  titleAr: string;
  summaryAr: string;
  country: string;
  city: string;
  category:
    | 'incident'
    | 'standard_update'
    | 'regulatory_alert'
    | 'chemical_hazard'
    | 'fire_safety'
    | 'workplace_health';
  incidentType:
    | 'Explosion'
    | 'Industrial Fire'
    | 'Structural Collapse'
    | 'Chemical Leak'
    | 'Regulatory Update'
    | 'Workplace Incident';
  deaths: number;
  injuries: number;
  industry: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  severityScore: number;
  confidence: number;
  facts: string[];
  rootCauses: string[];
  correctiveActions: string[];
  relatedStandards: string[];
  rawJson: string;
}

export async function analyzeSafetyIncidentWithAi(
  candidate: FilteredRssCandidate,
): Promise<AnalyzedIncidentOutput> {
  const ai = getSafetyGeminiClient();

  const prompt = buildIncidentAnalysisPrompt({
    sourceName: candidate.sourceName,
    sourceDomain: candidate.sourceDomain,
    title: candidate.title,
    contentSnippet: candidate.contentSnippet,
    publishedAt: candidate.publishedAt,
  });

  const response = await ai.models.generateContent({
    model: SAFETY_INTELLIGENCE_MODEL,
    contents: prompt,
    config: {
      systemInstruction: INCIDENT_SYSTEM_INSTRUCTION,
      responseMimeType: 'application/json',
      responseSchema: INCIDENT_ANALYSIS_SCHEMA,
    },
  });

  const rawText = (response.text || '').trim();
  if (!rawText) {
    throw new Error('Empty response returned from Gemini API during incident analysis.');
  }

  const parsed = JSON.parse(rawText) as Partial<AnalyzedIncidentOutput>;
  return {
    titleAr: String(parsed.titleAr || candidate.title).trim(),
    summaryAr: String(parsed.summaryAr || candidate.contentSnippet.slice(0, 260)).trim(),
    country: String(parsed.country || 'Global').trim(),
    city: String(parsed.city || '').trim(),
    category: parsed.category || 'regulatory_alert',
    incidentType: parsed.incidentType || 'Workplace Incident',
    deaths: typeof parsed.deaths === 'number' && parsed.deaths >= 0 ? Math.round(parsed.deaths) : 0,
    injuries:
      typeof parsed.injuries === 'number' && parsed.injuries >= 0 ? Math.round(parsed.injuries) : 0,
    industry: String(parsed.industry || 'عام / Cross-Industry').trim(),
    severity: parsed.severity || 'medium',
    severityScore:
      typeof parsed.severityScore === 'number'
        ? Math.min(100, Math.max(1, Math.round(parsed.severityScore)))
        : 55,
    confidence:
      typeof parsed.confidence === 'number'
        ? Math.min(100, Math.max(1, Math.round(parsed.confidence)))
        : 80,
    facts: Array.isArray(parsed.facts) ? parsed.facts.map((s) => String(s)).slice(0, 6) : [],
    rootCauses: Array.isArray(parsed.rootCauses)
      ? parsed.rootCauses.map((s) => String(s)).slice(0, 5)
      : [],
    correctiveActions: Array.isArray(parsed.correctiveActions)
      ? parsed.correctiveActions.map((s) => String(s)).slice(0, 6)
      : [],
    relatedStandards: Array.isArray(parsed.relatedStandards)
      ? parsed.relatedStandards.map((s) => String(s)).slice(0, 6)
      : [],
    rawJson: rawText,
  };
}

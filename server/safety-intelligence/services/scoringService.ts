import type { AnalyzedIncidentOutput } from './aiAnalyzer.ts';
import type { FilteredRssCandidate } from './incidentFilter.ts';

export interface ScoredIncidentResult {
  trustScore: number;
  relevanceScore: number;
  breakingScore: number;
  priority: 'critical' | 'important' | 'informational';
}

const CRITICAL_TERMS = [
  'fatality',
  'fatal',
  'death',
  'killed',
  'explosion',
  'collapse',
  'emergency rule',
  'imminent danger',
  'recall',
  'toxic release',
];

export interface IncidentScoreInput {
  deaths?: number;
  injuries?: number;
  category?: string;
}

export function calculateScore(data: IncidentScoreInput): number {
  let score = 0;

  if ((data.deaths ?? 0) > 0) score += 40;
  if ((data.injuries ?? 0) > 5) score += 20;
  if (data.category === 'Explosion') score += 20;
  if (data.category === 'Industrial Fire') score += 15;

  return Math.min(score, 100);
}

export function scoreSafetyIncident(
  candidate: FilteredRssCandidate,
  analysis: AnalyzedIncidentOutput,
): ScoredIncidentResult {
  // Base trust from verified regulatory, research, or international news feed
  let trustScore =
    candidate.authorityTier === 'regulatory'
      ? 92
      : candidate.authorityTier === 'research'
        ? 84
        : 76;
  if (analysis.facts.length >= 2) trustScore += 4;
  if (analysis.relatedStandards.length >= 1) trustScore += 2;
  trustScore = Math.min(99, Math.max(60, trustScore));

  const incidentImpactScore = calculateScore({
    deaths: analysis.deaths,
    injuries: analysis.injuries,
    category: analysis.incidentType,
  });

  const breakingScore =
    incidentImpactScore >= 60 &&
    analysis.severity === 'critical' &&
    analysis.severityScore >= 85
      ? Math.min(100, incidentImpactScore + 25)
      : incidentImpactScore;

  // Relevance score combining impact score, keyword density, and actionable outputs
  const relevanceScore = Math.min(
    100,
    Math.max(
      breakingScore,
      45 +
        Math.round(breakingScore * 0.4) +
        candidate.keywordMatches * 6 +
        (analysis.correctiveActions.length >= 2 ? 10 : 0),
    ),
  );

  const lowerText = `${candidate.title} ${candidate.contentSnippet}`.toLowerCase();
  const hasCriticalTerm = CRITICAL_TERMS.some((term) => lowerText.includes(term));

  let priority: 'critical' | 'important' | 'informational' = 'informational';
  if (
    breakingScore > 80 ||
    incidentImpactScore >= 40 ||
    analysis.severity === 'critical' ||
    hasCriticalTerm
  ) {
    priority = 'critical';
  } else if (
    incidentImpactScore >= 15 ||
    analysis.severity === 'high' ||
    analysis.category === 'standard_update' ||
    analysis.category === 'regulatory_alert'
  ) {
    priority = 'important';
  }

  return {
    trustScore,
    relevanceScore,
    breakingScore,
    priority,
  };
}

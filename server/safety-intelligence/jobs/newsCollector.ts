import cron, { type ScheduledTask } from 'node-cron';
import { getSafetyDb, insertIncidentRecord, listIncidents } from '../database/database.ts';
import { fetchAllOfficialRssFeeds } from '../services/rssService.ts';
import { filterAndDeduplicateRssItems } from '../services/incidentFilter.ts';
import { analyzeSafetyIncidentWithAi } from '../services/aiAnalyzer.ts';
import { scoreSafetyIncident } from '../services/scoringService.ts';
import { regenerateSafetyTicker } from '../services/tickerGenerator.ts';

export interface CollectionRunSummary {
  fetchedCount: number;
  filteredCount: number;
  insertedCount: number;
  tickerCount: number;
  feedErrors: Array<{ feedId: string; error: string }>;
  analysisErrors: Array<{ title: string; error: string }>;
  ranAt: string;
}

let isCollecting = false;
let scheduledTask: ScheduledTask | null = null;

export async function runNewsCollectionCycle(maxPerRun = 5): Promise<CollectionRunSummary> {
  if (isCollecting) {
    throw new Error('عملية تجميع الأخبار قيد التشغيل حالياً بالفعل.');
  }

  isCollecting = true;
  try {
    getSafetyDb();
    const { items: rawItems, feedErrors } = await fetchAllOfficialRssFeeds();
    const candidates = filterAndDeduplicateRssItems(rawItems, maxPerRun);

    let insertedCount = 0;
    const analysisErrors: Array<{ title: string; error: string }> = [];

    for (const candidate of candidates) {
      try {
        const analysis = await analyzeSafetyIncidentWithAi(candidate);
        const scored = scoreSafetyIncident(candidate, analysis);

        insertIncidentRecord({
          external_hash: candidate.externalHash,
          source_name: candidate.sourceName,
          source_domain: candidate.sourceDomain,
          source_url: candidate.link,
          title_en: candidate.title,
          title_ar: analysis.titleAr,
          summary_ar: analysis.summaryAr,
          country: analysis.country,
          city: analysis.city,
          category: analysis.category,
          industry: analysis.industry,
          severity: analysis.severity,
          severity_score: analysis.severityScore,
          confidence: analysis.confidence,
          breaking_score: scored.breakingScore,
          deaths: analysis.deaths,
          injuries: analysis.injuries,
          priority: scored.priority,
          trust_score: scored.trustScore,
          relevance_score: scored.relevanceScore,
          facts_json: JSON.stringify(analysis.facts),
          root_causes_json: JSON.stringify(analysis.rootCauses),
          corrective_actions_json: JSON.stringify(analysis.correctiveActions),
          related_standards_json: JSON.stringify(analysis.relatedStandards),
          raw_json: analysis.rawJson,
          published_at: candidate.publishedAt,
        });

        insertedCount += 1;
      } catch (err) {
        analysisErrors.push({
          title: candidate.title.slice(0, 100),
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    const tickerCount = regenerateSafetyTicker(20);

    return {
      fetchedCount: rawItems.length,
      filteredCount: candidates.length,
      insertedCount,
      tickerCount,
      feedErrors,
      analysisErrors,
      ranAt: new Date().toISOString(),
    };
  } finally {
    isCollecting = false;
  }
}

export function startNewsCollectorJob(): void {
  getSafetyDb();
  if (scheduledTask) return;

  // Run every 5 minutes
  scheduledTask = cron.schedule('*/5 * * * *', () => {
    if (!process.env.GEMINI_API_KEY?.trim()) return;
    runNewsCollectionCycle(4).catch((err) => {
      console.error('[SafetyIntelligence] Scheduled RSS collection error:', err);
    });
  });

  // Initial seed run only if the incidents table is currently empty
  if (process.env.GEMINI_API_KEY?.trim() && listIncidents({ limit: 1 }).length === 0) {
    setTimeout(() => {
      runNewsCollectionCycle(4).catch((err) => {
        console.error('[SafetyIntelligence] Initial RSS collection error:', err);
      });
    }, 3000);
  }
}

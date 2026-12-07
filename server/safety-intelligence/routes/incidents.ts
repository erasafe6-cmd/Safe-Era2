import { Router, type NextFunction, type Request, type Response } from 'express';
import {
  getIncidentById,
  listIncidents,
  type StoredIncidentRow,
} from '../database/database.ts';
import { runNewsCollectionCycle } from '../jobs/newsCollector.ts';

function parseJsonArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function serializeIncident(row: StoredIncidentRow) {
  return {
    id: row.id,
    sourceName: row.source_name,
    sourceDomain: row.source_domain,
    sourceUrl: row.source_url,
    titleEn: row.title_en,
    titleAr: row.title_ar,
    summaryAr: row.summary_ar,
    country: row.country || 'Global',
    city: row.city || '',
    category: row.category,
    industry: row.industry,
    severity: row.severity,
    severityScore: row.severity_score ?? 50,
    confidence: row.confidence ?? 80,
    breakingScore: row.breaking_score ?? 0,
    deaths: row.deaths ?? 0,
    injuries: row.injuries ?? 0,
    priority: row.priority,
    trustScore: row.trust_score,
    relevanceScore: row.relevance_score,
    facts: parseJsonArray(row.facts_json),
    rootCauses: parseJsonArray(row.root_causes_json),
    correctiveActions: parseJsonArray(row.corrective_actions_json),
    relatedStandards: parseJsonArray(row.related_standards_json),
    publishedAt: row.published_at,
    collectedAt: row.collected_at,
  };
}

export interface IncidentsRouterOptions {
  requireAdminMiddleware: (req: Request, res: Response, next: NextFunction) => void | Promise<void>;
}

export function createIncidentsRouter(options: IncidentsRouterOptions): Router {
  const router = Router();

  router.get('/', (req: Request, res: Response) => {
    try {
      const priority = typeof req.query.priority === 'string' ? req.query.priority : undefined;
      const category = typeof req.query.category === 'string' ? req.query.category : undefined;
      const limit = typeof req.query.limit === 'string' ? Number(req.query.limit) : 50;
      const rows = listIncidents({ priority, category, limit });
      res.json({
        ok: true,
        count: rows.length,
        items: rows.map(serializeIncident),
      });
    } catch (error) {
      console.error('GET /api/incidents error:', error);
      res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : 'تعذر قراءة الحوادث المسجلة.',
      });
    }
  });

  router.get('/:id', (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ ok: false, error: 'معرّف الحادث غير صالح.' });
        return;
      }
      const row = getIncidentById(id);
      if (!row) {
        res.status(404).json({ ok: false, error: 'الحادث غير موجود.' });
        return;
      }
      res.json({ ok: true, item: serializeIncident(row) });
    } catch (error) {
      console.error('GET /api/incidents/:id error:', error);
      res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : 'تعذر جلب تفاصيل الحادث.',
      });
    }
  });

  router.post('/collect', options.requireAdminMiddleware, async (req: Request, res: Response) => {
    try {
      const maxPerRun = Math.min(8, Math.max(1, Number(req.body?.maxPerRun || 5)));
      const summary = await runNewsCollectionCycle(maxPerRun);

      if (summary.filteredCount > 0 && summary.insertedCount === 0 && summary.analysisErrors.length > 0) {
        res.status(502).json({
          ok: false,
          error: summary.analysisErrors[0].error,
          summary,
        });
        return;
      }

      res.json({ ok: true, summary });
    } catch (error) {
      console.error('POST /api/incidents/collect error:', error);
      res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : 'تعذر تشغيل جامع أخبار السلامة.',
      });
    }
  });

  return router;
}

import { Router, type Request, type Response } from 'express';
import { listTickerItems } from '../database/database.ts';
import { formatIncidentTicker } from '../services/tickerGenerator.ts';

export function createTickerRouter(): Router {
  const router = Router();

  router.get('/', (req: Request, res: Response) => {
    try {
      const limit = typeof req.query.limit === 'string' ? Number(req.query.limit) : 20;
      const items = listTickerItems(limit);
      res.json({
        ok: true,
        count: items.length,
        items: items.map((row) => {
          const breakingScore = row.breaking_score ?? 0;
          const country = row.country || 'Global';
          const formatted = formatIncidentTicker({
            title: row.headline_ar,
            country,
            breaking_score: breakingScore,
          });
          return {
            id: row.id,
            incidentId: row.incident_id,
            priority: row.priority,
            badge: row.badge,
            headlineAr: row.headline_ar,
            country,
            breakingScore,
            text: formatted.text,
            sourceName: row.source_name,
            sourceUrl: row.source_url,
            createdAt: row.created_at,
          };
        }),
      });
    } catch (error) {
      console.error('GET /api/ticker error:', error);
      res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : 'تعذر قراءة شريط السلامة المباشر.',
      });
    }
  });

  return router;
}

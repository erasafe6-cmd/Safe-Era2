import { listIncidents, replaceTickerItems } from '../database/database.ts';

function resolveTickerBadge(priority: string, category: string): string {
  if (priority === 'critical') return 'تنبيه حرج';
  if (category === 'standard_update') return 'تحديث معياري';
  if (category === 'regulatory_alert') return 'إشعار تشريعي';
  if (category === 'fire_safety') return 'وقاية من الحريق';
  if (category === 'chemical_hazard') return 'مخاطر كيميائية';
  if (category === 'incident') return 'تحقيق حادث';
  return 'نشرة سلامة';
}

export function formatIncidentTicker(incident: {
  title: string;
  country?: string;
  breaking_score: number;
}): { text: string } {
  const icon = incident.breaking_score > 80 ? '🔴' : '🟡';
  const country = incident.country?.trim() || 'Global';
  return {
    text: `${icon} ${incident.title} - ${country}`,
  };
}

export function regenerateSafetyTicker(limit = 20): number {
  const latestIncidents = listIncidents({ limit });
  const tickerRows = latestIncidents.map((inc) => ({
    incident_id: inc.id,
    priority: inc.priority,
    badge: resolveTickerBadge(inc.priority, inc.category),
    headline_ar: inc.title_ar,
    country: inc.country || 'Global',
    breaking_score: inc.breaking_score ?? 0,
    source_name: inc.source_name,
    source_url: inc.source_url,
  }));

  replaceTickerItems(tickerRows);
  return tickerRows.length;
}

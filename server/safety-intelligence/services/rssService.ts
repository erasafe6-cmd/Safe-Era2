import Parser from 'rss-parser';
import { PUBLIC_BASE_URL } from '../../../src/config/site.config.ts';

export interface OfficialRssFeed {
  id: string;
  name: string;
  domain: string;
  url: string;
  authorityTier: 'regulatory' | 'research' | 'news';
}

export interface RawRssNewsItem {
  feedId: string;
  sourceName: string;
  sourceDomain: string;
  authorityTier: 'regulatory' | 'research' | 'news';
  title: string;
  link: string;
  contentSnippet: string;
  publishedAt: string;
}

export const OFFICIAL_HSE_RSS_FEEDS: OfficialRssFeed[] = [
  {
    id: 'osha-news',
    name: 'OSHA News Releases',
    domain: 'osha.gov',
    url: 'https://www.osha.gov/news/newsreleases.xml',
    authorityTier: 'regulatory',
  },
  {
    id: 'niosh-cdc',
    name: 'NIOSH Workplace Safety & Health (CDC)',
    domain: 'cdc.gov',
    url: 'https://tools.cdc.gov/api/v2/resources/media/404952.rss',
    authorityTier: 'research',
  },
  {
    id: 'hse-uk',
    name: 'UK Health & Safety Executive (HSE)',
    domain: 'hse.gov.uk',
    url: 'https://press.hse.gov.uk/feed/',
    authorityTier: 'regulatory',
  },
  {
    id: 'eu-osha',
    name: 'European Agency for Safety and Health at Work (EU-OSHA)',
    domain: 'osha.europa.eu',
    url: 'https://osha.europa.eu/en/rss-feeds/news',
    authorityTier: 'regulatory',
  },
  {
    id: 'ccohs',
    name: 'Canadian Centre for Occupational Health and Safety (CCOHS)',
    domain: 'ccohs.ca',
    url: 'https://www.ccohs.ca/rss/news.xml',
    authorityTier: 'research',
  },
  {
    id: 'bbc-world',
    name: 'BBC News World',
    domain: 'bbc.co.uk',
    url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
    authorityTier: 'news',
  },
  {
    id: 'nyt-world',
    name: 'New York Times World',
    domain: 'nytimes.com',
    url: 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml',
    authorityTier: 'news',
  },
  {
    id: 'sky-world',
    name: 'Sky News World',
    domain: 'news.sky.com',
    url: 'https://feeds.skynews.com/feeds/rss/world.xml',
    authorityTier: 'news',
  },
];

const parser = new Parser({
  timeout: 12000,
  headers: {
    'User-Agent': `SafeEra-Safety-Intelligence/1.0 (+${PUBLIC_BASE_URL})`,
    Accept: 'application/rss+xml, application/xml, text/xml',
  },
});

function normalizeDate(rawDate?: string): string {
  if (!rawDate) return new Date().toISOString();
  const parsed = new Date(rawDate);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

export async function fetchAllOfficialRssFeeds(): Promise<{
  items: RawRssNewsItem[];
  feedErrors: Array<{ feedId: string; error: string }>;
}> {
  const results = await Promise.allSettled(
    OFFICIAL_HSE_RSS_FEEDS.map(async (feed) => {
      const parsed = await parser.parseURL(feed.url);
      const entries = (parsed.items || []).slice(0, 10);
      return entries
        .map((entry): RawRssNewsItem | null => {
          const title = String(entry.title || '').trim();
          const link = String(entry.link || '').trim();
          if (!title || !link) return null;
          const snippet = String(
            entry.contentSnippet || entry.content || entry.summary || title,
          )
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
          return {
            feedId: feed.id,
            sourceName: feed.name,
            sourceDomain: feed.domain,
            authorityTier: feed.authorityTier,
            title,
            link,
            contentSnippet: snippet.slice(0, 3500),
            publishedAt: normalizeDate(entry.isoDate || entry.pubDate),
          };
        })
        .filter((item): item is RawRssNewsItem => item !== null);
    }),
  );

  const items: RawRssNewsItem[] = [];
  const feedErrors: Array<{ feedId: string; error: string }> = [];

  results.forEach((result, index) => {
    const feed = OFFICIAL_HSE_RSS_FEEDS[index];
    if (result.status === 'fulfilled') {
      items.push(...result.value);
    } else {
      feedErrors.push({
        feedId: feed.id,
        error: result.reason instanceof Error ? result.reason.message : String(result.reason),
      });
    }
  });

  items.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return { items, feedErrors };
}

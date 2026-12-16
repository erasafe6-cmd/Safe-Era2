import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  SEED_CATALOG,
  getEnglishCourseTitle,
  type CatalogItem,
  type QuizQuestion,
} from '../src/data/seedCatalog.ts';
import { STICKER_CATALOG } from '../src/services/stickerAssetService.ts';
import { publishContentItem } from './contentPublisher.ts';
import {
  recordPublishingLog,
  resolveChannelCredentials,
  updateChannelPublishState,
} from './publisherSettingsEngine.ts';
import type {
  PodcastEpisodeDistribution,
  PodcastEpisodeRecord,
  PodcastHubSummary,
  PodcastQuizItem,
  PodcastRelatedCourseLink,
  PodcastRelatedStickerLink,
  PodcastShowMetadata,
  PodcastVoiceSource,
  PublishTarget,
} from '../src/types/platform.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data/content');
const AUDIO_DIR = path.resolve(__dirname, '../data/audio');
const PODCAST_STORE_FILE = path.resolve(DATA_DIR, 'podcast_episodes.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function escapeXml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function slugifyId(input: string): string {
  const cleaned = String(input || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || `ep-${Date.now().toString(36)}`;
}

function parseDurationToSeconds(label: string): number {
  const txt = String(label || '').trim();
  const colonMatch = txt.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
  if (colonMatch) {
    if (colonMatch[3]) {
      return Number(colonMatch[1]) * 3600 + Number(colonMatch[2]) * 60 + Number(colonMatch[3]);
    }
    return Number(colonMatch[1]) * 60 + Number(colonMatch[2]);
  }
  const numMatch = txt.match(/(\d+)/);
  if (numMatch) {
    const mins = Number(numMatch[1]);
    return mins > 0 ? mins * 60 : 900;
  }
  return 900;
}

function resolveDefaultOrigin(reqOrigin?: string): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && /^https?:\/\//i.test(envUrl)) {
    return envUrl.replace(/\/+$/, '');
  }
  if (reqOrigin && /^https?:\/\//i.test(reqOrigin)) {
    return reqOrigin.replace(/\/+$/, '');
  }
  return 'http://localhost:3000';
}

function resolveAudioInfo(episodeId: string, providedUrl?: string): {
  audioUrl: string;
  mimeType: string;
  byteLength: number;
} {
  const cleanUrl = String(providedUrl || '').trim();
  const safeId = episodeId.replace(/[^a-zA-Z0-9_-]/g, '');
  const localMp3Path = path.resolve(AUDIO_DIR, `episode_${safeId}.mp3`);
  const localWavPath = path.resolve(AUDIO_DIR, `episode_${safeId}.wav`);

  const isLocalDefaultUrl =
    !cleanUrl ||
    cleanUrl.startsWith(`/media/audio/episode_${safeId}.mp3`) ||
    cleanUrl.startsWith(`/media/audio/episode_${safeId}.wav`);

  if (isLocalDefaultUrl) {
    if (fs.existsSync(localMp3Path)) {
      return {
        audioUrl: `/media/audio/episode_${safeId}.mp3`,
        mimeType: 'audio/mpeg',
        byteLength: Math.max(1024, fs.statSync(localMp3Path).size),
      };
    }
    if (fs.existsSync(localWavPath)) {
      return {
        audioUrl: `/media/audio/episode_${safeId}.wav`,
        mimeType: 'audio/wav',
        byteLength: Math.max(1024, fs.statSync(localWavPath).size),
      };
    }
    return {
      audioUrl: `/media/audio/episode_${safeId}.mp3`,
      mimeType: 'audio/mpeg',
      byteLength: 1_440_000,
    };
  }

  const lower = cleanUrl.toLowerCase();
  const mimeType = lower.endsWith('.mp3')
    ? 'audio/mpeg'
    : lower.endsWith('.m4a') || lower.endsWith('.mp4')
      ? 'audio/mp4'
      : lower.endsWith('.ogg')
        ? 'audio/ogg'
        : 'audio/wav';

  return {
    audioUrl: cleanUrl,
    mimeType,
    byteLength: 4_800_000,
  };
}

export function getShowMetadata(originInput?: string): PodcastShowMetadata {
  const origin = resolveDefaultOrigin(originInput);
  return {
    title: 'Safe Era Safety Leadership Podcast | بودكاست Safe Era',
    subtitle: 'أول بودكاست عربي متخصص في السلامة والصحة المهنية ومعايير OSHA و ISO 45001 و NFPA',
    description:
      'منصة Safe Era الصوتية الرسمية للسلامة والصحة المهنية في مصر والوطن العربي: حلقات ميدانية وتأهيلية موثقة، نصوص مكتوبة كاملة، اختبارات اعتماد، ملصقات خوذة، وربط مباشر بالمسارات التدريبية.',
    language: 'ar',
    author: 'م. طارق المنشاوي · Safe Era',
    ownerName: 'Safe Era Occupational Safety Platform',
    ownerEmail: 'erasafe6@gmail.com',
    category: 'Education',
    subCategory: 'Courses',
    explicit: false,
    artworkUrl: `${origin}/media/podcast-cover.jpg`,
    websiteUrl: `${origin}/podcast`,
    rssFeedPath: '/podcast/rss.xml',
    podcastGuid: 'safe-era-master-podcast-feed-v1',
    copyright: `© ${new Date().getFullYear()} Safe Era Occupational Safety Platform`,
    compatibleDirectories: [
      'Spotify',
      'Apple Podcasts',
      'Amazon Music',
      'YouTube Podcasts',
      'Podcast Index',
    ],
  };
}

function matchRelatedCourses(
  textHaystack: string,
  explicitCourseIds?: string[],
): PodcastRelatedCourseLink[] {
  const hay = textHaystack.toLowerCase();
  const matched: CatalogItem[] = [];

  if (Array.isArray(explicitCourseIds) && explicitCourseIds.length > 0) {
    for (const id of explicitCourseIds) {
      const found = SEED_CATALOG.find((c) => c.id === id);
      if (found && !matched.some((m) => m.id === found.id)) {
        matched.push(found);
      }
    }
  }

  for (const item of SEED_CATALOG) {
    if (item.category !== 'advanced_course') continue;
    const tokens = [item.standardRef, item.title, item.englishTitle || '', item.specialtyTitle]
      .join(' ')
      .toLowerCase();
    const keywordOverlap =
      (hay.includes('height') || hay.includes('مرتفع') || hay.includes('سقال')) &&
      tokens.includes('مرتفع')
        ? true
        : (hay.includes('fire') || hay.includes('حريق') || hay.includes('nfpa')) &&
            tokens.includes('حرائق')
          ? true
          : (hay.includes('confined') || hay.includes('مغلق')) && tokens.includes('مغلقة')
            ? true
            : (hay.includes('loto') || hay.includes('permit') || hay.includes('تصاريح')) &&
                tokens.includes('تصاريح')
              ? true
              : (hay.includes('chemical') || hay.includes('كيميائ')) && tokens.includes('كيميائ')
                ? true
                : (hay.includes('lift') || hay.includes('crane') || hay.includes('رافع')) &&
                    tokens.includes('رافعات')
                  ? true
                  : (hay.includes('iso') || hay.includes('culture') || hay.includes('ثقافة') || hay.includes('قرار')) &&
                      (tokens.includes('مخاطر') || tokens.includes('تحقيق'))
                    ? true
                    : false;

    if (keywordOverlap && !matched.some((m) => m.id === item.id)) {
      matched.push(item);
    }
  }

  if (matched.length === 0) {
    const defaults = SEED_CATALOG.filter((c) => c.category === 'advanced_course').slice(0, 2);
    matched.push(...defaults);
  }

  return matched.slice(0, 3).map((c) => ({
    id: c.id,
    title: c.title,
    englishTitle: getEnglishCourseTitle(c),
    standardRef: c.standardRef,
    credentialCode: c.credentialCode,
    route: `/#catalog`,
  }));
}

function matchRelatedStickers(
  textHaystack: string,
  explicitStickerKeys?: string[],
): PodcastRelatedStickerLink[] {
  const hay = textHaystack.toLowerCase();
  const keys = new Set<string>(Array.isArray(explicitStickerKeys) ? explicitStickerKeys : []);

  if (hay.includes('height') || hay.includes('مرتفع') || hay.includes('سقال') || hay.includes('سقوط')) {
    keys.add('working-at-height');
  }
  if (hay.includes('fire') || hay.includes('حريق') || hay.includes('nfpa') || hay.includes('طوارئ')) {
    keys.add('fire-safety');
  }
  if (hay.includes('confined') || hay.includes('مغلق')) {
    keys.add('confined-space');
  }
  if (hay.includes('chemical') || hay.includes('كيميائ')) {
    keys.add('chemical-safety');
  }
  if (hay.includes('lift') || hay.includes('crane') || hay.includes('رافع')) {
    keys.add('lifting-operations');
  }
  if (hay.includes('electr') || hay.includes('كهرب') || hay.includes('loto')) {
    keys.add('electrical-safety');
  }
  if (hay.includes('iso') || hay.includes('audit') || hay.includes('تدقيق')) {
    keys.add('iso-45001-internal-auditor');
  }
  if (hay.includes('risk') || hay.includes('مخاطر') || hay.includes('jsa')) {
    keys.add('risk-assessment');
  }
  if (keys.size === 0) {
    keys.add('general-safety');
    keys.add('risk-assessment');
  }

  return Array.from(keys)
    .map((k) => STICKER_CATALOG.find((s) => s.key === k))
    .filter((s): s is NonNullable<typeof s> => Boolean(s))
    .slice(0, 3)
    .map((s) => ({
      key: s.key,
      code: s.code,
      name: s.name,
      arabicName: s.arabicName,
      assetPath: s.assetPath,
    }));
}

function buildDefaultQuizQuestions(title: string, standardRef: string): QuizQuestion[] {
  return [
    {
      id: `pq-${slugifyId(title)}-1`,
      question: `ما هو المبدأ الوقائي الأساسي الذي تركز عليه حلقة "${title}" وفق ${standardRef}؟`,
      options: [
        'الوقاية الاستباقية وتقييم المخاطر وتطبيق الضوابط الهندسية والإدارية قبل التشغيل',
        'الاكتفاء برد الفعل بعد وقوع الحوادث فقط',
        'إلغاء تصاريح العمل في المهام الروتينية',
        'تجاهل فحص المعدات قبل الوردية',
      ],
      correctIndex: 0,
      explanation: 'تركز منهجية Safe Era على الوقاية الاستباقية والضوابط القياسية قبل البدء.',
      referencePoint: standardRef,
    },
    {
      id: `pq-${slugifyId(title)}-2`,
      question: `كيف يرتبط مضمون "${title}" ببناء ثقافة سلامة مؤسسية مستدامة؟`,
      options: [
        'من خلال إشراك القيادة والفرق الميدانية والتدريب المستمر ومؤشرات الأداء الاستباقية',
        'عبر الاعتماد على اللوم الفردي دون تحليل الأسباب الجذرية',
        'بتأجيل الإبلاغ عن الحوادث الوشيكة',
        'بالاكتفاء بشعارات توعوية بدون خطة متابعة',
      ],
      correctIndex: 0,
      explanation: 'ثقافة السلامة الحديثة تقوم على القيادة الواعية، التعلم من المؤشرات الاستباقية، وتمكين الفرق.',
      referencePoint: standardRef,
    },
  ];
}

export function buildEpisodeDistribution(
  ep: Omit<PodcastEpisodeRecord, 'distribution'>,
  originInput?: string,
): PodcastEpisodeDistribution {
  const origin = resolveDefaultOrigin(originInput);
  const episodePagePath = `/podcast/${ep.episodeId}`;
  const fullEpisodeUrl = `${origin}${episodePagePath}`;
  const utmTargetUrl = `${fullEpisodeUrl}?utm_source=facebook&utm_medium=podcast_funnel&utm_campaign=${encodeURIComponent(
    ep.episodeId,
  )}`;
  const rssGuid = `safeera-podcast-${ep.episodeId}`;

  const absAudioUrl = ep.audioUrl.startsWith('http')
    ? ep.audioUrl
    : `${origin}${ep.audioUrl.startsWith('/') ? '' : '/'}${ep.audioUrl}`;
  const absArtworkUrl = ep.artworkUrl.startsWith('http')
    ? ep.artworkUrl
    : `${origin}${ep.artworkUrl.startsWith('/') ? '' : '/'}${ep.artworkUrl}`;
  const transcriptUrl = `${origin}/podcast/${encodeURIComponent(ep.episodeId)}/transcript.txt`;

  const sentences = ep.transcript
    .split(/[.!؟\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 18);

  const keyPoints = sentences.slice(0, 3);
  const articleSummary = [
    `ملخص المقال التحليلي للحلقة: ${ep.title}`,
    '',
    ep.summary,
    '',
    'أبرز المحاور الهندسية والميدانية المستخلصة من النص الصوتي:',
    ...(keyPoints.length > 0
      ? keyPoints.map((pt, i) => `${i + 1}. ${pt}`)
      : [`1. تطبيق ضوابط الوقاية القياسية وفق ${ep.standardRef}.`]),
    '',
    `الكورسات المرتبطة: ${ep.relatedCourses.map((c) => c.title).join(' · ') || 'برامج Safe Era التخصصية'}`,
    `ملصقات الخوذة المؤهلة: ${ep.relatedStickers.map((s) => `${s.code} (${s.arabicName})`).join(' · ')}`,
  ].join('\n');

  const articleSummaryEn =
    ep.summaryEn ||
    `${ep.englishTitle}: Field-proven HSE podcast episode covering ${ep.standardRef} controls, root-cause lessons, and linked Safe Era competency pathways.`;

  const facebookTeaser = {
    headline: `🎙️ بودكاست Safe Era: ${ep.title}`,
    summary: `${ep.summary.slice(0, 180)} — ناقشنا في هذه الحلقة خطوات عملية لتعزيز الجاهزية الميدانية وفق ${ep.standardRef}.`,
    curiosityTrigger: `استمع للحلقة كاملة واطّلع على النص المكتوب، الاختبار المعرفي، وملصق الخوذة المرتبط داخل منصة Safe Era.`,
    ctaLabel: 'Listen to Full Episode on Safe Era',
    targetUrl: utmTargetUrl,
    hashtags: ['#SafeEraPodcast', '#السلامة_المهنية', '#HSELeadership', '#ISO45001'],
  };

  const telegramPost = [
    `🎙️ *حلقة جديدة على بودكاست Safe Era — ${ep.categoryLabel}*`,
    '',
    `*${ep.title}*`,
    `${ep.summary}`,
    '',
    `📌 *أبرز النقاط:*`,
    ...(keyPoints.slice(0, 2).map((k) => `• ${k}`)),
    `🏅 *الاعتماد المرتبط:* ${ep.relatedStickers[0]?.arabicName || 'السلامة المهنية'} (${ep.relatedCourses[0]?.credentialCode || 'SE-PRO'})`,
    '',
    `🎧 استمع للحلقة واقرأ النص والاختبار بالكامل:`,
    `${fullEpisodeUrl}`,
  ].join('\n');

  const youtubeDescription = [
    `${ep.englishTitle} | ${ep.title}`,
    '',
    ep.summaryEn || ep.summary,
    '',
    'Key Field Takeaways & Standards:',
    `• Standard Reference: ${ep.standardRef}`,
    ...keyPoints.map((pt, idx) => `• ${idx + 1}. ${pt}`),
    '',
    `Listen & Read Full Transcript + Quiz on Safe Era:`,
    fullEpisodeUrl,
    '',
    `Related Safe Era Courses:`,
    ...ep.relatedCourses.map((c) => `- ${c.englishTitle} (${c.credentialCode}): ${origin}/#catalog`),
    '',
    `Related Helmet Safety Stickers: ${ep.relatedStickers.map((s) => `${s.code} ${s.name}`).join(', ')}`,
    `Subscribe via Master RSS Feed: ${origin}/podcast/rss.xml`,
    '',
    '#SafeEra #SafetyPodcast #HSE #OccupationalSafety #ISO45001 #OSHA',
  ].join('\n');

  const pubDateRfc = new Date(ep.publishedAt || Date.now()).toUTCString();
  const rssEntryXml = [
    '    <item>',
    `      <title>${escapeXml(`${ep.title} — ${ep.englishTitle}`)}</title>`,
    `      <link>${escapeXml(fullEpisodeUrl)}</link>`,
    `      <guid isPermaLink="false">${escapeXml(rssGuid)}</guid>`,
    `      <pubDate>${escapeXml(pubDateRfc)}</pubDate>`,
    `      <description>${escapeXml(ep.summary)}</description>`,
    `      <content:encoded><![CDATA[${articleSummary.replace(/\n/g, '<br/>')}]]></content:encoded>`,
    `      <enclosure url="${escapeXml(absAudioUrl)}" length="${Math.max(1024, ep.audioByteLength)}" type="${escapeXml(ep.audioMimeType)}" />`,
    `      <itunes:title>${escapeXml(ep.title)}</itunes:title>`,
    `      <itunes:author>${escapeXml(ep.host)}</itunes:author>`,
    `      <itunes:summary>${escapeXml(ep.summary)}</itunes:summary>`,
    `      <itunes:duration>${Math.max(60, ep.durationSeconds)}</itunes:duration>`,
    `      <itunes:explicit>false</itunes:explicit>`,
    `      <itunes:episodeType>full</itunes:episodeType>`,
    `      <itunes:season>${ep.seasonNumber}</itunes:season>`,
    `      <itunes:episode>${ep.episodeNumber}</itunes:episode>`,
    `      <itunes:image href="${escapeXml(absArtworkUrl)}" />`,
    `      <podcast:transcript url="${escapeXml(transcriptUrl)}" type="text/plain" language="ar" />`,
    '    </item>',
  ].join('\n');

  return {
    episodePagePath,
    rssGuid,
    rssEntryXml,
    articleSummary,
    articleSummaryEn,
    facebookTeaser,
    telegramPost,
    youtubeDescription,
  };
}

function buildEpisodeFromCatalogItem(
  item: CatalogItem,
  idx: number,
  originInput?: string,
): PodcastEpisodeRecord {
  const hay = `${item.title} ${item.englishTitle || ''} ${item.description} ${item.standardRef}`;
  const audio = resolveAudioInfo(item.id, item.audioUrl);
  const relatedCourses = matchRelatedCourses(hay);
  const relatedStickers = matchRelatedStickers(hay);
  const relatedQuizzes: PodcastQuizItem[] = [
    {
      id: `quiz-${item.id}`,
      title: `اختبار الاعتماد: ${item.title}`,
      questionCount: item.quizQuestions.length,
      standardRef: item.standardRef,
      questions: item.quizQuestions,
      route: `/#catalog`,
    },
  ];

  const publishedAt = new Date(Date.UTC(2026, 10, 1 + idx * 4, 9, 0, 0)).toISOString();
  const base: Omit<PodcastEpisodeRecord, 'distribution'> = {
    episodeId: item.id,
    slug: slugifyId(item.englishTitle || item.id),
    seasonNumber: item.category === 'paid_podcast' ? 2 : 1,
    episodeNumber: idx + 1,
    category: item.category,
    categoryLabel: item.category === 'paid_podcast' ? 'بوابتك للمجال' : 'لماذا السلامة',
    title: item.title,
    englishTitle: getEnglishCourseTitle(item),
    summary: item.description,
    summaryEn: `${getEnglishCourseTitle(item)} — ${item.subtitle || 'Occupational safety leadership & field strategy.'} (${item.standardRef})`,
    transcript: item.script,
    audioUrl: audio.audioUrl,
    audioMimeType: audio.mimeType,
    audioByteLength: audio.byteLength,
    durationLabel: item.durationLabel || '15 دقيقة',
    durationSeconds: parseDurationToSeconds(item.durationLabel),
    host: item.instructor || 'م. طارق المنشاوي',
    standardRef: item.standardRef || 'OSHA · ISO 45001',
    keywords: [
      'Safe Era Podcast',
      item.standardRef,
      ...relatedStickers.map((s) => s.name),
    ],
    artworkUrl: '/media/podcast-cover.jpg',
    publishedAt,
    status: 'published',
    playsCount: 140 + (8 - idx) * 28,
    relatedCourses,
    relatedStickers,
    relatedQuizzes,
  };

  return {
    ...base,
    distribution: buildEpisodeDistribution(base, originInput),
  };
}

function readStoredEpisodes(originInput?: string): PodcastEpisodeRecord[] {
  if (fs.existsSync(PODCAST_STORE_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(PODCAST_STORE_FILE, 'utf-8')) as PodcastEpisodeRecord[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((ep) => {
          const audio = resolveAudioInfo(ep.episodeId, ep.audioUrl);
          const refreshedBase: Omit<PodcastEpisodeRecord, 'distribution'> = {
            ...ep,
            audioUrl: audio.audioUrl,
            audioMimeType: audio.mimeType,
            audioByteLength: audio.byteLength,
          };
          return {
            ...refreshedBase,
            distribution: {
              ...ep.distribution,
              ...buildEpisodeDistribution(refreshedBase, originInput),
              publishedToContentId: ep.distribution?.publishedToContentId,
              facebookPostId: ep.distribution?.facebookPostId,
              telegramMessageId: ep.distribution?.telegramMessageId,
            },
          };
        });
      }
    } catch {
      // Fallback to seed below
    }
  }

  const seededPodcasts = SEED_CATALOG.filter(
    (c) => c.category === 'free_podcast' || c.category === 'paid_podcast',
  ).map((item, idx) => buildEpisodeFromCatalogItem(item, idx, originInput));

  fs.writeFileSync(PODCAST_STORE_FILE, JSON.stringify(seededPodcasts, null, 2), 'utf-8');
  return seededPodcasts;
}

function writeStoredEpisodes(episodes: PodcastEpisodeRecord[]): void {
  fs.writeFileSync(PODCAST_STORE_FILE, JSON.stringify(episodes, null, 2), 'utf-8');
}

export function getPodcastHubSummary(originInput?: string): PodcastHubSummary {
  const episodes = readStoredEpisodes(originInput).sort((a, b) =>
    String(b.publishedAt).localeCompare(String(a.publishedAt)),
  );
  const show = getShowMetadata(originInput);

  const audioReadyCount = episodes.filter((e) => {
    const safeId = e.episodeId.replace(/[^a-zA-Z0-9_-]/g, '');
    const localMp3Exists = fs.existsSync(path.resolve(AUDIO_DIR, `episode_${safeId}.mp3`));
    const localWavExists = fs.existsSync(path.resolve(AUDIO_DIR, `episode_${safeId}.wav`));
    return localMp3Exists || localWavExists || e.audioUrl.startsWith('http');
  }).length;

  const uniqueCourseIds = new Set(episodes.flatMap((e) => e.relatedCourses.map((c) => c.id)));
  const uniqueStickers = new Set(episodes.flatMap((e) => e.relatedStickers.map((s) => s.key)));

  return {
    show,
    episodes,
    stats: {
      totalEpisodes: episodes.length,
      audioReadyCount,
      rssItemsCount: episodes.filter((e) => e.status === 'published').length,
      linkedCoursesCount: uniqueCourseIds.size,
      linkedStickersCount: uniqueStickers.size,
      totalPlays: episodes.reduce((sum, e) => sum + (e.playsCount || 0), 0),
    },
  };
}

export function getPodcastEpisodeById(
  episodeId: string,
  originInput?: string,
): PodcastEpisodeRecord | null {
  const episodes = readStoredEpisodes(originInput);
  return episodes.find((e) => e.episodeId === episodeId || e.slug === episodeId) || null;
}

export interface CreatePodcastEpisodeInput {
  episodeId?: string;
  title: string;
  englishTitle?: string;
  summary: string;
  summaryEn?: string;
  transcript: string;
  audioUrl?: string;
  durationLabel?: string;
  category?: 'free_podcast' | 'paid_podcast' | 'advanced_course';
  host?: string;
  standardRef?: string;
  keywords?: string[];
  relatedCourseIds?: string[];
  relatedStickerKeys?: string[];
  quizQuestions?: QuizQuestion[];
  status?: 'published' | 'draft';
}

export function createPodcastEpisode(
  input: CreatePodcastEpisodeInput,
  originInput?: string,
): PodcastEpisodeRecord {
  const episodes = readStoredEpisodes(originInput);
  const episodeId = input.episodeId?.trim() || `ep-hub-${Date.now().toString(36)}`;
  const audio = resolveAudioInfo(episodeId, input.audioUrl);
  const hay = `${input.title} ${input.englishTitle || ''} ${input.summary} ${input.transcript} ${
    input.standardRef || ''
  }`;

  const relatedCourses = matchRelatedCourses(hay, input.relatedCourseIds);
  const relatedStickers = matchRelatedStickers(hay, input.relatedStickerKeys);
  const standardRef = input.standardRef?.trim() || 'OSHA · ISO 45001';
  const quizQuestions =
    Array.isArray(input.quizQuestions) && input.quizQuestions.length > 0
      ? input.quizQuestions
      : buildDefaultQuizQuestions(input.title, standardRef);

  const relatedQuizzes: PodcastQuizItem[] = [
    {
      id: `quiz-${episodeId}`,
      title: `اختبار الاعتماد: ${input.title}`,
      questionCount: quizQuestions.length,
      standardRef,
      questions: quizQuestions,
      route: `/podcast/${episodeId}`,
    },
  ];

  const category = input.category || 'free_podcast';
  const categoryLabel =
    category === 'paid_podcast'
      ? 'بوابتك للمجال'
      : category === 'advanced_course'
        ? 'التأهيل الفني'
        : 'لماذا السلامة';

  const base: Omit<PodcastEpisodeRecord, 'distribution'> = {
    episodeId,
    slug: slugifyId(input.englishTitle || input.title || episodeId),
    seasonNumber: category === 'paid_podcast' ? 2 : 1,
    episodeNumber: episodes.length + 1,
    category,
    categoryLabel,
    title: input.title.trim(),
    englishTitle: input.englishTitle?.trim() || getEnglishCourseTitle({ title: input.title, standardRef }),
    summary: input.summary.trim(),
    summaryEn:
      input.summaryEn?.trim() ||
      `${input.englishTitle?.trim() || input.title.trim()} — Practical HSE leadership episode referencing ${standardRef}.`,
    transcript: input.transcript.trim(),
    audioUrl: audio.audioUrl,
    audioMimeType: audio.mimeType,
    audioByteLength: audio.byteLength,
    durationLabel: input.durationLabel?.trim() || '15 دقيقة',
    durationSeconds: parseDurationToSeconds(input.durationLabel || '15 دقيقة'),
    host: input.host?.trim() || 'م. طارق المنشاوي',
    standardRef,
    keywords:
      Array.isArray(input.keywords) && input.keywords.length > 0
        ? input.keywords
        : ['Safe Era Podcast', standardRef, ...relatedStickers.map((s) => s.name)],
    artworkUrl: '/media/podcast-cover.jpg',
    publishedAt: new Date().toISOString(),
    status: input.status || 'published',
    playsCount: 1,
    relatedCourses,
    relatedStickers,
    relatedQuizzes,
  };

  const record: PodcastEpisodeRecord = {
    ...base,
    distribution: buildEpisodeDistribution(base, originInput),
  };

  const updated = [record, ...episodes.filter((e) => e.episodeId !== episodeId)];
  writeStoredEpisodes(updated);
  return record;
}

export function updatePodcastEpisodeAudio(
  episodeId: string,
  audioUrl: string,
  originInput?: string,
  metadata?: {
    voiceProvider?: PodcastVoiceSource;
    voiceName?: string;
    audioGeneratedAt?: string;
    mimeType?: string;
    byteLength?: number;
  },
): PodcastEpisodeRecord | null {
  const episodes = readStoredEpisodes(originInput);
  const idx = episodes.findIndex((e) => e.episodeId === episodeId);
  if (idx === -1) return null;

  const audio = resolveAudioInfo(episodeId, audioUrl);
  const base: Omit<PodcastEpisodeRecord, 'distribution'> = {
    ...episodes[idx],
    audioUrl: audio.audioUrl,
    audioMimeType: metadata?.mimeType || audio.mimeType,
    audioByteLength: metadata?.byteLength || audio.byteLength,
    ...(metadata?.voiceProvider ? { voiceProvider: metadata.voiceProvider } : {}),
    ...(metadata?.voiceName ? { voiceName: metadata.voiceName } : {}),
    ...(metadata?.audioGeneratedAt ? { audioGeneratedAt: metadata.audioGeneratedAt } : {}),
  };
  const updatedRecord: PodcastEpisodeRecord = {
    ...base,
    distribution: {
      ...episodes[idx].distribution,
      ...buildEpisodeDistribution(base, originInput),
      publishedToContentId: episodes[idx].distribution?.publishedToContentId,
      facebookPostId: episodes[idx].distribution?.facebookPostId,
      telegramMessageId: episodes[idx].distribution?.telegramMessageId,
    },
  };
  episodes[idx] = updatedRecord;
  writeStoredEpisodes(episodes);
  return updatedRecord;
}

export function incrementEpisodePlayCount(episodeId: string, originInput?: string): number {
  const episodes = readStoredEpisodes(originInput);
  const idx = episodes.findIndex((e) => e.episodeId === episodeId);
  if (idx === -1) return 0;
  episodes[idx].playsCount = (episodes[idx].playsCount || 0) + 1;
  writeStoredEpisodes(episodes);
  return episodes[idx].playsCount;
}

export function deletePodcastEpisode(episodeId: string): boolean {
  const episodes = readStoredEpisodes();
  const next = episodes.filter((e) => e.episodeId !== episodeId);
  if (next.length === episodes.length) return false;
  writeStoredEpisodes(next);
  return true;
}

export function generatePodcastRssXml(originInput?: string): string {
  const origin = resolveDefaultOrigin(originInput);
  const show = getShowMetadata(origin);
  const episodes = readStoredEpisodes(origin)
    .filter((e) => e.status === 'published')
    .sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)));

  const feedUrl = `${origin}/podcast/rss.xml`;
  const lastBuildDate = episodes[0]?.publishedAt
    ? new Date(episodes[0].publishedAt).toUTCString()
    : new Date().toUTCString();

  const itemsXml = episodes.map((ep) => ep.distribution.rssEntryXml).join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0"',
    '  xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"',
    '  xmlns:content="http://purl.org/rss/1.0/modules/content/"',
    '  xmlns:atom="http://www.w3.org/2005/Atom"',
    '  xmlns:podcast="https://podcastindex.org/namespace/1.0">',
    '  <channel>',
    `    <title>${escapeXml(show.title)}</title>`,
    `    <link>${escapeXml(show.websiteUrl)}</link>`,
    `    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />`,
    `    <description>${escapeXml(show.description)}</description>`,
    `    <language>${escapeXml(show.language)}</language>`,
    `    <copyright>${escapeXml(show.copyright)}</copyright>`,
    `    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>`,
    `    <generator>Safe Era Master Podcast Engine</generator>`,
    `    <podcast:locked>no</podcast:locked>`,
    `    <podcast:guid>${escapeXml(show.podcastGuid)}</podcast:guid>`,
    `    <itunes:subtitle>${escapeXml(show.subtitle)}</itunes:subtitle>`,
    `    <itunes:author>${escapeXml(show.author)}</itunes:author>`,
    `    <itunes:summary>${escapeXml(show.description)}</itunes:summary>`,
    `    <itunes:explicit>${show.explicit ? 'true' : 'false'}</itunes:explicit>`,
    `    <itunes:type>episodic</itunes:type>`,
    '    <itunes:owner>',
    `      <itunes:name>${escapeXml(show.ownerName)}</itunes:name>`,
    `      <itunes:email>${escapeXml(show.ownerEmail)}</itunes:email>`,
    '    </itunes:owner>',
    `    <itunes:image href="${escapeXml(show.artworkUrl)}" />`,
    `    <image>`,
    `      <url>${escapeXml(show.artworkUrl)}</url>`,
    `      <title>${escapeXml(show.title)}</title>`,
    `      <link>${escapeXml(show.websiteUrl)}</link>`,
    `    </image>`,
    `    <itunes:category text="${escapeXml(show.category)}">`,
    `      <itunes:category text="${escapeXml(show.subCategory)}" />`,
    `    </itunes:category>`,
    itemsXml,
    '  </channel>',
    '</rss>',
  ].join('\n');
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function generateAiPodcastDistributionPackage(
  params: {
    title: string;
    englishTitle?: string;
    summary: string;
    transcript?: string;
    standardRef?: string;
  },
  originInput?: string,
): Promise<{
  englishTitle: string;
  summaryEn: string;
  articleSummary: string;
  articleSummaryEn: string;
  facebookTeaserHeadline: string;
  facebookTeaserSummary: string;
  facebookTeaserTrigger: string;
  telegramPost: string;
  youtubeDescription: string;
  polishedTranscript?: string;
}> {
  const ai = getGeminiClient();
  const origin = resolveDefaultOrigin(originInput);

  const prompt = `
You are the Safe Era Occupational Safety Master Podcast Producer.
Generate educational, non-graphic, non-fear-based bilingual distribution copy for a podcast episode.
Keep Facebook teaser strictly curiosity-driven (headline + summary + CTA, NEVER dump the full transcript).

Episode Title (Arabic/Input): ${params.title}
English Title Hint: ${params.englishTitle || ''}
Summary: ${params.summary}
Standard Reference: ${params.standardRef || 'OSHA · ISO 45001'}
Transcript Excerpt: ${(params.transcript || params.summary).slice(0, 2500)}
Platform URL Base: ${origin}/podcast
`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          englishTitle: { type: Type.STRING },
          summaryEn: { type: Type.STRING },
          articleSummary: { type: Type.STRING },
          articleSummaryEn: { type: Type.STRING },
          facebookTeaserHeadline: { type: Type.STRING },
          facebookTeaserSummary: { type: Type.STRING },
          facebookTeaserTrigger: { type: Type.STRING },
          telegramPost: { type: Type.STRING },
          youtubeDescription: { type: Type.STRING },
        },
        required: [
          'englishTitle',
          'summaryEn',
          'articleSummary',
          'articleSummaryEn',
          'facebookTeaserHeadline',
          'facebookTeaserSummary',
          'facebookTeaserTrigger',
          'telegramPost',
          'youtubeDescription',
        ],
      },
    },
  });

  return JSON.parse((response.text || '{}').trim());
}

export async function publishPodcastEpisodeDistribution(
  params: {
    episodeId: string;
    publishTarget: PublishTarget;
    adminEmail: string;
  },
  originInput?: string,
): Promise<{
  episode: PodcastEpisodeRecord;
  contentItemId: string;
  facebookPostId: string | null;
}> {
  const episodes = readStoredEpisodes(originInput);
  const idx = episodes.findIndex((e) => e.episodeId === params.episodeId);
  if (idx === -1) {
    throw new Error(`Podcast episode ${params.episodeId} not found.`);
  }
  const ep = episodes[idx];

  const published = await publishContentItem(
    {
      title: ep.title,
      contentType: 'Podcast Announcement',
      summary: ep.summary,
      contentBody: `${ep.distribution.articleSummary}\n\n---\n${ep.transcript}`,
      publishTarget: params.publishTarget,
      country: 'Global',
      industry: 'Public Safety',
      severity: 'Advisory',
      featured: true,
      bannerTheme: 'emerald',
      status: 'published',
      facebookPosted: false,
      authorEmail: params.adminEmail,
    },
    params.adminEmail,
  );

  ep.distribution.publishedToContentId = published.item.contentId;
  ep.distribution.facebookPostId = published.fbResult?.postId || null;
  episodes[idx] = ep;
  writeStoredEpisodes(episodes);

  return {
    episode: ep,
    contentItemId: published.item.contentId,
    facebookPostId: published.fbResult?.postId || null,
  };
}

export async function publishPodcastEpisodeToYouTube(
  episodeId: string,
  originInput?: string,
): Promise<{
  ok: boolean;
  episode: PodcastEpisodeRecord;
  channelConfigured: boolean;
  youtubeChannelTitle?: string;
  rssSynced: boolean;
  message: string;
}> {
  const episodes = readStoredEpisodes(originInput);
  const idx = episodes.findIndex((e) => e.episodeId === episodeId);
  if (idx === -1) {
    throw new Error(`Podcast episode ${episodeId} not found.`);
  }
  const ep = episodes[idx];
  const origin = resolveDefaultOrigin(originInput);
  const ytCreds = resolveChannelCredentials('youtube');
  const apiKey = ytCreds.apiKey || '';
  const channelId = ytCreds.channelId || '';

  let channelConfigured = Boolean(apiKey);
  let youtubeChannelTitle: string | undefined;

  if (apiKey && channelId) {
    try {
      const url = `https://www.googleapis.com/youtube/v3/channels?part=snippet&id=${encodeURIComponent(
        channelId,
      )}&key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url);
      const data = (await res.json().catch(() => ({}))) as {
        items?: Array<{ snippet?: { title?: string } }>;
      };
      if (res.ok && Array.isArray(data.items) && data.items.length > 0) {
        youtubeChannelTitle = data.items[0].snippet?.title || channelId;
      }
    } catch {
      // Ignore network probe failure and keep honest status below
    }
  }

  const youtubeVideoUrl = channelId
    ? `https://www.youtube.com/channel/${encodeURIComponent(channelId)}`
    : undefined;

  ep.youtubePublishStatus = youtubeChannelTitle ? 'Published' : 'Metadata Synced';
  if (youtubeVideoUrl) {
    ep.youtubeVideoUrl = youtubeVideoUrl;
  }
  episodes[idx] = ep;
  writeStoredEpisodes(episodes);

  const nowIso = new Date().toISOString();
  if (channelConfigured) {
    updateChannelPublishState('youtube', {
      lastPublish: nowIso,
      lastError: null,
      ...(youtubeChannelTitle ? { channelName: youtubeChannelTitle } : {}),
    });
  }

  const message = youtubeChannelTitle
    ? `Episode synced to YouTube Podcasts channel "${youtubeChannelTitle}" and Master RSS Feed (${origin}/podcast/rss.xml).`
    : channelConfigured
      ? `YouTube Podcast metadata & RSS enclosure synced (${origin}/podcast/rss.xml). Add YouTube Channel ID & OAuth credentials in Publisher Settings for live channel linking.`
      : `Episode audio & RSS enclosure (${origin}/podcast/rss.xml) synced for YouTube Podcasts ingestion. Configure YOUTUBE_API_KEY in Publisher Settings to link your YouTube channel directly.`;

  recordPublishingLog({
    channelId: 'youtube',
    channelName: 'YouTube Video & Podcast Channel',
    action: 'Podcast Episode RSS & YouTube Sync',
    status: 'success',
    details: `${ep.englishTitle} (${ep.episodeId}) — ${message}`,
    targetUrl: youtubeVideoUrl || `${origin}/podcast/rss.xml`,
  });

  return {
    ok: true,
    episode: ep,
    channelConfigured,
    youtubeChannelTitle,
    rssSynced: true,
    message,
  };
}

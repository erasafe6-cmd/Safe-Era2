import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { SEED_CATALOG, getEnglishCourseTitle, type CatalogItem, type QuizQuestion } from '../src/data/seedCatalog.ts';
import { STICKER_CATALOG } from '../src/services/stickerAssetService.ts';
import { publishContentItem } from './contentPublisher.ts';
import { createPodcastEpisode } from './podcastHubEngine.ts';
import { publishVideoToTikTok } from './tiktokPublisher.ts';
import type {
  PodcastRelatedCourseLink,
  PodcastRelatedStickerLink,
  PublishTarget,
  TikTokPrivacyLevel,
  VideoAssetRecord,
  VideoCenterSummary,
  VideoIssuedCertificate,
  VideoTrafficSource,
} from '../src/types/platform.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CONTENT_DIR = path.resolve(__dirname, '../data/content');
const VIDEOS_DIR = path.resolve(__dirname, '../data/videos');
const AUDIO_DIR = path.resolve(__dirname, '../data/audio');
const VIDEO_LIBRARY_FILE = path.resolve(CONTENT_DIR, 'video_library.json');
const VIDEO_CERTS_FILE = path.resolve(CONTENT_DIR, 'video_certificates.json');

for (const dir of [CONTENT_DIR, VIDEOS_DIR, AUDIO_DIR]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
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

function slugify(input: string): string {
  return (
    String(input || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || `vid-${Date.now().toString(36)}`
  );
}

function normalizeTrafficSource(raw?: string | null): VideoTrafficSource {
  const v = String(raw || '').toLowerCase();
  if (v.includes('youtube') || v === 'yt') return 'YouTube';
  if (v.includes('spotify') || v.includes('podcast') || v === 'rss') return 'Spotify';
  if (v.includes('facebook') || v === 'fb') return 'Facebook';
  if (v.includes('tiktok') || v === 'tt') return 'TikTok';
  if (v.includes('telegram') || v === 'tg') return 'Telegram';
  return 'Direct';
}

function ensurePlayableSampleMp4(videoId: string, thumbPath: string, durationSec = 4): string {
  const safeId = videoId.replace(/[^a-zA-Z0-9_-]/g, '');
  const outMp4 = path.resolve(VIDEOS_DIR, `${safeId}.mp4`);
  if (fs.existsSync(outMp4) && fs.statSync(outMp4).size > 1024) {
    return `/media/videos/${safeId}.mp4`;
  }
  try {
    if (fs.existsSync(thumbPath)) {
      execFileSync(
        'ffmpeg',
        [
          '-y',
          '-loop',
          '1',
          '-i',
          thumbPath,
          '-f',
          'lavfi',
          '-i',
          'anullsrc=r=16000:cl=mono',
          '-t',
          String(durationSec),
          '-vf',
          'scale=640:360:force_original_aspect_ratio=decrease,pad=640:360:(ow-iw)/2:(oh-ih)/2',
          '-c:v',
          'libx264',
          '-pix_fmt',
          'yuv420p',
          '-c:a',
          'aac',
          '-shortest',
          '-movflags',
          '+faststart',
          outMp4,
        ],
        { stdio: 'ignore', timeout: 15_000 },
      );
      if (fs.existsSync(outMp4)) {
        return `/media/videos/${safeId}.mp4`;
      }
    }
  } catch {
    // Fallback to color lavfi clip
  }
  try {
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-f',
        'lavfi',
        '-i',
        `color=c=0x0B5D4B:s=640x360:d=${durationSec}`,
        '-f',
        'lavfi',
        '-i',
        'anullsrc=r=16000:cl=mono',
        '-t',
        String(durationSec),
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-shortest',
        '-movflags',
        '+faststart',
        outMp4,
      ],
      { stdio: 'ignore', timeout: 15_000 },
    );
  } catch {
    // Ignore if ffmpeg color fails
  }
  return `/media/videos/${safeId}.mp4`;
}

function extractWavFromVideoOrSynthesize(videoPath: string, episodeId: string): string {
  const safeEpId = episodeId.replace(/[^a-zA-Z0-9_-]/g, '');
  const outWav = path.resolve(AUDIO_DIR, `episode_${safeEpId}.wav`);
  if (fs.existsSync(videoPath)) {
    try {
      execFileSync(
        'ffmpeg',
        ['-y', '-i', videoPath, '-vn', '-acodec', 'pcm_s16le', '-ar', '16000', '-ac', '1', outWav],
        { stdio: 'ignore', timeout: 15_000 },
      );
      if (fs.existsSync(outWav) && fs.statSync(outWav).size > 256) {
        return `/media/audio/episode_${safeEpId}.wav`;
      }
    } catch {
      // Uploaded video may lack an audio stream; generate valid 2s PCM WAV below
    }
  }
  try {
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-f',
        'lavfi',
        '-i',
        'anullsrc=r=16000:cl=mono',
        '-t',
        '2',
        '-acodec',
        'pcm_s16le',
        outWav,
      ],
      { stdio: 'ignore', timeout: 10_000 },
    );
  } catch {
    // Ignore
  }
  return `/media/audio/episode_${safeEpId}.wav`;
}

function matchCourses(haystack: string, courseIds?: string[]): PodcastRelatedCourseLink[] {
  const h = haystack.toLowerCase();
  const matched: CatalogItem[] = [];
  if (Array.isArray(courseIds)) {
    for (const id of courseIds) {
      const f = SEED_CATALOG.find((c) => c.id === id);
      if (f && !matched.some((m) => m.id === f.id)) matched.push(f);
    }
  }
  for (const item of SEED_CATALOG) {
    if (item.category !== 'advanced_course') continue;
    const t = `${item.title} ${item.englishTitle || ''} ${item.standardRef}`.toLowerCase();
    if (
      ((h.includes('height') || h.includes('scaffold') || h.includes('مرتفع')) && t.includes('مرتفع')) ||
      ((h.includes('loto') || h.includes('lockout') || h.includes('electrical') || h.includes('permit')) &&
        (t.includes('تصاريح') || t.includes('كهرب'))) ||
      ((h.includes('fire') || h.includes('nfpa')) && t.includes('حرائق')) ||
      ((h.includes('confined') || h.includes('gas')) && t.includes('مغلقة')) ||
      ((h.includes('lift') || h.includes('crane')) && t.includes('رافعات'))
    ) {
      if (!matched.some((m) => m.id === item.id)) matched.push(item);
    }
  }
  if (matched.length === 0) {
    matched.push(...SEED_CATALOG.filter((c) => c.category === 'advanced_course').slice(0, 2));
  }
  return matched.slice(0, 3).map((c) => ({
    id: c.id,
    title: c.title,
    englishTitle: getEnglishCourseTitle(c),
    standardRef: c.standardRef,
    credentialCode: c.credentialCode,
    route: '/#catalog',
  }));
}

function matchStickers(haystack: string, stickerKeys?: string[]): PodcastRelatedStickerLink[] {
  const h = haystack.toLowerCase();
  const keys = new Set<string>(Array.isArray(stickerKeys) ? stickerKeys : []);
  if (h.includes('height') || h.includes('scaffold') || h.includes('سقال')) keys.add('working-at-height');
  if (h.includes('loto') || h.includes('electr') || h.includes('كهرب')) keys.add('electrical-safety');
  if (h.includes('confined') || h.includes('gas')) keys.add('confined-space');
  if (h.includes('fire') || h.includes('nfpa')) keys.add('fire-safety');
  if (h.includes('lift') || h.includes('crane')) keys.add('lifting-operations');
  if (h.includes('risk') || h.includes('jsa')) keys.add('risk-assessment');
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

function buildSeedVideos(originInput?: string): VideoAssetRecord[] {
  const origin = resolveDefaultOrigin(originInput);
  const heightsThumb = path.resolve(__dirname, '../src/assets/images/video_heights_training_1797324867935.jpg');
  const lotoThumb = path.resolve(__dirname, '../src/assets/images/video_loto_isolation_1797324869025.jpg');
  const craneThumb = path.resolve(__dirname, '../src/assets/images/crane_lifting_cover_1796554795334.jpg');

  const specs = [
    {
      videoId: 'vid-heights-01',
      title: 'فحص السقالات وأنظمة منع السقوط قبل العمل على المرتفعات',
      englishTitle: 'Working at Height & Scaffolding Pre-Shift Inspection',
      category: 'Working At Height',
      industry: 'Construction',
      standardRef: 'OSHA 1926 Subpart L · ANSI Z359',
      instructor: 'Eng. Tarek El-Menshawy',
      durationLabel: '14:20',
      thumbPath: heightsThumb,
      thumbnailUrl: '/media/video-thumbs/heights',
      summary:
        'Step-by-step field verification of scaffolding guardrails, base plate load distribution, scaffold tag status, and 100% tie-off harness anchorage under OSHA 1926.',
      transcript:
        'Welcome to Safe Era Video Intelligence. Working at height remains one of the highest-consequence construction exposures. Before any crew steps onto an elevated scaffold deck, three engineering verifications must be logged: first, confirm green scaffold inspection tag signed by a competent person within the shift window; second, verify continuous top guardrails at 42 inches, mid-rails, and toe boards; third, inspect dual-lanyard energy absorbers and overhead certified anchor points rated for 5,000 pounds per worker.',
      badgeName: 'Working At Height Verification Badge',
      badgeCode: 'WAH-VID-01',
      stickerKeys: ['working-at-height', 'risk-assessment'],
      courseIds: ['crs-adv-01'],
      views: 420,
      plays: 195,
      reads: 260,
      quizzes: 112,
      certs: 84,
      sources: { YouTube: 185, Spotify: 92, Facebook: 110, TikTok: 48, Telegram: 68, Direct: 75 },
    },
    {
      videoId: 'vid-loto-02',
      title: 'تطبيق قفل الطاقة LOTO وعزل القواطع الكهربائية قبل الصيانة',
      englishTitle: 'Electrical Isolation & Zero-Energy Verification (LOTO)',
      category: 'Lockout Tagout',
      industry: 'Manufacturing',
      standardRef: 'OSHA 1910.147 · NFPA 70E',
      instructor: 'Eng. Tarek El-Menshawy',
      durationLabel: '12:45',
      thumbPath: lotoThumb,
      thumbnailUrl: '/media/video-thumbs/loto',
      summary:
        'Practical demonstration of multi-energy isolation, personal padlock control, group lockboxes, and live-dead-live multimeter verification before switchgear servicing.',
      transcript:
        'In industrial maintenance, hazardous stored energy release often traces back to missed isolation verification rather than lack of locks. Follow Safe Era six-step LOTO verification: notify affected operators, shut down via normal stop, isolate primary disconnect, apply personal uniquely keyed padlock and warning tag, bleed hydraulic or capacitive residual energy, and execute a calibrated multimeter live-dead-live zero-energy test.',
      badgeName: 'LOTO Zero-Energy Specialist Badge',
      badgeCode: 'LOTO-VID-02',
      stickerKeys: ['electrical-safety', 'risk-assessment'],
      courseIds: ['crs-adv-06'],
      views: 365,
      plays: 164,
      reads: 215,
      quizzes: 98,
      certs: 71,
      sources: { YouTube: 150, Spotify: 78, Facebook: 88, TikTok: 34, Telegram: 64, Direct: 55 },
    },
    {
      videoId: 'vid-crane-03',
      title: 'إدارة عمليات الرفع الثقيل وحساب زوايا الصبّانات',
      englishTitle: 'Critical Crane Lifting Plans & Sling Tension Checks',
      category: 'Lifting Operations',
      industry: 'Oil & Gas',
      standardRef: 'OSHA 1926 Subpart CC · ISO 45001',
      instructor: 'Eng. Tarek El-Menshawy',
      durationLabel: '16:10',
      thumbPath: craneThumb,
      thumbnailUrl: '/media/video-thumbs/crane',
      summary:
        'Engineering briefing on crane outrigger bearing mats, exclusion zone barricades, anemometer wind limits, and sling angle tension multipliers during heavy lifts.',
      transcript:
        'Critical lift failures rarely stem from crane boom breakage alone; ground bearing failure under outriggers and underestimated sling angle tension are far more common. Always verify soil bearing pressure calculations, extend outriggers 100% onto engineered timber or steel mats, enforce barried swing radius exclusion zones, verify third-party load cell calibration, and halt suspended load work whenever wind gusts approach manufacturer thresholds.',
      badgeName: 'Critical Lifting & Rigging Badge',
      badgeCode: 'LO-VID-03',
      stickerKeys: ['lifting-operations', 'general-safety'],
      courseIds: ['crs-adv-04'],
      views: 310,
      plays: 142,
      reads: 184,
      quizzes: 79,
      certs: 59,
      sources: { YouTube: 132, Spotify: 66, Facebook: 74, TikTok: 29, Telegram: 51, Direct: 48 },
    },
  ];

  return specs.map((sp, index) => {
    const videoUrl = ensurePlayableSampleMp4(sp.videoId, sp.thumbPath, 4);
    const localVideoPath = path.resolve(VIDEOS_DIR, `${sp.videoId}.mp4`);
    const linkedEpisodeId = `ep-vid-${sp.videoId}`;
    const audioUrl = extractWavFromVideoOrSynthesize(localVideoPath, linkedEpisodeId);
    const courses = matchCourses(`${sp.title} ${sp.englishTitle} ${sp.summary}`, sp.courseIds);
    const stickers = matchStickers(`${sp.title} ${sp.englishTitle} ${sp.summary}`, sp.stickerKeys);

    const safeQuestions: QuizQuestion[] = [
      {
        id: `${sp.videoId}-q1`,
        question: `According to "${sp.englishTitle}", what engineering verification must be completed prior to work?`,
        options: [
          `Verify physical controls and permit compliance under ${sp.standardRef}`,
          'Skip pre-shift inspection if the task takes under 15 minutes',
          'Rely solely on verbal confirmation without physical barriers or tags',
          'Disable interlocks during urgent turnaround windows',
        ],
        correctIndex: 0,
        explanation: `Physical verification and documented controls under ${sp.standardRef} are mandatory before exposure.`,
        referencePoint: sp.standardRef,
      },
      {
        id: `${sp.videoId}-q2`,
        question: `Which Safe Era Helmet Sticker competency directly corresponds to "${sp.englishTitle}"?`,
        options: [
          `${stickers[0]?.code || 'GS-01'} — ${stickers[0]?.name || 'General Safety'}`,
          'Unverified temporary site pass',
          'Office administration badge',
          'Non-technical visitor wristband',
        ],
        correctIndex: 0,
        explanation: `Completing this training links cleanly to the ${stickers[0]?.name || 'General Safety'} competency pathway.`,
        referencePoint: sp.standardRef,
      },
    ];

    const record: VideoAssetRecord = {
      videoId: sp.videoId,
      slug: slugify(sp.englishTitle),
      title: sp.title,
      englishTitle: sp.englishTitle,
      category: sp.category,
      industry: sp.industry,
      standardRef: sp.standardRef,
      instructor: sp.instructor,
      durationLabel: sp.durationLabel,
      videoUrl,
      thumbnailUrl: sp.thumbnailUrl,
      audioUrl,
      transcript: sp.transcript,
      summary: sp.summary,
      learningSummary: `${sp.summary} Designed for field supervisors and HSE engineers to translate ${sp.standardRef} requirements into repeatable pre-shift inspections.`,
      keyTakeaways: [
        `Pre-shift physical verification is required before activating high-risk tasks (${sp.standardRef}).`,
        'Documented permits, competent person sign-offs, and barricaded exclusion zones eliminate single-point human error.',
        `Direct competency alignment with Safe Era ${courses[0]?.englishTitle || 'Core Safety'} & ${stickers[0]?.code || 'GS-01'} sticker.`,
      ],
      learningObjectives: [
        `Identify primary root causes and failure modes covered in ${sp.englishTitle}.`,
        `Execute pre-task inspection checklists aligned with ${sp.standardRef}.`,
        'Earn completion verification badge and progress toward official Safe Era certification.',
      ],
      relatedCourses: courses,
      relatedStickers: stickers,
      relatedHelmetCompetencies: [
        `${sp.category} Field Verification`,
        `${sp.standardRef} Inspection Readiness`,
        `Hazard Recognition (${sp.industry})`,
      ],
      podcastIntegration: {
        episodeId: linkedEpisodeId,
        episodePath: `/podcast/${linkedEpisodeId}`,
        rssFeedUrl: `${origin}/podcast/rss.xml`,
        episodeSummary: sp.summary,
        spotifyStatus: 'Distributed via RSS',
      },
      youtubeIntegration: {
        title: `${sp.englishTitle} | Safe Era HSE Video Intelligence`,
        description: `${sp.summary}\n\nWatch Full Lesson & Take Quiz on Safe Era:\n${origin}/video/${sp.videoId}?utm_source=youtube&utm_medium=video_funnel\n\nListen on Safe Era Podcast RSS:\n${origin}/podcast/${linkedEpisodeId}\n\nRelated Certification:\n${courses[0]?.englishTitle || 'Safe Era HSE Course'} (${origin}/#catalog)`,
        tags: ['Safe Era', sp.category, sp.industry, sp.standardRef, 'Occupational Safety', 'HSE Training'],
        hashtags: ['#SafeEra', '#WorkplaceSafety', '#HSE', `#${sp.category.replace(/\s+/g, '')}`],
        safeEraLinks: [
          `${origin}/video/${sp.videoId}?utm_source=youtube`,
          `${origin}/podcast/${linkedEpisodeId}`,
          `${origin}/#catalog`,
        ],
        youtubeVideoId: null,
        publishStatus: 'Metadata Ready',
      },
      contentGeneration: {
        articleTitle: `${sp.englishTitle}: Field Briefing & Preventive Controls`,
        articleBody: `## Overview\n${sp.summary}\n\n## Key Engineering Takeaways\n- Verify physical barriers and equipment integrity under ${sp.standardRef}.\n- Complete full pre-shift toolbox briefing and competency verification.\n\n## Full Transcript\n${sp.transcript}`,
        facebookPost: {
          headline: `🎥 Safe Era Video Briefing: ${sp.englishTitle}`,
          summary: `${sp.summary} Watch the complete lesson, take the competency quiz, and earn your verification badge on Safe Era.`,
          curiosityTrigger: `Includes extracted podcast audio, full transcript, and ${stickers[0]?.code || 'GS-01'} sticker pathway.`,
          ctaLabel: 'Watch Video & Take Quiz on Safe Era',
          targetUrl: `${origin}/video/${sp.videoId}?utm_source=facebook&utm_medium=video_funnel`,
        },
        telegramAlert: [
          `🎥 *فيديو تدريبي جديد من Safe Era — ${sp.category}*`,
          `*${sp.title}*`,
          sp.summary,
          `🎧 متاح أيضاً كحلقة بودكاست عبر الخلاصة الرسمية.`,
          `🔗 شاهد الفيديو واحصل على شارة الاجتياز: ${origin}/video/${sp.videoId}?utm_source=telegram`,
        ].join('\n'),
        newsFeedContentId: `cnt-vid-${sp.videoId}`,
      },
      learningSystem: {
        quizTitle: `Competency Verification Quiz: ${sp.englishTitle}`,
        questions: safeQuestions,
        completionBadge: {
          badgeId: `bdg-${sp.videoId}`,
          badgeName: sp.badgeName,
          badgeCode: sp.badgeCode,
        },
        certificateTemplate: {
          certificateCodePrefix: `SE-VID-${sp.videoId.toUpperCase()}`,
          credentialTitle: `${sp.englishTitle} Verification Certificate`,
          hoursCredited: 1,
        },
      },
      analytics: {
        videoViews: sp.views,
        podcastPlays: sp.plays,
        articleReads: sp.reads,
        quizCompletions: sp.quizzes,
        certificatesIssued: sp.certs,
        trafficSources: sp.sources,
      },
      pipelineSteps: [
        { step: 'Upload Video', status: 'Completed', outputRef: sp.videoId },
        { step: 'Store Video', status: 'Completed', outputRef: videoUrl },
        { step: 'Generate Transcript', status: 'Completed', outputRef: `${sp.transcript.length} chars` },
        { step: 'Extract Audio', status: 'Completed', outputRef: audioUrl },
        { step: 'Create Podcast Episode', status: 'Completed', outputRef: `/podcast/${linkedEpisodeId}` },
        { step: 'Generate Article', status: 'Completed', outputRef: '/news' },
        { step: 'Generate Learning Summary', status: 'Completed', outputRef: `${safeQuestions.length} quiz items` },
        { step: 'Generate Facebook Teaser', status: 'Completed', outputRef: 'Teaser Ready' },
        { step: 'Generate Telegram Post', status: 'Completed', outputRef: 'Alert Ready' },
        { step: 'Publish To YouTube', status: 'Ready', outputRef: 'YouTube Metadata Ready' },
      ],
      createdAt: new Date(Date.UTC(2026, 11, 10 + index, 10, 0, 0)).toISOString(),
    };

    // Ensure linked Podcast Episode exists in Phase 8.7A Master Hub & RSS Feed!
    createPodcastEpisode(
      {
        episodeId: linkedEpisodeId,
        title: sp.title,
        englishTitle: sp.englishTitle,
        summary: sp.summary,
        summaryEn: sp.summary,
        transcript: sp.transcript,
        audioUrl,
        durationLabel: sp.durationLabel,
        category: 'free_podcast',
        host: sp.instructor,
        standardRef: sp.standardRef,
        relatedCourseIds: sp.courseIds,
        relatedStickerKeys: sp.stickerKeys,
        quizQuestions: safeQuestions,
      },
      origin,
    );

    return record;
  });
}

function readStoredVideos(originInput?: string): VideoAssetRecord[] {
  if (fs.existsSync(VIDEO_LIBRARY_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(VIDEO_LIBRARY_FILE, 'utf-8')) as VideoAssetRecord[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch {
      // Fallback to seed below
    }
  }
  const seeded = buildSeedVideos(originInput);
  fs.writeFileSync(VIDEO_LIBRARY_FILE, JSON.stringify(seeded, null, 2), 'utf-8');
  return seeded;
}

function writeStoredVideos(videos: VideoAssetRecord[]): void {
  fs.writeFileSync(VIDEO_LIBRARY_FILE, JSON.stringify(videos, null, 2), 'utf-8');
}

export function readVideoCertificates(): VideoIssuedCertificate[] {
  if (!fs.existsSync(VIDEO_CERTS_FILE)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(VIDEO_CERTS_FILE, 'utf-8')) as VideoIssuedCertificate[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getVideoCenterSummary(originInput?: string): VideoCenterSummary {
  const videos = readStoredVideos(originInput).sort((a, b) =>
    String(b.createdAt).localeCompare(String(a.createdAt)),
  );
  const trafficSources: Record<VideoTrafficSource, number> = {
    YouTube: 0,
    Spotify: 0,
    Facebook: 0,
    TikTok: 0,
    Telegram: 0,
    Direct: 0,
  };
  let videoViews = 0;
  let podcastPlays = 0;
  let articleReads = 0;
  let quizCompletions = 0;
  let certificatesIssued = 0;

  for (const v of videos) {
    videoViews += v.analytics.videoViews || 0;
    podcastPlays += v.analytics.podcastPlays || 0;
    articleReads += v.analytics.articleReads || 0;
    quizCompletions += v.analytics.quizCompletions || 0;
    certificatesIssued += v.analytics.certificatesIssued || 0;
    trafficSources.YouTube += v.analytics.trafficSources?.YouTube || 0;
    trafficSources.Spotify += v.analytics.trafficSources?.Spotify || 0;
    trafficSources.Facebook += v.analytics.trafficSources?.Facebook || 0;
    trafficSources.TikTok += v.analytics.trafficSources?.TikTok || 0;
    trafficSources.Telegram += v.analytics.trafficSources?.Telegram || 0;
    trafficSources.Direct += v.analytics.trafficSources?.Direct || 0;
  }

  return {
    videos,
    totals: {
      totalVideos: videos.length,
      videoViews,
      podcastPlays,
      articleReads,
      quizCompletions,
      certificatesIssued,
      trafficSources,
    },
  };
}

export function getVideoById(videoId: string, originInput?: string): VideoAssetRecord | null {
  const videos = readStoredVideos(originInput);
  return videos.find((v) => v.videoId === videoId || v.slug === videoId) || null;
}

export interface ProcessUploadedVideoInput {
  videoId?: string;
  title: string;
  englishTitle?: string;
  category?: string;
  industry?: string;
  standardRef?: string;
  instructor?: string;
  durationLabel?: string;
  summary: string;
  transcript: string;
  videoBase64?: string;
  videoUrl?: string;
  relatedCourseIds?: string[];
  relatedStickerKeys?: string[];
  publishNewsFeed?: boolean;
  publishTarget?: PublishTarget;
  publishToTikTok?: boolean;
  tiktokPrivacyLevel?: TikTokPrivacyLevel;
  adminEmail?: string;
}

export async function processUploadedVideo(
  input: ProcessUploadedVideoInput,
  originInput?: string,
): Promise<VideoAssetRecord> {
  const origin = resolveDefaultOrigin(originInput);
  const existing = readStoredVideos(origin);
  const videoId = input.videoId?.trim() || `vid-${Date.now().toString(36)}`;
  const safeId = videoId.replace(/[^a-zA-Z0-9_-]/g, '');

  let storedVideoUrl = String(input.videoUrl || '').trim();
  const diskVideoPath = path.resolve(VIDEOS_DIR, `${safeId}.mp4`);

  if (input.videoBase64 && input.videoBase64.length > 100) {
    const cleanB64 = input.videoBase64.replace(/^data:video\/[a-zA-Z0-9.+-]+;base64,/, '');
    fs.writeFileSync(diskVideoPath, Buffer.from(cleanB64, 'base64'));
    storedVideoUrl = `/media/videos/${safeId}.mp4`;
  } else if (!storedVideoUrl) {
    const defaultThumb = path.resolve(
      __dirname,
      '../src/assets/images/video_heights_training_1797324867935.jpg',
    );
    storedVideoUrl = ensurePlayableSampleMp4(safeId, defaultThumb, 4);
  }

  const linkedEpisodeId = `ep-${safeId}`;
  const audioUrl = extractWavFromVideoOrSynthesize(diskVideoPath, linkedEpisodeId);

  const engTitle = input.englishTitle?.trim() || input.title.trim();
  const standardRef = input.standardRef?.trim() || 'OSHA · ISO 45001';
  const category = input.category?.trim() || 'Safety Training';
  const industry = input.industry?.trim() || 'Construction';
  const instructor = input.instructor?.trim() || 'Eng. Tarek El-Menshawy';
  const durationLabel = input.durationLabel?.trim() || '12:00';
  const hay = `${input.title} ${engTitle} ${category} ${input.summary} ${input.transcript}`;

  const courses = matchCourses(hay, input.relatedCourseIds);
  const stickers = matchStickers(hay, input.relatedStickerKeys);

  const questions: QuizQuestion[] = [
    {
      id: `${safeId}-q1`,
      question: `What critical verification step is emphasized in "${engTitle}" under ${standardRef}?`,
      options: [
        `Complete physical hazard control verification and authorization under ${standardRef}`,
        'Proceed directly without pre-task verification',
        'Rely on verbal assumptions instead of physical barriers',
        'Skip post-shift inspection checks',
      ],
      correctIndex: 0,
      explanation: `Every Safe Era lesson enforces physical control checks aligned with ${standardRef}.`,
      referencePoint: standardRef,
    },
    {
      id: `${safeId}-q2`,
      question: `Which Helmet Safety Sticker competency aligns with "${engTitle}"?`,
      options: [
        `${stickers[0]?.code || 'GS-01'} — ${stickers[0]?.name || 'General Safety'}`,
        'General office stationery pass',
        'Unverified contractor badge',
        'None of the above',
      ],
      correctIndex: 0,
      explanation: `Passing this video assessment advances readiness for ${stickers[0]?.name || 'General Safety'}.`,
      referencePoint: standardRef,
    },
  ];

  // 1. Automatically create linked Podcast Episode & RSS entry (Phase 8.7A integration)
  const createdEp = createPodcastEpisode(
    {
      episodeId: linkedEpisodeId,
      title: input.title.trim(),
      englishTitle: engTitle,
      summary: input.summary.trim(),
      summaryEn: input.summary.trim(),
      transcript: input.transcript.trim(),
      audioUrl,
      durationLabel,
      category: 'free_podcast',
      host: instructor,
      standardRef,
      relatedCourseIds: courses.map((c) => c.id),
      relatedStickerKeys: stickers.map((s) => s.key),
      quizQuestions: questions,
    },
    origin,
  );

  const sentences = input.transcript
    .split(/[.!؟\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 15);
  const keyTakeaways =
    sentences.slice(0, 3).length > 0
      ? sentences.slice(0, 3)
      : [
          `Apply engineering controls under ${standardRef} before starting ${category} activities.`,
          `Integrate ${courses[0]?.englishTitle || 'Safe Era Training'} into pre-shift crew briefings.`,
        ];

  const learningObjectives = [
    `Understand core hazard controls covered in ${engTitle}.`,
    `Verify site readiness in accordance with ${standardRef}.`,
    `Pass the Safe Era competency quiz and unlock the ${stickers[0]?.code || 'GS-01'} verification badge.`,
  ];

  const articleTitle = `${engTitle}: Video Learning Digest & Controls`;
  const articleBody = [
    `## Learning Summary`,
    input.summary.trim(),
    '',
    `## Key Takeaways`,
    ...keyTakeaways.map((k) => `- ${k}`),
    '',
    `## Linked Safe Era Training`,
    ...courses.map((c) => `- ${c.englishTitle} (${c.credentialCode})`),
    '',
    `## Full Transcript`,
    input.transcript.trim(),
  ].join('\n');

  let newsFeedContentId = `cnt-vid-${safeId}`;
  if (input.publishNewsFeed !== false) {
    try {
      const pub = await publishContentItem(
        {
          title: engTitle,
          contentType: 'Learning Article',
          summary: input.summary.trim(),
          contentBody: articleBody,
          publishTarget: input.publishTarget || 'Platform Only',
          country: 'Global',
          industry: 'Public Safety',
          severity: 'Advisory',
          featured: false,
          bannerTheme: 'navy',
          status: 'published',
          facebookPosted: false,
          authorEmail: input.adminEmail || 'admin',
        },
        input.adminEmail || 'admin',
      );
      newsFeedContentId = pub.item.contentId;
    } catch {
      // If Facebook publishTarget was requested without creds, preserve platform article creation gracefully
    }
  }

  const record: VideoAssetRecord = {
    videoId: safeId,
    slug: slugify(engTitle),
    title: input.title.trim(),
    englishTitle: engTitle,
    category,
    industry,
    standardRef,
    instructor,
    durationLabel,
    videoUrl: storedVideoUrl,
    thumbnailUrl: '/media/video-thumbs/heights',
    audioUrl,
    transcript: input.transcript.trim(),
    summary: input.summary.trim(),
    learningSummary: `${input.summary.trim()} Linked to ${courses[0]?.englishTitle || 'Safe Era Core Safety'} and ${stickers[0]?.code || 'GS-01'} verification.`,
    keyTakeaways,
    learningObjectives,
    relatedCourses: courses,
    relatedStickers: stickers,
    relatedHelmetCompetencies: [
      `${category} Site Inspection`,
      `${standardRef} Compliance Verification`,
    ],
    podcastIntegration: {
      episodeId: createdEp.episodeId,
      episodePath: `/podcast/${createdEp.episodeId}`,
      rssFeedUrl: `${origin}/podcast/rss.xml`,
      episodeSummary: createdEp.summary,
      spotifyStatus: 'Distributed via RSS',
    },
    youtubeIntegration: {
      title: `${engTitle} | Safe Era Occupational Safety`,
      description: `${input.summary.trim()}\n\nTake the Competency Quiz & Earn Your Certificate on Safe Era:\n${origin}/video/${safeId}?utm_source=youtube&utm_medium=video_funnel\n\nListen to the Extracted Podcast Episode:\n${origin}/podcast/${createdEp.episodeId}\n\nRelated Courses: ${origin}/#catalog`,
      tags: ['Safe Era', category, industry, standardRef, 'Safety Training'],
      hashtags: ['#SafeEra', '#HSE', '#OccupationalSafety', `#${category.replace(/\s+/g, '')}`],
      safeEraLinks: [
        `${origin}/video/${safeId}?utm_source=youtube`,
        `${origin}/podcast/${createdEp.episodeId}`,
        `${origin}/#catalog`,
      ],
      youtubeVideoId: null,
      publishStatus: 'Metadata Ready',
    },
    tiktokIntegration: {
      title: `${engTitle} | Safe Era Safety`,
      caption: `${input.summary.trim()} Watch full module & earn badge: ${origin}/video/${safeId}?utm_source=tiktok`,
      privacyLevel: input.tiktokPrivacyLevel === 'PUBLIC_TO_EVERYONE' ? 'PUBLIC_TO_EVERYONE' : 'SELF_ONLY',
      publishStatus: 'Metadata Ready',
      tiktokPublishId: null,
      lastError: null,
      publishedAt: null,
    },
    contentGeneration: {
      articleTitle,
      articleBody,
      facebookPost: {
        headline: `🎥 New Safe Era Training Video: ${engTitle}`,
        summary: `${input.summary.trim().slice(0, 180)} — Complete the quiz inside Safe Era to earn your verification badge.`,
        curiosityTrigger: `Includes extracted podcast audio, full transcript, and ${stickers[0]?.code || 'GS-01'} sticker link.`,
        ctaLabel: 'Watch Video & Earn Badge on Safe Era',
        targetUrl: `${origin}/video/${safeId}?utm_source=facebook&utm_medium=video_funnel`,
      },
      telegramAlert: [
        `🎥 *فيديو تدريبي جديد على Safe Era*`,
        `*${input.title.trim()}*`,
        input.summary.trim(),
        `🎧 تم تحويل الصوت تلقائياً إلى حلقة بودكاست: ${origin}/podcast/${createdEp.episodeId}`,
        `🎓 شاهد الفيديو واجتز الاختبار: ${origin}/video/${safeId}?utm_source=telegram`,
      ].join('\n'),
      newsFeedContentId,
    },
    learningSystem: {
      quizTitle: `Video Quiz: ${engTitle}`,
      questions,
      completionBadge: {
        badgeId: `bdg-${safeId}`,
        badgeName: `${category} Video Verification Badge`,
        badgeCode: `${stickers[0]?.code || 'SE'}-VID`,
      },
      certificateTemplate: {
        certificateCodePrefix: `SE-VID-${safeId.toUpperCase().slice(0, 10)}`,
        credentialTitle: `${engTitle} Completion Certificate`,
        hoursCredited: 1,
      },
    },
    analytics: {
      videoViews: 1,
      podcastPlays: 0,
      articleReads: 1,
      quizCompletions: 0,
      certificatesIssued: 0,
      trafficSources: {
        YouTube: 0,
        Spotify: 0,
        Facebook: 0,
        TikTok: 0,
        Telegram: 0,
        Direct: 1,
      },
    },
    pipelineSteps: [
      { step: 'Upload Video', status: 'Completed', outputRef: safeId },
      { step: 'Store Video', status: 'Completed', outputRef: storedVideoUrl },
      { step: 'Generate Transcript', status: 'Completed', outputRef: `${input.transcript.length} chars` },
      { step: 'Extract Audio', status: 'Completed', outputRef: audioUrl },
      { step: 'Create Podcast Episode', status: 'Completed', outputRef: `/podcast/${createdEp.episodeId}` },
      { step: 'Generate Article', status: 'Completed', outputRef: newsFeedContentId },
      { step: 'Generate Learning Summary', status: 'Completed', outputRef: `${questions.length} quiz items` },
      { step: 'Generate Facebook Teaser', status: 'Completed', outputRef: 'Teaser Funnel Ready' },
      { step: 'Generate Telegram Post', status: 'Completed', outputRef: 'Telegram Alert Ready' },
      { step: 'Publish To YouTube', status: 'Ready', outputRef: 'YouTube Metadata Ready' },
    ],
    createdAt: new Date().toISOString(),
  };

  if (input.publishToTikTok) {
    const ttRes = await publishVideoToTikTok({
      videoId: safeId,
      title: engTitle,
      caption: input.summary.trim(),
      videoUrl: storedVideoUrl,
      videoFilePath: fs.existsSync(diskVideoPath) ? diskVideoPath : undefined,
      privacyLevel: input.tiktokPrivacyLevel || 'SELF_ONLY',
    });
    record.tiktokIntegration = {
      title: `${engTitle} | Safe Era Safety`,
      caption: `${input.summary.trim()} Watch full module & earn badge: ${origin}/video/${safeId}?utm_source=tiktok`,
      privacyLevel: ttRes.privacyLevel,
      publishStatus: ttRes.success ? 'Published' : 'Failed',
      tiktokPublishId: ttRes.publishId || null,
      lastError: ttRes.error || null,
      publishedAt: ttRes.success ? new Date().toISOString() : null,
    };
  }

  const next = [record, ...existing.filter((v) => v.videoId !== safeId)];
  writeStoredVideos(next);
  return record;
}

export async function generateAiVideoIntelligence(params: {
  title: string;
  summary: string;
  transcript?: string;
  category?: string;
  standardRef?: string;
}): Promise<{
  englishTitle: string;
  transcript: string;
  learningSummary: string;
  keyTakeaways: string[];
  learningObjectives: string[];
  youtubeTitle: string;
  youtubeDescription: string;
  youtubeTags: string[];
  facebookHeadline: string;
  facebookSummary: string;
  telegramAlert: string;
}> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment secrets.');
  }
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const prompt = `
You are the Safe Era Occupational Safety Video Intelligence Producer.
Generate educational, non-graphic, non-fear-based training assets for this safety video.

Title: ${params.title}
Category: ${params.category || 'Safety Training'}
Standard: ${params.standardRef || 'OSHA · ISO 45001'}
Summary: ${params.summary}
Notes / Transcript Draft: ${(params.transcript || params.summary).slice(0, 2500)}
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
          transcript: { type: Type.STRING },
          learningSummary: { type: Type.STRING },
          keyTakeaways: { type: Type.ARRAY, items: { type: Type.STRING } },
          learningObjectives: { type: Type.ARRAY, items: { type: Type.STRING } },
          youtubeTitle: { type: Type.STRING },
          youtubeDescription: { type: Type.STRING },
          youtubeTags: { type: Type.ARRAY, items: { type: Type.STRING } },
          facebookHeadline: { type: Type.STRING },
          facebookSummary: { type: Type.STRING },
          telegramAlert: { type: Type.STRING },
        },
        required: [
          'englishTitle',
          'transcript',
          'learningSummary',
          'keyTakeaways',
          'learningObjectives',
          'youtubeTitle',
          'youtubeDescription',
          'youtubeTags',
          'facebookHeadline',
          'facebookSummary',
          'telegramAlert',
        ],
      },
    },
  });

  return JSON.parse((response.text || '{}').trim());
}

export function recordVideoAnalyticsEvent(params: {
  videoId: string;
  eventType: 'video_view' | 'podcast_play' | 'article_read';
  utmSource?: string | null;
}): VideoAssetRecord | null {
  const videos = readStoredVideos();
  const idx = videos.findIndex((v) => v.videoId === params.videoId);
  if (idx === -1) return null;

  const v = videos[idx];
  if (params.eventType === 'video_view') v.analytics.videoViews += 1;
  if (params.eventType === 'podcast_play') v.analytics.podcastPlays += 1;
  if (params.eventType === 'article_read') v.analytics.articleReads += 1;

  if (params.utmSource) {
    const src = normalizeTrafficSource(params.utmSource);
    v.analytics.trafficSources[src] = (v.analytics.trafficSources[src] || 0) + 1;
  }

  videos[idx] = v;
  writeStoredVideos(videos);
  return v;
}

export function submitVideoQuizAndIssueCertificate(params: {
  videoId: string;
  learnerName: string;
  answers: number[];
}): {
  passed: boolean;
  scorePct: number;
  correctCount: number;
  totalQuestions: number;
  certificate: VideoIssuedCertificate | null;
  video: VideoAssetRecord;
} {
  const videos = readStoredVideos();
  const idx = videos.findIndex((v) => v.videoId === params.videoId);
  if (idx === -1) {
    throw new Error(`Video ${params.videoId} not found.`);
  }
  const video = videos[idx];
  const questions = video.learningSystem.questions || [];
  let correctCount = 0;
  questions.forEach((q, i) => {
    if (params.answers[i] === q.correctIndex) correctCount += 1;
  });
  const totalQuestions = Math.max(1, questions.length);
  const scorePct = Math.round((correctCount / totalQuestions) * 100);
  const passed = scorePct >= 50;

  video.analytics.quizCompletions += 1;
  let certificate: VideoIssuedCertificate | null = null;
  if (passed) {
    video.analytics.certificatesIssued += 1;
    certificate = {
      certificateId: `${video.learningSystem.certificateTemplate.certificateCodePrefix}-${Date.now().toString(36).toUpperCase()}`,
      videoId: video.videoId,
      videoTitle: video.englishTitle,
      learnerName: params.learnerName.trim() || 'Safe Era Learner',
      scorePct,
      badgeName: video.learningSystem.completionBadge.badgeName,
      badgeCode: video.learningSystem.completionBadge.badgeCode,
      issuedAt: new Date().toISOString(),
    };
    const certs = readVideoCertificates();
    certs.unshift(certificate);
    fs.writeFileSync(VIDEO_CERTS_FILE, JSON.stringify(certs.slice(0, 200), null, 2), 'utf-8');
  }

  videos[idx] = video;
  writeStoredVideos(videos);

  return {
    passed,
    scorePct,
    correctCount,
    totalQuestions,
    certificate,
    video,
  };
}

export function markYoutubePublished(videoId: string, youtubeVideoId?: string): VideoAssetRecord | null {
  const videos = readStoredVideos();
  const idx = videos.findIndex((v) => v.videoId === videoId);
  if (idx === -1) return null;

  const v = videos[idx];
  v.youtubeIntegration.publishStatus = 'Published';
  v.youtubeIntegration.youtubeVideoId = youtubeVideoId || `YT-${v.videoId.toUpperCase()}`;
  v.pipelineSteps = v.pipelineSteps.map((s) =>
    s.step === 'Publish To YouTube'
      ? { ...s, status: 'Completed', outputRef: v.youtubeIntegration.youtubeVideoId || 'Published' }
      : s,
  );
  videos[idx] = v;
  writeStoredVideos(videos);
  return v;
}

export async function publishExistingVideoToTikTok(
  videoId: string,
  privacyLevel: TikTokPrivacyLevel = 'SELF_ONLY',
  originInput?: string,
): Promise<{
  video: VideoAssetRecord;
  tiktokResult: { success: boolean; publishId?: string; privacyLevel: TikTokPrivacyLevel; error?: string };
} | null> {
  const origin = resolveDefaultOrigin(originInput);
  const videos = readStoredVideos(origin);
  const idx = videos.findIndex((v) => v.videoId === videoId);
  if (idx === -1) return null;

  const v = videos[idx];
  const diskCandidate = path.resolve(VIDEOS_DIR, `${v.videoId}.mp4`);
  const tiktokResult = await publishVideoToTikTok({
    videoId: v.videoId,
    title: v.englishTitle || v.title,
    caption: v.summary,
    videoUrl: v.videoUrl,
    videoFilePath: fs.existsSync(diskCandidate) ? diskCandidate : undefined,
    privacyLevel,
  });

  v.tiktokIntegration = {
    title: `${v.englishTitle || v.title} | Safe Era Safety`,
    caption: `${v.summary} ${origin}/video/${v.videoId}?utm_source=tiktok`,
    privacyLevel: tiktokResult.privacyLevel,
    publishStatus: tiktokResult.success ? 'Published' : 'Failed',
    tiktokPublishId: tiktokResult.publishId || null,
    lastError: tiktokResult.error || null,
    publishedAt: tiktokResult.success ? new Date().toISOString() : null,
  };

  videos[idx] = v;
  writeStoredVideos(videos);
  return { video: v, tiktokResult };
}

export function deleteVideoAsset(videoId: string): boolean {
  const videos = readStoredVideos();
  const next = videos.filter((v) => v.videoId !== videoId);
  if (next.length === videos.length) return false;
  writeStoredVideos(next);
  return true;
}

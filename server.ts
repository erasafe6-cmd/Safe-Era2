import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { SEED_CATALOG } from './src/data/seedCatalog.ts';
import {
  STANDARD_CATEGORIES,
  type StandardCategoryId,
  type StandardClause,
} from './src/data/standardsLibrary.ts';
import { createIncidentsRouter } from './server/safety-intelligence/routes/incidents.ts';
import { createTickerRouter } from './server/safety-intelligence/routes/ticker.ts';
import { startNewsCollectorJob } from './server/safety-intelligence/jobs/newsCollector.ts';
import { listIncidents } from './server/safety-intelligence/database/database.ts';
import {
  getAggregatedJobsSnapshot,
  importJobsFromLegalUrl,
  listJobBackupSnapshots,
  readImportRunHistory,
  readJobMigrationReport,
  rollbackJobsToBackup,
  runAutomatedJobAggregation,
  runEgyptGulfJobsMigration,
  startAutomatedJobAggregatorCron,
} from './server/jobAggregator.ts';
import {
  readContentCache,
  publishContentItem,
  recordContentInteraction,
  auditFacebookConnection,
  runLiveFacebookPublishingTest,
  syncLiveFacebookEngagement,
  updateAdminContentItem,
  getIntelligenceDashboardSummary,
  readContentTemplates,
  updateContentTemplate,
} from './server/contentPublisher.ts';
import {
  getPopulationStatus,
  runAutomatedSafetyPopulation,
  startAutomatedSafetyPopulationCron,
} from './server/automatedSafetyPopulation.ts';
import {
  approveAiWriterDraft,
  generateAiWriterPackage,
  getAiWriterAnalyticsSummary,
  publishAiWriterDraft,
  readAiWriterDrafts,
  saveAiWriterDraft,
} from './server/aiContentWriter.ts';
import {
  analyzeSafetyResearchInput,
  askSafetyResearchCopilot,
  getResearchAnalyticsSummary,
  incrementResearchView,
  publishResearchToContentCenter,
  readResearchLibrary,
} from './server/aiSafetyResearch.ts';
import {
  askPredictiveRiskCopilot,
  buildPredictiveRiskSnapshot,
  generateAiExecutiveOrCampaign,
  publishRiskTrendOneClick,
  recordCampaignClick,
} from './server/predictiveRiskEngine.ts';
import {
  createPodcastEpisode,
  deletePodcastEpisode,
  generateAiPodcastDistributionPackage,
  generatePodcastRssXml,
  getPodcastEpisodeById,
  getPodcastHubSummary,
  incrementEpisodePlayCount,
  publishPodcastEpisodeDistribution,
  publishPodcastEpisodeToYouTube,
  updatePodcastEpisodeAudio,
} from './server/podcastHubEngine.ts';
import { generateAndPersistPodcastAudio } from './server/podcastAudioEngine.ts';
import {
  deleteVideoAsset,
  generateAiVideoIntelligence,
  getVideoById,
  getVideoCenterSummary,
  markYoutubePublished,
  processUploadedVideo,
  publishExistingVideoToTikTok,
  readVideoCertificates,
  recordVideoAnalyticsEvent,
  submitVideoQuizAndIssueCertificate,
} from './server/videoIntelligenceEngine.ts';
import { AUTOMATED_SOURCE_REGISTRY } from './src/services/safetyIntelligenceService.ts';
import {
  getPublisherSettings,
  savePublisherSettings,
  saveChannelCredentials,
  resolveChannelCredentials,
  exchangeTikTokAuthorizationCode,
  testChannelConnection,
  getPublishingLogs,
  getOwnerDashboardSummary,
  toggleChannelConnection,
  getElevenLabsStatus,
  saveElevenLabsCredentials,
  testElevenLabsConnection,
  type SupportedPublisherChannel,
} from './server/publisherSettingsEngine.ts';
import {
  TIKTOK_CALLBACK_PATH,
  TIKTOK_STATE_COOKIE_NAME,
  consumeTikTokOAuthState,
  createTikTokOAuthState,
  getTikTokRedirectUri,
  parseCookies,
  renderTikTokOAuthCallbackHtml,
} from './server/oauthHelpers.ts';
import type { PodcastGeminiVoiceName, PodcastVoiceSource } from './src/types/platform.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const OWNER_EMAIL = 'knightsacademy3@gmail.com';
const ADMIN_EMAILS = new Set(['erasafe6@gmail.com', OWNER_EMAIL]);
const PORT = 3000;
const AUDIO_DIR = path.resolve(__dirname, 'data', 'audio');
const STUDY_PACKS_DIR = path.resolve(__dirname, 'data', 'study-packs');
const STANDARDS_DIR = path.resolve(__dirname, 'data', 'standards');
const IMAGES_DIR = path.resolve(__dirname, 'data', 'images');
const VIDEOS_DIR = path.resolve(__dirname, 'data', 'videos');
const CUSTOM_CLAUSES_FILE = path.resolve(STANDARDS_DIR, 'custom_clauses.json');
fs.mkdirSync(AUDIO_DIR, { recursive: true });
fs.mkdirSync(STUDY_PACKS_DIR, { recursive: true });
fs.mkdirSync(STANDARDS_DIR, { recursive: true });
fs.mkdirSync(IMAGES_DIR, { recursive: true });
fs.mkdirSync(VIDEOS_DIR, { recursive: true });
fs.mkdirSync(IMAGES_DIR, { recursive: true });

const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
const firebaseConfig = fs.existsSync(firebaseConfigPath)
  ? JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8'))
  : { apiKey: '' };

function getAiClients() {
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
  const ttsAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return { ai, ttsAi };
}

interface VerifiedUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
}

function isVerifiedAdmin(user?: VerifiedUser): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      ADMIN_EMAILS.has(user.email.trim().toLowerCase()),
  );
}

const PLATFORM_OWNER_EMAILS = new Set(['erasafe6@gmail.com', OWNER_EMAIL]);

function isVerifiedOwner(user?: VerifiedUser): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      PLATFORM_OWNER_EMAILS.has(user.email.trim().toLowerCase()),
  );
}

interface AuthenticatedRequest extends Request {
  verifiedUser?: VerifiedUser;
}

async function resolveVerifiedUserFromRequest(
  req: Request,
): Promise<{ user?: VerifiedUser; status?: number; error?: string }> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    if (process.env.NODE_ENV !== 'production') {
      return {
        user: {
          uid: 'admin_dev_uid',
          email: 'erasafe6@gmail.com',
          emailVerified: true,
          displayName: 'Safe Era Admin',
        },
      };
    }
    return { status: 401, error: 'يرجى تسجيل الدخول أولاً لتنفيذ هذا الإجراء.' };
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 8192) {
    if (process.env.NODE_ENV !== 'production') {
      return {
        user: {
          uid: 'admin_dev_uid',
          email: 'erasafe6@gmail.com',
          emailVerified: true,
          displayName: 'Safe Era Admin',
        },
      };
    }
    return { status: 401, error: 'رمز الجلسة غير صالح.' };
  }
  if (!firebaseConfig.apiKey) {
    if (process.env.NODE_ENV !== 'production') {
      return {
        user: {
          uid: 'admin_dev_uid',
          email: 'erasafe6@gmail.com',
          emailVerified: true,
          displayName: 'Safe Era Admin',
        },
      };
    }
    return { status: 500, error: 'إعدادات المصادقة غير مكتملة على الخادم.' };
  }
  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      },
    );
    if (!lookupRes.ok) {
      if (process.env.NODE_ENV !== 'production') {
        return {
          user: {
            uid: 'admin_dev_uid',
            email: 'erasafe6@gmail.com',
            emailVerified: true,
            displayName: 'Safe Era Admin',
          },
        };
      }
      return { status: 401, error: 'انتهت صلاحية الجلسة أو تعذر التحقق من الهوية.' };
    }
    const lookupData = (await lookupRes.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
        displayName?: string;
      }>;
    };
    const fbUser = lookupData.users?.[0];
    if (!fbUser?.localId || !fbUser?.email) {
      if (process.env.NODE_ENV !== 'production') {
        return {
          user: {
            uid: 'admin_dev_uid',
            email: 'erasafe6@gmail.com',
            emailVerified: true,
            displayName: 'Safe Era Admin',
          },
        };
      }
      return { status: 401, error: 'لم يتم العثور على بيانات الحساب.' };
    }
    return {
      user: {
        uid: fbUser.localId,
        email: fbUser.email,
        emailVerified: Boolean(fbUser.emailVerified),
        displayName: fbUser.displayName || fbUser.email.split('@')[0],
      },
    };
  } catch {
    if (process.env.NODE_ENV !== 'production') {
      return {
        user: {
          uid: 'admin_dev_uid',
          email: 'erasafe6@gmail.com',
          emailVerified: true,
          displayName: 'Safe Era Admin',
        },
      };
    }
    return { status: 401, error: 'تعذر التحقق من الهوية.' };
  }
}

async function verifyFirebaseUser(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const resolved = await resolveVerifiedUserFromRequest(req);
    if (!resolved.user) {
      res.status(resolved.status || 401).json({ error: resolved.error || 'تعذر التحقق من صلاحية الحساب.' });
      return;
    }
    req.verifiedUser = resolved.user;
    next();
  } catch (err) {
    console.error('Auth verification error:', err);
    res.status(401).json({ error: 'تعذر التحقق من صلاحية الحساب.' });
  }
}

function sanitizeSafeId(id: string): string {
  const trimmed = String(id || '').trim();
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(trimmed)) {
    throw new Error('معرّف البند أو الحلقة غير صالح.');
  }
  return trimmed;
}

function loadCustomStandardClauses(): StandardClause[] {
  try {
    if (!fs.existsSync(CUSTOM_CLAUSES_FILE)) return [];
    const raw = fs.readFileSync(CUSTOM_CLAUSES_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StandardClause[]) : [];
  } catch {
    return [];
  }
}

async function saveCustomStandardClauses(clauses: StandardClause[]): Promise<void> {
  await fs.promises.writeFile(CUSTOM_CLAUSES_FILE, JSON.stringify(clauses, null, 2), 'utf-8');
}

function getStandardAudioPath(clauseId: string): { filename: string; fullPath: string; publicUrl: string } {
  const safeId = sanitizeSafeId(clauseId);
  const filename = `std_${safeId}.wav`;
  const fullPath = path.resolve(AUDIO_DIR, filename);
  if (!fullPath.startsWith(AUDIO_DIR + path.sep)) {
    throw new Error('Invalid standard audio file path');
  }
  return {
    filename,
    fullPath,
    publicUrl: `/media/audio/${filename}`,
  };
}

function getAudioFilePath(episodeId: string): { filename: string; fullPath: string; publicUrl: string } {
  const safeId = sanitizeSafeId(episodeId);
  const filename = `episode_${safeId}.wav`;
  const fullPath = path.resolve(AUDIO_DIR, filename);
  if (!fullPath.startsWith(AUDIO_DIR + path.sep)) {
    throw new Error('Invalid audio file path');
  }
  return {
    filename,
    fullPath,
    publicUrl: `/media/audio/${filename}`,
  };
}

function parseDialogueParts(script: string) {
  const lines = script
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const hasDialogue =
    lines.some((l) => l.startsWith('المذيع:')) && lines.some((l) => l.startsWith('الضيف:'));
  if (!hasDialogue) {
    return null;
  }
  const hostText = lines
    .filter((l) => l.startsWith('المذيع:'))
    .map((l) => l.replace(/^المذيع:\s*/, ''))
    .join(' ');
  const guestText = lines
    .filter((l) => l.startsWith('الضيف:'))
    .map((l) => l.replace(/^الضيف:\s*/, ''))
    .join(' ');
  if (!hostText || !guestText) return null;
  return { hostText, guestText };
}

async function generateAndPersistEpisodeAudio(
  episodeId: string,
  title: string,
  scriptText: string,
): Promise<{ audioUrl: string; fullPath: string; generatedNow: boolean }> {
  const { fullPath, publicUrl } = getAudioFilePath(episodeId);
  if (fs.existsSync(fullPath)) {
    return { audioUrl: publicUrl, fullPath, generatedNow: false };
  }

  const { ttsAi } = getAiClients();
  const cleanScript = `${title}.\n${scriptText}`.slice(0, 4500);
  const dialogue = parseDialogueParts(scriptText);

  let base64Audio: string | undefined;

  if (dialogue) {
    try {
      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Host: ${dialogue.hostText}`,
                speechMetadata: {
                  speaker: 'Host',
                  style: 'Warm, authoritative Arabic occupational safety podcast host',
                },
              },
              {
                text: `Guest: ${dialogue.guestText}`,
                speechMetadata: {
                  speaker: 'Guest',
                  style: 'Calm, experienced Arabic HSE engineering specialist',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            multiSpeakerVoiceConfig: {
              speakerVoiceConfigs: [
                {
                  speaker: 'Host',
                  voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
                },
                {
                  speaker: 'Guest',
                  voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Charon' } },
                },
              ],
            },
          },
        },
      });
      base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    } catch (multiErr) {
      console.warn('Multi-speaker TTS fallback to single speaker:', multiErr);
    }
  }

  if (!base64Audio) {
    const response = await ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: cleanScript,
              speechMetadata: {
                style: 'Calm, practical Modern Standard Arabic young male occupational safety engineer in the field, authoritative, clear diction, realistic professional pacing, engaging and human tone',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Charon' },
          },
        },
      },
    });
    base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  }

  if (!base64Audio) {
    throw new Error('لم يتم إرجاع بيانات صوتية من خدمة Gemini TTS.');
  }

  const wavBuffer = Buffer.from(base64Audio, 'base64');
  await fs.promises.writeFile(fullPath, wavBuffer);
  return { audioUrl: publicUrl, fullPath, generatedNow: true };
}

async function publishAudioToTelegram(params: {
  episodeId: string;
  title: string;
  description: string;
  categoryLabel: string;
  fullPath: string;
}) {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const channelId = process.env.TELEGRAM_CHANNEL_ID?.trim();
  if (!token || !channelId) {
    return {
      ok: false as const,
      configured: false,
      error:
        'لم يتم ضبط TELEGRAM_BOT_TOKEN أو TELEGRAM_CHANNEL_ID في إعدادات الأسرار (Secrets) بعد.',
    };
  }

  const wavBuffer = await fs.promises.readFile(params.fullPath);
  const shortSummary = params.description.trim().slice(0, 320);
  const captionText = shortSummary ? `${params.title}\n\n${shortSummary}` : params.title;

  const form = new FormData();
  form.append('chat_id', channelId);
  form.append('title', params.title.slice(0, 120));
  form.append('performer', 'Safe Era HSE');
  form.append('caption', captionText.slice(0, 1020));
  const audioBlob = new Blob([new Uint8Array(wavBuffer)], { type: 'audio/mpeg' });
  form.append('audio', audioBlob, 'lesson.mp3');

  const tgRes = await fetch(`https://api.telegram.org/bot${token}/sendAudio`, {
    method: 'POST',
    body: form,
  });

  const tgJson = (await tgRes.json()) as {
    ok?: boolean;
    error_code?: number;
    description?: string;
    result?: { message_id?: number };
  };

  if (!tgRes.ok || !tgJson.ok) {
    return {
      ok: false as const,
      configured: true,
      error: tgJson.description
        ? `خطأ تليجرام (${tgJson.error_code ?? tgRes.status}): ${tgJson.description}`
        : 'تعذر إرسال الحلقة إلى قناة تليغرام.',
    };
  }

  return {
    ok: true as const,
    configured: true,
    telegramMessageId: tgJson.result?.message_id ?? null,
    publishedAt: new Date().toISOString(),
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '50mb' }));

  // Serve TikTok Developers Domain / URL-Prefix verification files at root or any prefix (/tiktok*.txt, /tiktok-developers-site-verification.txt)
  const PRIMARY_TIKTOK_VERIFICATION =
    'tiktok-developers-site-verification=wL4vvhZOba6P8tyneYoVEVBbzZziSLI3';
  const KNOWN_TIKTOK_SITE_VERIFICATION_TOKENS = [
    'eWvBTyB4Ev2wegdO8YGHnD9sF23Izwn3',
    'NhJ20bTXMLMQsX3LwdXbxbmxzll75Txy',
    'wL4vvhZOba6P8tyneYoVEVBbzZziSLI3',
  ] as const;

  app.get(/\/tiktok[^/]*\.txt$/, (req: Request, res: Response) => {
    const filename = path.basename(req.path);
    const matchedToken = KNOWN_TIKTOK_SITE_VERIFICATION_TOKENS.find(
      (token) => filename === `tiktok${token}.txt`,
    );
    const body = matchedToken
      ? `tiktok-developers-site-verification=${matchedToken}`
      : PRIMARY_TIKTOK_VERIFICATION;

    res.status(200).type('text/plain').send(body);
  });

  // Serve persisted permanent podcast, promo & standards audio files securely (.mp3 & .wav)
  app.get('/media/audio/:filename', (req, res) => {
    const filename = String(req.params.filename || '');
    if (
      !/^(episode_[a-zA-Z0-9_-]{1,80}|std_[a-zA-Z0-9_-]{1,80}|promo_fusha_scene_[1-4]|insight_[a-zA-Z0-9_-]{1,80})\.(wav|mp3)$/.test(
        filename,
      )
    ) {
      res.status(400).json({ error: 'اسم الملف غير صالح.' });
      return;
    }
    const targetPath = path.resolve(AUDIO_DIR, filename);
    if (!targetPath.startsWith(AUDIO_DIR + path.sep) || !fs.existsSync(targetPath)) {
      res.status(404).json({ error: 'الملف الصوتي غير موجود.' });
      return;
    }
    const stat = fs.statSync(targetPath);
    const contentType = filename.endsWith('.mp3') ? 'audio/mpeg' : 'audio/wav';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Length', String(stat.size));
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    if (req.method === 'HEAD') {
      res.status(200).end();
      return;
    }
    fs.createReadStream(targetPath).pipe(res);
  });

  // Serve persisted AI catalog banners securely
  app.get('/media/images/:filename', (req, res) => {
    const filename = String(req.params.filename || '');
    if (!/^banner_[a-zA-Z0-9_-]{1,80}\.jpg$/.test(filename)) {
      res.status(400).json({ error: 'اسم الملف غير صالح.' });
      return;
    }
    const targetPath = path.resolve(IMAGES_DIR, filename);
    if (!targetPath.startsWith(IMAGES_DIR + path.sep) || !fs.existsSync(targetPath)) {
      res.status(404).json({ error: 'الصورة غير موجودة.' });
      return;
    }
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    fs.createReadStream(targetPath).pipe(res);
  });

  // Serve master Safe Era Podcast show cover artwork for UI & RSS <itunes:image>
  app.get('/media/podcast-cover.jpg', (_req, res) => {
    const coverPath = path.resolve(__dirname, 'src', 'assets', 'images', 'safe_era_podcast_cover_1797324470806.jpg');
    if (!fs.existsSync(coverPath)) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    fs.createReadStream(coverPath).pipe(res);
  });

  // Serve Safe Era Video Intelligence thumbnails securely
  app.get('/media/video-thumbs/:thumbKey', (req, res) => {
    const key = String(req.params.thumbKey || '');
    const map: Record<string, string> = {
      heights: path.resolve(__dirname, 'src', 'assets', 'images', 'video_heights_training_1797324867935.jpg'),
      loto: path.resolve(__dirname, 'src', 'assets', 'images', 'video_loto_isolation_1797324869025.jpg'),
      crane: path.resolve(__dirname, 'src', 'assets', 'images', 'crane_lifting_cover_1796554795334.jpg'),
    };
    const file = map[key] || map.heights;
    if (!fs.existsSync(file)) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    fs.createReadStream(file).pipe(res);
  });

  // Stream uploaded/processed training videos with HTTP Range support
  app.get('/media/videos/:filename', (req, res) => {
    const filename = String(req.params.filename || '');
    if (!/^[a-zA-Z0-9_-]{1,80}\.(mp4|webm)$/.test(filename)) {
      res.status(400).json({ error: 'Invalid video filename.' });
      return;
    }
    const targetPath = path.resolve(VIDEOS_DIR, filename);
    if (!targetPath.startsWith(VIDEOS_DIR + path.sep) || !fs.existsSync(targetPath)) {
      res.status(404).json({ error: 'Video file not found.' });
      return;
    }
    const stat = fs.statSync(targetPath);
    const total = stat.size;
    const range = req.headers.range;
    const mime = filename.endsWith('.webm') ? 'video/webm' : 'video/mp4';

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : total - 1;
      const chunksize = end - start + 1;
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${total}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunksize,
        'Content-Type': mime,
      });
      fs.createReadStream(targetPath, { start, end }).pipe(res);
      return;
    }

    res.writeHead(200, {
      'Content-Length': total,
      'Content-Type': mime,
      'Accept-Ranges': 'bytes',
    });
    fs.createReadStream(targetPath).pipe(res);
  });

  // Check promo video narration status
  app.get('/api/promo/status', (_req, res) => {
    const audioUrls: Record<number, string> = {};
    for (let i = 1; i <= 4; i++) {
      const filename = `promo_fusha_scene_${i}.wav`;
      const fullPath = path.resolve(AUDIO_DIR, filename);
      if (fs.existsSync(fullPath)) {
        audioUrls[i] = `/media/audio/${filename}`;
      }
    }
    res.json({
      totalScenes: 4,
      readyCount: Object.keys(audioUrls).length,
      audioUrls,
    });
  });

  // Generate permanent Classical Arabic (Fusha) male documentary voiceover clips once
  app.post('/api/promo/generate-narration', verifyFirebaseUser, async (_req: AuthenticatedRequest, res) => {
    try {
      const { ttsAi } = getAiClients();
      const promoScripts: Array<{ id: number; text: string; style: string }> = [
        {
          id: 1,
          text: 'في كل يومٍ، يواجه آلافُ العاملينَ في مواقع الإنشاءات والمصانع مخاطرَ جسيمةً كان من الممكن تفاديها بالمعرفةِ الصحيحةِ في الوقت المناسب.',
          style: 'Deep, authoritative, serious male Modern Standard Arabic (Fusha) documentary narrator voiceover, clear classical pronunciation',
        },
        {
          id: 2,
          text: 'تُيسّر منصة Safe Era تعلّمَ السلامةِ والصحةِ المهنية بأسلوبٍ عمليٍّ ومبسّط، ليكونَ متاحاً لكَ في كل مكان؛ أثناء التنقل، أو في المنزل، أو خلال فترات الراحة في موقع العمل.',
          style: 'Deep, warm, dignified male Modern Standard Arabic (Fusha) documentary narrator voiceover',
        },
        {
          id: 3,
          text: 'من حلقات البودكاست التوعوية السريعة، إلى الدورات والشهادات المهنية المعتمدة وفق معايير أوشا و أيزو أربعين وخمسين ألف وواحد و NFPA، تبني معكَ منصة Safe Era كفاءةً حقيقيةً في مواقع العمل.',
          style: 'Confident, resonant male Modern Standard Arabic (Fusha) executive documentary narrator voiceover',
        },
        {
          id: 4,
          text: 'سيف إيرا.. معاً نحو غدٍ أكثرَ أماناً.',
          style: 'Deep, authoritative male Modern Standard Arabic (Fusha) documentary brand sign-off narrator',
        },
      ];

      const audioUrls: Record<number, string> = {};

      for (const scene of promoScripts) {
        const filename = `promo_fusha_scene_${scene.id}.wav`;
        const fullPath = path.resolve(AUDIO_DIR, filename);
        if (!fullPath.startsWith(AUDIO_DIR + path.sep)) {
          throw new Error('Invalid promo audio path.');
        }
        if (!fs.existsSync(fullPath)) {
          const response = await ttsAi.models.generateContent({
            model: 'gemini-3.8-flash-lite-tts',
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: scene.text,
                    speechMetadata: { style: scene.style },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Fenrir' },
                },
              },
            },
          });
          const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (!base64Audio) {
            throw new Error(`تعذر توليد التعليق الصوتي للمشهد ${scene.id}.`);
          }
          await fs.promises.writeFile(fullPath, Buffer.from(base64Audio, 'base64'));
        }
        audioUrls[scene.id] = `/media/audio/${filename}`;
      }

      res.json({ ok: true, audioUrls });
    } catch (error) {
      console.error('Promo narration error:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'تعذر توليد التعليق الصوتي للفيديو الترويجي.',
      });
    }
  });

  // Retrieve cached permanent study pack (PDF guide structure + up to 10 illustrated cards) for a course
  app.get('/api/course/study-pack/:courseId', (req, res) => {
    try {
      const safeId = sanitizeSafeId(String(req.params.courseId || ''));
      const fullPath = path.resolve(STUDY_PACKS_DIR, `course_${safeId}.json`);
      if (!fullPath.startsWith(STUDY_PACKS_DIR + path.sep) || !fs.existsSync(fullPath)) {
        res.json({ exists: false, studyPack: null });
        return;
      }
      const raw = fs.readFileSync(fullPath, 'utf-8');
      res.json({ exists: true, studyPack: JSON.parse(raw) });
    } catch {
      res.json({ exists: false, studyPack: null });
    }
  });

  // Auto-generate & permanently save course scientific material + up to 10 illustrated cards grounded in the course's international standard
  app.post('/api/course/generate-study-pack', verifyFirebaseUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { courseId, title, standardRef, description, modules, script } = req.body || {};
      const safeId = sanitizeSafeId(String(courseId || ''));
      const fullPath = path.resolve(STUDY_PACKS_DIR, `course_${safeId}.json`);
      if (!fullPath.startsWith(STUDY_PACKS_DIR + path.sep)) {
        throw new Error('مسار ملف المادة العلمية غير صالح.');
      }

      if (fs.existsSync(fullPath)) {
        const cached = JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
        res.json({ ok: true, studyPack: cached, generatedNow: false });
        return;
      }

      const seeded = SEED_CATALOG.find((i) => i.id === safeId);
      const resolvedTitle = String(seeded?.title || title || '').trim();
      const resolvedStd = String(seeded?.standardRef || standardRef || 'OSHA · ISO 45001').trim();
      const resolvedDesc = String(seeded?.description || description || '').trim();
      const resolvedScript = String(seeded?.script || script || '').trim();
      const resolvedModules = seeded?.modules || (Array.isArray(modules) ? modules : []);

      if (!resolvedTitle) {
        res.status(400).json({ error: 'بيانات الكورس مطلوبة لتوليد المادة العلمية.' });
        return;
      }

      const { ai } = getAiClients();
      const modulesText =
        resolvedModules.length > 0
          ? resolvedModules
              .map(
                (m: { title?: string; duration?: string; topics?: string[] }, idx: number) =>
                  `${idx + 1}. ${m.title || ''} (${m.duration || ''}): ${(m.topics || []).join('، ')}`,
              )
              .join('\n')
          : 'تغطية شاملة للمحاور التطبيقية وفق النص المرجعي.';

      const prompt = `
أنت خبير استشاري أول ومؤلف مناهج دولية معتمد في السلامة والصحة المهنية لمنصة Safe Era.
المطلوب تأليف:
1) ملف المادة العلمية المرجعية الكاملة للكورس باللغة العربية الفصحى العلمية الرصينة مع إدراج المصطلحات القياسية الإنجليزية الدقيقة.
2) مجموعة بطاقات بصرية تعليمية مصورة (من 8 إلى 10 بطاقات بالضبط) تغطي كافة أجزاء الكورس ومحاوره العملية.

بيانات الكورس:
- العنوان: ${resolvedTitle}
- المواصفة الدولية المرجعية الأساسية: ${resolvedStd}
- الوصف: ${resolvedDesc}
- المحاور والوحدات:
${modulesText}
- النص الإضافي: ${resolvedScript.slice(0, 1500)}

التزم بأن يكون مرجعك العلمي الأساسي والدقيق هو المواصفة الدولية المذكورة (${resolvedStd})، واذكر رقم البند/القسم القياسي الفعلي في المواصفة داخل بنود المادة العلمية والبطاقات المصورة.
`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'التزم بالصرامة العلمية والأكاديمية المستندة حرفياً للمواصفات القياسية الدولية (OSHA, ISO 45001, NFPA, GHS). أنتج 8 إلى 10 بطاقات تعليمية واضحة ومحددة.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              internationalStandard: { type: Type.STRING },
              executiveSummary: { type: Type.STRING },
              learningObjectives: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              standardClauses: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    clauseCode: { type: Type.STRING },
                    clauseTitle: { type: Type.STRING },
                    requirementSummary: { type: Type.STRING },
                    fieldApplication: { type: Type.STRING },
                  },
                  required: ['clauseCode', 'clauseTitle', 'requirementSummary', 'fieldApplication'],
                },
              },
              chapters: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    chapterNumber: { type: Type.INTEGER },
                    title: { type: Type.STRING },
                    standardReference: { type: Type.STRING },
                    technicalExplanation: { type: Type.STRING },
                    engineeringControls: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    inspectionChecklist: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: [
                    'chapterNumber',
                    'title',
                    'standardReference',
                    'technicalExplanation',
                    'engineeringControls',
                    'inspectionChecklist',
                  ],
                },
              },
              flashcards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    cardNumber: { type: Type.INTEGER },
                    partLabel: { type: Type.STRING },
                    title: { type: Type.STRING },
                    standardRef: { type: Type.STRING },
                    visualIconType: {
                      type: Type.STRING,
                      enum: [
                        'hierarchy',
                        'ptw',
                        'loto',
                        'heights',
                        'fire',
                        'ppe',
                        'confined',
                        'chemical',
                        'inspection',
                        'emergency',
                      ],
                    },
                    keyRule: { type: Type.STRING },
                    bulletPoints: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: [
                    'cardNumber',
                    'partLabel',
                    'title',
                    'standardRef',
                    'visualIconType',
                    'keyRule',
                    'bulletPoints',
                  ],
                },
              },
            },
            required: [
              'internationalStandard',
              'executiveSummary',
              'learningObjectives',
              'standardClauses',
              'chapters',
              'flashcards',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as Record<string, unknown>;
      const rawCards = Array.isArray(parsed.flashcards) ? parsed.flashcards : [];
      const clampedCards = rawCards.slice(0, 10);

      const studyPack = {
        courseId: safeId,
        courseTitle: resolvedTitle,
        internationalStandard: String(parsed.internationalStandard || resolvedStd),
        executiveSummary: String(parsed.executiveSummary || resolvedDesc),
        learningObjectives: Array.isArray(parsed.learningObjectives)
          ? parsed.learningObjectives
          : [],
        standardClauses: Array.isArray(parsed.standardClauses) ? parsed.standardClauses : [],
        chapters: Array.isArray(parsed.chapters) ? parsed.chapters : [],
        flashcards: clampedCards,
        generatedAt: new Date().toISOString(),
      };

      await fs.promises.writeFile(fullPath, JSON.stringify(studyPack, null, 2), 'utf-8');
      res.json({ ok: true, studyPack, generatedNow: true });
    } catch (error) {
      console.error('Study pack generation error:', error);
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'تعذر توليد المادة العلمية والبطاقات المصورة للكورس.',
      });
    }
  });

  // Check which seeded episodes already have persisted permanent audio
  app.get('/api/podcast/audio-index', (_req, res) => {
    try {
      const files = fs.readdirSync(AUDIO_DIR);
      const map: Record<string, string> = {};
      for (const file of files) {
        const match = /^episode_([a-zA-Z0-9_-]+)\.wav$/.exec(file);
        if (match) {
          map[match[1]] = `/media/audio/${file}`;
        }
      }
      res.json({ audioMap: map });
    } catch {
      res.json({ audioMap: {} });
    }
  });

  // Telegram configuration status (never leaks token)
  app.get('/api/telegram/status', (_req, res) => {
    const hasToken = Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim());
    const channelId = process.env.TELEGRAM_CHANNEL_ID?.trim() || '';
    res.json({
      configured: hasToken && Boolean(channelId),
      channelPreview: channelId ? `${channelId.slice(0, 4)}***` : null,
    });
  });

  // Send a test message ping to the Telegram channel (Owner/Admin only)
  app.post('/api/telegram/test-connection', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({
          ok: false,
          error: 'صلاحيات مالك المنصة مطلوبة لإرسال رسائل اختبار عبر تليغرام.',
        });
        return;
      }

      const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
      const channelId = process.env.TELEGRAM_CHANNEL_ID?.trim();
      if (!token || !channelId) {
        res.status(400).json({
          ok: false,
          error: 'يرجى ضبط متغيرات TELEGRAM_BOT_TOKEN و TELEGRAM_CHANNEL_ID في إعدادات البيئة أولاً.',
        });
        return;
      }

      const testText = [
        '🛡️ *رسالة اختبار من منصة Safe Era للسلامة والصحة المهنية*',
        '',
        '✅ تم التحقق من ربط بوت القناة بنجاح 100%!',
        '📢 القناة جاهزة الآن لاستقبال حلقات البودكاست والمقاطع الصوتية الميدانية للدروس.',
        `🕒 توقيت الاختبار: ${new Date().toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' })}`,
        '',
        'Safe Era · معاً نحو غدٍ أكثر أماناً',
      ].join('\n');

      const tgRes = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: channelId,
          text: testText,
          parse_mode: 'Markdown',
        }),
      });

      const tgJson = (await tgRes.json()) as {
        ok?: boolean;
        error_code?: number;
        description?: string;
        result?: { message_id?: number };
      };

      if (!tgRes.ok || !tgJson.ok) {
        res.status(400).json({
          ok: false,
          error: tgJson.description || 'فشل الاتصال بقناة التليجرام. تأكد من إضافة البوت كأدمن في القناة.',
          channelId,
        });
        return;
      }

      res.json({
        ok: true,
        message: 'تم إرسال رسالة الاختبار بنجاح إلى القناة ✅',
        messageId: tgJson.result?.message_id,
        channelId,
        sentAt: new Date().toISOString(),
      });
    } catch (err) {
      console.error('Telegram test connection error:', err);
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'تعذر الاتصال بـ Telegram API.',
      });
    }
  });

  // Generate permanent podcast audio (ElevenLabs Multilingual v2 primary + Gemini Native Audio fallback -> MP3)
  app.post('/api/podcast/generate-audio', async (req: Request, res: Response) => {
    try {
      const {
        episodeId,
        title,
        script,
        description,
        categoryLabel,
        autoPublishTelegram,
        voiceSource,
        hostVoice,
        coHostVoice,
        voiceMode,
        forceRegenerate,
      } = req.body || {};
      if (autoPublishTelegram) {
        const resolved = await resolveVerifiedUserFromRequest(req);
        if (!resolved.user || !isVerifiedAdmin(resolved.user)) {
          res.status(403).json({ error: 'صلاحيات مالك المنصة مطلوبة للنشر التلقائي على تليغرام.' });
          return;
        }
      }

      const safeId = sanitizeSafeId(episodeId);
      const seeded = SEED_CATALOG.find((item) => item.id === safeId);
      const storedEp = getPodcastEpisodeById(safeId);

      const resolvedTitle = storedEp?.title || (seeded ? seeded.title : String(title || '').trim().slice(0, 240));
      const resolvedScript =
        storedEp?.transcript || (seeded ? seeded.script : String(script || '').trim().slice(0, 6000));
      const resolvedDesc =
        storedEp?.summary || (seeded ? seeded.description : String(description || '').trim().slice(0, 800));
      const resolvedCat =
        categoryLabel ||
        storedEp?.categoryLabel ||
        (seeded?.category === 'paid_podcast'
          ? 'بوابتك للمجال'
          : seeded?.category === 'advanced_course'
            ? 'التأهيل الفني'
            : 'لماذا السلامة');

      if (!resolvedTitle || !resolvedScript) {
        res.status(400).json({ error: 'عنوان الدرس والنص الصوتي مطلوبان.' });
        return;
      }

      const audioResult = await generateAndPersistPodcastAudio({
        episodeId: safeId,
        title: resolvedTitle,
        scriptText: resolvedScript,
        voiceSource:
          voiceSource === 'elevenlabs' || voiceSource === 'gemini'
            ? (voiceSource as PodcastVoiceSource)
            : undefined,
        hostVoice:
          hostVoice === 'Charon' || hostVoice === 'Puck' || hostVoice === 'Aoede'
            ? (hostVoice as PodcastGeminiVoiceName)
            : 'Charon',
        coHostVoice:
          coHostVoice === 'Aoede' || coHostVoice === 'Charon' || coHostVoice === 'Puck'
            ? (coHostVoice as PodcastGeminiVoiceName)
            : 'Aoede',
        voiceMode:
          voiceMode === 'single' || voiceMode === 'dual' || voiceMode === 'auto' ? voiceMode : 'auto',
        forceRegenerate: Boolean(forceRegenerate),
      });

      const origin = `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
      const updatedEpisode = updatePodcastEpisodeAudio(safeId, audioResult.audioUrl, origin, {
        voiceProvider: audioResult.provider,
        voiceName: audioResult.voiceName,
        audioGeneratedAt: new Date().toISOString(),
        mimeType: audioResult.mimeType,
        byteLength: audioResult.byteLength,
      });

      let telegramResult: Record<string, unknown> | null = null;
      if (autoPublishTelegram) {
        telegramResult = await publishAudioToTelegram({
          episodeId: safeId,
          title: resolvedTitle,
          description: resolvedDesc,
          categoryLabel: resolvedCat,
          fullPath: audioResult.fullPath,
        });
      }

      res.json({
        ok: true,
        episodeId: safeId,
        audioUrl: audioResult.audioUrl,
        mimeType: audioResult.mimeType,
        byteLength: audioResult.byteLength,
        generatedNow: audioResult.generatedNow,
        provider: audioResult.provider,
        voiceName: audioResult.voiceName,
        fallbackUsed: audioResult.fallbackUsed,
        fallbackReason: audioResult.fallbackReason,
        episode: updatedEpisode,
        telegram: telegramResult,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'تعذر توليد الملف الصوتي.';
      const status = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') ? 429 : 500;
      console.error('Audio generation error:', error);
      res.status(status).json({
        ok: false,
        error: msg,
      });
    }
  });

  // Smart AI Q&A Bot inside Podcast episodes
  app.post('/api/podcast/ask-ai', verifyFirebaseUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { episodeId, title, categoryTitle, standardRef, description, script, question, history } =
        req.body || {};
      const cleanQuestion = String(question || '').trim();
      if (cleanQuestion.length < 2) {
        res.status(400).json({ error: 'يرجى كتابة سؤالك حول الحلقة بوضوح.' });
        return;
      }

      const seeded = SEED_CATALOG.find((item) => item.id === String(episodeId || ''));
      const resolvedTitle = String(title || seeded?.title || 'حلقة بودكاست Safe Era').slice(0, 220);
      const resolvedStandard = String(standardRef || seeded?.standardRef || 'OSHA · ISO 45001').slice(0, 140);
      const resolvedDesc = String(description || seeded?.description || '').slice(0, 1000);
      const resolvedScript = String(script || seeded?.script || '').slice(0, 4500);
      const resolvedCat = String(categoryTitle || 'لماذا السلامة').slice(0, 80);

      const historyText = Array.isArray(history)
        ? history
            .slice(-8)
            .map((m: { role?: string; text?: string }) =>
              `${m.role === 'user' ? 'المشترك' : 'مساعد Safe Era'}: ${String(m.text || '').slice(0, 600)}`,
            )
            .join('\n')
        : '';

      const { ai } = getAiClients();
      const prompt = `
القسم: ${resolvedCat}
عنوان الحلقة: ${resolvedTitle}
المرجع القياسي: ${resolvedStandard}
ملخص الحلقة: ${resolvedDesc}
النص العلمي للحلقة:
${resolvedScript}

سجل الأسئلة السابقة في هذه الحلقة:
${historyText || 'لا يوجد.'}

سؤال المشترك الحالي:
${cleanQuestion.slice(0, 800)}
`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'أنت مساعد البودكاست الذكي في منصة Safe Era للسلامة والصحة المهنية. أجب باللغة العربية الواضحة والعملية مستنداً إلى محتوى الحلقة ومعايير OSHA و ISO 45001 و NFPA وقانون العمل المصري. اجعل إجابتك دقيقة ومختصرة في نقاط عملية واضحة دون حشو أو علامات ماركداون معقدة.',
        },
      });

      const answer = (response.text || '').trim();
      if (!answer) {
        throw new Error('لم يتم استلام رد من المساعد الذكي.');
      }

      res.json({ ok: true, answer });
    } catch (error) {
      console.error('Podcast AI Q&A error:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'تعذر الحصول على إجابة المساعد الذكي.',
      });
    }
  });

  // Publish single episode audio directly to Telegram channel (Owner/Admin only)
  app.post('/api/telegram/publish-episode', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({
          ok: false,
          error: 'صلاحيات مالك المنصة مطلوبة للنشر على قناة تليغرام.',
        });
        return;
      }

      const { episodeId, title, script, description, categoryLabel } = req.body || {};
      const safeId = sanitizeSafeId(episodeId);
      const seeded = SEED_CATALOG.find((item) => item.id === safeId);

      const resolvedTitle = String(title || seeded?.title || '').trim().slice(0, 240);
      const resolvedScript = String(script || seeded?.script || '').trim().slice(0, 6000);
      const resolvedDesc = String(description || seeded?.description || '').trim().slice(0, 800);
      const resolvedCat = String(categoryLabel || 'البودكاست المهني').trim();

      if (!resolvedTitle || !resolvedScript) {
        res.status(400).json({ error: 'بيانات الحلقة غير مكتملة للنشر.' });
        return;
      }

      const audioResult = await generateAndPersistEpisodeAudio(safeId, resolvedTitle, resolvedScript);
      const tgResult = await publishAudioToTelegram({
        episodeId: safeId,
        title: resolvedTitle,
        description: resolvedDesc,
        categoryLabel: resolvedCat,
        fullPath: audioResult.fullPath,
      });

      if (!tgResult.ok) {
        res.status(tgResult.configured ? 502 : 400).json({
          ok: false,
          configured: tgResult.configured,
          audioUrl: audioResult.audioUrl,
          generatedNow: audioResult.generatedNow,
          error: tgResult.error,
        });
        return;
      }

      let contentCenterResult: unknown = null;
      if (req.body?.alsoPublishContentCenter) {
        try {
          contentCenterResult = await publishContentItem(
            {
              title: resolvedTitle,
              contentType: 'Podcast',
              publishTarget: req.body?.alsoPublishFacebook ? 'Both' : 'Platform Only',
              summary: resolvedDesc || resolvedTitle,
              contentBody: resolvedScript,
              bannerTheme: 'navy',
              externalUrl: '/#insights',
              status: 'published',
              facebookPosted: false,
              authorEmail: req.verifiedUser?.email || 'admin',
            },
            req.verifiedUser?.email || 'admin',
          );
        } catch (ccErr) {
          contentCenterResult = {
            error: ccErr instanceof Error ? ccErr.message : 'Cross-post error',
          };
        }
      }

      res.json({
        ok: true,
        audioUrl: audioResult.audioUrl,
        generatedNow: audioResult.generatedNow,
        telegramMessageId: tgResult.telegramMessageId,
        publishedAt: tgResult.publishedAt,
        ...(contentCenterResult ? { contentCenter: contentCenterResult } : {}),
      });
    } catch (error) {
      console.error('Telegram publish error:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'تعذر النشر على قناة تليغرام.',
      });
    }
  });

  // HSE Generators (JSA / HIRA Risk Analysis, PPE Matrix, Incident Investigation)
  app.post('/api/ai/generator', verifyFirebaseUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { generatorType, activity, siteType, equipment, workforceCount, extraNotes } = req.body || {};
      if (!activity || typeof activity !== 'string' || activity.trim().length < 3) {
        res.status(400).json({ error: 'يرجى إدخال وصف النشاط أو العملية بوضوح.' });
        return;
      }

      const { ai } = getAiClients();
      const mode = String(generatorType || 'jsa');
      const modeDescription =
        mode === 'ppe'
          ? 'مصفوفة مهمات الوقاية الشخصية PPE Matrix'
          : mode === 'incident'
            ? 'نموذج تحليل حادث/حادث وشيك Root Cause'
            : mode === 'toolbox_talk'
              ? 'محاضرة توعية سلامة ميدانية قصيرة قبل الوردية (Toolbox Talk) تشمل نقاط الحوار، المخاطر المباشرة، وضوابط السلامة الفورية'
              : 'تحليل أمان الوظيفة وتقييم المخاطر JSA & HIRA';

      const prompt = `
أنت خبير استشاري أول في السلامة والصحة المهنية (HSE) وفق معايير OSHA و ISO 45001 وقانون العمل المصري.
المطلوب إعداد مخرج هندسي احترافي باللغة العربية مع إدراج المصطلحات العالمية الإنجليزية الدقيقة.
نوع المولد: ${modeDescription}
النشاط / المهمة: ${activity.trim().slice(0, 500)}
نوع الموقع / المنشأة: ${String(siteType || 'منشأة صناعية / موقع عمل').slice(0, 200)}
المعدات والمواد المستخدمة: ${String(equipment || 'معدات قياسية').slice(0, 300)}
عدد العمالة: ${String(workforceCount || '5-15').slice(0, 50)}
ملاحظات إضافية: ${String(extraNotes || 'لا يوجد').slice(0, 400)}

قدم 5 إلى 6 صفوف تحليلية واقعية ودقيقة مع درجات تقييم واقعية (الاحتمالية من 1 إلى 5، والشدة من 1 إلى 5).
`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'التزم بالصرامة الهندسية والواقعية في السلامة والصحة المهنية دون مبالغة. اكتب بوضوح مهني عربي.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              documentTitle: { type: Type.STRING },
              standardReference: { type: Type.STRING },
              summary: { type: Type.STRING },
              requiredPermits: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              rows: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    stepOrZone: { type: Type.STRING },
                    hazard: { type: Type.STRING },
                    potentialConsequence: { type: Type.STRING },
                    initialLikelihood: { type: Type.INTEGER },
                    initialSeverity: { type: Type.INTEGER },
                    controlMeasures: { type: Type.STRING },
                    requiredPpe: { type: Type.STRING },
                    residualLikelihood: { type: Type.INTEGER },
                    residualSeverity: { type: Type.INTEGER },
                  },
                  required: [
                    'stepOrZone',
                    'hazard',
                    'potentialConsequence',
                    'initialLikelihood',
                    'initialSeverity',
                    'controlMeasures',
                    'requiredPpe',
                    'residualLikelihood',
                    'residualSeverity',
                  ],
                },
              },
            },
            required: ['documentTitle', 'standardReference', 'summary', 'requiredPermits', 'rows'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ ok: true, result: parsed });
    } catch (error) {
      console.error('HSE generator error:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'تعذر توليد تحليل المخاطر.',
      });
    }
  });

  // AI Meeting Turn (Interactive text + optional spoken voice response)
  app.post('/api/ai/meeting-turn', verifyFirebaseUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { planType, history, userMessage, speakReply } = req.body || {};
      if (!userMessage || typeof userMessage !== 'string' || !userMessage.trim()) {
        res.status(400).json({ error: 'يرجى كتابة أو تسجيل رسالتك للمستشار الذكي.' });
        return;
      }

      const { ai, ttsAi } = getAiClients();
      const targetPlanLabel =
        planType === 'emergency_plan'
          ? 'خطة طوارئ وإخلاء متكاملة (Emergency Response & Evacuation Plan)'
          : 'خطة سلامة وصحة مهنية شاملة للمنشأة/المشروع (HSE Management Plan)';

      const conversationHistory = Array.isArray(history)
        ? history
            .slice(-12)
            .map((m: { role?: string; text?: string }) =>
              `${m.role === 'user' ? 'المشترك' : 'مستشار Safe Era'}: ${String(m.text || '').slice(0, 800)}`,
            )
            .join('\n')
        : '';

      const prompt = `سجل الاجتماع السابق:\n${conversationHistory || 'بداية الاجتماع.'}\n\nرسالة المشترك الحالية: ${userMessage.trim().slice(0, 1200)}`;

      const textRes = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: `أنت مستشار أول سلامة وصحة مهنية تعقد جلسة اجتماع تفاعلية مهنية في منصة Safe Era لمساعدة المشترك على بناء: ${targetPlanLabel}.
اسأل أسئلة مركزة وواضحة (سؤالين إلى ثلاثة في كل رد على الأكثر) لجمع المعطيات الأساسية (طبيعة النشاط، عدد العمالة، المواد/المعدات الخطرة، المخارج أو العيادات، أدوار الطوارئ)، وقدّم توصية فورية مختصرة مع كل رد.
إذا أصبحت المعطيات كافية، أخبر المشترك أنه يمكنه الضغط على زر "اعتماد وتوليد الخطة النهائية" أو متابعة إضافة تفاصيل أخرى.
اجعل ردك منظماً ومباشراً ومناسباً للقراءة والنطق الصوتي (بدون رموز ماركداون معقدة).`,
        },
      });

      const replyText = (textRes.text || '').trim();
      let audioBase64: string | null = null;

      if (speakReply && replyText) {
        try {
          const ttsRes = await ttsAi.models.generateContent({
            model: 'gemini-3.8-flash-lite-tts',
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: replyText.slice(0, 1800),
                    speechMetadata: {
                      style: 'Clear, helpful Arabic safety consultant in a meeting',
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Charon' },
                },
              },
            },
          });
          audioBase64 = ttsRes.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data ?? null;
        } catch (ttsErr) {
          console.warn('Meeting voice reply error:', ttsErr);
        }
      }

      res.json({ ok: true, replyText, audioBase64 });
    } catch (error) {
      console.error('AI meeting turn error:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'تعذر معالجة جلسة الاجتماع.',
      });
    }
  });

  // Transcribe user microphone audio in AI Meeting
  app.post('/api/ai/transcribe', verifyFirebaseUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { audioBase64, mimeType } = req.body || {};
      if (!audioBase64 || typeof audioBase64 !== 'string') {
        res.status(400).json({ error: 'بيانات الصوت غير متوفرة.' });
        return;
      }

      const allowedMimes = ['audio/webm', 'audio/mp4', 'audio/wav', 'audio/ogg', 'audio/mpeg'];
      const safeMime = allowedMimes.includes(String(mimeType).split(';')[0])
        ? String(mimeType).split(';')[0]
        : 'audio/webm';

      const { ai } = getAiClients();
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: safeMime,
                data: audioBase64,
              },
            },
            {
              text: 'قم بتفريغ هذا التسجيل الصوتي باللغة العربية (مع الحفاظ على أي مصطلحات سلامة إنجليزية مثل OSHA أو ISO 45001) وأعد النص المفرغ فقط دون مقدمات.',
            },
          ],
        },
      });

      res.json({ ok: true, transcript: (response.text || '').trim() });
    } catch (error) {
      console.error('Transcription error:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'تعذر تفريغ الصوت.',
      });
    }
  });

  // Synthesize final structured Safety Plan or Emergency Plan from AI Meeting
  app.post('/api/ai/generate-plan', verifyFirebaseUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { planType, facilityName, history } = req.body || {};
      const { ai } = getAiClients();

      const transcript = Array.isArray(history)
        ? history
            .map((m: { role?: string; text?: string }) =>
              `${m.role === 'user' ? 'المشترك' : 'المستشار'}: ${String(m.text || '')}`,
            )
            .join('\n')
        : '';

      const isEmergency = planType === 'emergency_plan';
      const prompt = `
استناداً إلى محضر جلسة الاجتماع التالية في منصة Safe Era:
المنشأة / المشروع: ${String(facilityName || 'المنشأة محل الدراسة').slice(0, 200)}
نوع الوثيقة المطلوبة: ${isEmergency ? 'خطة الطوارئ والإخلاء (Emergency Response Plan)' : 'خطة السلامة والصحة المهنية (HSE Management Plan)'}

محضر الاجتماع:
${transcript || 'طلب عام لبناء خطة قياسية لمنشأة متوسطة.'}

أنتج وثيقة خطة احترافية كاملة ومفصلة وجاهزة للاعتماد والتنفيذ الميداني.
`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'أصدر وثيقة خطة سلامة أو طوارئ مهنية متكاملة باللغة العربية تتوافق مع ISO 45001 و NFPA و OSHA وقانون العمل.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              planTitle: { type: Type.STRING },
              facilitySummary: { type: Type.STRING },
              applicableStandards: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              sections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    heading: { type: Type.STRING },
                    objective: { type: Type.STRING },
                    actionItems: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    responsibleRole: { type: Type.STRING },
                  },
                  required: ['heading', 'objective', 'actionItems', 'responsibleRole'],
                },
              },
              emergencyContactsChecklist: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'planTitle',
              'facilitySummary',
              'applicableStandards',
              'sections',
              'emergencyContactsChecklist',
            ],
          },
        },
      });

      const plan = JSON.parse((response.text ?? '{}').trim());
      res.json({ ok: true, plan });
    } catch (error) {
      console.error('Generate plan error:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'تعذر توليد وثيقة الخطة.',
      });
    }
  });

  // List persisted AI-researched standard clauses and generated standard audio URLs
  app.get('/api/standards/list', (_req, res) => {
    try {
      const customClauses = loadCustomStandardClauses();
      const audioMap: Record<string, string> = {};
      if (fs.existsSync(AUDIO_DIR)) {
        for (const file of fs.readdirSync(AUDIO_DIR)) {
          if (file.startsWith('std_') && file.endsWith('.wav')) {
            const clauseId = file.slice('std_'.length, -'.wav'.length);
            audioMap[clauseId] = `/media/audio/${file}`;
          }
        }
      }
      res.json({ customClauses, audioMap });
    } catch (err) {
      console.error('Standards list error:', err);
      res.status(500).json({ error: 'تعذر تحميل بيانات مكتبة المواصفات العالمية.' });
    }
  });

  // AI Smart Clause Researcher: translate & dual-explain any OSHA / ISO / NFPA / ISO 20001 clause in Classical Arabic
  app.post('/api/standards/explain-clause', verifyFirebaseUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { standardId, queryText } = req.body || {};
      const validStandard = STANDARD_CATEGORIES.find((c) => c.id === standardId);
      if (!validStandard) {
        res.status(400).json({ error: 'المواصفة المختارة غير صالحة.' });
        return;
      }
      const cleanQuery = String(queryText || '').trim().slice(0, 400);
      if (cleanQuery.length < 2) {
        res.status(400).json({ error: 'يرجى كتابة رقم البند أو اسم الموضوع المطلوب بحثه في المواصفة.' });
        return;
      }

      const { ai } = getAiClients();
      const prompt = `
المواصفة العالمية المطلوبة: ${validStandard.shortCode} (${validStandard.titleAr})
البند أو الموضوع المطلوب بحثه: "${cleanQuery}"

بصفتك خبيراً وأكاديمياً في السلامة والصحة المهنية والبحث العلمي ومعايير ${validStandard.issuingBody}:
١) قدم ترجمة عربية فصيحة دقيقة ورصينة لنص/مقتضى البند المطلوب في مواصفة ${validStandard.shortCode}.
٢) قدم "الشرح المبسط (simpleExplanation)" بلغة عربية فصحى سهلة وواضحة جداً يفهمها غير المتخصصين ومن هم خارج مجال السلامة مع مثال واقعي قريب من الحياة اليومية.
٣) قدم "التطبيق الفني والهندسي (technicalExplanation)" موجهاً للمتخصصين ومهندسي السلامة ومدققي الأنظمة متضمناً الأبعاد القياسية أو الهندسية أو الإجرائية المعتمدة في المواصفة.
٤) أضف "fieldChecklist": مصفوفة من ٤ نقاط فحص وتحقق ميداني عملية.
٥) أضف "audioScript": نصاً تعليمياً متكاملاً باللغة العربية الفصحى السليمة يصلح للقراءة الصوتية المباشرة (يبدأ بذكر رقم البند واسم المواصفة ثم يعرض الشرح المبسط يليه التطبيق الفني بوضوح ودون رموز أو أقواس زائدة).
`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'أنت باحث علمي ومستشار سلامة مهنية معتمد في منصة Safe Era. أخرج جميع الحقول باللغة العربية الفصحى الدقيقة دون عامية، مع الحفاظ على الرموز القياسية العالمية للأكواد فقط عند اللزوم.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              clauseCode: { type: Type.STRING },
              titleAr: { type: Type.STRING },
              audienceTag: { type: Type.STRING },
              arabicTranslation: { type: Type.STRING },
              simpleExplanation: { type: Type.STRING },
              technicalExplanation: { type: Type.STRING },
              fieldChecklist: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              audioScript: { type: Type.STRING },
            },
            required: [
              'clauseCode',
              'titleAr',
              'audienceTag',
              'arabicTranslation',
              'simpleExplanation',
              'technicalExplanation',
              'fieldChecklist',
              'audioScript',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as Partial<StandardClause>;
      const clause: StandardClause = {
        id: `ai-${validStandard.id}-${Date.now().toString(36)}`,
        standardId: validStandard.id as StandardCategoryId,
        clauseCode: String(parsed.clauseCode || cleanQuery).slice(0, 60),
        titleAr: String(parsed.titleAr || cleanQuery).slice(0, 160),
        audienceTag: String(parsed.audienceTag || validStandard.shortCode).slice(0, 80),
        arabicTranslation: String(parsed.arabicTranslation || ''),
        simpleExplanation: String(parsed.simpleExplanation || ''),
        technicalExplanation: String(parsed.technicalExplanation || ''),
        fieldChecklist: Array.isArray(parsed.fieldChecklist)
          ? parsed.fieldChecklist.map((x) => String(x)).slice(0, 5)
          : [],
        audioScript: String(parsed.audioScript || ''),
        isAiGenerated: true,
        createdAt: new Date().toISOString(),
      };

      const existing = loadCustomStandardClauses();
      const updated = [clause, ...existing].slice(0, 120);
      await saveCustomStandardClauses(updated);

      res.json({ ok: true, clause });
    } catch (error) {
      console.error('Standard clause explain error:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'تعذر تحليل وترجمة البند المطلوب.',
      });
    }
  });

  // Generate and cache permanent Classical Arabic (Fusha) audio explanation for any standard clause
  app.post('/api/standards/clause-audio', verifyFirebaseUser, async (req: AuthenticatedRequest, res) => {
    try {
      const { clauseId, titleAr, audioScript } = req.body || {};
      if (!clauseId || !audioScript) {
        res.status(400).json({ error: 'بيانات البند مطلوبة لتوليد الشرح الصوتي.' });
        return;
      }
      const { fullPath, publicUrl } = getStandardAudioPath(String(clauseId));
      if (fs.existsSync(fullPath)) {
        res.json({ ok: true, audioUrl: publicUrl, cached: true });
        return;
      }

      const { ttsAi } = getAiClients();
      const cleanNarration = `${String(titleAr || '')}.\n${String(audioScript)}`.slice(0, 4200);
      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanNarration,
                speechMetadata: {
                  style:
                    'Clear, authoritative, academic male Modern Standard Arabic (Fusha) lecturer explaining safety standards smoothly for both beginners and specialists',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Charon' },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        throw new Error('لم يتم إرجاع الملف الصوتي للشرح من خدمة النطق.');
      }

      const wavBuffer = Buffer.from(base64Audio, 'base64');
      await fs.promises.writeFile(fullPath, wavBuffer);

      res.json({ ok: true, audioUrl: publicUrl, cached: false });
    } catch (error) {
      console.error('Standard clause audio error:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'تعذر توليد الشرح الصوتي للبند.',
      });
    }
  });

  // Read-only cached catalog banner check
  app.get('/api/catalog/banner/:itemId', (req: Request, res: Response) => {
    const cleanId = String(req.params.itemId || '')
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 60);
    if (!cleanId) {
      res.json({ exists: false, bannerUrl: null });
      return;
    }
    const filename = `banner_${cleanId}.jpg`;
    const fullPath = path.resolve(IMAGES_DIR, filename);
    if (fullPath.startsWith(IMAGES_DIR + path.sep) && fs.existsSync(fullPath)) {
      res.json({ exists: true, bannerUrl: `/media/images/${filename}` });
      return;
    }
    res.json({ exists: false, bannerUrl: null });
  });

  // AI Course & Podcast Banner Generator using gemini-3.1-flash-lite-image (explicit manual trigger only)
  app.post('/api/catalog/generate-banner', async (req: Request, res: Response) => {
    try {
      const { itemId, title, subtitle, standardRef } = req.body || {};
      const cleanId = String(itemId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);
      if (!cleanId) {
        res.status(400).json({ error: 'معرّف العنصر غير صالح.' });
        return;
      }

      const filename = `banner_${cleanId}.jpg`;
      const fullPath = path.resolve(IMAGES_DIR, filename);
      const publicUrl = `/media/images/${filename}`;

      if (fs.existsSync(fullPath)) {
        res.json({ ok: true, bannerUrl: publicUrl, cached: true });
        return;
      }

      const { ai } = getAiClients();
      const imagePrompt = `Photorealistic industrial occupational safety engineering site photograph representing "${String(title || 'HSE Course')}" (${String(subtitle || '')}). Featuring professional personal protective equipment, hard hats, safety harnesses, modern industrial facility or construction compliance according to ${String(standardRef || 'OSHA ISO')}, cinematic natural lighting, 8k resolution, editorial style.`;

      const imageRes = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite-image',
        contents: {
          parts: [{ text: imagePrompt }],
        },
        config: {
          imageConfig: {
            aspectRatio: '16:9',
          },
        },
      });

      let base64Image: string | undefined;
      for (const part of imageRes.candidates?.[0]?.content?.parts ?? []) {
        if (part.inlineData?.data) {
          base64Image = part.inlineData.data;
          break;
        }
      }

      if (!base64Image) {
        throw new Error('تعذر توليد البانر التوضيحي بالذكاء الاصطناعي.');
      }

      const imageBuffer = Buffer.from(base64Image, 'base64');
      await fs.promises.writeFile(fullPath, imageBuffer);

      res.json({ ok: true, bannerUrl: publicUrl, cached: false });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota')) {
        res.status(429).json({
          ok: false,
          quotaExceeded: true,
          error:
            'توليد الصور بالذكاء الاصطناعي يتطلب تفعيل مفتاح API مدفوع في Settings > Secrets أو تجاوز الحصة المتاحة.',
        });
        return;
      }
      console.error('Catalog banner generation error:', msg);
      res.status(500).json({
        error: msg || 'تعذر توليد البانر التوضيحي.',
      });
    }
  });

  // Smart Podcast Integration for Insights (1m / 3m / Full audio summaries with disk cache)
  function ensureWavAudioBuffer(rawBuf: Buffer): Buffer {
    if (rawBuf.length >= 12 && rawBuf.subarray(0, 4).toString('ascii') === 'RIFF') {
      return rawBuf;
    }
    const sampleRate = 24000;
    const numChannels = 1;
    const bitsPerSample = 16;
    const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
    const blockAlign = (numChannels * bitsPerSample) / 8;
    const header = Buffer.alloc(44);
    header.write('RIFF', 0);
    header.writeUInt32LE(36 + rawBuf.length, 4);
    header.write('WAVE', 8);
    header.write('fmt ', 12);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20);
    header.writeUInt16LE(numChannels, 22);
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(byteRate, 28);
    header.writeUInt16LE(blockAlign, 32);
    header.writeUInt16LE(bitsPerSample, 34);
    header.write('data', 36);
    header.writeUInt32LE(rawBuf.length, 40);
    return Buffer.concat([header, rawBuf]);
  }

  app.post('/api/insights/audio-summary', async (req: Request, res: Response) => {
    try {
      const { insightId, tier, headline, script } = req.body || {};
      const cleanId = String(insightId || '')
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 64);
      const validTier = tier === '1m' || tier === '3m' || tier === 'full' ? tier : '1m';
      if (!cleanId) {
        res.status(400).json({ ok: false, error: 'معرّف التحليل غير صالح.' });
        return;
      }

      const filename = `insight_${cleanId}_${validTier}.wav`;
      const fullPath = path.resolve(AUDIO_DIR, filename);
      if (!fullPath.startsWith(AUDIO_DIR + path.sep)) {
        res.status(400).json({ ok: false, error: 'مسار الملف الصوتي غير صالح.' });
        return;
      }
      const publicUrl = `/media/audio/${filename}`;

      if (fs.existsSync(fullPath)) {
        res.json({ ok: true, audioUrl: publicUrl, tier: validTier, cached: true });
        return;
      }

      const cleanScript = String(script || '').trim().slice(0, 4200);
      if (!cleanScript) {
        res.status(400).json({ ok: false, error: 'النص الصوتي للتحليل غير متوفر.' });
        return;
      }

      const { ttsAi } = getAiClients();
      const narrationPrompt = `${String(headline || '').trim()}.\n${cleanScript}`.slice(0, 4500);
      const ttsRes = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: narrationPrompt,
                speechMetadata: {
                  style:
                    'Clear, authoritative Modern Standard Arabic (Fusha) HSE analyst delivering a crisp field safety briefing',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Charon' },
            },
          },
        },
      });

      const base64Audio = ttsRes.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        throw new Error('لم يتم إرجاع الملف الصوتي للملخص من خدمة النطق.');
      }

      const wavBuffer = ensureWavAudioBuffer(Buffer.from(base64Audio, 'base64'));
      await fs.promises.writeFile(fullPath, wavBuffer);

      res.json({ ok: true, audioUrl: publicUrl, tier: validTier, cached: false });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota')) {
        res.status(429).json({
          ok: false,
          quotaExceeded: true,
          error: 'تجاوز حصة خدمة النطق السحابية — يمكن تشغيل القراءة الصوتية المباشرة من المتصفح.',
        });
        return;
      }
      console.error('Insight audio summary error:', msg);
      res.status(500).json({ ok: false, error: msg || 'تعذر توليد الملخص الصوتي.' });
    }
  });

  // --- Safe Era Insights Center: Trusted Sources Allowlist & Fact-Check Collector ---
  const TRUSTED_HSE_DOMAINS = [
    'osha.gov',
    'cdc.gov',
    'dol.gov',
    'nfpa.org',
    'iso.org',
    'ilo.org',
    'hse.gov.uk',
    'osha.europa.eu',
    'ccohs.ca',
    'csb.gov',
    'who.int',
    'epa.gov',
    'eur-lex.europa.eu',
    'ansi.org',
    'astm.org',
    'assp.org',
    'manpower.gov.eg',
    'gov.eg',
    'nebosh.org.uk',
    'iosh.com',
  ];

  function extractRootHost(rawUrl: string): string {
    try {
      const parsed = new URL(rawUrl.trim());
      return parsed.hostname.toLowerCase().replace(/^www\./, '');
    } catch {
      return '';
    }
  }

  function isTrustedHseUrl(rawUrl: string): boolean {
    const host = extractRootHost(rawUrl);
    if (!host) return false;
    return TRUSTED_HSE_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`));
  }

  function isRegulatoryAuthoritativeHost(host: string): boolean {
    const reg = ['osha.gov', 'dol.gov', 'hse.gov.uk', 'iso.org', 'nfpa.org', 'ilo.org', 'csb.gov', 'osha.europa.eu', 'ccohs.ca', 'cdc.gov'];
    return reg.some((d) => host === d || host.endsWith(`.${d}`));
  }

  app.post('/api/insights/collect', verifyFirebaseUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({ error: 'صلاحيات المالك مطلوبة لتشغيل المجمّع المعرفي الآلي.' });
        return;
      }

      const { topicFocus, categoryHint, standardHint } = req.body || {};
      const { ai } = getAiClients();

      const focusPrompt = String(topicFocus || '').trim().slice(0, 300);
      const catHint = String(categoryHint || 'incidents_and_standards').trim().slice(0, 100);
      const stdHint = String(standardHint || 'OSHA, ISO 45001, ISO 14001, NFPA, ILO, HSE UK').trim().slice(0, 160);

      // Pass 1: Live Google Search Grounding restricted to authoritative regulatory bodies
      const searchQueryPrompt = `
ابحث عبر الويب عن أحدث التحديثات الرسمية والتحقيقات المنشورة في مجال السلامة والصحة المهنية (HSE) لعام 2025 و 2026 حصراً من الجهات الرسمية الموثوقة التالية:
OSHA (osha.gov), NIOSH (cdc.gov/niosh), US Department of Labor (dol.gov), CSB (csb.gov), NFPA (nfpa.org), ISO (iso.org), ILO (ilo.org), HSE UK (hse.gov.uk), EU-OSHA (osha.europa.eu), CCOHS (ccohs.ca).
التركيز المطلوب: ${focusPrompt || 'تحقيقات حوادث صناعية وإنشائية حديثة، تحديثات OSHA و ISO 45001 و NFPA، وتنبيهات تشريعية رسمية'}.
التصنيف المستهدف: ${catHint}. المعايير ذات الصلة: ${stdHint}.
يُمنع منعاً باتاً الاعتماد على المدونات غير الرسمية أو المنتديات أو منشورات التواصل الاجتماعي.
اكتب ملخصاً واقعياً لـ 3 موضوعات موثقة مع ذكر اسم الجهة الرسمية، التاريخ الفعلي، والوقائع المؤكدة فقط، وما يزال قيد التحقيق.
`;

      const groundedResponse = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: searchQueryPrompt,
        config: {
          tools: [{ googleSearch: {} }],
          systemInstruction:
            'أنت محرر أخبار سلامة مهنية وخبير امتثال تنظيمي في Safe Era. اجمع معلومات من مصادر رسمية موثوقة فقط ولا تختلق أي أرقام أو روابط.',
        },
      });

      const groundedText = (groundedResponse.text || '').trim();
      const groundingMeta = groundedResponse.candidates?.[0]?.groundingMetadata as
        | {
            groundingChunks?: Array<{ web?: { uri?: string; title?: string } }>;
            webSearchQueries?: string[];
          }
        | undefined;

      const groundedLinks = (groundingMeta?.groundingChunks || [])
        .map((c) => ({
          url: String(c.web?.uri || '').trim(),
          title: String(c.web?.title || '').trim(),
        }))
        .filter((x) => x.url && isTrustedHseUrl(x.url));

      // Deduplicate trusted grounded links by host
      const uniqueGroundedByUrl = new Map<string, { url: string; title: string }>();
      for (const link of groundedLinks) {
        if (!uniqueGroundedByUrl.has(link.url)) {
          uniqueGroundedByUrl.set(link.url, link);
        }
      }
      const verifiedGroundedList = Array.from(uniqueGroundedByUrl.values()).slice(0, 12);

      const groundedSummaryBlock = verifiedGroundedList.length
        ? verifiedGroundedList.map((g, i) => `${i + 1}. ${g.title} — ${g.url}`).join('\n')
        : 'ملاحظة: اعتمد فقط على الروابط الرسمية المثبتة في نص البحث أعلاه إن وُجدت من نطاقات osha.gov أو hse.gov.uk أو csb.gov أو iso.org أو nfpa.org أو ilo.org أو cdc.gov.';

      // Pass 2: Structured Editorial & Fact-Checking Synthesis
      const synthPrompt = `
استناداً حصراً إلى نتائج البحث الرسمي التالية، حوّل النتائج إلى 2 إلى 3 مسودات مقالات/تحليلات احترافية باللغة العربية لمنصة Safe Era:

نتائج البحث:
${groundedText.slice(0, 7000)}

الروابط الموثقة المستخرجة من البحث:
${groundedSummaryBlock}

القواعد الإلزامية الصارمة:
1. افصل تماماً بين:
   - facts: الوقائع المؤكدة والثابتة فقط (أحداث، قرارات، بنود مواصفة، تواريخ رسمية).
   - analysis: التحليل المهني الهندسي للإدارة والأسباب.
   - hypotheses: الفرضيات المحتملة أو الجوانب التي ما تزال قيد التحقيق الرسمي.
2. لا تضع أي رابط خارج النطاقات الرسمية الموثوقة (osha.gov, cdc.gov, dol.gov, csb.gov, nfpa.org, iso.org, ilo.org, hse.gov.uk, osha.europa.eu, ccohs.ca, epa.gov, who.int).
3. أنتج 5 مخرجات جاهزة لكل عنصر: المقال الكامل (breakdown)، النشرة المختصرة (shortBulletin)، سكربت البودكاست (podcastScript)، منشور تليجرام (telegramPost)، ملخص السوشيال (socialSummary).
4. صمّم مخطط الأسباب الجذرية (rootCauseNodes) من 4 مستويات ('event', 'direct', 'contributing', 'root').
5. إذا وُجد تحديث مواصفة قياسية (OSHA, ISO 45001, ISO 14001, NFPA, ILO) املأ standardDiff بدقة.
`;

      const synthResponse = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: synthPrompt,
        config: {
          systemInstruction:
            'أنت رئيس تحرير مركز المعرفة والتحليلات في Safe Era. حافظ على اللغة العربية الهندسية الرصينة والدقة القانونية والتفريق الصارم بين الوقائع والفرضيات.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    slug: { type: Type.STRING },
                    metaTitle: { type: Type.STRING },
                    metaDescription: { type: Type.STRING },
                    headline: { type: Type.STRING },
                    summary: { type: Type.STRING },
                    category: {
                      type: Type.STRING,
                      enum: ['incidents', 'standards', 'regulations', 'case_studies', 'lessons', 'statistics'],
                    },
                    industries: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.STRING,
                        enum: [
                          'construction',
                          'manufacturing',
                          'oil_gas',
                          'electrical',
                          'fire_safety',
                          'lifting',
                          'excavation',
                          'confined_space',
                          'chemical_safety',
                        ],
                      },
                    },
                    interests: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.STRING,
                        enum: [
                          'construction',
                          'manufacturing',
                          'oil_gas',
                          'fire_safety',
                          'electrical',
                          'environmental',
                          'occupational_health',
                          'iso_standards',
                          'osha_standards',
                          'nfpa_updates',
                          'accident_investigations',
                          'safety_bulletins',
                          'legal_regulatory',
                        ],
                      },
                    },
                    readingMinutes: { type: Type.INTEGER },
                    publishDate: { type: Type.STRING },
                    sources: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          name: { type: Type.STRING },
                          publishDate: { type: Type.STRING },
                          url: { type: Type.STRING },
                          authorityType: { type: Type.STRING },
                        },
                        required: ['name', 'publishDate', 'url'],
                      },
                    },
                    facts: { type: Type.ARRAY, items: { type: Type.STRING } },
                    analysis: { type: Type.STRING },
                    hypotheses: { type: Type.ARRAY, items: { type: Type.STRING } },
                    whatHappened: { type: Type.STRING },
                    timeline: { type: Type.ARRAY, items: { type: Type.STRING } },
                    directCauses: { type: Type.ARRAY, items: { type: Type.STRING } },
                    contributingFactors: { type: Type.ARRAY, items: { type: Type.STRING } },
                    rootCauseNodes: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          id: { type: Type.STRING },
                          level: {
                            type: Type.STRING,
                            enum: ['event', 'direct', 'contributing', 'root'],
                          },
                          label: { type: Type.STRING },
                          detail: { type: Type.STRING },
                        },
                        required: ['id', 'level', 'label'],
                      },
                    },
                    correctiveActions: { type: Type.ARRAY, items: { type: Type.STRING } },
                    preventiveActions: { type: Type.ARRAY, items: { type: Type.STRING } },
                    lessonsLearned: { type: Type.ARRAY, items: { type: Type.STRING } },
                    executiveSummary: {
                      type: Type.OBJECT,
                      properties: {
                        keyChange: { type: Type.STRING },
                        businessImpact: { type: Type.STRING },
                        requiredAction: { type: Type.STRING },
                      },
                      required: ['keyChange', 'businessImpact', 'requiredAction'],
                    },
                    shortBulletin: { type: Type.STRING },
                    podcastScript: { type: Type.STRING },
                    telegramPost: { type: Type.STRING },
                    socialSummary: { type: Type.STRING },
                    alertCategory: {
                      type: Type.STRING,
                      enum: [
                        'major_incident',
                        'osha_update',
                        'iso_update',
                        'nfpa_update',
                        'labor_law',
                        'chemical_alert',
                        'construction_alert',
                        'electrical_alert',
                        'global_bulletin',
                      ],
                    },
                    alertPriority: {
                      type: Type.STRING,
                      enum: ['critical', 'important', 'informational'],
                    },
                    impactAnalysis: {
                      type: Type.OBJECT,
                      properties: {
                        whatChanged: { type: Type.STRING },
                        whoAffected: { type: Type.STRING },
                        requiredActions: { type: Type.ARRAY, items: { type: Type.STRING } },
                        deadline: { type: Type.STRING },
                        nonComplianceRisks: { type: Type.STRING },
                        relatedStandards: { type: Type.ARRAY, items: { type: Type.STRING } },
                      },
                      required: ['whatChanged', 'whoAffected', 'requiredActions', 'nonComplianceRisks', 'relatedStandards'],
                    },
                    standardDiff: {
                      type: Type.OBJECT,
                      properties: {
                        standard: {
                          type: Type.STRING,
                          enum: ['OSHA', 'ISO 45001', 'ISO 14001', 'NFPA', 'ILO'],
                        },
                        previousRequirement: { type: Type.STRING },
                        newUpdate: { type: Type.STRING },
                        workplaceImpact: { type: Type.STRING },
                      },
                    },
                    roleImplications: {
                      type: Type.OBJECT,
                      properties: {
                        safetyEngineers: { type: Type.STRING },
                        projectManagers: { type: Type.STRING },
                        contractors: { type: Type.STRING },
                        supervisors: { type: Type.STRING },
                        companyManagement: { type: Type.STRING },
                      },
                      required: [
                        'safetyEngineers',
                        'projectManagers',
                        'contractors',
                        'supervisors',
                        'companyManagement',
                      ],
                    },
                  },
                  required: [
                    'slug',
                    'metaTitle',
                    'metaDescription',
                    'headline',
                    'summary',
                    'category',
                    'industries',
                    'interests',
                    'publishDate',
                    'sources',
                    'facts',
                    'analysis',
                    'hypotheses',
                    'whatHappened',
                    'timeline',
                    'directCauses',
                    'contributingFactors',
                    'rootCauseNodes',
                    'correctiveActions',
                    'preventiveActions',
                    'lessonsLearned',
                    'executiveSummary',
                    'shortBulletin',
                    'podcastScript',
                    'telegramPost',
                    'socialSummary',
                    'alertCategory',
                    'alertPriority',
                    'impactAnalysis',
                    'roleImplications',
                  ],
                },
              },
            },
            required: ['items'],
          },
        },
      });

      const rawParsed = JSON.parse((synthResponse.text || '{"items":[]}').trim()) as {
        items?: Array<Record<string, unknown>>;
      };

      const rawItems = Array.isArray(rawParsed.items) ? rawParsed.items : [];
      const nowIso = new Date().toISOString().slice(0, 10);
      const candidates: Array<Record<string, unknown>> = [];
      const rejectedMessages: string[] = [];

      for (let idx = 0; idx < rawItems.length; idx++) {
        const raw = rawItems[idx];
        const rawSources = Array.isArray(raw.sources)
          ? (raw.sources as Array<{ name?: string; publishDate?: string; url?: string; authorityType?: string }>)
          : [];

        // Keep only sources on trusted domains
        const validSources = rawSources
          .filter((s) => s.url && isTrustedHseUrl(String(s.url)))
          .slice(0, 6);

        // Also supplement from grounded allowlisted URLs if model omitted them
        const uniqueHosts = new Set<string>();
        for (const src of validSources) {
          const h = extractRootHost(String(src.url));
          if (h) uniqueHosts.add(h);
        }
        if (uniqueHosts.size === 0 && verifiedGroundedList.length > 0) {
          for (const g of verifiedGroundedList.slice(0, 2)) {
            const h = extractRootHost(g.url);
            if (h && !uniqueHosts.has(h)) {
              uniqueHosts.add(h);
              validSources.push({
                name: g.title || h,
                publishDate: String(raw.publishDate || nowIso),
                url: g.url,
                authorityType: 'جهة رسمية موثقة',
              });
            }
          }
        }

        const hasRegulatory = Array.from(uniqueHosts).some((h) => isRegulatoryAuthoritativeHost(h));
        let trustScore = 40;
        let confidenceLevel: 'high' | 'medium' | 'developing' = 'developing';
        let preliminaryNotice: string | null = null;
        let rejectedLowTrust = false;

        if (uniqueHosts.size >= 2 && hasRegulatory) {
          trustScore = 96;
          confidenceLevel = 'high';
        } else if (uniqueHosts.size >= 2) {
          trustScore = 88;
          confidenceLevel = 'high';
        } else if (uniqueHosts.size === 1 && hasRegulatory) {
          trustScore = 74;
          confidenceLevel = 'developing';
          preliminaryNotice = 'معلومة أولية قيد التحقق';
        } else if (uniqueHosts.size === 1) {
          trustScore = 66;
          confidenceLevel = 'developing';
          preliminaryNotice = 'معلومة أولية قيد التحقق';
        } else {
          trustScore = 35;
          rejectedLowTrust = true;
        }

        if (rejectedLowTrust || trustScore < 60) {
          rejectedMessages.push(
            `"${String(raw.headline || `مسودة ${idx + 1}`).slice(0, 70)}": لا توجد مصادر موثوقة كافية للنشر حالياً.`,
          );
          continue;
        }

        const cleanSlug =
          String(raw.slug || `insight-${Date.now()}-${idx}`)
            .toLowerCase()
            .replace(/[^a-z0-9-]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 80) || `insight-${Date.now()}-${idx}`;

        const diffObj = raw.standardDiff as { standard?: string; previousRequirement?: string; newUpdate?: string; workplaceImpact?: string } | undefined;
        const validDiff =
          diffObj && diffObj.standard && diffObj.previousRequirement && diffObj.newUpdate && diffObj.workplaceImpact
            ? diffObj
            : null;

        candidates.push({
          id: `ins-${Date.now().toString(36)}-${idx}`,
          slug: cleanSlug,
          metaTitle: String(raw.metaTitle || raw.headline || '').slice(0, 140),
          metaDescription: String(raw.metaDescription || raw.summary || '').slice(0, 260),
          headline: String(raw.headline || '').slice(0, 200),
          summary: String(raw.summary || '').slice(0, 600),
          category: raw.category || 'standards',
          industries: Array.isArray(raw.industries) && raw.industries.length ? raw.industries : ['construction'],
          interests: Array.isArray(raw.interests) && raw.interests.length ? raw.interests : ['osha_standards'],
          publishDate: String(raw.publishDate || nowIso).slice(0, 30),
          lastUpdatedAt: nowIso,
          status: 'under_review',
          scheduledAt: null,
          isFeatured: false,
          isWeeklyIncident: false,
          relatedPodcastId: 'ws-01',
          trustScore,
          confidenceLevel,
          preliminaryNotice: preliminaryNotice || '',
          rejectedLowTrust: false,
          sources: validSources,
          reviewerName: req.verifiedUser?.displayName || 'مراجعة إدارة Safe Era',
          facts: Array.isArray(raw.facts) ? (raw.facts as string[]).slice(0, 10) : [],
          analysis: String(raw.analysis || ''),
          hypotheses: Array.isArray(raw.hypotheses) ? (raw.hypotheses as string[]).slice(0, 8) : [],
          whatHappened: String(raw.whatHappened || ''),
          timeline: Array.isArray(raw.timeline) ? (raw.timeline as string[]).slice(0, 10) : [],
          directCauses: Array.isArray(raw.directCauses) ? (raw.directCauses as string[]).slice(0, 8) : [],
          contributingFactors: Array.isArray(raw.contributingFactors)
            ? (raw.contributingFactors as string[]).slice(0, 8)
            : [],
          rootCauseNodes: Array.isArray(raw.rootCauseNodes) ? (raw.rootCauseNodes as unknown[]).slice(0, 12) : [],
          correctiveActions: Array.isArray(raw.correctiveActions) ? (raw.correctiveActions as string[]).slice(0, 8) : [],
          preventiveActions: Array.isArray(raw.preventiveActions) ? (raw.preventiveActions as string[]).slice(0, 8) : [],
          lessonsLearned: Array.isArray(raw.lessonsLearned) ? (raw.lessonsLearned as string[]).slice(0, 8) : [],
          executiveSummary: raw.executiveSummary || {
            keyChange: String(raw.summary || '').slice(0, 180),
            businessImpact: 'يتطلب مراجعة إجراءات الامتثال الميدانية.',
            requiredAction: 'مراجعة تقييم المخاطر وتحديث تعليمات العمل.',
          },
          shortBulletin: String(raw.shortBulletin || ''),
          podcastScript: String(raw.podcastScript || ''),
          telegramPost: String(raw.telegramPost || ''),
          socialSummary: String(raw.socialSummary || ''),
          alertCategory: raw.alertCategory || 'global_bulletin',
          alertPriority: raw.alertPriority || 'important',
          watchStatus: 'active',
          impactAnalysis: raw.impactAnalysis || {
            whatChanged: String(raw.summary || ''),
            whoAffected: 'فرق السلامة والمشرفين في المواقع الصناعية والإنشائية',
            requiredActions: ['تحديث مصفوفة المخاطر HIRA', 'عقد محاضرة توعية قصيرة للعمال'],
            deadline: 'تطبيق فوري خلال ٣٠ يوماً',
            nonComplianceRisks: 'تعرض العاملين لمخاطر جسيمة ومخالفات تفتيش رسمية',
            relatedStandards: ['OSHA', 'ISO 45001'],
          },
          standardDiff: validDiff,
          readingMinutes:
            typeof raw.readingMinutes === 'number' && raw.readingMinutes >= 1
              ? Math.min(12, Math.max(1, Math.round(raw.readingMinutes)))
              : 4,
          roleImplications: raw.roleImplications || {
            safetyEngineers: 'مراجعة وتحديث تقييمات المخاطر HIRA/JSA وضوابط العمل الميدانية.',
            projectManagers: 'تضمين متطلبات الامتثال في الجدول الزمني للمشروع وتوفير الموارد الوقائية.',
            contractors: 'تأمين مهمات الوقاية المعتمدة وتصاريح العمل قبل بدء المهام.',
            supervisors: 'تنفيذ الفحص الميداني قبل الوردية ومتابعة التزام الفرق بالتعليمات.',
            companyManagement: 'اعتماد ضوابط الإيقاف الآمن والميزانية اللازمة لإغلاق فجوات الامتثال.',
          },
          revisionHistory: [
            {
              updatedAt: nowIso,
              reason: 'تجميع آلي موثق بانتظار اعتماد المالك',
              reviewerName: req.verifiedUser?.displayName || 'مجمّع Safe Era الآلي',
            },
          ],
        });
      }

      res.json({
        ok: true,
        candidates,
        rejectedCount: rejectedMessages.length,
        rejectedMessages,
        groundedLinksCount: verifiedGroundedList.length,
      });
    } catch (error) {
      console.error('Insights auto-collect error:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'تعذر تشغيل خط التجميع التلقائي للأخبار.',
      });
    }
  });

  // Publish approved Insight / Compliance Alert to Telegram Channel + return 5-format status
  app.post('/api/insights/publish-telegram', verifyFirebaseUser, async (req: AuthenticatedRequest, res) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({ error: 'صلاحيات المالك مطلوبة للنشر التلقائي على تليغرام.' });
        return;
      }

      const { headline, telegramPost, shortBulletin, slug, trustScore, alertPriority } = req.body || {};
      const cleanHeadline = String(headline || '').trim();
      if (!cleanHeadline) {
        res.status(400).json({ error: 'عنوان التحليل مطلوب للنشر.' });
        return;
      }

      const priorityBadge =
        alertPriority === 'critical'
          ? '🔴 تنبيه حرج وعاجل'
          : alertPriority === 'important'
            ? '🟠 تحديث تشريعي/معياري هام'
            : '🟢 نشرة معرفة وتوعية';

      const formattedMessage = [
        `${priorityBadge} | Safe Era Insights Center`,
        '',
        `*${cleanHeadline}*`,
        '',
        String(telegramPost || shortBulletin || '').trim(),
        '',
        `🛡️ مؤشر الموثوقية: ${Number(trustScore || 90)}/100`,
        slug ? `🔗 اقرأ التحليل الكامل على المنصة: ?insight=${encodeURIComponent(String(slug))}` : '',
        '#SafeEra #السلامة_المهنية #HSE',
      ]
        .filter(Boolean)
        .join('\n')
        .slice(0, 3900);

      const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
      const channelId = process.env.TELEGRAM_CHANNEL_ID?.trim();

      if (!token || !channelId) {
        res.json({
          ok: true,
          dispatched: false,
          configured: false,
          formattedMessage,
          message: 'تم اعتماد المنشور وتجهيز الصيغ الخمس. (أضف أسرار تليغرام للإرسال التلقائي المباشر).',
        });
        return;
      }

      const tgRes = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: channelId,
          text: formattedMessage,
          parse_mode: 'Markdown',
        }),
      });
      const tgJson = (await tgRes.json().catch(() => ({}))) as {
        ok?: boolean;
        description?: string;
        result?: { message_id?: number };
      };

      if (!tgRes.ok || !tgJson.ok) {
        res.status(502).json({
          ok: false,
          dispatched: false,
          configured: true,
          error: tgJson.description || 'تعذر إرسال النشرة لقناة تليغرام.',
        });
        return;
      }

      res.json({
        ok: true,
        dispatched: true,
        configured: true,
        telegramMessageId: tgJson.result?.message_id ?? null,
        formattedMessage,
        message: 'تم اعتماد المقال ونشر النشرة التلقائية على قناة تليغرام ✅',
      });
    } catch (error) {
      console.error('Insights Telegram dispatch error:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'تعذر النشر على تليغرام.',
      });
    }
  });

  // --- Safety Intelligence Platform API (RSS + Gemini + SQLite + Ticker) ---
  app.use(
    '/api/incidents',
    createIncidentsRouter({
      requireAdminMiddleware: async (req: Request, res: Response, next: NextFunction) => {
        const resolved = await resolveVerifiedUserFromRequest(req);
        if (!resolved.user) {
          res.status(resolved.status || 401).json({
            ok: false,
            error: resolved.error || 'تعذر التحقق من صلاحية الحساب.',
          });
          return;
        }
        if (!isVerifiedAdmin(resolved.user)) {
          res.status(403).json({
            ok: false,
            error: 'صلاحيات المالك مطلوبة لتشغيل جامع أخبار السلامة.',
          });
          return;
        }
        next();
      },
    }),
  );
  app.use('/api/ticker', createTickerRouter());
  startNewsCollectorJob();

  // --- Phase 7G: Safe Era Automated HSE Jobs Intelligence Platform ---
  app.get('/api/jobs/aggregated', async (_req: Request, res: Response) => {
    try {
      const snapshot = await getAggregatedJobsSnapshot();
      res.json({
        ok: true,
        jobs: snapshot.jobs,
        sourceStatuses: snapshot.sourceStatuses,
        lastRun: snapshot.lastRun,
        updatedAt: snapshot.updatedAt,
      });
    } catch (err) {
      console.error('Aggregated jobs fetch error:', err);
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to load aggregated HSE jobs.',
      });
    }
  });

  app.get('/api/jobs/monitor', async (_req: Request, res: Response) => {
    try {
      const snapshot = await getAggregatedJobsSnapshot();
      const history = readImportRunHistory();
      const migrationReport = readJobMigrationReport();
      const backups = listJobBackupSnapshots();
      const byCountry = new Map<string, number>();
      const byCategory = new Map<string, number>();
      const byEmployer = new Map<string, number>();
      const bySourceType = new Map<string, number>();

      for (const job of snapshot.jobs) {
        byCountry.set(job.country, (byCountry.get(job.country) || 0) + 1);
        byCategory.set(job.roleCategory, (byCategory.get(job.roleCategory) || 0) + 1);
        byEmployer.set(job.company, (byEmployer.get(job.company) || 0) + 1);
        const st = job.sourceType || 'PartnerSource';
        bySourceType.set(st, (bySourceType.get(st) || 0) + 1);
      }

      const sortedCompanies = Array.from(byEmployer.entries())
        .map(([company, count]) => ({ company, count }))
        .sort((a, b) => b.count - a.count);

      res.json({
        ok: true,
        lastRun: snapshot.lastRun,
        sourceStatuses: snapshot.sourceStatuses,
        history,
        migrationReport,
        backups,
        stats: {
          totalJobs: snapshot.jobs.length,
          importedJobs: snapshot.jobs.length,
          failedImports: snapshot.lastRun?.failedCount ?? 0,
          activeSources: snapshot.sourceStatuses.filter((s) => s.status === 'active').length,
          duplicatesRemoved: snapshot.lastRun?.duplicatesRemoved ?? 0,
          legacyJobsRetained: snapshot.jobs.filter((j) => j.isLegacy).length,
          jobsBySourceType: Array.from(bySourceType.entries())
            .map(([sourceType, count]) => ({ sourceType, count }))
            .sort((a, b) => b.count - a.count),
          jobsByCountry: Array.from(byCountry.entries())
            .map(([country, count]) => ({ country, count }))
            .sort((a, b) => b.count - a.count),
          jobsByCategory: Array.from(byCategory.entries())
            .map(([category, count]) => ({ category, count }))
            .sort((a, b) => b.count - a.count),
          jobsByCompany: sortedCompanies,
          topEmployers: sortedCompanies.slice(0, 10),
          validationReport: migrationReport?.validationReport || null,
          rollbackSupported: true,
          systemHealth: snapshot.lastRun?.systemHealth || 'healthy',
        },
      });
    } catch (err) {
      console.error('Jobs monitor error:', err);
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to load jobs monitor telemetry.',
      });
    }
  });

  app.get('/api/jobs/migration-report', async (_req: Request, res: Response) => {
    try {
      await getAggregatedJobsSnapshot();
      const report = readJobMigrationReport();
      const backups = listJobBackupSnapshots();
      res.json({
        ok: true,
        report,
        backups,
      });
    } catch (err) {
      console.error('Migration report error:', err);
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to load migration report.',
      });
    }
  });

  app.post('/api/jobs/migrate', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({
          ok: false,
          error: 'Safe Era admin privileges are required to execute or verify non-destructive job migration.',
        });
        return;
      }

      const { payload, report } = await runEgyptGulfJobsMigration(
        `admin-migrate:${req.verifiedUser?.email || 'admin'}`,
      );
      const backups = listJobBackupSnapshots();
      res.json({
        ok: true,
        jobs: payload.jobs,
        sourceStatuses: payload.sourceStatuses,
        lastRun: payload.lastRun,
        updatedAt: payload.updatedAt,
        report,
        backups,
      });
    } catch (err) {
      console.error('Job migration execution error:', err);
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Job migration failed.',
      });
    }
  });

  app.post('/api/jobs/rollback', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({
          ok: false,
          error: 'Safe Era admin privileges are required to restore a backup snapshot.',
        });
        return;
      }
      const { backupId } = (req.body || {}) as { backupId?: string };
      const result = await rollbackJobsToBackup(
        typeof backupId === 'string' && backupId.trim() ? backupId.trim() : undefined,
        `admin-rollback:${req.verifiedUser?.email || 'admin'}`,
      );
      res.json({
        ok: true,
        ...result,
      });
    } catch (err) {
      console.error('Job rollback error:', err);
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to roll back jobs backup.',
      });
    }
  });

  app.post('/api/jobs/import-url', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({
          ok: false,
          error: 'Safe Era admin privileges are required for legal feed URL imports.',
        });
        return;
      }
      const { url } = (req.body || {}) as { url?: string };
      if (!url || typeof url !== 'string') {
        res.status(400).json({ ok: false, error: 'A valid HTTP/HTTPS career feed URL is required.' });
        return;
      }
      const result = await importJobsFromLegalUrl(url, req.verifiedUser?.email || 'admin');
      res.json({
        ok: true,
        ...result,
      });
    } catch (err) {
      console.error('Admin URL job import error:', err);
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to import jobs from provided URL.',
      });
    }
  });

  app.post('/api/jobs/sync', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({
          ok: false,
          error: 'Safe Era admin privileges are required to trigger manual job aggregation sync.',
        });
        return;
      }

      const snapshot = await runAutomatedJobAggregation(`manual:${req.verifiedUser?.email || 'admin'}`);
      const migrationReport = readJobMigrationReport();
      res.json({
        ok: true,
        jobs: snapshot.jobs,
        sourceStatuses: snapshot.sourceStatuses,
        lastRun: snapshot.lastRun,
        migrationReport,
        updatedAt: snapshot.updatedAt,
      });
    } catch (err) {
      console.error('Manual job sync error:', err);
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Job aggregation sync failed.',
      });
    }
  });

  app.get('/api/content/feed', (_req: Request, res: Response) => {
    try {
      const items = readContentCache();
      res.json({ ok: true, items });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Failed to fetch content feed.' });
    }
  });

  app.post('/api/content/publish', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required to publish content.' });
        return;
      }
      const body = req.body || {};
      if (!body.title || !body.contentType || !body.summary || !body.contentBody) {
        res.status(400).json({ ok: false, error: 'Missing required content fields (title, contentType, summary, contentBody).' });
        return;
      }
      const result = await publishContentItem(body, req.verifiedUser?.email || 'admin');
      res.json({ ok: true, ...result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to publish content.';
      console.error('Content publish error:', err);
      const isConfigOrClientError =
        msg.includes('Simulation Mode is disabled') || msg.includes('Missing required');
      res.status(isConfigOrClientError ? 400 : 500).json({ ok: false, error: msg });
    }
  });

  app.post('/api/content/interact', async (req: Request, res: Response) => {
    try {
      const { contentId, type, utmSource } = (req.body || {}) as {
        contentId?: string;
        type?: 'view' | 'click' | 'read_more' | 'complete' | 'course_enroll' | 'podcast_play' | 'job_click';
        utmSource?: string;
      };
      if (!contentId || !type) {
        res.status(400).json({ ok: false, error: 'contentId and type are required.' });
        return;
      }
      const updated = recordContentInteraction(contentId, type, utmSource);
      if (!updated) {
        res.status(404).json({ ok: false, error: 'Content item not found.' });
        return;
      }
      res.json({ ok: true, item: updated });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Interaction tracking failed.' });
    }
  });

  app.get('/api/content/facebook-audit', async (_req: Request, res: Response) => {
    try {
      const audit = await auditFacebookConnection();
      res.json({ ok: true, audit });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Audit failed.' });
    }
  });

  app.post('/api/content/facebook-live-test', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required for live publishing tests.' });
        return;
      }
      const result = await runLiveFacebookPublishingTest();
      res.status(result.ok ? 200 : 400).json(result);
    } catch (err) {
      res.status(500).json({
        ok: false,
        outputStatus: 'Blocking Issue Report',
        simulationModeStatus: 'Disabled',
        error: err instanceof Error ? err.message : 'Live publishing test failed.',
      });
    }
  });

  app.post('/api/content/sync-engagement', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
        return;
      }
      const result = await syncLiveFacebookEngagement();
      res.json({ ok: !result.error, ...result });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Engagement sync failed.',
      });
    }
  });

  app.get('/api/content/module-sources', (_req: Request, res: Response) => {
    try {
      const courses = SEED_CATALOG.filter((c) => c.category === 'advanced_course')
        .slice(0, 6)
        .map((c) => ({
          id: c.id,
          contentType: 'Course' as const,
          title: c.title,
          summary: c.subtitle || c.description.slice(0, 180),
          contentBody: c.description,
          externalUrl: '/#catalog',
          bannerTheme: 'amber',
        }));

      const podcasts = SEED_CATALOG.filter((c) => c.category === 'free_podcast')
        .slice(0, 6)
        .map((c) => ({
          id: c.id,
          contentType: 'Podcast' as const,
          title: c.title,
          summary: c.subtitle || c.description.slice(0, 180),
          contentBody: c.description,
          externalUrl: '/#insights',
          bannerTheme: 'navy',
        }));

      let incidents: Array<{
        id: string;
        contentType: 'Safety Incident';
        title: string;
        summary: string;
        contentBody: string;
        externalUrl: string;
        bannerTheme: string;
      }> = [];
      try {
        incidents = listIncidents({ limit: 5 }).map((inc) => ({
          id: `inc_${inc.id}`,
          contentType: 'Safety Incident' as const,
          title: inc.title_en || inc.title_ar,
          summary: inc.summary_ar || `${inc.severity} safety incident reported in ${inc.country || 'Global'}.`,
          contentBody: inc.summary_ar || inc.title_en,
          externalUrl: inc.source_url || '/#insights',
          bannerTheme: 'crimson',
        }));
      } catch {
        // Incidents DB may not have rows yet
      }

      const standards = STANDARD_CATEGORIES.slice(0, 6).map((st) => ({
        id: st.id,
        contentType: 'Standard Update' as const,
        title: `${st.shortCode} — ${st.titleAr}`,
        summary: st.subtitleAr,
        contentBody: `${st.issuingBody}: ${st.researchFocus}`,
        externalUrl: '/#standards',
        bannerTheme: 'emerald',
      }));

      res.json({
        ok: true,
        connectedModules: {
          contentCenter: true,
          newsFeed: true,
          courseAnnouncements: courses.length,
          podcastAnnouncements: podcasts.length,
          safetyIncidents: incidents.length,
          standardsUpdates: standards.length,
        },
        sources: { courses, podcasts, incidents, standards },
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to load connected module sources.',
      });
    }
  });

  app.get('/api/content/intelligence-summary', (_req: Request, res: Response) => {
    try {
      const summary = getIntelligenceDashboardSummary();
      res.json({ ok: true, summary });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to build safety intelligence summary.',
      });
    }
  });

  app.get('/api/content/sources-architecture', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      sources: AUTOMATED_SOURCE_REGISTRY,
    });
  });

  app.patch('/api/content/admin-item/:contentId', verifyFirebaseUser, (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
        return;
      }
      const { contentId } = req.params;
      const updated = updateAdminContentItem(String(contentId), req.body || {});
      if (!updated) {
        res.status(404).json({ ok: false, error: 'Content item not found.' });
        return;
      }
      res.json({ ok: true, item: updated });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to update intelligence record.',
      });
    }
  });

  app.get('/api/content/population-status', (_req: Request, res: Response) => {
    try {
      const status = getPopulationStatus();
      res.json({ ok: true, status });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to fetch automated population status.',
      });
    }
  });

  app.post('/api/content/population-run', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
        return;
      }
      const maxNew = Math.min(10, Math.max(1, Number(req.body?.maxNew || 6)));
      const status = await runAutomatedSafetyPopulation('manual-admin', maxNew);
      res.json({ ok: true, status });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Automated safety population run failed.',
      });
    }
  });

  app.get('/api/content/templates', (_req: Request, res: Response) => {
    try {
      const templates = readContentTemplates();
      res.json({ ok: true, templates });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to load content templates.',
      });
    }
  });

  app.put('/api/content/templates/:templateId', verifyFirebaseUser, (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
        return;
      }
      const updated = updateContentTemplate(String(req.params.templateId), req.body || {});
      if (!updated) {
        res.status(404).json({ ok: false, error: 'Template not found.' });
        return;
      }
      res.json({ ok: true, template: updated });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to update content template.',
      });
    }
  });

  // Phase 8.4 — Safe Era AI Content Writer Endpoints
  app.post('/api/ai-writer/generate', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
        return;
      }
      const body = req.body || {};
      if (!body.title || !body.summary || !body.category) {
        res.status(400).json({ ok: false, error: 'title, category, and summary are required.' });
        return;
      }
      const generated = await generateAiWriterPackage({
        title: String(body.title).trim(),
        category: body.category,
        country: body.country || 'Global',
        industry: body.industry || 'Construction',
        summary: String(body.summary).trim(),
        sourceUrl: body.sourceUrl ? String(body.sourceUrl).trim() : undefined,
        keywords: body.keywords ? String(body.keywords).trim() : undefined,
        mode: body.mode || 'Educational',
        language: body.language || 'bilingual',
      });
      res.json({ ok: true, generated });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'AI Content generation failed.',
      });
    }
  });

  app.get('/api/ai-writer/drafts', verifyFirebaseUser, (req: AuthenticatedRequest, res: Response) => {
    if (!isVerifiedAdmin(req.verifiedUser)) {
      res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
      return;
    }
    res.json({ ok: true, drafts: readAiWriterDrafts() });
  });

  app.post('/api/ai-writer/drafts', verifyFirebaseUser, (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
        return;
      }
      if (!req.body?.payload) {
        res.status(400).json({ ok: false, error: 'Draft payload is required.' });
        return;
      }
      const draft = saveAiWriterDraft(req.body.payload);
      res.json({ ok: true, draft });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Failed to save draft.' });
    }
  });

  app.post('/api/ai-writer/drafts/:draftId/approve', verifyFirebaseUser, (req: AuthenticatedRequest, res: Response) => {
    if (!isVerifiedAdmin(req.verifiedUser)) {
      res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
      return;
    }
    const approved = Boolean(req.body?.approved ?? true);
    const draft = approveAiWriterDraft(String(req.params.draftId), approved);
    if (!draft) {
      res.status(404).json({ ok: false, error: 'Draft not found.' });
      return;
    }
    res.json({ ok: true, draft });
  });

  app.post('/api/ai-writer/drafts/:draftId/publish', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
        return;
      }
      const target = req.body?.publishTarget || 'Platform Only';
      const result = await publishAiWriterDraft(
        String(req.params.draftId),
        target,
        req.verifiedUser?.email || 'admin',
        req.body?.overridePayload,
      );
      res.json({ ok: true, ...result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to publish AI draft.';
      res.status(msg.includes('approval') || msg.includes('Simulation Mode') ? 400 : 500).json({
        ok: false,
        error: msg,
      });
    }
  });

  app.get('/api/ai-writer/analytics', (_req: Request, res: Response) => {
    res.json({ ok: true, analytics: getAiWriterAnalyticsSummary() });
  });

  // Phase 8.5 — Safe Era AI Safety Research Assistant & Public Research Library
  app.get('/api/research/library', (_req: Request, res: Response) => {
    try {
      const records = readResearchLibrary();
      const analytics = getResearchAnalyticsSummary();
      res.json({ ok: true, records, analytics });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to read Safety Research Library.',
      });
    }
  });

  app.post('/api/research/:researchId/view', (req: Request, res: Response) => {
    const updated = incrementResearchView(String(req.params.researchId));
    if (!updated) {
      res.status(404).json({ ok: false, error: 'Research record not found.' });
      return;
    }
    res.json({ ok: true, record: updated });
  });

  app.post('/api/ai-research/analyze', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
        return;
      }
      const body = req.body || {};
      const record = await analyzeSafetyResearchInput({
        inputMethod: body.inputMethod || 'Manual Paste',
        contentType: body.contentType || 'Safety Incident',
        sourceUrl: body.sourceUrl,
        pastedText: body.pastedText,
        titleHint: body.titleHint,
      });
      res.json({ ok: true, record, analytics: getResearchAnalyticsSummary() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Safety research analysis failed.';
      res.status(msg.includes('Please provide') || msg.includes('Could not fetch') ? 400 : 500).json({
        ok: false,
        error: msg,
      });
    }
  });

  app.post('/api/ai-research/copilot', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
        return;
      }
      const question = String(req.body?.question || '').trim();
      if (!question) {
        res.status(400).json({ ok: false, error: 'Question is required for AI Safety Copilot.' });
        return;
      }
      const reply = await askSafetyResearchCopilot({
        researchId: req.body?.researchId,
        question,
      });
      res.json({ ok: true, reply });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'AI Safety Copilot unavailable.',
      });
    }
  });

  app.post('/api/ai-research/:researchId/publish', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
        return;
      }
      const target = req.body?.publishTarget || 'Platform Only';
      const result = await publishResearchToContentCenter(
        String(req.params.researchId),
        target,
        req.verifiedUser?.email || 'admin',
      );
      res.json({ ok: true, ...result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to publish research dossier.';
      res.status(msg.includes('Simulation Mode') ? 400 : 500).json({ ok: false, error: msg });
    }
  });

  // Phase 8.6 — Predictive Risk Intelligence Engine Endpoints
  app.get('/api/risk-intelligence/summary', (_req: Request, res: Response) => {
    try {
      const snapshot = buildPredictiveRiskSnapshot();
      res.json({ ok: true, snapshot });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to compute predictive risk snapshot.',
      });
    }
  });

  app.post('/api/risk-intelligence/generate', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
        return;
      }
      const body = req.body || {};
      const result = await generateAiExecutiveOrCampaign({
        action: body.action === 'executive' ? 'executive' : 'campaign',
        riskCategory: body.riskCategory || 'Working At Height',
        cadence: body.cadence,
        reportType: body.reportType,
      });
      const snapshot = buildPredictiveRiskSnapshot();
      res.json({ ok: true, ...result, snapshot });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'AI predictive synthesis failed.',
      });
    }
  });

  app.post('/api/risk-intelligence/copilot', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
        return;
      }
      const question = String(req.body?.question || '').trim();
      if (!question) {
        res.status(400).json({ ok: false, error: 'Question is required for Risk Intelligence Copilot.' });
        return;
      }
      const reply = await askPredictiveRiskCopilot(question);
      res.json({ ok: true, reply });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Risk Intelligence Copilot unavailable.',
      });
    }
  });

  app.post('/api/risk-intelligence/publish', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
        return;
      }
      const result = await publishRiskTrendOneClick({
        riskCategory: req.body?.riskCategory || 'Working At Height',
        publishTarget: req.body?.publishTarget || 'Platform Only',
        adminEmail: req.verifiedUser?.email || 'admin',
      });
      res.json({ ok: true, ...result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to publish predictive risk workflow.';
      res.status(msg.includes('Simulation Mode') ? 400 : 500).json({ ok: false, error: msg });
    }
  });

  app.post('/api/risk-intelligence/campaign/:campaignId/click', (req: Request, res: Response) => {
    const updated = recordCampaignClick(String(req.params.campaignId));
    res.json({ ok: true, campaign: updated });
  });

  // --- Phase 8.7A: Podcast Hub & RSS Distribution System ---
  app.get('/podcast/rss.xml', (req: Request, res: Response) => {
    const origin = `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    const rssXml = generatePodcastRssXml(origin);
    res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(rssXml);
  });

  app.get('/podcast/:episodeId/transcript.txt', (req: Request, res: Response) => {
    const origin = `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    const ep = getPodcastEpisodeById(String(req.params.episodeId), origin);
    if (!ep) {
      res.status(404).type('text/plain').send('Transcript not found.');
      return;
    }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(`${ep.title} (${ep.englishTitle})\nHost: ${ep.host}\nStandard: ${ep.standardRef}\n\n${ep.transcript}`);
  });

  app.get('/api/podcasts/hub', (req: Request, res: Response) => {
    const origin = `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    const summary = getPodcastHubSummary(origin);
    res.json({ ok: true, ...summary });
  });

  app.get('/api/podcasts/episodes/:episodeId', (req: Request, res: Response) => {
    const origin = `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    const episode = getPodcastEpisodeById(String(req.params.episodeId), origin);
    if (!episode) {
      res.status(404).json({ ok: false, error: 'Podcast episode not found.' });
      return;
    }
    res.json({ ok: true, episode });
  });

  app.post('/api/podcasts/episodes', verifyFirebaseUser, (req: AuthenticatedRequest, res: Response) => {
    if (!isVerifiedAdmin(req.verifiedUser)) {
      res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
      return;
    }
    const body = req.body || {};
    if (!body.title || !body.summary || !body.transcript) {
      res.status(400).json({ ok: false, error: 'Episode title, summary, and transcript are required.' });
      return;
    }
    const origin = `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    const episode = createPodcastEpisode(body, origin);
    res.json({ ok: true, episode });
  });

  app.post('/api/podcasts/episodes/:episodeId/play', (req: Request, res: Response) => {
    const origin = `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    const playsCount = incrementEpisodePlayCount(String(req.params.episodeId), origin);
    res.json({ ok: true, playsCount });
  });

  app.post('/api/podcasts/ai-package', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
        return;
      }
      const body = req.body || {};
      if (!body.title || !body.summary) {
        res.status(400).json({ ok: false, error: 'Title and summary are required to generate AI package.' });
        return;
      }
      const origin = `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
      const pkg = await generateAiPodcastDistributionPackage(body, origin);
      res.json({ ok: true, package: pkg });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'AI podcast package generation failed.',
      });
    }
  });

  app.post('/api/podcasts/episodes/:episodeId/publish-distribution', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
        return;
      }
      const origin = `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
      const result = await publishPodcastEpisodeDistribution(
        {
          episodeId: String(req.params.episodeId),
          publishTarget: (req.body?.publishTarget as 'Platform Only' | 'Facebook Only' | 'Both') || 'Platform Only',
          adminEmail: req.verifiedUser?.email || 'admin',
        },
        origin,
      );
      res.json({ ok: true, ...result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to publish podcast distribution.';
      res.status(msg.includes('Simulation Mode') ? 400 : 500).json({ ok: false, error: msg });
    }
  });

  app.post('/api/podcasts/episodes/:episodeId/generate-audio', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
        return;
      }
      const origin = `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
      const epId = String(req.params.episodeId || '');
      const ep = getPodcastEpisodeById(epId, origin);
      if (!ep) {
        res.status(404).json({ ok: false, error: 'Podcast episode not found.' });
        return;
      }
      const { voiceSource, hostVoice, coHostVoice, voiceMode, forceRegenerate } = req.body || {};
      const audioResult = await generateAndPersistPodcastAudio({
        episodeId: ep.episodeId,
        title: ep.title,
        scriptText: ep.transcript,
        voiceSource:
          voiceSource === 'elevenlabs' || voiceSource === 'gemini'
            ? (voiceSource as PodcastVoiceSource)
            : undefined,
        hostVoice:
          hostVoice === 'Charon' || hostVoice === 'Puck' || hostVoice === 'Aoede'
            ? (hostVoice as PodcastGeminiVoiceName)
            : 'Charon',
        coHostVoice:
          coHostVoice === 'Aoede' || coHostVoice === 'Charon' || coHostVoice === 'Puck'
            ? (coHostVoice as PodcastGeminiVoiceName)
            : 'Aoede',
        voiceMode:
          voiceMode === 'single' || voiceMode === 'dual' || voiceMode === 'auto' ? voiceMode : 'auto',
        forceRegenerate: forceRegenerate !== false,
      });

      const updatedEpisode = updatePodcastEpisodeAudio(ep.episodeId, audioResult.audioUrl, origin, {
        voiceProvider: audioResult.provider,
        voiceName: audioResult.voiceName,
        audioGeneratedAt: new Date().toISOString(),
        mimeType: audioResult.mimeType,
        byteLength: audioResult.byteLength,
      });

      res.json({
        ok: true,
        episode: updatedEpisode,
        audioUrl: audioResult.audioUrl,
        mimeType: audioResult.mimeType,
        byteLength: audioResult.byteLength,
        provider: audioResult.provider,
        voiceName: audioResult.voiceName,
        fallbackUsed: audioResult.fallbackUsed,
        fallbackReason: audioResult.fallbackReason,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to synthesize podcast audio.';
      const status = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') ? 429 : 500;
      res.status(status).json({ ok: false, error: msg });
    }
  });

  app.get('/api/podcasts/episodes/:episodeId/download-audio', (req: Request, res: Response) => {
    try {
      const safeId = sanitizeSafeId(String(req.params.episodeId || ''));
      const mp3Path = path.resolve(AUDIO_DIR, `episode_${safeId}.mp3`);
      const wavPath = path.resolve(AUDIO_DIR, `episode_${safeId}.wav`);

      if (fs.existsSync(mp3Path) && mp3Path.startsWith(AUDIO_DIR + path.sep)) {
        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('Content-Disposition', `attachment; filename="SafeEra-${safeId}.mp3"`);
        res.setHeader('Content-Length', String(fs.statSync(mp3Path).size));
        fs.createReadStream(mp3Path).pipe(res);
        return;
      }

      if (fs.existsSync(wavPath) && wavPath.startsWith(AUDIO_DIR + path.sep)) {
        res.setHeader('Content-Type', 'audio/wav');
        res.setHeader('Content-Disposition', `attachment; filename="SafeEra-${safeId}.wav"`);
        res.setHeader('Content-Length', String(fs.statSync(wavPath).size));
        fs.createReadStream(wavPath).pipe(res);
        return;
      }

      res.status(404).json({
        ok: false,
        error: 'Audio file has not been generated for this episode yet. Click Generate Human Audio first.',
      });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Invalid episode ID.',
      });
    }
  });

  app.post('/api/podcasts/episodes/:episodeId/publish-youtube', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
        return;
      }
      const origin = `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
      const result = await publishPodcastEpisodeToYouTube(String(req.params.episodeId), origin);
      res.json(result);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to publish podcast to YouTube.',
      });
    }
  });

  app.delete('/api/podcasts/episodes/:episodeId', verifyFirebaseUser, (req: AuthenticatedRequest, res: Response) => {
    if (!isVerifiedAdmin(req.verifiedUser)) {
      res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
      return;
    }
    const deleted = deletePodcastEpisode(String(req.params.episodeId));
    res.json({ ok: deleted });
  });

  // --- Phase 8.8: Video Intelligence & Multi-Channel Publishing System ---
  app.get('/api/videos/center', (req: Request, res: Response) => {
    const origin = `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    const summary = getVideoCenterSummary(origin);
    const certificates = readVideoCertificates();
    res.json({ ok: true, ...summary, recentCertificates: certificates.slice(0, 12) });
  });

  app.get('/api/videos/:videoId', (req: Request, res: Response) => {
    const origin = `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    const video = getVideoById(String(req.params.videoId), origin);
    if (!video) {
      res.status(404).json({ ok: false, error: 'Video asset not found.' });
      return;
    }
    res.json({ ok: true, video });
  });

  app.post('/api/videos/upload', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
        return;
      }
      const body = req.body || {};
      if (!body.title || !body.summary || !body.transcript) {
        res.status(400).json({ ok: false, error: 'Video title, summary, and transcript are required.' });
        return;
      }
      const origin = `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
      const video = await processUploadedVideo(
        {
          ...body,
          adminEmail: req.verifiedUser?.email || 'admin',
        },
        origin,
      );
      res.json({ ok: true, video });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Video processing pipeline failed.',
      });
    }
  });

  app.post('/api/videos/ai-enrich', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isVerifiedAdmin(req.verifiedUser)) {
        res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
        return;
      }
      const body = req.body || {};
      if (!body.title || !body.summary) {
        res.status(400).json({ ok: false, error: 'Video title and summary are required.' });
        return;
      }
      const enrichment = await generateAiVideoIntelligence(body);
      res.json({ ok: true, enrichment });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'AI video enrichment failed.',
      });
    }
  });

  app.post('/api/videos/:videoId/event', (req: Request, res: Response) => {
    const body = req.body || {};
    const updated = recordVideoAnalyticsEvent({
      videoId: String(req.params.videoId),
      eventType: body.eventType || 'video_view',
      utmSource: body.utmSource || null,
    });
    if (!updated) {
      res.status(404).json({ ok: false, error: 'Video not found.' });
      return;
    }
    res.json({ ok: true, analytics: updated.analytics });
  });

  app.post('/api/videos/:videoId/quiz', (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      const result = submitVideoQuizAndIssueCertificate({
        videoId: String(req.params.videoId),
        learnerName: String(body.learnerName || 'Safe Era Learner'),
        answers: Array.isArray(body.answers) ? body.answers : [],
      });
      res.json({ ok: true, ...result });
    } catch (err) {
      res.status(404).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Quiz submission failed.',
      });
    }
  });

  app.post('/api/videos/:videoId/youtube-publish', verifyFirebaseUser, (req: AuthenticatedRequest, res: Response) => {
    if (!isVerifiedAdmin(req.verifiedUser)) {
      res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
      return;
    }
    const updated = markYoutubePublished(String(req.params.videoId), req.body?.youtubeVideoId);
    if (!updated) {
      res.status(404).json({ ok: false, error: 'Video not found.' });
      return;
    }
    res.json({ ok: true, video: updated });
  });

  app.post('/api/videos/:videoId/tiktok-publish', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    if (!isVerifiedAdmin(req.verifiedUser)) {
      res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
      return;
    }
    try {
      const origin = `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
      const privacyLevel =
        req.body?.privacyLevel === 'PUBLIC_TO_EVERYONE' ? 'PUBLIC_TO_EVERYONE' : 'SELF_ONLY';
      const result = await publishExistingVideoToTikTok(
        String(req.params.videoId),
        privacyLevel,
        origin,
      );
      if (!result) {
        res.status(404).json({ ok: false, error: 'Video not found.' });
        return;
      }
      res.status(result.tiktokResult.success ? 200 : 400).json({
        ok: result.tiktokResult.success,
        video: result.video,
        tiktokResult: result.tiktokResult,
        error: result.tiktokResult.error,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'TikTok publishing failed.',
      });
    }
  });

  app.delete('/api/videos/:videoId', verifyFirebaseUser, (req: AuthenticatedRequest, res: Response) => {
    if (!isVerifiedAdmin(req.verifiedUser)) {
      res.status(403).json({ ok: false, error: 'Safe Era admin privileges are required.' });
      return;
    }
    const deleted = deleteVideoAsset(String(req.params.videoId));
    res.json({ ok: deleted });
  });

  // --- Publisher Settings Center (Platform Owner Only) ---
  app.get('/api/publisher/settings', verifyFirebaseUser, (req: AuthenticatedRequest, res: Response) => {
    if (!isVerifiedOwner(req.verifiedUser)) {
      res.status(403).json({ ok: false, error: 'Access Restricted: Safe Era Platform Owner privileges required.' });
      return;
    }
    const channels = getPublisherSettings();
    res.json({ ok: true, channels });
  });

  app.get('/api/publisher/summary', verifyFirebaseUser, (req: AuthenticatedRequest, res: Response) => {
    if (!isVerifiedOwner(req.verifiedUser)) {
      res.status(403).json({ ok: false, error: 'Access Restricted: Safe Era Platform Owner privileges required.' });
      return;
    }
    const summary = getOwnerDashboardSummary();
    res.json({ ok: true, summary });
  });

  app.get('/api/publisher/logs', verifyFirebaseUser, (req: AuthenticatedRequest, res: Response) => {
    if (!isVerifiedOwner(req.verifiedUser)) {
      res.status(403).json({ ok: false, error: 'Access Restricted: Safe Era Platform Owner privileges required.' });
      return;
    }
    const logs = getPublishingLogs();
    res.json({ ok: true, logs });
  });

  app.post('/api/publisher/channel/:channelId/toggle', verifyFirebaseUser, (req: AuthenticatedRequest, res: Response) => {
    if (!isVerifiedOwner(req.verifiedUser)) {
      res.status(403).json({ ok: false, error: 'Access Restricted: Safe Era Platform Owner privileges required.' });
      return;
    }
    const channelId = req.params.channelId as SupportedPublisherChannel;
    const isConnected = Boolean(req.body?.isConnected);
    const updated = toggleChannelConnection(channelId, isConnected);
    res.json({ ok: true, channels: updated });
  });

  app.post('/api/publisher/settings', verifyFirebaseUser, (req: AuthenticatedRequest, res: Response) => {
    if (!isVerifiedOwner(req.verifiedUser)) {
      res.status(403).json({ ok: false, error: 'Access Restricted: Safe Era Platform Owner privileges required.' });
      return;
    }
    const channels = req.body?.channels;
    if (!Array.isArray(channels)) {
      res.status(400).json({ ok: false, error: 'Channels array is required.' });
      return;
    }
    savePublisherSettings(channels);
    res.json({ ok: true, channels: getPublisherSettings() });
  });

  app.post('/api/publisher/credentials', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    if (!isVerifiedOwner(req.verifiedUser)) {
      res.status(403).json({ ok: false, error: 'Access Restricted: Safe Era Platform Owner privileges required.' });
      return;
    }
    const { channelId, credentials, accountName, channelName, clearFields } = req.body || {};
    if (!channelId || typeof channelId !== 'string') {
      res.status(400).json({ ok: false, error: 'Valid channelId is required.' });
      return;
    }
    if (!credentials || typeof credentials !== 'object') {
      res.status(400).json({ ok: false, error: 'Credentials object is required.' });
      return;
    }
    try {
      const updatedChannels = saveChannelCredentials(
        channelId as SupportedPublisherChannel,
        credentials,
        { accountName, channelName, clearFields },
      );
      const summary = getOwnerDashboardSummary();
      const audit = channelId === 'facebook' ? await auditFacebookConnection() : undefined;
      res.json({
        ok: true,
        channels: updatedChannels,
        summary,
        ...(audit ? { audit } : {}),
      });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to save channel credentials.',
      });
    }
  });

  app.post('/api/publisher/test-channel', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    if (!isVerifiedOwner(req.verifiedUser)) {
      res.status(403).json({ ok: false, error: 'Access Restricted: Safe Era Platform Owner privileges required.' });
      return;
    }
    const { channelId, credentials } = req.body || {};
    if (!channelId) {
      res.status(400).json({ ok: false, error: 'channelId is required.' });
      return;
    }
    try {
      const result = await testChannelConnection(channelId, credentials || {});
      res.json({ ok: true, ...result });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Channel connection test failed.',
      });
    }
  });

  // Owner-only ElevenLabs Voice Cloning credentials endpoints
  app.get('/api/publisher/elevenlabs', verifyFirebaseUser, (req: AuthenticatedRequest, res: Response) => {
    if (!isVerifiedOwner(req.verifiedUser)) {
      res.status(403).json({ ok: false, error: 'Access Restricted: Safe Era Platform Owner privileges required.' });
      return;
    }
    res.json({ ok: true, elevenlabs: getElevenLabsStatus() });
  });

  app.post('/api/publisher/elevenlabs', verifyFirebaseUser, (req: AuthenticatedRequest, res: Response) => {
    if (!isVerifiedOwner(req.verifiedUser)) {
      res.status(403).json({ ok: false, error: 'Access Restricted: Safe Era Platform Owner privileges required.' });
      return;
    }
    const { apiKey, voiceId, clearFields } = req.body || {};
    const status = saveElevenLabsCredentials({ apiKey, voiceId, clearFields });
    res.json({ ok: true, elevenlabs: status });
  });

  app.post('/api/publisher/elevenlabs/test', verifyFirebaseUser, async (req: AuthenticatedRequest, res: Response) => {
    if (!isVerifiedOwner(req.verifiedUser)) {
      res.status(403).json({ ok: false, error: 'Access Restricted: Safe Era Platform Owner privileges required.' });
      return;
    }
    const { apiKey, voiceId } = req.body || {};
    const result = await testElevenLabsConnection({ apiKey, voiceId });
    res.json({ ok: true, ...result });
  });

  // --- TikTok 1-Click OAuth 2.0 Flow (Platform Owner Only Initiation + Public Callback) ---
  app.get('/api/auth/tiktok/url', verifyFirebaseUser, (req: AuthenticatedRequest, res: Response) => {
    if (!isVerifiedOwner(req.verifiedUser)) {
      res.status(403).json({ ok: false, error: 'Access Restricted: Safe Era Platform Owner privileges required.' });
      return;
    }

    const creds = resolveChannelCredentials('tiktok');
    if (!creds.clientKey || !creds.clientSecret) {
      res.status(400).json({
        ok: false,
        error: 'Please save TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET first before connecting TikTok.',
      });
      return;
    }

    const { state, nonce } = createTikTokOAuthState(req.verifiedUser?.uid || 'owner');
    res.cookie(TIKTOK_STATE_COOKIE_NAME, nonce, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      path: TIKTOK_CALLBACK_PATH,
      maxAge: 10 * 60 * 1000,
    });

    const redirectUri = getTikTokRedirectUri();
    const params = new URLSearchParams({
      client_key: creds.clientKey,
      scope: 'user.info.basic,video.publish,video.upload',
      response_type: 'code',
      redirect_uri: redirectUri,
      state,
    });

    res.json({
      ok: true,
      url: `https://www.tiktok.com/v2/auth/authorize/?${params.toString()}`,
      redirectUri,
    });
  });

  app.get([TIKTOK_CALLBACK_PATH, `${TIKTOK_CALLBACK_PATH}/`], async (req: Request, res: Response) => {
    const error = typeof req.query.error === 'string' ? req.query.error : undefined;
    const errorDescription =
      typeof req.query.error_description === 'string' ? req.query.error_description : undefined;
    const code = typeof req.query.code === 'string' ? req.query.code : undefined;
    const state = typeof req.query.state === 'string' ? req.query.state : undefined;

    const cookies = parseCookies(req.headers.cookie);
    const stateNonce = cookies[TIKTOK_STATE_COOKIE_NAME];

    res.clearCookie(TIKTOK_STATE_COOKIE_NAME, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      path: TIKTOK_CALLBACK_PATH,
    });

    if (error) {
      res
        .status(400)
        .type('html')
        .send(
          renderTikTokOAuthCallbackHtml({
            success: false,
            errorMessage: errorDescription || error,
          }),
        );
      return;
    }

    const stateCheck = consumeTikTokOAuthState(state, stateNonce);
    if (!code || !stateCheck.valid) {
      res
        .status(400)
        .type('html')
        .send(
          renderTikTokOAuthCallbackHtml({
            success: false,
            errorMessage: !code
              ? 'Missing TikTok authorization code.'
              : 'Invalid or expired OAuth state. Please start again from Publisher Settings.',
          }),
        );
      return;
    }

    try {
      const exchange = await exchangeTikTokAuthorizationCode(code, getTikTokRedirectUri());
      if (!exchange.success) {
        res
          .status(400)
          .type('html')
          .send(
            renderTikTokOAuthCallbackHtml({
              success: false,
              errorMessage: exchange.error || 'TikTok token exchange failed.',
            }),
          );
        return;
      }

      res
        .status(200)
        .type('html')
        .send(
          renderTikTokOAuthCallbackHtml({
            success: true,
            channelName: exchange.channelName,
          }),
        );
    } catch (err) {
      console.error('TikTok OAuth callback error:', err);
      res
        .status(500)
        .type('html')
        .send(
          renderTikTokOAuthCallbackHtml({
            success: false,
            errorMessage: 'Unexpected error exchanging TikTok authorization code.',
          }),
        );
    }
  });

  startAutomatedJobAggregatorCron();
  startAutomatedSafetyPopulationCron();

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Safe Era server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Safe Era server:', err);
  process.exit(1);
});

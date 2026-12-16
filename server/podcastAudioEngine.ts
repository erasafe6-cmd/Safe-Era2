import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { promisify } from 'util';
import { GoogleGenAI } from '@google/genai';
import {
  recordPublishingLog,
  resolveElevenLabsCredentials,
} from './publisherSettingsEngine.ts';
import type { PodcastGeminiVoiceName, PodcastVoiceSource } from '../src/types/platform.ts';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const AUDIO_DIR = path.resolve(__dirname, '../data/audio');

if (!fs.existsSync(AUDIO_DIR)) {
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
}

// Module-scope v1beta audio client per Gemini Speech & Audio guidelines
let cachedAudioAi: GoogleGenAI | null = null;
let cachedAudioAiKey = '';

function getModuleAudioAi(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment secrets.');
  }
  if (!cachedAudioAi || cachedAudioAiKey !== apiKey) {
    cachedAudioAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedAudioAiKey = apiKey;
  }
  return cachedAudioAi;
}

export function sanitizeEpisodeId(rawId: string): string {
  const cleaned = String(rawId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 72);
  if (!cleaned) {
    throw new Error('Invalid podcast episode identifier.');
  }
  return cleaned;
}

function ensureWavBuffer(rawBuf: Buffer): Buffer {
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

async function convertWavToMp3(wavBuffer: Buffer, mp3TargetPath: string): Promise<boolean> {
  const tmpWavPath = `${mp3TargetPath}.tmp.${Date.now()}.wav`;
  try {
    await fs.promises.writeFile(tmpWavPath, ensureWavBuffer(wavBuffer));
    await execFileAsync('ffmpeg', [
      '-y',
      '-i',
      tmpWavPath,
      '-vn',
      '-ar',
      '44100',
      '-ac',
      '1',
      '-c:a',
      'libmp3lame',
      '-b:a',
      '128k',
      mp3TargetPath,
    ]);
    return fs.existsSync(mp3TargetPath) && fs.statSync(mp3TargetPath).size > 256;
  } catch (err) {
    console.warn('ffmpeg MP3 conversion failed, falling back to WAV:', err);
    return false;
  } finally {
    if (fs.existsSync(tmpWavPath)) {
      await fs.promises.unlink(tmpWavPath).catch(() => {});
    }
  }
}

function splitPodcastDialogue(
  title: string,
  scriptText: string,
  voiceMode: 'single' | 'dual' | 'auto',
): { hostText: string; coHostText: string } | null {
  const lines = scriptText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const hostMarkers = ['المذيع:', 'Host:', 'مذيع:'];
  const guestMarkers = ['الضيف:', 'Co-Host:', 'Guest:', 'المشارك:'];

  const hasExplicitDialogue =
    lines.some((l) => hostMarkers.some((m) => l.startsWith(m))) &&
    lines.some((l) => guestMarkers.some((m) => l.startsWith(m)));

  if (hasExplicitDialogue) {
    const hostText = lines
      .filter((l) => hostMarkers.some((m) => l.startsWith(m)))
      .map((l) => l.replace(/^(المذيع:|Host:|مذيع:)\s*/i, ''))
      .join(' ')
      .trim();
    const coHostText = lines
      .filter((l) => guestMarkers.some((m) => l.startsWith(m)))
      .map((l) => l.replace(/^(الضيف:|Co-Host:|Guest:|المشارك:)\s*/i, ''))
      .join(' ')
      .trim();
    if (hostText && coHostText) {
      return { hostText: hostText.slice(0, 2200), coHostText: coHostText.slice(0, 2200) };
    }
  }

  if (voiceMode === 'dual') {
    const sentences = scriptText
      .split(/(?<=[.!?؟\n])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const midpoint = Math.max(1, Math.ceil(sentences.length / 2));
    const hostText = `${title}. ${sentences.slice(0, midpoint).join(' ')}`.trim().slice(0, 2200);
    const coHostText =
      sentences.slice(midpoint).join(' ').trim().slice(0, 2200) ||
      'Absolutely, applying these proactive engineering controls prevents workplace incidents before operations start.';
    if (hostText && coHostText) {
      return { hostText, coHostText };
    }
  }

  return null;
}

async function synthesizeWithElevenLabs(params: {
  text: string;
  apiKey: string;
  voiceId: string;
}): Promise<Buffer> {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(params.voiceId)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'xi-api-key': params.apiKey,
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text: params.text.slice(0, 4800),
      model_id: 'eleven_multilingual_v2',
      voice_settings: {
        stability: 0.45,
        similarity_boost: 0.78,
        style: 0.16,
        use_speaker_boost: true,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`ElevenLabs API error (${res.status}): ${errText.slice(0, 240) || res.statusText}`);
  }

  const arrayBuf = await res.arrayBuffer();
  const buf = Buffer.from(arrayBuf);
  if (buf.length < 256) {
    throw new Error('ElevenLabs API returned an empty audio stream.');
  }
  return buf;
}

async function synthesizeWithGeminiNativeAudio(params: {
  title: string;
  scriptText: string;
  hostVoice: PodcastGeminiVoiceName;
  coHostVoice: PodcastGeminiVoiceName;
  voiceMode: 'single' | 'dual' | 'auto';
}): Promise<{ wavBuffer: Buffer; voiceLabel: string }> {
  const audioAi = getModuleAudioAi();
  const cleanScript = `${params.title}.\n${params.scriptText}`.trim().slice(0, 4400);
  const containsArabic = /[\u0600-\u06FF]/.test(cleanScript);
  const dialogue = splitPodcastDialogue(params.title, params.scriptText, params.voiceMode);

  if (dialogue) {
    try {
      const multiInteraction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-tts',
        input: [
          {
            type: 'text',
            text: `Host: ${dialogue.hostText}`,
            annotations: [
              {
                type: 'speech_metadata',
                speaker: 'Host',
                style:
                  'Natural, warm, authoritative Arabic & English occupational safety podcast host with human breath cadence, emotional warmth, and crisp Modern Standard Arabic articulation',
              },
            ],
          },
          {
            type: 'text',
            text: `CoHost: ${dialogue.coHostText}`,
            annotations: [
              {
                type: 'speech_metadata',
                speaker: 'CoHost',
                style:
                  'Articulate, engaging co-host & senior safety specialist with natural conversational pacing and clear Arabic/English pronunciation',
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: {
            speakers: [
              { speaker: 'Host', voice: params.hostVoice },
              { speaker: 'CoHost', voice: params.coHostVoice },
            ],
          },
        } as any,
        store: false,
      });

      const base64Audio = multiInteraction.output_audio?.data;
      if (base64Audio) {
        return {
          wavBuffer: ensureWavBuffer(Buffer.from(base64Audio, 'base64')),
          voiceLabel: `Gemini Studio Dual-Host (${params.hostVoice} + ${params.coHostVoice})`,
        };
      }
    } catch (multiErr) {
      const msg = multiErr instanceof Error ? multiErr.message : String(multiErr);
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('API key')) {
        throw multiErr;
      }
      console.warn('Gemini dual-host TTS fell back to single studio host:', msg);
    }
  }

  const singleInteraction = await audioAi.interactions.create({
    model: 'gemini-3.8-flash-lite-tts',
    input: [
      {
        type: 'text',
        text: cleanScript,
        annotations: [
          {
            type: 'speech_metadata',
            style: containsArabic
              ? 'Warm, natural human Arabic occupational safety podcast narrator, engaging broadcast cadence, realistic inflection, crisp Modern Standard Arabic pronunciation'
              : 'Warm, articulate occupational safety podcast host, broadcast studio pacing, engaging human tone',
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [
        {
          language: containsArabic ? 'ar-EG' : 'en-US',
          voice: params.hostVoice,
        },
      ],
    } as any,
    store: false,
  });

  const singleBase64 = singleInteraction.output_audio?.data;
  if (!singleBase64) {
    throw new Error('Gemini Native Audio did not return audio data.');
  }

  return {
    wavBuffer: ensureWavBuffer(Buffer.from(singleBase64, 'base64')),
    voiceLabel: `Gemini Studio Human Voice (${params.hostVoice})`,
  };
}

export interface GeneratePodcastAudioParams {
  episodeId: string;
  title: string;
  scriptText: string;
  voiceSource?: PodcastVoiceSource;
  hostVoice?: PodcastGeminiVoiceName;
  coHostVoice?: PodcastGeminiVoiceName;
  voiceMode?: 'single' | 'dual' | 'auto';
  forceRegenerate?: boolean;
}

export interface GeneratePodcastAudioResult {
  audioUrl: string;
  fullPath: string;
  mimeType: string;
  byteLength: number;
  generatedNow: boolean;
  provider: PodcastVoiceSource;
  voiceName: string;
  fallbackUsed: boolean;
  fallbackReason?: string;
}

export async function generateAndPersistPodcastAudio(
  params: GeneratePodcastAudioParams,
): Promise<GeneratePodcastAudioResult> {
  const safeId = sanitizeEpisodeId(params.episodeId);
  const mp3Filename = `episode_${safeId}.mp3`;
  const wavFilename = `episode_${safeId}.wav`;
  const mp3FullPath = path.resolve(AUDIO_DIR, mp3Filename);
  const wavFullPath = path.resolve(AUDIO_DIR, wavFilename);

  if (!mp3FullPath.startsWith(AUDIO_DIR + path.sep) || !wavFullPath.startsWith(AUDIO_DIR + path.sep)) {
    throw new Error('Invalid audio file path.');
  }

  const elevenCreds = resolveElevenLabsCredentials();
  const hasElevenLabs = Boolean(elevenCreds.apiKey && elevenCreds.voiceId);
  const requestedSource: PodcastVoiceSource =
    params.voiceSource || (hasElevenLabs ? 'elevenlabs' : 'gemini');

  const hostVoice: PodcastGeminiVoiceName = params.hostVoice || 'Charon';
  const coHostVoice: PodcastGeminiVoiceName = params.coHostVoice || 'Aoede';
  const voiceMode = params.voiceMode || 'auto';

  if (!params.forceRegenerate && fs.existsSync(mp3FullPath)) {
    const stat = fs.statSync(mp3FullPath);
    return {
      audioUrl: `/media/audio/${mp3Filename}`,
      fullPath: mp3FullPath,
      mimeType: 'audio/mpeg',
      byteLength: stat.size,
      generatedNow: false,
      provider: requestedSource,
      voiceName:
        requestedSource === 'elevenlabs' && hasElevenLabs
          ? 'My Cloned Voice (ElevenLabs)'
          : `Gemini Studio Voice (${hostVoice})`,
      fallbackUsed: false,
    };
  }

  let fallbackUsed = false;
  let fallbackReason: string | undefined;

  // Primary Option: Personal Voice Cloning via ElevenLabs Multilingual v2
  if (requestedSource === 'elevenlabs') {
    if (!hasElevenLabs) {
      fallbackUsed = true;
      fallbackReason =
        'ElevenLabs credentials (ELEVENLABS_API_KEY / ELEVENLABS_VOICE_ID) not configured — automatically switched to Free Studio Human AI Voice (Gemini Audio).';
    } else {
      try {
        const cleanScript = `${params.title}.\n${params.scriptText}`.trim();
        const mp3Buf = await synthesizeWithElevenLabs({
          text: cleanScript,
          apiKey: elevenCreds.apiKey,
          voiceId: elevenCreds.voiceId,
        });
        await fs.promises.writeFile(mp3FullPath, mp3Buf);
        if (fs.existsSync(wavFullPath)) {
          await fs.promises.unlink(wavFullPath).catch(() => {});
        }
        recordPublishingLog({
          channelId: 'spotify',
          channelName: 'Podcast Audio Engine',
          action: 'Generated Episode MP3 (ElevenLabs)',
          status: 'success',
          details: `Synthesized MP3 (${Math.round(mp3Buf.length / 1024)} KB) using ElevenLabs Multilingual v2 voice ${elevenCreds.voiceId}`,
        });
        return {
          audioUrl: `/media/audio/${mp3Filename}`,
          fullPath: mp3FullPath,
          mimeType: 'audio/mpeg',
          byteLength: mp3Buf.length,
          generatedNow: true,
          provider: 'elevenlabs',
          voiceName: 'My Cloned Voice (ElevenLabs Multilingual v2)',
          fallbackUsed: false,
        };
      } catch (elevenErr) {
        fallbackUsed = true;
        fallbackReason =
          elevenErr instanceof Error
            ? `${elevenErr.message} — automatically switched to Free Studio Human AI Voice (Gemini Audio).`
            : 'ElevenLabs quota or API error — automatically switched to Studio Human AI Voice (Gemini Audio).';
        console.warn('ElevenLabs synthesis fallback to Gemini Native Audio:', fallbackReason);
      }
    }
  }

  // Free Built-in Studio Option / Automatic Fallback: Gemini Native Audio
  const geminiResult = await synthesizeWithGeminiNativeAudio({
    title: params.title,
    scriptText: params.scriptText,
    hostVoice,
    coHostVoice,
    voiceMode,
  });

  const convertedToMp3 = await convertWavToMp3(geminiResult.wavBuffer, mp3FullPath);
  if (convertedToMp3) {
    if (fs.existsSync(wavFullPath)) {
      await fs.promises.unlink(wavFullPath).catch(() => {});
    }
    const byteLength = fs.statSync(mp3FullPath).size;
    recordPublishingLog({
      channelId: 'spotify',
      channelName: 'Podcast Audio Engine',
      action: fallbackUsed ? 'Generated Episode MP3 (Gemini Fallback)' : 'Generated Episode MP3 (Gemini Audio)',
      status: 'success',
      details: `Synthesized MP3 (${Math.round(byteLength / 1024)} KB) via ${geminiResult.voiceLabel}`,
    });
    return {
      audioUrl: `/media/audio/${mp3Filename}`,
      fullPath: mp3FullPath,
      mimeType: 'audio/mpeg',
      byteLength,
      generatedNow: true,
      provider: 'gemini',
      voiceName: geminiResult.voiceLabel,
      fallbackUsed,
      fallbackReason,
    };
  }

  // Only reached if ffmpeg is unavailable: persist WAV cleanly
  await fs.promises.writeFile(wavFullPath, geminiResult.wavBuffer);
  return {
    audioUrl: `/media/audio/${wavFilename}`,
    fullPath: wavFullPath,
    mimeType: 'audio/wav',
    byteLength: geminiResult.wavBuffer.length,
    generatedNow: true,
    provider: 'gemini',
    voiceName: geminiResult.voiceLabel,
    fallbackUsed,
    fallbackReason,
  };
}

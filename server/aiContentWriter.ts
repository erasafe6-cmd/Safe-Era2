import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import type {
  AiWriterContentMode,
  AiWriterDraftRecord,
  AiWriterGenerateRequest,
  AiWriterGeneratedPackage,
  ContentType,
  PublishedContentItem,
} from '../src/types/platform.ts';
import {
  buildDefaultEducationLayer,
  buildDefaultIncidentDetails,
  enrichSafetyKnowledge,
  evaluateContentQuality,
} from '../src/services/safetyIntelligenceService.ts';
import { buildFacebookTeaserPayload } from '../src/services/contentTemplateService.ts';
import { publishContentItem, readContentCache, readContentTemplates } from './contentPublisher.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data/content');
const DRAFTS_FILE = path.resolve(DATA_DIR, 'ai_writer_drafts.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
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

export function readAiWriterDrafts(): AiWriterDraftRecord[] {
  try {
    if (fs.existsSync(DRAFTS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DRAFTS_FILE, 'utf-8'));
      if (Array.isArray(parsed)) return parsed as AiWriterDraftRecord[];
    }
  } catch {
    // Empty drafts
  }
  return [];
}

function saveAiWriterDrafts(drafts: AiWriterDraftRecord[]): void {
  fs.writeFileSync(DRAFTS_FILE, JSON.stringify(drafts, null, 2), 'utf-8');
}

function getWorkflowGuidancePrompt(category: ContentType, mode: AiWriterContentMode): string {
  const lower = category.toLowerCase();
  const modeGuidance = `Writing Mode: ${mode}. Strictly maintain professional HSE educational language, zero graphic or disturbing descriptions, zero sensationalism, and factual precision.`;

  if (lower.includes('incident') || lower.includes('accident') || lower.includes('fire') || lower.includes('alert') || lower.includes('lesson')) {
    return `${modeGuidance}\nInclude Safety Incident Workflow fields (whatHappened, potentialCauses, contributingFactors, lessonsLearned, recommendedControls, trainingRecommendations).`;
  }
  if (lower.includes('standard') || lower.includes('regulat')) {
    return `${modeGuidance}\nInclude Standards Update Workflow fields (keyChanges, whyItMatters, operationalImpact, recommendedActions, trainingSuggestions).`;
  }
  if (lower.includes('course')) {
    return `${modeGuidance}\nInclude Course Workflow fields (courseDescription, learningObjectives, expectedOutcomes, careerBenefits, certificateBenefits, stickerBenefits).`;
  }
  if (lower.includes('podcast')) {
    return `${modeGuidance}\nInclude Podcast Workflow fields (episodeSummary, keyDiscussionPoints, listenerBenefits).`;
  }
  return modeGuidance;
}

export async function generateAiWriterPackage(
  input: AiWriterGenerateRequest,
): Promise<AiWriterGeneratedPackage> {
  const ai = getGeminiClient();
  const generationId = `aiw_${Date.now().toString(36)}`;
  const generatedAt = new Date().toISOString();

  const knowledge = enrichSafetyKnowledge({
    title: input.title,
    summary: input.summary,
    contentBody: `${input.summary} ${input.keywords || ''}`,
    contentType: input.category,
    industry: input.industry,
    incidentType: 'Training & Awareness',
  });

  const prompt = [
    'You are the Safe Era Senior HSE Editorial & Instructional Content Writer.',
    'Generate a complete, non-graphic, education-first bilingual (Arabic & English) safety content package.',
    'CRITICAL RULES:',
    '- Strictly educational HSE tone. NO graphic descriptions, NO sensationalism, NO fabricated accidents or fake statistics.',
    '- Facebook Teasers MUST be short curiosity-driven teasers with a Read More CTA — NEVER include full analysis or full course text inside the Facebook teaser.',
    getWorkflowGuidancePrompt(input.category, input.mode),
    '',
    `Title: ${input.title}`,
    `Category: ${input.category}`,
    `Country: ${input.country}`,
    `Industry: ${input.industry}`,
    `Requested Language Output: ${input.language}`,
    `Summary / Brief: ${input.summary}`,
    input.sourceUrl ? `Reference Source URL: ${input.sourceUrl}` : '',
    input.keywords ? `Keywords: ${input.keywords}` : '',
    `Matched Safe Era Courses: ${knowledge.linkedCourses.map((c) => c.title).join(' | ')}`,
    `Matched Safety Stickers: ${knowledge.linkedStickers.map((s) => `${s.code} (${s.name})`).join(' | ')}`,
  ]
    .filter(Boolean)
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'Output valid structured JSON matching the schema. Produce high-precision Arabic and English HSE editorial copy suitable for engineers, safety managers, and executives.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          arabicFullArticle: { type: Type.STRING },
          englishFullArticle: { type: Type.STRING },
          arabicFacebookTeaser: { type: Type.STRING },
          englishFacebookTeaser: { type: Type.STRING },
          newsFeedSummary: { type: Type.STRING },
          newsFeedSummaryAr: { type: Type.STRING },
          seoMetaTitle: { type: Type.STRING },
          seoMetaDescription: { type: Type.STRING },
          seoKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
          openGraphDescription: { type: Type.STRING },
          socialMediaCaption: { type: Type.STRING },
          bannerHeadline: { type: Type.STRING },
          bannerHeadlineAr: { type: Type.STRING },
          bannerSubheadline: { type: Type.STRING },
          bannerSubheadlineAr: { type: Type.STRING },
          suggestedHashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
          whatHappened: { type: Type.STRING },
          potentialCauses: { type: Type.ARRAY, items: { type: Type.STRING } },
          contributingFactors: { type: Type.ARRAY, items: { type: Type.STRING } },
          lessonsLearned: { type: Type.ARRAY, items: { type: Type.STRING } },
          recommendedControls: { type: Type.ARRAY, items: { type: Type.STRING } },
          trainingRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
          keyChanges: { type: Type.ARRAY, items: { type: Type.STRING } },
          whyItMatters: { type: Type.STRING },
          operationalImpact: { type: Type.STRING },
          recommendedActions: { type: Type.ARRAY, items: { type: Type.STRING } },
          trainingSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          courseDescription: { type: Type.STRING },
          learningObjectives: { type: Type.ARRAY, items: { type: Type.STRING } },
          expectedOutcomes: { type: Type.ARRAY, items: { type: Type.STRING } },
          careerBenefits: { type: Type.ARRAY, items: { type: Type.STRING } },
          certificateBenefits: { type: Type.STRING },
          stickerBenefits: { type: Type.STRING },
          episodeSummary: { type: Type.STRING },
          keyDiscussionPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
          listenerBenefits: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'arabicFullArticle',
          'englishFullArticle',
          'arabicFacebookTeaser',
          'englishFacebookTeaser',
          'newsFeedSummary',
          'newsFeedSummaryAr',
          'seoMetaTitle',
          'seoMetaDescription',
          'seoKeywords',
          'openGraphDescription',
          'socialMediaCaption',
          'bannerHeadline',
          'bannerHeadlineAr',
          'bannerSubheadline',
          'bannerSubheadlineAr',
          'suggestedHashtags',
        ],
      },
    },
  });

  const rawText = (response.text || '{}').trim();
  const parsed = JSON.parse(rawText) as Record<string, unknown>;

  const str = (key: string, fallback = ''): string =>
    typeof parsed[key] === 'string' && (parsed[key] as string).trim()
      ? (parsed[key] as string).trim()
      : fallback;

  const strArr = (key: string, fallback: string[] = []): string[] =>
    Array.isArray(parsed[key]) && (parsed[key] as unknown[]).length > 0
      ? (parsed[key] as unknown[]).map((x) => String(x).trim()).filter(Boolean)
      : fallback;

  const englishFullArticle = str('englishFullArticle', input.summary);
  const arabicFullArticle = str('arabicFullArticle', input.summary);
  const newsFeedSummary = str('newsFeedSummary', input.summary);
  const newsFeedSummaryAr = str('newsFeedSummaryAr', input.summary);
  const bannerHeadline = str('bannerHeadline', input.title);
  const bannerHeadlineAr = str('bannerHeadlineAr', input.title);

  const quality = evaluateContentQuality({
    title: bannerHeadline,
    summary: newsFeedSummary,
    contentBody: englishFullArticle,
  });

  const teaser = buildFacebookTeaserPayload(
    {
      contentId: generationId,
      title: bannerHeadline,
      titleAr: bannerHeadlineAr,
      contentType: input.category,
      summary: str('englishFacebookTeaser', newsFeedSummary),
      summaryAr: str('arabicFacebookTeaser', newsFeedSummaryAr),
      industry: input.industry,
      language: input.language,
      externalUrl: `/news/${generationId}`,
    },
    { templates: readContentTemplates() },
  );

  const lowerCat = input.category.toLowerCase();
  const pkg: AiWriterGeneratedPackage = {
    generationId,
    generatedAt,
    input,
    arabicFullArticle,
    englishFullArticle,
    arabicFacebookTeaser: str('arabicFacebookTeaser', teaser.summaryAr || newsFeedSummaryAr),
    englishFacebookTeaser: str('englishFacebookTeaser', teaser.summary),
    newsFeedSummary,
    newsFeedSummaryAr,
    seoMetaTitle: str('seoMetaTitle', `${input.title} | Safe Era`),
    seoMetaDescription: str('seoMetaDescription', newsFeedSummary.slice(0, 155)),
    seoKeywords: strArr('seoKeywords', [input.industry, input.country, 'Safe Era', 'HSE']),
    openGraphDescription: str('openGraphDescription', newsFeedSummary),
    socialMediaCaption: str('socialMediaCaption', teaser.summary),
    bannerHeadline,
    bannerHeadlineAr,
    bannerSubheadline: str('bannerSubheadline', `${input.industry} · ${input.country}`),
    bannerSubheadlineAr: str('bannerSubheadlineAr', `${input.industry} · ${input.country}`),
    suggestedHashtags: strArr('suggestedHashtags', teaser.hashtags),
    ...(lowerCat.includes('incident') || lowerCat.includes('accident') || lowerCat.includes('fire') || lowerCat.includes('alert') || lowerCat.includes('lesson')
      ? {
          incidentWorkflow: {
            whatHappened: str('whatHappened', newsFeedSummary),
            potentialCauses: strArr('potentialCauses', [
              'Inadequate pre-task hazard verification prior to execution',
            ]),
            contributingFactors: strArr('contributingFactors', [
              'Contractor onboarding or supervision alignment gaps',
            ]),
            lessonsLearned: strArr('lessonsLearned', [
              'Verify engineering and isolation controls prior to authorizing high-risk work',
            ]),
            recommendedControls: strArr('recommendedControls', [
              'Enforce Permit-to-Work hold points and independent pre-start inspections',
            ]),
            trainingRecommendations: strArr('trainingRecommendations', [
              `Enroll site teams in ${knowledge.linkedCourses[0]?.title || 'Safe Era Core HSE'}`,
            ]),
          },
        }
      : {}),
    ...(lowerCat.includes('standard') || lowerCat.includes('regulat')
      ? {
          standardsWorkflow: {
            keyChanges: strArr('keyChanges', [
              'Updated compliance governance and hazard audit documentation clauses',
            ]),
            whyItMatters: str('whyItMatters', newsFeedSummary),
            operationalImpact: str(
              'operationalImpact',
              `Direct audit impact for ${input.industry} operations across ${input.country}.`,
            ),
            recommendedActions: strArr('recommendedActions', [
              'Conduct a gap assessment against updated management system requirements',
            ]),
            trainingSuggestions: strArr('trainingSuggestions', [
              'Complete ISO 45001 internal auditor and contractor pre-qualification modules',
            ]),
          },
        }
      : {}),
    ...(lowerCat.includes('course')
      ? {
          courseWorkflow: {
            courseDescription: str('courseDescription', englishFullArticle),
            learningObjectives: strArr('learningObjectives', [
              'Apply systematic risk assessment and field controls',
            ]),
            expectedOutcomes: strArr('expectedOutcomes', [
              'Audit-ready operational compliance and verified helmet competency',
            ]),
            careerBenefits: strArr('careerBenefits', knowledge.careerPaths || []),
            certificateBenefits: str(
              'certificateBenefits',
              'Earn a QR-verified Safe Era credential linked to your Career Profile.',
            ),
            stickerBenefits: str(
              'stickerBenefits',
              `Unlock ${knowledge.linkedStickers.map((s) => `${s.code} ${s.name}`).join(', ')}.`,
            ),
          },
        }
      : {}),
    ...(lowerCat.includes('podcast')
      ? {
          podcastWorkflow: {
            episodeSummary: str('episodeSummary', newsFeedSummary),
            keyDiscussionPoints: strArr('keyDiscussionPoints', [
              'Field leadership practices and proactive leading indicators',
            ]),
            listenerBenefits: strArr('listenerBenefits', [
              'Actionable frameworks ready for site toolbox briefings',
            ]),
          },
        }
      : {}),
    knowledgeEnrichment: knowledge,
    facebookTeaserPreview: teaser,
    qualityCheck: {
      professionalTone: true,
      nonGraphic: quality.nonGraphicCompliant,
      educationalValue: true,
      score: quality.qualityScore,
    },
  };

  return pkg;
}

export function saveAiWriterDraft(payload: AiWriterGeneratedPackage): AiWriterDraftRecord {
  const drafts = readAiWriterDrafts();
  const now = new Date().toISOString();
  const existingIdx = drafts.findIndex((d) => d.payload.generationId === payload.generationId);

  if (existingIdx !== -1) {
    drafts[existingIdx] = {
      ...drafts[existingIdx],
      updatedAt: now,
      payload,
    };
    saveAiWriterDrafts(drafts);
    return drafts[existingIdx];
  }

  const record: AiWriterDraftRecord = {
    draftId: `draft_${Date.now().toString(36)}`,
    status: 'draft',
    adminApproved: false,
    createdAt: now,
    updatedAt: now,
    payload,
  };
  drafts.unshift(record);
  saveAiWriterDrafts(drafts);
  return record;
}

export function approveAiWriterDraft(draftId: string, approved: boolean): AiWriterDraftRecord | null {
  const drafts = readAiWriterDrafts();
  const idx = drafts.findIndex((d) => d.draftId === draftId);
  if (idx === -1) return null;
  drafts[idx] = {
    ...drafts[idx],
    adminApproved: approved,
    status: approved ? 'approved' : 'draft',
    updatedAt: new Date().toISOString(),
  };
  saveAiWriterDrafts(drafts);
  return drafts[idx];
}

export async function publishAiWriterDraft(
  draftId: string,
  publishTarget: PublishedContentItem['publishTarget'],
  adminEmail: string,
  overridePayload?: Partial<AiWriterGeneratedPackage>,
): Promise<{ draft: AiWriterDraftRecord; published: Awaited<ReturnType<typeof publishContentItem>> }> {
  const drafts = readAiWriterDrafts();
  const idx = drafts.findIndex((d) => d.draftId === draftId);
  if (idx === -1) {
    throw new Error('AI Writer draft not found.');
  }

  const draft = drafts[idx];
  if (!draft.adminApproved) {
    throw new Error('Admin approval is required before publishing AI-generated content.');
  }

  const pkg = { ...draft.payload, ...(overridePayload || {}) };
  const lang = pkg.input.language;

  const title = lang === 'ar' ? pkg.bannerHeadlineAr : pkg.input.title;
  const summary = lang === 'ar' ? pkg.newsFeedSummaryAr : pkg.newsFeedSummary;
  const body =
    lang === 'ar'
      ? pkg.arabicFullArticle
      : lang === 'bilingual'
        ? `${pkg.englishFullArticle}\n\n---\n\n${pkg.arabicFullArticle}`
        : pkg.englishFullArticle;

  const itemPayload: Omit<
    PublishedContentItem,
    'contentId' | 'createdAt' | 'platformViews' | 'platformClicks' | 'facebookEngagement'
  > = {
    title,
    titleAr: pkg.bannerHeadlineAr,
    contentType: pkg.input.category,
    publishTarget,
    language: lang,
    summary,
    summaryAr: pkg.newsFeedSummaryAr,
    contentBody: body,
    contentBodyAr: pkg.arabicFullArticle,
    bannerTheme: pkg.input.category.toLowerCase().includes('alert') ? 'crimson' : 'emerald',
    externalUrl: pkg.input.sourceUrl || undefined,
    status: 'published',
    facebookPosted: false,
    facebookPublishingMode: 'teaser',
    facebookTeaser: pkg.facebookTeaserPreview,
    authorEmail: adminEmail,
    country: pkg.input.country,
    industry: pkg.input.industry,
    severity: pkg.input.category.toLowerCase().includes('alert') ? 'High' : 'Advisory',
    featured: false,
    reviewStatus: 'Approved',
    knowledgeEnrichment: pkg.knowledgeEnrichment,
    seo: {
      title: pkg.seoMetaTitle,
      description: pkg.seoMetaDescription,
      keywords: pkg.seoKeywords,
      ogDescription: pkg.openGraphDescription,
    },
    generatedByAi: true,
    aiMode: pkg.input.mode,
  };

  const details = buildDefaultIncidentDetails(itemPayload as PublishedContentItem);
  if (pkg.incidentWorkflow) {
    details.whatHappened = pkg.incidentWorkflow.whatHappened;
    details.potentialCauses = pkg.incidentWorkflow.potentialCauses;
    details.contributingFactors = pkg.incidentWorkflow.contributingFactors;
    details.lessonsLearned = pkg.incidentWorkflow.lessonsLearned;
    details.recommendedControls = pkg.incidentWorkflow.recommendedControls;
  }
  itemPayload.incidentDetails = details;
  itemPayload.educationalLayer = buildDefaultEducationLayer(itemPayload as PublishedContentItem, details);

  const published = await publishContentItem(itemPayload, adminEmail);

  drafts[idx] = {
    ...draft,
    status: 'published',
    publishedContentId: published.item.contentId,
    updatedAt: new Date().toISOString(),
  };
  saveAiWriterDrafts(drafts);

  return { draft: drafts[idx], published };
}

export function getAiWriterAnalyticsSummary() {
  const drafts = readAiWriterDrafts();
  const feed = readContentCache();
  const aiPublished = feed.filter((i) => i.generatedByAi);

  const facebookClicks = aiPublished.reduce((acc, i) => acc + (i.facebookEngagement?.clicks || 0), 0);
  const articleReads = aiPublished.reduce((acc, i) => acc + (i.platformViews || 0), 0);
  const courseConversions = aiPublished.reduce(
    (acc, i) => acc + (i.funnelMetrics?.courseEnrollments || 0),
    0,
  );

  return {
    contentGenerated: drafts.length,
    contentApproved: drafts.filter((d) => d.adminApproved).length,
    contentPublished: Math.max(
      drafts.filter((d) => d.status === 'published').length,
      aiPublished.length,
    ),
    facebookClicks,
    articleReads,
    courseConversions,
  };
}

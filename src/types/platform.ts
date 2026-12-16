import type { CatalogCategory, PaymentMethodKey, QuizQuestion } from '../data/seedCatalog';

export type EnrollmentMode = 'self_paced' | 'live_instructor';

export type MembershipTierId = 'safety_learner' | 'certified_professional' | 'safety_expert';

export interface MembershipCardData {
  memberFullName: string;
  memberId: string;
  memberSinceYear: string;
  issueDateEnglish: string;
  status: MemberStatus;
  verificationStatus: string;
  tierId: MembershipTierId;
  tierLabel: 'Safety Learner' | 'Certified Professional' | 'Safety Expert';
  tierBadgeText: 'SAFETY LEARNER' | 'CERTIFIED PROFESSIONAL' | 'SAFETY EXPERT';
  tierDescription: string;
  tierCategoryLabel: string;
  verifyUrl: string;
  serialNumber: string;
  photoUrl: string | null;
  certificatesCount: number;
  pathwaysCount: number;
  earnedStickersCount?: number;
  memberBenefits: string[];
}

export interface UserProfile {
  uid: string;
  memberId?: string;
  displayName: string;
  englishName?: string;
  email: string;
  role: 'member' | 'admin';
  specialty?: string;
  jobTitle?: string;
  photoUrl?: string;
  studentCode?: string;
  createdAt?: unknown;
}

export interface PlatformStats {
  subscribersCount: number;
  certificatesCount: number;
  baselineTrainingHours: number;
  updatedAt?: unknown;
}

export interface CertificateSettings {
  founderSignatureUrl?: string | null;
  founderName?: string;
  founderTitle?: string;
  updatedBy?: string;
  updatedAt?: unknown;
}

export interface QuizAttempt {
  id: string;
  userId: string;
  itemId: string;
  selectedAnswers: Record<string, number>;
  wrongQuestionIds: string[];
  score: number;
  totalQuestions: number;
  passed: boolean;
  updatedAt?: unknown;
}

export interface PaymentRequest {
  id: string;
  userId: string;
  userName: string;
  userEmail?: string;
  itemId: string;
  itemTitle: string;
  amountEgp: number;
  paymentMethod: PaymentMethodKey;
  senderAccount: string;
  referenceNumber: string;
  enrollmentMode?: EnrollmentMode;
  bookingPhone?: string;
  preferredSchedule?: string;
  notes?: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  createdAt?: unknown;
}

export interface Entitlement {
  id: string;
  userId: string;
  itemId: string;
  paymentRequestId: string;
  grantedBy: string;
  enrollmentMode?: EnrollmentMode;
}

export interface IssuedCredential {
  id: string;
  userId: string;
  userName: string;
  certEnglishName?: string;
  userPhotoUrl?: string;
  studentCode?: string;
  compositeCode?: string;
  itemId: string;
  itemTitle: string;
  courseEnglishTitle?: string;
  trainingHours?: number;
  assessmentScore?: number;
  certificateLevel?: string;
  category: CatalogCategory;
  credentialCode: string;
  specialtyTitle: string;
  serialNumber: string;
  createdAt?: unknown;
}

export interface RiskRow {
  stepOrZone: string;
  hazard: string;
  potentialConsequence: string;
  initialLikelihood: number;
  initialSeverity: number;
  controlMeasures: string;
  requiredPpe: string;
  residualLikelihood: number;
  residualSeverity: number;
}

export interface GeneratedRiskReport {
  documentTitle: string;
  standardReference: string;
  summary: string;
  requiredPermits: string[];
  rows: RiskRow[];
}

export interface PlanSection {
  heading: string;
  objective: string;
  actionItems: string[];
  responsibleRole: string;
}

export interface GeneratedSafetyPlan {
  planTitle: string;
  facilitySummary: string;
  applicableStandards: string[];
  sections: PlanSection[];
  emergencyContactsChecklist: string[];
}

export interface SafetyDocument {
  id: string;
  userId: string;
  docType: 'jsa' | 'ppe' | 'incident' | 'toolbox_talk' | 'safety_plan' | 'emergency_plan';
  title: string;
  payload: Record<string, unknown>;
  createdAt?: unknown;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type:
    | 'podcast'
    | 'telegram'
    | 'payment'
    | 'credential'
    | 'system'
    | 'safety_alert'
    | 'compliance_watch';
  read: boolean;
  createdAt?: unknown;
}

export interface MeetingMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  audioBase64?: string | null;
}

export interface ListeningLog {
  id: string;
  userId: string;
  itemId: string;
  playedAt?: unknown;
}

export interface CourseReview {
  id: string;
  userId: string;
  userName: string;
  itemId: string;
  itemTitle: string;
  category: CatalogCategory;
  rating: number;
  comment: string;
  edited: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type CardVisualType =
  | 'hierarchy'
  | 'ptw'
  | 'loto'
  | 'heights'
  | 'fire'
  | 'ppe'
  | 'confined'
  | 'chemical'
  | 'inspection'
  | 'emergency';

export interface StudyPackClause {
  clauseCode: string;
  clauseTitle: string;
  requirementSummary: string;
  fieldApplication: string;
}

export interface StudyPackChapter {
  chapterNumber: number;
  title: string;
  standardReference: string;
  technicalExplanation: string;
  engineeringControls: string[];
  inspectionChecklist: string[];
}

export interface StudyPackCard {
  cardNumber: number;
  partLabel: string;
  title: string;
  standardRef: string;
  visualIconType: CardVisualType;
  keyRule: string;
  bulletPoints: string[];
}

export interface CourseStudyPack {
  courseId: string;
  courseTitle: string;
  internationalStandard: string;
  executiveSummary: string;
  learningObjectives: string[];
  standardClauses: StudyPackClause[];
  chapters: StudyPackChapter[];
  flashcards: StudyPackCard[];
  generatedAt: string;
}

export interface PodcastQaMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

// --- Safe Era Insights Center, Verified Fact-Checking & Compliance Watch ---

export type InsightCategory =
  | 'incidents'
  | 'standards'
  | 'regulations'
  | 'case_studies'
  | 'lessons'
  | 'statistics';

export type InsightIndustryFilter =
  | 'construction'
  | 'manufacturing'
  | 'oil_gas'
  | 'electrical'
  | 'fire_safety'
  | 'lifting'
  | 'excavation'
  | 'confined_space'
  | 'chemical_safety';

export type AlertCategory =
  | 'major_incident'
  | 'osha_update'
  | 'iso_update'
  | 'nfpa_update'
  | 'labor_law'
  | 'chemical_alert'
  | 'construction_alert'
  | 'electrical_alert'
  | 'global_bulletin';

export type AlertPriority = 'critical' | 'important' | 'informational';

export type WatchInterest =
  | 'construction'
  | 'manufacturing'
  | 'oil_gas'
  | 'fire_safety'
  | 'electrical'
  | 'environmental'
  | 'occupational_health'
  | 'iso_standards'
  | 'osha_standards'
  | 'nfpa_updates'
  | 'accident_investigations'
  | 'safety_bulletins'
  | 'legal_regulatory';

export type InsightConfidenceLevel = 'high' | 'medium' | 'developing';

export type InsightWorkflowStatus = 'draft' | 'under_review' | 'approved' | 'published';

export type WatchLifecycleStatus = 'active' | 'archived' | 'superseded';

export interface InsightSource {
  name: string;
  publishDate: string;
  url: string;
  authorityType?: string;
}

export interface InsightRevision {
  updatedAt: string;
  reason: string;
  reviewerName: string;
  previousSummary?: string;
}

export interface RootCauseNode {
  id: string;
  level: 'event' | 'direct' | 'contributing' | 'root';
  label: string;
  detail?: string;
}

export interface UpdateImpactAnalysis {
  whatChanged: string;
  whoAffected: string;
  requiredActions: string[];
  deadline?: string;
  nonComplianceRisks: string;
  relatedStandards: string[];
}

export interface StandardUpdateDiff {
  standard: 'OSHA' | 'ISO 45001' | 'ISO 14001' | 'NFPA' | 'ILO';
  previousRequirement: string;
  newUpdate: string;
  workplaceImpact: string;
}

export interface ExecutiveSummaryBrief {
  keyChange: string;
  businessImpact: string;
  requiredAction: string;
}

export interface WeeklyIncidentQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface RoleImplications {
  safetyEngineers: string;
  projectManagers: string;
  contractors: string;
  supervisors: string;
  companyManagement: string;
}

export interface KnowledgeInsight {
  id: string;
  slug: string;
  metaTitle: string;
  metaDescription: string;
  headline: string;
  summary: string;
  coverImage?: string;
  category: InsightCategory;
  industries: InsightIndustryFilter[];
  interests: WatchInterest[];
  publishDate: string;
  lastUpdatedAt: string;
  status: InsightWorkflowStatus;
  scheduledAt?: string | null;
  isFeatured: boolean;
  isWeeklyIncident: boolean;
  relatedPodcastId?: string;
  readingMinutes?: number;
  // Verified Sources & Fact-Checking
  trustScore: number;
  confidenceLevel: InsightConfidenceLevel;
  preliminaryNotice?: string;
  rejectedLowTrust?: boolean;
  sources: InsightSource[];
  reviewerName: string;
  // Strict Fact vs Analysis vs Hypothesis separation
  facts: string[];
  analysis: string;
  hypotheses: string[];
  // Full Investigation Breakdown
  whatHappened: string;
  timeline: string[];
  directCauses: string[];
  contributingFactors: string[];
  rootCauseNodes: RootCauseNode[];
  correctiveActions: string[];
  preventiveActions: string[];
  lessonsLearned: string[];
  // What Does This Mean For You (Role-specific action items)
  roleImplications?: RoleImplications;
  // Automation Outputs
  executiveSummary: ExecutiveSummaryBrief;
  shortBulletin: string;
  podcastScript: string;
  telegramPost: string;
  socialSummary: string;
  // Compliance Watch & Alerts
  alertCategory: AlertCategory;
  alertPriority: AlertPriority;
  watchStatus: WatchLifecycleStatus;
  impactAnalysis: UpdateImpactAnalysis;
  standardDiff?: StandardUpdateDiff | null;
  weeklyQuiz?: WeeklyIncidentQuizQuestion[];
  revisionHistory: InsightRevision[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserAlertPreferences {
  userId: string;
  interests: WatchInterest[];
  updatedAt?: unknown;
}

export interface ToolPrefillContext {
  id: string;
  target: 'hira' | 'jsa' | 'toolbox_talk' | 'ppe' | 'emergency_plan';
  activity: string;
  siteType: string;
  equipment: string;
  notes: string;
  sourceTitle: string;
}

export type MemberStatus = 'Active' | 'Inactive' | 'Suspended';

export type MemberLevelTitle = 'Safety Learner' | 'Certified Professional' | 'Safety Expert';

export interface MemberCertificateEntry {
  courseName: string;
  issueDate: string;
  certificateNumber: string;
  certificateId: string;
  category?: string;
}

export interface CvWorkExperienceItem {
  id: string;
  companyName: string;
  position: string;
  country: string;
  startDate: string;
  endDate: string;
  responsibilities: string;
}

export interface CvEducationItem {
  id: string;
  degree: string;
  institution: string;
  graduationYear: string;
}

export interface CvSkillsSet {
  technical: string[];
  software: string[];
  languages: string[];
}

export interface MemberRecord {
  memberId: string;
  userId?: string | null;
  memberName: string;
  membershipLevel: MemberLevelTitle;
  memberSince: string;
  issueDate: string;
  status: MemberStatus;
  profilePhoto?: string | null;
  photoUrl?: string | null;
  certificateCount: number;
  stickerCount: number;
  certificates?: MemberCertificateEntry[];
  earnedStickerIds?: string[];
  jobTitle?: string | null;
  professionalSummary?: string | null;
  linkedinUrl?: string | null;
  email?: string | null;
  phone?: string | null;
  country?: string | null;
  workExperience?: CvWorkExperienceItem[];
  education?: CvEducationItem[];
  skills?: CvSkillsSet | null;
  openToWork?: boolean;
  preferredCountries?: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type CareerVisibilityMode = 'private' | 'verified_employers_only' | 'public';
export type ContactVisibilityMode = 'hidden' | 'verified_employers' | 'public';

export interface CareerProfileRecord {
  memberId: string;
  userId: string;
  memberName: string;
  profilePhoto?: string | null;
  jobTitle?: string | null;
  country?: string | null;
  industry?: string | null;
  targetRole?: string | null;
  targetIndustry?: string | null;
  membershipLevel: MemberLevelTitle;
  recognitionLevel: string;
  earnedStickerIds: string[];
  certificateCount: number;
  resumeScore: number;
  careerReadinessScore: number;
  openToWork: boolean;
  visibilityMode: CareerVisibilityMode;
  publicVisibility: boolean;
  contactVisibility: ContactVisibilityMode;
  showWorkExperience: boolean;
  showPersonalData: boolean;
  preferredCountries: string[];
  skillsSummary: string[];
  workExperienceSummary?: CvWorkExperienceItem[];
  educationSummary?: CvEducationItem[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type EmployerVerificationStatus = 'pending' | 'verified' | 'suspended';

export interface EmployerProfile {
  employerId: string;
  userId: string;
  companyName: string;
  industry: string;
  country: string;
  website?: string | null;
  contactEmail: string;
  registrationNumber?: string | null;
  verificationStatus: EmployerVerificationStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type HseEmploymentType = 'Full-Time' | 'Contract' | 'Rotation' | 'Remote';

export interface HseJobPosting {
  jobId: string;
  employerUid: string;
  companyName: string;
  title: string;
  country: string;
  industry: string;
  employmentType: HseEmploymentType;
  experienceYears: number;
  requiredMembershipLevel: MemberLevelTitle;
  requiredCertificates: string[];
  requiredStickerKeys: string[];
  requiredSkills: string[];
  requirements: string[];
  description: string;
  salaryRange?: string | null;
  status: 'active' | 'closed';
  isVerifiedEmployer: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type JobApplicationStatus = 'submitted' | 'shortlisted' | 'interview' | 'rejected';

export interface JobApplication {
  applicationId: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  employerUid: string;
  applicantUid: string;
  memberId: string;
  applicantName: string;
  jobTitleSnapshot?: string | null;
  membershipLevel: MemberLevelTitle;
  recognitionLevel: string;
  matchScore: number;
  resumeScore: number;
  careerReadinessScore: number;
  earnedStickerIds: string[];
  certificateCount: number;
  coverNote?: string | null;
  status: JobApplicationStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ContactRequestStatus = 'pending' | 'approved' | 'declined';

export interface CandidateContactRequest {
  requestId: string;
  employerUid: string;
  companyName: string;
  memberId: string;
  candidateUid: string;
  jobTitle?: string | null;
  message: string;
  status: ContactRequestStatus;
  sharedContactNote?: string | null;
  createdAt?: unknown;
  updatedAt?: unknown;
}

// --- Phase 7G: Safe Era Automated HSE Jobs Intelligence Platform ---

export type HseRoleCategory =
  | 'Safety Officer'
  | 'HSE Officer'
  | 'Safety Supervisor'
  | 'Safety Engineer'
  | 'HSE Engineer'
  | 'QHSE Engineer'
  | 'EHS Engineer'
  | 'Fire Safety Engineer'
  | 'Fire Protection Engineer'
  | 'Environmental Engineer'
  | 'Occupational Health Specialist'
  | 'Permit To Work Coordinator'
  | 'Risk Assessment Specialist'
  | 'ISO 45001 Internal Auditor'
  | 'Safety Trainer'
  | 'Safety Manager'
  | 'HSE Manager'
  | 'Corporate HSE Lead'
  | 'QHSE Manager';

export type JobSourceTier = 'tier1' | 'tier2' | 'tier3' | 'verified_feed';

export type JobSourceType =
  | 'Legacy'
  | 'Egypt'
  | 'Gulf'
  | 'EmployerDirect'
  | 'PartnerSource';

export type NormalizedEmploymentType = 'Full-Time' | 'Contract' | 'Rotation' | 'Part-Time';

export type NormalizedWorkMode = 'On-Site' | 'Hybrid' | 'Remote';

export interface RawExternalJobRecord {
  externalId?: string;
  jobId?: string;
  title: string;
  company: string;
  country?: string;
  city?: string;
  locationRaw?: string;
  industry?: string;
  experienceYears?: number;
  experienceLabel?: string;
  employmentType?: string;
  workMode?: string;
  salary?: string;
  currency?: string;
  postingDate?: string;
  expirationDate?: string;
  source: string;
  sourceTier: JobSourceTier;
  sourceType?: JobSourceType;
  sourceUrl: string;
  description: string;
  requirements?: string[];
  requiredSkills?: string[];
  requiredCertificates?: string[];
  requiredStickerKeys?: string[];
  requiredMembershipLevel?: MemberLevelTitle;
  featured?: boolean;
  isLegacy?: boolean;
  legacyLabel?: 'Legacy' | null;
  migratedAt?: string | null;
  backupRef?: string | null;
}

export interface NormalizedHseJob {
  jobId: string;
  title: string;
  roleCategory: HseRoleCategory;
  company: string;
  country: string;
  city?: string;
  industry: string;
  experienceYears: number;
  experienceLabel?: string;
  employmentType: NormalizedEmploymentType;
  workMode: NormalizedWorkMode;
  salary?: string | null;
  currency?: string | null;
  postingDate: string;
  expirationDate?: string | null;
  source: string;
  sourceTier: JobSourceTier;
  sourceType?: JobSourceType;
  sourceUrl: string;
  requiredMembershipLevel: MemberLevelTitle;
  requiredStickerKeys: string[];
  requiredCertificates: string[];
  requiredSkills: string[];
  requirements: string[];
  description: string;
  fingerprint: string;
  featured: boolean;
  status: 'active' | 'expired';
  isLegacy?: boolean;
  legacyLabel?: 'Legacy' | null;
  migratedAt?: string | null;
  backupRef?: string | null;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface JobImportSourceStatus {
  sourceId: string;
  sourceName: string;
  tier: JobSourceTier;
  sourceType?: JobSourceType;
  integrationType: string;
  docsUrl: string;
  status: 'active' | 'awaiting_credentials' | 'failed' | 'planned_expansion';
  importedCount: number;
  rejectedUnrelatedCount: number;
  errorMessage?: string | null;
  lastCheckedAt: string;
}

export interface JobImportRunLog {
  runId: string;
  triggeredBy: string;
  importedCount: number;
  failedCount: number;
  duplicatesRemoved: number;
  activeSourcesCount: number;
  systemHealth: 'healthy' | 'degraded' | 'error';
  sourceStatuses: JobImportSourceStatus[];
  createdAt?: unknown;
}

export interface JobBackupSnapshot {
  backupId: string;
  createdBy: string;
  recordCount: number;
  jobIds: string[];
  backedUpCollections?: string[];
  filePath?: string;
  note?: string;
  createdAt: string;
}

export interface JobMigrationCompatibilityChecks {
  jobsCollectionPreserved: boolean;
  careerProfilesCompatible: boolean;
  careerAlertsCompatible: boolean;
  resumeScoresPreserved: boolean;
  careerMatchingCompatible: boolean;
  cvBuilderCompatible: boolean;
  dashboardCompatible: boolean;
}

export interface JobIntegrityCheckItem {
  checkId: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface JobValidationReport {
  validatedAt: string;
  passed: boolean;
  totalJobsChecked: number;
  legacyJobsVerified: number;
  validSourceTypesCount: number;
  validUrlsCount: number;
  duplicateFingerprintsCount: number;
  validMatchScoresCount: number;
  errors: string[];
  checks: JobIntegrityCheckItem[];
}

export interface JobMigrationReport {
  migrationId: string;
  backupId: string;
  backupFilePath?: string;
  backedUpCollections?: string[];
  triggeredBy: string;
  status: 'completed' | 'already_migrated' | 'rolled_back';
  recordsPreserved: number;
  recordsMigrated: number;
  duplicatesRemoved: number;
  legacyJobsRetained: number;
  newJobsAdded: number;
  totalActiveJobs: number;
  newSourcesActivated: number;
  activatedSourceNames: string[];
  sourceTypeBreakdown: Record<JobSourceType, number>;
  recalculatedMatchStats: {
    totalEvaluated: number;
    averageMatchScore: number;
    strongMatchesCount: number;
    goodMatchesCount: number;
    growthMatchesCount: number;
    existingMemberScoresPreserved: boolean;
  };
  compatibilityChecks: JobMigrationCompatibilityChecks;
  validationReport?: JobValidationReport;
  rollbackSupported?: boolean;
  executedAt: string;
}

export type ContentType =
  | 'Course'
  | 'Podcast'
  | 'News'
  | 'Safety Incident'
  | 'Standard Update'
  | 'Safety Alert'
  | 'Safety Incidents'
  | 'Construction Incidents'
  | 'Road & Transport Safety'
  | 'Industrial Incidents'
  | 'Fire & Emergency Events'
  | 'Environmental Incidents'
  | 'Standards & Regulations'
  | 'Learning & Awareness'
  | 'Near Miss Events'
  | 'Investigation Reports'
  | 'Road Safety Events'
  | 'Industrial Accidents'
  | 'Fire Incidents'
  | 'Environmental Events'
  | 'Regulatory Updates'
  | 'Standards Updates'
  | 'Safety Lessons Learned'
  | 'Course Announcement'
  | 'Podcast Announcement'
  | 'Standards Update'
  | 'News Article'
  | 'Job Opportunity'
  | 'Learning Article'
  | 'Lessons Learned'
  | 'Risk Awareness Campaign'
  | 'Video';

export type ContentLanguage = 'en' | 'ar' | 'bilingual';

export type FacebookPublishingMode = 'teaser';

export type FacebookCtaType =
  | 'Read Full Report'
  | 'Read Full Investigation'
  | 'Read Standards Analysis'
  | 'View Course Details'
  | 'Listen To Full Podcast'
  | 'Listen To Full Episode'
  | 'Explore Job Opportunity';

export interface FacebookTeaserPayload {
  mode: FacebookPublishingMode;
  language: ContentLanguage;
  headline: string;
  headlineAr?: string;
  summary: string;
  summaryAr?: string;
  keyTakeaway: string;
  curiosityTrigger: string;
  ctaLabel: FacebookCtaType;
  ctaLabelAr: string;
  hashtags: string[];
  canonicalUrl: string;
  trackingUrl: string;
  utm: {
    source: 'facebook';
    medium: 'social';
    campaign: string;
    content: string;
  };
}

export interface ContentFunnelMetrics {
  readMoreClicks: number;
  pageVisits: number;
  completionCount: number;
  courseEnrollments: number;
  podcastPlays: number;
  jobClicks: number;
}

export interface ContentTemplateRecord {
  templateId: string;
  name: string;
  contentType: ContentType;
  languageMode: ContentLanguage;
  facebookPublishingMode: FacebookPublishingMode;
  ctaType: FacebookCtaType;
  headlineEn: string;
  headlineAr: string;
  summaryEn: string;
  summaryAr: string;
  curiosityTriggerEn: string;
  curiosityTriggerAr: string;
  ctaEn: string;
  ctaAr: string;
  bannerTextEn: string;
  bannerTextAr: string;
  hashtagsEn: string[];
  hashtagsAr: string[];
  platformUrlPath: string;
  updatedAt: string;
}

export type AiWriterContentMode =
  | 'Professional'
  | 'Educational'
  | 'Awareness'
  | 'Executive Brief'
  | 'Technical Analysis';

export interface AiWriterGenerateRequest {
  title: string;
  category: ContentType;
  country: SafetyCountry;
  industry: SafetyIndustry;
  summary: string;
  sourceUrl?: string;
  keywords?: string;
  mode: AiWriterContentMode;
  language: ContentLanguage;
}

export interface AiWriterGeneratedPackage {
  generationId: string;
  generatedAt: string;
  input: AiWriterGenerateRequest;
  arabicFullArticle: string;
  englishFullArticle: string;
  arabicFacebookTeaser: string;
  englishFacebookTeaser: string;
  newsFeedSummary: string;
  newsFeedSummaryAr: string;
  seoMetaTitle: string;
  seoMetaDescription: string;
  seoKeywords: string[];
  openGraphDescription: string;
  socialMediaCaption: string;
  bannerHeadline: string;
  bannerHeadlineAr: string;
  bannerSubheadline: string;
  bannerSubheadlineAr: string;
  suggestedHashtags: string[];
  incidentWorkflow?: {
    whatHappened: string;
    potentialCauses: string[];
    contributingFactors: string[];
    lessonsLearned: string[];
    recommendedControls: string[];
    trainingRecommendations: string[];
  };
  standardsWorkflow?: {
    keyChanges: string[];
    whyItMatters: string;
    operationalImpact: string;
    recommendedActions: string[];
    trainingSuggestions: string[];
  };
  courseWorkflow?: {
    courseDescription: string;
    learningObjectives: string[];
    expectedOutcomes: string[];
    careerBenefits: string[];
    certificateBenefits: string;
    stickerBenefits: string;
  };
  podcastWorkflow?: {
    episodeSummary: string;
    keyDiscussionPoints: string[];
    listenerBenefits: string[];
  };
  knowledgeEnrichment: SafetyKnowledgeEnrichment;
  facebookTeaserPreview: FacebookTeaserPayload;
  qualityCheck: {
    professionalTone: boolean;
    nonGraphic: boolean;
    educationalValue: boolean;
    score: number;
  };
}

export interface AiWriterDraftRecord {
  draftId: string;
  status: 'draft' | 'approved' | 'published';
  adminApproved: boolean;
  createdAt: string;
  updatedAt: string;
  publishedContentId?: string;
  payload: AiWriterGeneratedPackage;
}

export interface AutomatedSourceVerificationItem {
  sourceId: string;
  name: string;
  domain: string;
  authorityCategory: AutomatedSourceCategory;
  status: 'Verified' | 'Degraded' | 'Rate Limited';
  lastCheckedAt: string;
  itemsFetchedLastRun: number;
  note: string;
}

export interface AutomatedPopulationStatus {
  engineActive: boolean;
  scheduleCron: string;
  scheduleDescription: string;
  lastRunAt: string | null;
  nextScheduledAt: string;
  totalAutoIngested: number;
  lastRunIngested: number;
  lastRunSkippedDuplicates: number;
  lastRunSourcesChecked: number;
  sourceStatuses: AutomatedSourceVerificationItem[];
  freshnessMonitor: {
    freshCount: number;
    agingCount: number;
    staleCount: number;
    lastCheckedAt: string;
  };
  recentLogs: Array<{
    runId: string;
    ranAt: string;
    triggeredBy: 'scheduled-6h' | 'manual-admin' | 'boot-seed';
    ingestedCount: number;
    skippedDuplicates: number;
    errors: string[];
  }>;
}

export type SafetyCountry =
  | 'Egypt'
  | 'Saudi Arabia'
  | 'UAE'
  | 'Qatar'
  | 'Kuwait'
  | 'Bahrain'
  | 'Oman'
  | 'Global';

export type SafetyIndustry =
  | 'Construction'
  | 'Oil & Gas'
  | 'Manufacturing'
  | 'Logistics'
  | 'Transportation'
  | 'Utilities'
  | 'Marine'
  | 'Aviation'
  | 'Mining'
  | 'Healthcare'
  | 'Facilities Management'
  | 'Public Safety';

export type IncidentCoverageType =
  | 'Construction Sites'
  | 'Road Accidents'
  | 'Highway Incidents'
  | 'Industrial Plants'
  | 'Factories'
  | 'Warehouses'
  | 'Ports'
  | 'Airports'
  | 'Railways'
  | 'Heavy Equipment'
  | 'Mining Operations'
  | 'Utilities'
  | 'Power Plants'
  | 'Chemical Facilities'
  | 'Public Safety Events'
  | 'Standards & Policy'
  | 'Training & Awareness';

export type IncidentSeverity = 'Critical' | 'High' | 'Moderate' | 'Advisory';

export type AutomatedSourceCategory =
  | 'Government Safety Authorities'
  | 'Transportation Safety Authorities'
  | 'Industrial Safety Bulletins'
  | 'Occupational Safety Agencies'
  | 'Standards Organizations'
  | 'Public Safety Reports'
  | 'Verified Industry Publications'
  | 'Safe Era Editorial';

export interface IncidentArticleDetails {
  whatHappened: string;
  location: string;
  industry: SafetyIndustry;
  incidentCategory: string;
  incidentType: IncidentCoverageType;
  potentialCauses: string[];
  contributingFactors: string[];
  lessonsLearned: string[];
  recommendedControls: string[];
  relatedSafetyTopics: string[];
}

export interface SafetyEducationLayer {
  educationalSummary: string;
  rootCauseInsights: string[];
  preventiveActions: string[];
  trainingRecommendations: string[];
}

export interface SafetyKnowledgeEnrichment {
  linkedCourses: Array<{ id: string; title: string; route: string }>;
  linkedStickers: Array<{ key: string; code: string; name: string }>;
  helmetCompetencies: string[];
  recommendedLearningPaths: string[];
  careerPaths?: string[];
}

export interface ContentSourceMeta {
  authorityCategory: AutomatedSourceCategory;
  sourceName: string;
  validationStatus: 'Verified' | 'Pending Review' | 'Flagged';
  qualityScore: number;
  nonGraphicCompliant: boolean;
}

export type PublishTarget =
  | 'Platform Feed'
  | 'Facebook Page'
  | 'Both'
  | 'Platform Only'
  | 'Facebook Only'
  | 'Platform + Facebook';

export interface PublishedContentItem {
  contentId: string;
  title: string;
  titleAr?: string;
  contentType: ContentType;
  publishTarget: PublishTarget;
  language?: ContentLanguage;
  summary: string;
  summaryAr?: string;
  contentBody: string;
  contentBodyAr?: string;
  bannerTheme: string;
  bannerImageUrl?: string;
  externalUrl?: string;
  status: 'draft' | 'published' | 'archived';
  facebookPosted: boolean;
  facebookPostId?: string;
  facebookError?: string;
  facebookPublishingMode?: FacebookPublishingMode;
  facebookTeaser?: FacebookTeaserPayload;
  facebookEngagement: {
    shares: number;
    reactions: number;
    comments: number;
    clicks: number;
    reach?: number;
  };
  platformViews: number;
  platformClicks: number;
  funnelMetrics?: ContentFunnelMetrics;
  authorEmail: string;
  createdAt: string;
  publishedAt?: string;
  // Phase 8.1 Global Safety Intelligence Expansion Fields (Non-destructive additive fields)
  country?: SafetyCountry;
  industry?: SafetyIndustry;
  incidentType?: IncidentCoverageType;
  severity?: IncidentSeverity;
  featured?: boolean;
  reviewStatus?: 'Approved' | 'Pending Review' | 'Archived';
  incidentDetails?: IncidentArticleDetails;
  educationalLayer?: SafetyEducationLayer;
  knowledgeEnrichment?: SafetyKnowledgeEnrichment;
  sourceMeta?: ContentSourceMeta;
  seo?: {
    title: string;
    description: string;
    keywords: string[];
    ogDescription: string;
  };
  autoIngested?: boolean;
  sourceHash?: string;
  generatedByAi?: boolean;
  aiMode?: AiWriterContentMode;
  publishToTikTok?: boolean;
  tiktokPrivacyLevel?: TikTokPrivacyLevel;
  tiktokPosted?: boolean;
  tiktokPublishId?: string;
  tiktokError?: string;
}

export interface AutomatedSourceRegistryItem {
  sourceId: string;
  authorityCategory: AutomatedSourceCategory;
  name: string;
  regionCoverage: string;
  focusAreas: string[];
  ingestionProtocol: string;
  validationPolicy: string;
  enabled: boolean;
}

export interface SafetyIntelligenceMigrationReport {
  migratedAt: string;
  backupFile: string;
  existingRecordsPreserved: number;
  existingAnalyticsPreserved: boolean;
  facebookLinksPreserved: number;
  newIntelligenceRecordsAdded: number;
  totalRecordsAfterMigration: number;
  zeroDataLossVerified: boolean;
}

export interface FacebookConnectionAuditResult {
  mode: 'Live Publishing Mode' | 'Blocked (Simulation Disabled)';
  simulationModeDisabled: boolean;
  simulationModeStatus: 'Disabled';
  livePublishingStatus: 'Active' | 'Blocked - Missing Credentials' | 'Blocked - Auth Error';
  facebookConnectionStatus: 'Connected' | 'Disconnected';
  publishingStatus: 'Ready' | 'Blocked';
  credentials: {
    FACEBOOK_PAGE_ID: { present: boolean; maskedValue?: string; source?: 'database' | 'env' | 'none' };
    FACEBOOK_PAGE_ACCESS_TOKEN: { present: boolean; maskedValue?: string; source?: 'database' | 'env' | 'none' };
    META_APP_ID: { present: boolean; maskedValue?: string; source?: 'database' | 'env' | 'none' };
    META_APP_SECRET: { present: boolean; maskedValue?: string; source?: 'database' | 'env' | 'none' };
  };
  missingCredentials: string[];
  requiredCredentialsNotice: string;
  connectionTest: {
    executed: boolean;
    success: boolean;
    message: string;
    pageId?: string;
    pageName?: string;
    publishingStatus?: string;
    permissionsStatus?: string[];
    pageTasks?: string[];
    errorDetails?: string;
  };
}

export interface FacebookLiveTestResult {
  ok: boolean;
  outputStatus: 'Facebook Publishing Fully Activated' | 'Blocking Issue Report';
  publishingStatus: string;
  facebookConnectionStatus: string;
  simulationModeStatus: 'Disabled';
  livePublishingStatus: string;
  facebookPostId?: string;
  verifiedCreation: boolean;
  deletedAfterVerification: boolean;
  missingCredentials?: string[];
  error?: string;
}

export type CareerAlertType =
  | 'Job Alerts'
  | 'Career Alerts'
  | 'Skill Gap Alerts'
  | 'Opportunity Alerts';

export interface CareerAlertRecord {
  alertId: string;
  userId: string;
  memberId: string;
  jobId: string;
  jobTitle: string;
  company: string;
  country: string;
  alertType: CareerAlertType;
  triggerReason: string;
  matchScore: number;
  read: boolean;
  emailDigestSent?: boolean;
  telegramQueued?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ResearchInputMethod =
  | 'Source URL'
  | 'Article URL'
  | 'Incident URL'
  | 'PDF Report'
  | 'Manual Paste'
  | 'Standard Update'
  | 'Research Paper'
  | 'News Article'
  | 'Investigation Report';

export type ResearchContentType =
  | 'Safety Incident'
  | 'Near Miss'
  | 'Road Accident'
  | 'Industrial Accident'
  | 'Fire Event'
  | 'Environmental Incident'
  | 'Standards Update'
  | 'ISO Update'
  | 'OSHA Update'
  | 'NFPA Update'
  | 'Investigation Report'
  | 'Government Safety Bulletin'
  | 'Research Study'
  | 'Technical Guidance'
  | 'Safety Alert';

export type RootCauseCategory =
  | 'Human Error'
  | 'Training Deficiency'
  | 'Poor Planning'
  | 'Equipment Failure'
  | 'Maintenance Failure'
  | 'Procedural Failure'
  | 'Communication Failure'
  | 'Management Failure'
  | 'Environmental Factors';

export type SourceValidationTier = 'Verified' | 'Trusted' | 'Needs Review' | 'Unverified';

export interface SafetyResearchRecord {
  researchId: string;
  inputMethod: ResearchInputMethod;
  contentType: ResearchContentType;
  sourceUrl?: string;
  rawExcerpt: string;
  extracted: {
    title: string;
    titleAr: string;
    summary: string;
    summaryAr: string;
    country: SafetyCountry;
    industry: SafetyIndustry;
    category: string;
    date: string;
    organization: string;
  };
  analysis: {
    riskFactors: string[];
    contributingFactors: string[];
    immediateCauses: string[];
    rootCauses: string[];
    systemFailures: string[];
    controlFailures: string[];
    humanFactors: string[];
    managementFactors: string[];
    rootCauseCategories: RootCauseCategory[];
  };
  lessonsEngine: {
    lessonsLearned: string[];
    preventiveActions: string[];
    recommendedControls: string[];
    trainingRecommendations: string[];
    awarenessRecommendations: string[];
    policyImprovements: string[];
    managementRecommendations: string[];
  };
  knowledgeEnrichment: SafetyKnowledgeEnrichment & {
    relatedStandards: Array<{ code: string; title: string; route: string }>;
  };
  outputs: {
    executiveSummary: string;
    professionalArticle: string;
    arabicArticle: string;
    englishArticle: string;
    safetyAlertVersion: string;
    facebookTeaser: string;
    linkedInPostVersion: string;
    newsletterVersion: string;
  };
  sourceValidation: {
    tier: SourceValidationTier;
    domain: string;
    score: number;
    notes: string;
  };
  qualityCheck: {
    educationalOnly: boolean;
    nonGraphic: boolean;
    nonSensational: boolean;
    nonPolitical: boolean;
    score: number;
  };
  facebookTeaserPreview: FacebookTeaserPayload;
  publishedContentId?: string;
  views: number;
  createdAt: string;
  updatedAt: string;
}

export interface ResearchAnalyticsSummary {
  articlesGenerated: number;
  sourcesAnalyzed: number;
  lessonsLearnedGenerated: number;
  coursesRecommended: number;
  researchLibraryUsage: number;
  rootCauseDistribution: Array<{ category: RootCauseCategory; count: number }>;
  mostCommonIncidentTypes: Array<{ type: string; count: number }>;
  mostCommonIndustries: Array<{ industry: string; count: number }>;
  emergingHazards: string[];
  trendingRisks: string[];
}

// --- Phase 8.6: Predictive Risk Intelligence Engine ---

export type PredictiveRiskCategory =
  | 'Working At Height'
  | 'Scaffolding'
  | 'Lifting Operations'
  | 'Confined Space'
  | 'Electrical Safety'
  | 'Fire Protection'
  | 'Hot Work'
  | 'Traffic Management'
  | 'Vehicle Operations'
  | 'Chemical Exposure'
  | 'Warehouse Safety'
  | 'Heavy Equipment'
  | 'Lockout Tagout'
  | 'Machine Guarding'
  | 'Excavation'
  | 'Environmental Risks'
  | 'Public Safety';

export type RiskTrendTrajectory = 'Rising' | 'Elevated' | 'Stable' | 'Emerging';

export interface RiskSafeEraIntegration {
  linkedCourses: Array<{
    id: string;
    title: string;
    certificateTitle: string;
    route: string;
  }>;
  linkedStickers: Array<{
    key: string;
    code: string;
    name: string;
    arabicName: string;
  }>;
  helmetCompetencies: string[];
  careerPathways: string[];
}

export interface RiskIntelligenceProfile {
  category: PredictiveRiskCategory;
  categoryAr: string;
  evidenceCount: number;
  incidentCount: number;
  researchCount: number;
  monthlyGrowthPct: number;
  riskScore: number;
  trajectory: RiskTrendTrajectory;
  regions: Array<{ country: string; count: number }>;
  industries: Array<{ industry: string; count: number }>;
  recentIncidents: Array<{
    id: string;
    title: string;
    sourceType: 'Feed' | 'Research' | 'Alert';
    country: string;
    industry: string;
    date: string;
    route: string;
  }>;
  commonRootCauses: string[];
  contributingFactors: string[];
  humanFactors: string[];
  equipmentFailures: string[];
  managementFailures: string[];
  trainingGaps: string[];
  lessonsLearned: string[];
  controlRecommendations: string[];
  safeEraIntegration: RiskSafeEraIntegration;
  monthlySeries: Array<{ month: string; count: number }>;
}

export interface PredictiveTrendDimensionItem {
  label: string;
  count: number;
  sharePct: number;
}

export interface PredictiveTrendDetection {
  mostCommonIncidentTypes: PredictiveTrendDimensionItem[];
  mostCommonRootCauses: PredictiveTrendDimensionItem[];
  mostCommonIndustries: PredictiveTrendDimensionItem[];
  mostCommonContributingFactors: PredictiveTrendDimensionItem[];
  mostFrequentTrainingGaps: PredictiveTrendDimensionItem[];
  mostFrequentHumanFactors: PredictiveTrendDimensionItem[];
  mostFrequentEquipmentFailures: PredictiveTrendDimensionItem[];
  mostFrequentManagementFailures: PredictiveTrendDimensionItem[];
}

export interface EmergingRiskIntelligence {
  risingIncidentCategories: Array<{
    category: PredictiveRiskCategory;
    growthPct: number;
    evidenceCount: number;
    signalNote: string;
  }>;
  emergingHazardPatterns: Array<{
    pattern: string;
    affectedCategories: PredictiveRiskCategory[];
    signalCount: number;
  }>;
  recurringSystemFailures: Array<{
    failure: string;
    frequency: number;
  }>;
  industrySpecificRiskIncreases: Array<{
    industry: string;
    topRisk: PredictiveRiskCategory;
    growthPct: number;
    incidents: number;
  }>;
  geographicalRiskTrends: Array<{
    country: string;
    topRisk: PredictiveRiskCategory;
    incidents: number;
    trend: RiskTrendTrajectory;
  }>;
}

export interface PredictiveInsightsBundle {
  possibleFutureRiskAreas: Array<{
    area: string;
    category: PredictiveRiskCategory;
    rationale: string;
    horizon: string;
  }>;
  trainingPriorities: Array<{
    topic: string;
    targetRoles: string[];
    linkedCourse: string;
    priorityScore: number;
  }>;
  competencyGaps: string[];
  recommendedControls: string[];
  recommendedCourses: Array<{
    id: string;
    title: string;
    riskCategory: PredictiveRiskCategory;
    certificateTitle: string;
    stickerName: string;
    route: string;
  }>;
  recommendedAwarenessCampaigns: Array<{
    title: string;
    category: PredictiveRiskCategory;
    cadence: 'Monthly' | 'Weekly' | 'Emerging Alert';
    objective: string;
  }>;
}

export interface RiskAwarenessCampaign {
  campaignId: string;
  cadence: 'Monthly' | 'Weekly' | 'Emerging Alert';
  riskCategory: PredictiveRiskCategory;
  title: string;
  titleAr: string;
  summary: string;
  summaryAr: string;
  keyLessons: string[];
  recommendedControls: string[];
  linkedCourseTitle: string;
  linkedStickerCode: string;
  facebookTeaserHeadline: string;
  facebookTeaserText: string;
  ctaLabel: string;
  trackingUrl: string;
  impressions: number;
  clicks: number;
  engagementRate: number;
  publishedContentId?: string;
  createdAt: string;
}

export type ExecutiveReportType =
  | 'Executive Summary'
  | 'Monthly Safety Intelligence Brief'
  | 'Quarterly Risk Report'
  | 'Yearly Trend Report';

export interface ExecutiveRiskReport {
  reportId: string;
  reportType: ExecutiveReportType;
  title: string;
  titleAr: string;
  periodLabel: string;
  summary: string;
  summaryAr: string;
  keyFindings: string[];
  topRisksSummary: Array<{ category: PredictiveRiskCategory; riskScore: number; trajectory: RiskTrendTrajectory }>;
  strategicActions: string[];
  generatedAt: string;
}

export interface RiskDataSourceStatus {
  sourceId: string;
  name: string;
  category: 'Active Platform Store' | 'Automated Ingestion' | 'Future Connector';
  recordCount: number;
  status: 'Connected' | 'Ready for Integration';
}

export interface PredictiveRiskSnapshot {
  generatedAt: string;
  dataSources: RiskDataSourceStatus[];
  analytics: {
    totalSourcesProcessed: number;
    totalSignalsAnalyzed: number;
    fastestGrowingRisk: PredictiveRiskCategory;
    fastestGrowingPct: number;
    mostFrequentCategory: PredictiveRiskCategory;
    courseRecommendationsCount: number;
    activeCampaignsCount: number;
    campaignClicks: number;
    campaignEngagementRate: number;
    monthlyRiskChanges: Array<{ month: string; incidents: number; alerts: number; index: number }>;
  };
  categories: RiskIntelligenceProfile[];
  trendDetection: PredictiveTrendDetection;
  emergingRiskIntelligence: EmergingRiskIntelligence;
  predictiveInsights: PredictiveInsightsBundle;
  campaigns: RiskAwarenessCampaign[];
  executiveReports: ExecutiveRiskReport[];
}

// --- Phase 8.7A: Podcast Hub & RSS Distribution System ---

export interface PodcastShowMetadata {
  title: string;
  subtitle: string;
  description: string;
  language: string;
  author: string;
  ownerName: string;
  ownerEmail: string;
  category: string;
  subCategory: string;
  explicit: boolean;
  artworkUrl: string;
  websiteUrl: string;
  rssFeedPath: string;
  podcastGuid: string;
  copyright: string;
  compatibleDirectories: string[];
}

export interface PodcastRelatedCourseLink {
  id: string;
  title: string;
  englishTitle: string;
  standardRef: string;
  credentialCode: string;
  route: string;
}

export interface PodcastRelatedStickerLink {
  key: string;
  code: string;
  name: string;
  arabicName: string;
  assetPath: string;
}

export interface PodcastQuizItem {
  id: string;
  title: string;
  questionCount: number;
  standardRef: string;
  questions: QuizQuestion[];
  route: string;
}

export interface PodcastEpisodeDistribution {
  episodePagePath: string;
  rssGuid: string;
  rssEntryXml: string;
  articleSummary: string;
  articleSummaryEn: string;
  facebookTeaser: {
    headline: string;
    summary: string;
    curiosityTrigger: string;
    ctaLabel: string;
    targetUrl: string;
    hashtags: string[];
  };
  telegramPost: string;
  youtubeDescription: string;
  publishedToContentId?: string;
  facebookPostId?: string | null;
  telegramMessageId?: number | null;
}

export type PodcastVoiceSource = 'elevenlabs' | 'gemini';
export type PodcastGeminiVoiceName = 'Charon' | 'Puck' | 'Aoede';

export interface PodcastEpisodeRecord {
  episodeId: string;
  slug: string;
  seasonNumber: number;
  episodeNumber: number;
  category: 'free_podcast' | 'paid_podcast' | 'advanced_course';
  categoryLabel: string;
  title: string;
  englishTitle: string;
  summary: string;
  summaryEn: string;
  transcript: string;
  audioUrl: string;
  audioMimeType: string;
  audioByteLength: number;
  voiceProvider?: PodcastVoiceSource;
  voiceName?: string;
  audioGeneratedAt?: string;
  youtubePublishStatus?: 'Not Published' | 'Published' | 'Metadata Synced';
  youtubeVideoUrl?: string;
  durationLabel: string;
  durationSeconds: number;
  host: string;
  standardRef: string;
  keywords: string[];
  artworkUrl: string;
  publishedAt: string;
  status: 'published' | 'draft';
  playsCount: number;
  relatedCourses: PodcastRelatedCourseLink[];
  relatedStickers: PodcastRelatedStickerLink[];
  relatedQuizzes: PodcastQuizItem[];
  distribution: PodcastEpisodeDistribution;
}

export interface PodcastHubSummary {
  show: PodcastShowMetadata;
  episodes: PodcastEpisodeRecord[];
  stats: {
    totalEpisodes: number;
    audioReadyCount: number;
    rssItemsCount: number;
    linkedCoursesCount: number;
    linkedStickersCount: number;
    totalPlays: number;
  };
}

// --- Phase 8.8: Video Intelligence & Multi-Channel Publishing System ---

export type TikTokPrivacyLevel = 'PUBLIC_TO_EVERYONE' | 'SELF_ONLY';

export type SupportedPublisherChannel =
  | 'facebook'
  | 'youtube'
  | 'tiktok'
  | 'spotify'
  | 'apple_podcasts'
  | 'amazon_music'
  | 'podcast_index';

export interface CredentialFieldStatus {
  isConfigured: boolean;
  source: 'database' | 'env' | 'none';
  maskedValue: string;
}

export interface ElevenLabsCredentialStatus {
  isConfigured: boolean;
  apiKey: CredentialFieldStatus;
  voiceId: CredentialFieldStatus;
  updatedAt?: string;
}

export type VideoTrafficSource = 'YouTube' | 'Spotify' | 'Facebook' | 'TikTok' | 'Telegram' | 'Direct';

export interface VideoPipelineStepStatus {
  step:
    | 'Upload Video'
    | 'Store Video'
    | 'Generate Transcript'
    | 'Extract Audio'
    | 'Create Podcast Episode'
    | 'Generate Article'
    | 'Generate Learning Summary'
    | 'Generate Facebook Teaser'
    | 'Generate Telegram Post'
    | 'Publish To YouTube';
  status: 'Completed' | 'Ready';
  outputRef: string;
}

export interface VideoAssetRecord {
  videoId: string;
  slug: string;
  title: string;
  englishTitle: string;
  category: string;
  industry: string;
  standardRef: string;
  instructor: string;
  durationLabel: string;
  videoUrl: string;
  thumbnailUrl: string;
  audioUrl: string;
  transcript: string;
  summary: string;
  learningSummary: string;
  keyTakeaways: string[];
  learningObjectives: string[];
  relatedCourses: PodcastRelatedCourseLink[];
  relatedStickers: PodcastRelatedStickerLink[];
  relatedHelmetCompetencies: string[];
  podcastIntegration: {
    episodeId: string;
    episodePath: string;
    rssFeedUrl: string;
    episodeSummary: string;
    spotifyStatus: 'Distributed via RSS';
  };
  youtubeIntegration: {
    title: string;
    description: string;
    tags: string[];
    hashtags: string[];
    safeEraLinks: string[];
    youtubeVideoId?: string | null;
    publishStatus: 'Metadata Ready' | 'Published';
  };
  tiktokIntegration?: {
    title: string;
    caption: string;
    privacyLevel: TikTokPrivacyLevel;
    publishStatus: 'Metadata Ready' | 'Published' | 'Failed';
    tiktokPublishId?: string | null;
    lastError?: string | null;
    publishedAt?: string | null;
  };
  contentGeneration: {
    articleTitle: string;
    articleBody: string;
    facebookPost: {
      headline: string;
      summary: string;
      curiosityTrigger: string;
      ctaLabel: string;
      targetUrl: string;
    };
    telegramAlert: string;
    newsFeedContentId: string;
  };
  learningSystem: {
    quizTitle: string;
    questions: QuizQuestion[];
    completionBadge: {
      badgeId: string;
      badgeName: string;
      badgeCode: string;
    };
    certificateTemplate: {
      certificateCodePrefix: string;
      credentialTitle: string;
      hoursCredited: number;
    };
  };
  analytics: {
    videoViews: number;
    podcastPlays: number;
    articleReads: number;
    quizCompletions: number;
    certificatesIssued: number;
    trafficSources: Record<VideoTrafficSource, number>;
  };
  pipelineSteps: VideoPipelineStepStatus[];
  createdAt: string;
}

export interface VideoIssuedCertificate {
  certificateId: string;
  videoId: string;
  videoTitle: string;
  learnerName: string;
  scorePct: number;
  badgeName: string;
  badgeCode: string;
  issuedAt: string;
}

export interface VideoCenterSummary {
  videos: VideoAssetRecord[];
  totals: {
    totalVideos: number;
    videoViews: number;
    podcastPlays: number;
    articleReads: number;
    quizCompletions: number;
    certificatesIssued: number;
    trafficSources: Record<VideoTrafficSource, number>;
  };
}


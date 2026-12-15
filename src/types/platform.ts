import type { CatalogCategory, PaymentMethodKey } from '../data/seedCatalog';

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
  | 'Safety Alert';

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
  contentType: ContentType;
  publishTarget: PublishTarget;
  summary: string;
  contentBody: string;
  bannerTheme: string;
  bannerImageUrl?: string;
  externalUrl?: string;
  status: 'draft' | 'published' | 'archived';
  facebookPosted: boolean;
  facebookPostId?: string;
  facebookError?: string;
  facebookEngagement: {
    shares: number;
    reactions: number;
    comments: number;
    clicks: number;
  };
  platformViews: number;
  platformClicks: number;
  authorEmail: string;
  createdAt: string;
  publishedAt?: string;
}

export interface FacebookConnectionAuditResult {
  mode: 'Live Publishing Mode' | 'Blocked (Simulation Disabled)';
  simulationModeDisabled: boolean;
  simulationModeStatus: 'Disabled';
  livePublishingStatus: 'Active' | 'Blocked - Missing Credentials' | 'Blocked - Auth Error';
  facebookConnectionStatus: 'Connected' | 'Disconnected';
  publishingStatus: 'Ready' | 'Blocked';
  credentials: {
    FACEBOOK_PAGE_ID: { present: boolean; maskedValue?: string };
    FACEBOOK_PAGE_ACCESS_TOKEN: { present: boolean };
    META_APP_ID: { present: boolean; maskedValue?: string };
    META_APP_SECRET: { present: boolean };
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

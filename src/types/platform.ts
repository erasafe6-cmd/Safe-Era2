import type { CatalogCategory, PaymentMethodKey } from '../data/seedCatalog';

export type EnrollmentMode = 'self_paced' | 'live_instructor';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: 'member' | 'admin';
  specialty?: string;
  studentCode?: string;
}

export interface PlatformStats {
  subscribersCount: number;
  certificatesCount: number;
  baselineTrainingHours: number;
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
  docType: 'jsa' | 'ppe' | 'incident' | 'safety_plan' | 'emergency_plan';
  title: string;
  payload: Record<string, unknown>;
  createdAt?: unknown;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: 'podcast' | 'telegram' | 'payment' | 'credential' | 'system';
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

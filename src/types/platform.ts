import type { CatalogCategory, PaymentMethodKey } from '../data/seedCatalog';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: 'member' | 'admin';
  specialty?: string;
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
}

export interface IssuedCredential {
  id: string;
  userId: string;
  userName: string;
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

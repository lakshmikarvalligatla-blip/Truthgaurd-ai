export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: string;
  authProvider?: 'google.com' | 'password';
  emailVerified?: boolean;
  analysesCount: number;
  verifiedCount: number;
  misleadingCount: number;
  suspiciousCount: number;
  createdAt: string;
}

export interface ClaimItem {
  claim: string;
  veracity: string;
  confidence: number;
}

export interface EvidenceItem {
  title: string;
  url: string;
  credibility: string;
}

export interface AnalysisResult {
  success: boolean;
  analysisId: string;
  timestamp: string;
  contentType: 'text' | 'image' | 'video' | 'audio' | 'url';
  credibilityScore: number;
  truePercentage?: number;
  falsePercentage?: number;
  verificationCategory: 'TRUE' | 'FALSE' | 'MISLEADING' | 'UNVERIFIED' | 'OUTDATED';
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  summary: string;
  whyItIsWrong?: string;
  correctedFact?: string;
  confidenceExplanation?: string;
  limitations?: string;
  extractedClaims: ClaimItem[];
  suspiciousSentences: string[];
  evidenceAndReferences: EvidenceItem[];
  aiExplanation: string;
  recommendations: string[];
  rawInput?: string;
}

export type ActiveTab = 
  | 'dashboard'
  | 'showcase'
  | 'text'
  | 'image'
  | 'video'
  | 'audio'
  | 'url'
  | 'history'
  | 'reports'
  | 'profile'
  | 'settings';

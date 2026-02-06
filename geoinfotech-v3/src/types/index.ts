// ==========================================
// GeoInfotech Drone Platform V3 — Type Definitions
// ==========================================

// ---- Auth & Users ----
export type UserRole = 'user' | 'admin' | 'superadmin';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  createdAt: number;
  updatedAt: number;
  isActive: boolean;
  organizationId?: string;
}

// ---- Missions ----
export type MissionType = 'live_stream' | 'batch_upload';
export type MissionStatus = 'created' | 'uploading' | 'processing' | 'analyzing' | 'completed' | 'failed';

export interface Mission {
  id: string;
  userId: string;
  name: string;
  description: string;
  type: MissionType;
  status: MissionStatus;
  createdAt: number;
  updatedAt: number;
  imageCount: number;
  analyzedCount: number;
  hlsUrl?: string;
  aiSummary?: MissionAISummary;
  tags: string[];
}

export interface MissionAISummary {
  totalObjects: number;
  totalPeople: number;
  totalDbMatches: number;
  topLabels: Array<{ label: string; count: number }>;
  topObjects: Array<{ name: string; count: number }>;
  dbMatches: Array<{ refId: string; refName: string; category: string; count: number; avgConfidence: number }>;
}

// ---- Images ----
export interface MissionImage {
  id: string;
  missionId: string;
  userId: string;
  fileName: string;
  fileUrl: string;
  thumbnailUrl?: string;
  uploadedAt: number;
  fileSize: number;
  width?: number;
  height?: number;
  analysis?: ImageAnalysis;
  analysisStatus: 'pending' | 'processing' | 'completed' | 'failed';
}

// ---- AI Analysis ----
export interface ImageAnalysis {
  labels: AnalysisLabel[];
  objects: DetectedObject[];
  people: DetectedPerson[];
  text: DetectedText[];
  colors: DominantColor[];
  dbMatches: DatabaseMatch[];
  analyzedAt: number;
  processingTimeMs: number;
}

export interface AnalysisLabel {
  description: string;
  score: number;
}

export interface DetectedObject {
  name: string;
  score: number;
  boundingBox: BoundingBox;
}

export interface DetectedPerson {
  score: number;
  boundingBox: BoundingBox;
  isDbMatch: boolean;
  matchedRefId?: string;
}

export interface DetectedText {
  text: string;
  score: number;
  boundingBox: BoundingBox;
}

export interface DominantColor {
  red: number;
  green: number;
  blue: number;
  score: number;
  pixelFraction: number;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DatabaseMatch {
  referenceId: string;
  referenceName: string;
  category: string;
  confidence: number;
  boundingBox: BoundingBox;
  metadata: Record<string, string>;
}

// ---- Reference Database ----
export interface ReferenceCategory {
  id: string;
  userId: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  entryCount: number;
  createdAt: number;
}

export interface ReferenceEntry {
  id: string;
  userId: string;
  categoryId: string;
  categoryName: string;
  name: string;
  description: string;
  metadata: Record<string, string>;
  imageUrls: string[];
  thumbnailUrl?: string;
  embeddingStatus: 'pending' | 'processing' | 'ready' | 'failed';
  createdAt: number;
  updatedAt: number;
}

// ---- Dashboard Stats ----
export interface DashboardStats {
  totalMissions: number;
  totalImages: number;
  totalAnalyzed: number;
  totalDbMatches: number;
  totalReferenceEntries: number;
  recentMissions: Mission[];
  analysisBreakdown: {
    objects: number;
    people: number;
    text: number;
    labels: number;
  };
}

// ---- Admin ----
export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  totalMissionsAll: number;
  totalImagesAll: number;
  totalStorageUsed: number;
  usersList: UserProfile[];
}

// ---- OTP Verification ----
export interface OTPRecord {
  email: string;
  otp: string;
  createdAt: number;
  expiresAt: number;
  verified: boolean;
}

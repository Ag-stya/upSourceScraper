// ==================== USER ====================
export type UserRole = 'admin' | 'recruiter';

export interface IUser {
  _id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  isActive: boolean;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// ==================== CANDIDATE ====================
export type CandidateStatus = 'new' | 'contacted' | 'screening' | 'shortlisted' | 'rejected' | 'hired' | 'on_hold';
export type CaptureMethod = 'extension' | 'manual' | 'api';
export type Gender = 'male' | 'female' | 'other' | 'not_specified';

export interface ICandidate {
  _id: string;
  name: string;
  email?: string;
  mobile?: string;
  currentLocation?: string;
  preferredLocations?: string[];
  currentEmployer?: string;
  currentDesignation?: string;
  currentCtc?: string;
  expectedCtc?: string;
  totalExperience?: string;
  totalRelevantExperience?: string;
  highestDegree?: string;
  profileSummary?: string;
  educationHistory?: { degree?: string; institute?: string; year?: string; specialization?: string }[];
  gender?: Gender;
  noticePeriod?: string;
  skills: string[];
  industryArea?: string;
  functionalArea?: string;
  source?: string;
  sourcePlatform?: string;
  sourceUrl?: string;
  status: CandidateStatus;
  comments?: string;
  duplicateStatus?: 'unique' | 'duplicate' | 'possible_duplicate';
  rawCapturedText?: string;
  parsedJson?: Record<string, any>;
  workExperience?: { title?: string; company?: string; duration?: string; period?: string; description?: string[]; isCurrent?: boolean }[];
  itSkills?: { skill?: string; version?: string; lastUsed?: string; experience?: string }[];
  languages?: { language?: string; proficiency?: string; canRead?: boolean; canWrite?: boolean; canSpeak?: boolean; raw?: string }[];
  personalDetails?: Record<string, any>;
  desiredJobDetails?: Record<string, any>;
  createdBy: string;
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

// ==================== RESUME ====================
export interface IResume {
  _id: string;
  candidateId: string;
  fileName: string;
  filePath: string;
  mimeType: string;
  fileSize: number;
  resumeText?: string;
  resumeHash?: string;
  uploadedBy: string;
  source?: string;
  uploadedAt: Date;
}

// ==================== IMPORT EVENT ====================
export interface IImportEvent {
  _id: string;
  candidateId: string;
  sourcePlatform: string;
  sourceUrl?: string;
  capturedBy: string;
  capturedAt: Date;
  rawCapturedData?: string;
  parsedData?: Record<string, any>;
  captureMethod: CaptureMethod;
  dedupeResult: 'new' | 'exact_duplicate' | 'possible_duplicate';
  dedupeMatchedId?: string;
  dedupeMatchedField?: string;
}

// ==================== ACTIVITY LOG ====================
export type ActivityAction =
  | 'candidate_created'
  | 'candidate_updated'
  | 'candidate_deleted'
  | 'candidate_captured'
  | 'resume_uploaded'
  | 'resume_deleted'
  | 'duplicate_merged'
  | 'duplicate_ignored'
  | 'user_login'
  | 'user_created'
  | 'user_updated'
  | 'export_performed'
  | 'search_performed';

export interface IActivityLog {
  _id: string;
  userId: string;
  userName?: string;
  action: ActivityAction;
  entityType: 'candidate' | 'resume' | 'user' | 'system';
  entityId?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
}

// ==================== API TYPES ====================
export interface CapturePayload {
  name?: string;
  email?: string;
  mobile?: string;
  currentLocation?: string;
  currentEmployer?: string;
  currentDesignation?: string;
  currentCtc?: string;
  expectedCtc?: string;
  totalExperience?: string;
  highestDegree?: string;
  profileSummary?: string;
  educationHistory?: { degree?: string; institute?: string; year?: string; specialization?: string }[];
  gender?: string;
  noticePeriod?: string;
  skills?: string[];
  sourceUrl?: string;
  sourcePlatform?: string;
  rawCapturedText?: string;
  parsedJson?: Record<string, any>;
  workExperience?: { title?: string; company?: string; duration?: string; period?: string; description?: string[]; isCurrent?: boolean }[];
  itSkills?: { skill?: string; version?: string; lastUsed?: string; experience?: string }[];
  languages?: { language?: string; proficiency?: string; canRead?: boolean; canWrite?: boolean; canSpeak?: boolean; raw?: string }[];
  personalDetails?: Record<string, any>;
  desiredJobDetails?: Record<string, any>;
}

export interface DedupeResult {
  isDuplicate: boolean;
  matchType?: 'email' | 'mobile' | 'resume_hash' | 'source_url' | 'name_employer' | 'name_location';
  existingCandidate?: ICandidate;
  confidence: 'exact' | 'possible' | 'none';
}

export interface SearchFilters {
  keyword?: string;
  name?: string;
  email?: string;
  mobile?: string;
  skills?: string[];
  currentLocation?: string;
  preferredLocation?: string;
  experienceMin?: number;
  experienceMax?: number;
  currentDesignation?: string;
  currentEmployer?: string;
  noticePeriod?: string;
  source?: string;
  industryArea?: string;
  functionalArea?: string;
  status?: CandidateStatus;
  createdBy?: string;
  createdFrom?: string;
  createdTo?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface DashboardStats {
  totalCandidates: number;
  addedToday: number;
  addedThisWeek: number;
  addedThisMonth: number;
  naukriCandidates: number;
  duplicatesPrevented: number;
  topSkills: { skill: string; count: number }[];
  topLocations: { location: string; count: number }[];
  topSources: { source: string; count: number }[];
  recentCaptures: (IImportEvent & { candidateName?: string })[];
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface ResumeHighlights {
  skills: string[];
  experienceYears: number | null;
  education: string[];
  summary: string;
}

export interface UploadResponse {
  sessionId: string;
  resumeFileName?: string;
  matchScore: number;
  strengths: string[];
  gaps: string[];
  keyInsights: string[];
  resumeHighlights: ResumeHighlights;
}

export interface RankedCandidate extends UploadResponse {
  rank: number;
  resumeFileName: string;
}

export interface RankResponse {
  totalCandidates: number;
  jobDescriptionName: string;
  rankedCandidates: RankedCandidate[];
}

export interface ChatRequest {
  sessionId: string;
  question: string;
}

export interface ChatResponse {
  answer: string;
  contextSnippets: string[];
}

export interface HealthResponse {
  ok: boolean;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  contextSnippets?: string[];
}

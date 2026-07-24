export interface User {
  id: number;
  email: string;
  full_name: string;
  is_active: boolean;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: User;
}

export interface Analysis {
  id: number;
  resume_id: number;
  ats_score: number;
  grammar_analysis?: {
    score: number;
    issues: string[];
    suggestions: string[];
  };
  keyword_analysis?: {
    found_keywords: string[];
    missing_keywords: string[];
    keyword_density: Record<string, number>;
  };
  missing_skills?: string[];
  missing_technologies?: string[];
  experience_analysis?: {
    years_detected?: string;
    roles: string[];
    gaps: string[];
    summary: string;
  };
  strengths?: string[];
  weaknesses?: string[];
  improvements?: string[];
  keyword_heatmap?: Record<string, Record<string, number>>;
  ai_summary?: string;
  cover_letter?: string;
  rewritten_resume?: string;
  created_at: string;
}

export interface Resume {
  id: number;
  filename: string;
  original_filename: string;
  version: number;
  created_at: string;
  updated_at: string;
  latest_analysis?: Analysis;
}

export interface ResumeListItem {
  id: number;
  original_filename: string;
  version: number;
  ats_score?: number;
  created_at: string;
  updated_at: string;
}

export interface DashboardStats {
  total_resumes: number;
  average_ats_score: number;
  recent_resumes: ResumeListItem[];
  resume_history: ResumeListItem[];
}

export interface JobMatch {
  id: number;
  resume_id: number;
  analysis_id: number;
  job_title?: string;
  match_percentage: number;
  missing_keywords?: string[];
  recommended_improvements?: string[];
  created_at: string;
}

export interface CompareResult {
  version_a_score: number;
  version_b_score: number;
  improvements_in_b: string[];
  regressions_in_b: string[];
  recommendation: string;
}

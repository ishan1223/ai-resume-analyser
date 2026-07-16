from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, Any


class GrammarAnalysis(BaseModel):
    score: float
    issues: list[str]
    suggestions: list[str]


class KeywordAnalysis(BaseModel):
    found_keywords: list[str]
    missing_keywords: list[str]
    keyword_density: dict[str, float]


class ExperienceAnalysis(BaseModel):
    years_detected: Optional[str] = None
    roles: list[str]
    gaps: list[str]
    summary: str


class AnalysisResponse(BaseModel):
    id: int
    resume_id: int
    ats_score: float
    grammar_analysis: Optional[dict] = None
    keyword_analysis: Optional[dict] = None
    missing_skills: Optional[list] = None
    missing_technologies: Optional[list] = None
    experience_analysis: Optional[dict] = None
    strengths: Optional[list] = None
    weaknesses: Optional[list] = None
    improvements: Optional[list] = None
    keyword_heatmap: Optional[dict] = None
    ai_summary: Optional[str] = None
    cover_letter: Optional[str] = None
    rewritten_resume: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class ResumeResponse(BaseModel):
    id: int
    filename: str
    original_filename: str
    version: int
    created_at: datetime
    updated_at: datetime
    latest_analysis: Optional[AnalysisResponse] = None

    class Config:
        from_attributes = True


class ResumeListResponse(BaseModel):
    id: int
    original_filename: str
    version: int
    ats_score: Optional[float] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class JobMatchRequest(BaseModel):
    job_description: str = Field(..., min_length=50)
    job_title: Optional[str] = None


class JobMatchResponse(BaseModel):
    id: int
    resume_id: int
    analysis_id: int
    job_title: Optional[str] = None
    match_percentage: float
    missing_keywords: Optional[list] = None
    recommended_improvements: Optional[list] = None
    created_at: datetime

    class Config:
        from_attributes = True


class DashboardStats(BaseModel):
    total_resumes: int
    average_ats_score: float
    recent_resumes: list[ResumeListResponse]
    resume_history: list[ResumeListResponse]


class CoverLetterRequest(BaseModel):
    job_description: str = Field(..., min_length=50)
    job_title: Optional[str] = None
    company_name: Optional[str] = None


class RewriteRequest(BaseModel):
    target_role: Optional[str] = None
    focus_areas: Optional[list[str]] = None


class CompareRequest(BaseModel):
    resume_id_a: int
    resume_id_b: int

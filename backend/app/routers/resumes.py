import os
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func
import io

from app.config import get_settings
from app.database import get_db
from app.models.user import User
from app.models.resume import Resume, ResumeAnalysis, JobMatch
from app.schemas.resume import (
    ResumeResponse,
    ResumeListResponse,
    AnalysisResponse,
    JobMatchRequest,
    JobMatchResponse,
    DashboardStats,
    CoverLetterRequest,
    RewriteRequest,
    CompareRequest,
)
from app.utils.auth import get_current_user
from app.utils.pdf_extractor import extract_text_from_pdf, validate_pdf_content
from app.services.ai_service import (
    analyze_resume,
    match_job,
    generate_cover_letter,
    rewrite_resume,
    compare_resumes,
)
from app.services.pdf_service import generate_analysis_report_pdf

router = APIRouter(prefix="/resumes", tags=["Resumes"])
settings = get_settings()

UPLOAD_PATH = Path(settings.upload_dir)
UPLOAD_PATH.mkdir(parents=True, exist_ok=True)


def _get_resume_or_404(resume_id: int, user_id: int, db: Session) -> Resume:
    resume = (
        db.query(Resume)
        .filter(Resume.id == resume_id, Resume.user_id == user_id)
        .first()
    )
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    return resume


def _analysis_to_response(analysis: ResumeAnalysis) -> AnalysisResponse:
    return AnalysisResponse.model_validate(analysis)


def _resume_to_list_item(resume: Resume) -> ResumeListResponse:
    latest = (
        max(resume.analyses, key=lambda a: a.created_at) if resume.analyses else None
    )
    return ResumeListResponse(
        id=resume.id,
        original_filename=resume.original_filename,
        version=resume.version,
        ats_score=latest.ats_score if latest else None,
        created_at=resume.created_at,
        updated_at=resume.updated_at,
    )


@router.get("/dashboard", response_model=DashboardStats)
def get_dashboard(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    resumes = (
        db.query(Resume)
        .options(joinedload(Resume.analyses))
        .filter(Resume.user_id == current_user.id)
        .order_by(Resume.updated_at.desc())
        .all()
    )

    avg_score = (
        db.query(func.avg(ResumeAnalysis.ats_score))
        .join(Resume)
        .filter(Resume.user_id == current_user.id)
        .scalar()
    ) or 0.0

    history = [_resume_to_list_item(r) for r in resumes]
    recent = history[:5]

    return DashboardStats(
        total_resumes=len(resumes),
        average_ats_score=round(float(avg_score), 1),
        recent_resumes=recent,
        resume_history=history,
    )


@router.post("/upload", response_model=ResumeResponse, status_code=status.HTTP_201_CREATED)
async def upload_resume(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")

    content = await file.read()
    max_size = settings.max_file_size_mb * 1024 * 1024
    if len(content) > max_size:
        raise HTTPException(status_code=400, detail=f"File size exceeds {settings.max_file_size_mb}MB limit")

    filename = f"{uuid.uuid4()}.pdf"
    file_path = UPLOAD_PATH / str(current_user.id) / filename
    file_path.parent.mkdir(parents=True, exist_ok=True)

    with open(file_path, "wb") as f:
        f.write(content)

    if not validate_pdf_content(str(file_path)):
        os.remove(file_path)
        raise HTTPException(status_code=400, detail="Invalid PDF or insufficient text content")

    extracted_text = extract_text_from_pdf(str(file_path))

    resume = Resume(
        user_id=current_user.id,
        filename=filename,
        original_filename=file.filename,
        file_path=str(file_path),
        extracted_text=extracted_text,
    )
    db.add(resume)
    db.commit()
    db.refresh(resume)

    return ResumeResponse.model_validate(resume)


@router.post("/{resume_id}/analyze", response_model=AnalysisResponse)
async def analyze_resume_endpoint(
    resume_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = _get_resume_or_404(resume_id, current_user.id, db)
    if not resume.extracted_text:
        raise HTTPException(status_code=400, detail="No text extracted from resume")

    result = await analyze_resume(resume.extracted_text)

    analysis = ResumeAnalysis(
        resume_id=resume.id,
        ats_score=result.get("ats_score", 0),
        grammar_analysis=result.get("grammar_analysis"),
        keyword_analysis=result.get("keyword_analysis"),
        missing_skills=result.get("missing_skills"),
        missing_technologies=result.get("missing_technologies"),
        experience_analysis=result.get("experience_analysis"),
        strengths=result.get("strengths"),
        weaknesses=result.get("weaknesses"),
        improvements=result.get("improvements"),
        keyword_heatmap=result.get("keyword_heatmap"),
        ai_summary=result.get("ai_summary"),
    )
    db.add(analysis)
    db.commit()
    db.refresh(analysis)

    return _analysis_to_response(analysis)


@router.get("/{resume_id}", response_model=ResumeResponse)
def get_resume(
    resume_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = _get_resume_or_404(resume_id, current_user.id, db)
    latest = (
        db.query(ResumeAnalysis)
        .filter(ResumeAnalysis.resume_id == resume.id)
        .order_by(ResumeAnalysis.created_at.desc())
        .first()
    )
    response = ResumeResponse.model_validate(resume)
    if latest:
        response.latest_analysis = _analysis_to_response(latest)
    return response


@router.get("/{resume_id}/analyses", response_model=list[AnalysisResponse])
def get_analyses(
    resume_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_resume_or_404(resume_id, current_user.id, db)
    analyses = (
        db.query(ResumeAnalysis)
        .filter(ResumeAnalysis.resume_id == resume_id)
        .order_by(ResumeAnalysis.created_at.desc())
        .all()
    )
    return [_analysis_to_response(a) for a in analyses]


@router.post("/{resume_id}/job-match", response_model=JobMatchResponse)
async def job_match(
    resume_id: int,
    request: JobMatchRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = _get_resume_or_404(resume_id, current_user.id, db)
    if not resume.extracted_text:
        raise HTTPException(status_code=400, detail="No text extracted from resume")

    latest_analysis = (
        db.query(ResumeAnalysis)
        .filter(ResumeAnalysis.resume_id == resume.id)
        .order_by(ResumeAnalysis.created_at.desc())
        .first()
    )
    if not latest_analysis:
        raise HTTPException(status_code=400, detail="Analyze resume first before job matching")

    result = await match_job(resume.extracted_text, request.job_description)

    job_match_record = JobMatch(
        resume_id=resume.id,
        analysis_id=latest_analysis.id,
        job_title=request.job_title,
        job_description=request.job_description,
        match_percentage=result.get("match_percentage", 0),
        missing_keywords=result.get("missing_keywords"),
        recommended_improvements=result.get("recommended_improvements"),
    )
    db.add(job_match_record)
    db.commit()
    db.refresh(job_match_record)

    return JobMatchResponse.model_validate(job_match_record)


@router.post("/{resume_id}/cover-letter")
async def create_cover_letter(
    resume_id: int,
    request: CoverLetterRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = _get_resume_or_404(resume_id, current_user.id, db)
    if not resume.extracted_text:
        raise HTTPException(status_code=400, detail="No text extracted from resume")

    cover_letter = await generate_cover_letter(
        resume.extracted_text,
        request.job_description,
        request.job_title or "Position",
        request.company_name or "Company",
    )

    latest = (
        db.query(ResumeAnalysis)
        .filter(ResumeAnalysis.resume_id == resume.id)
        .order_by(ResumeAnalysis.created_at.desc())
        .first()
    )
    if latest:
        latest.cover_letter = cover_letter
        db.commit()

    return {"cover_letter": cover_letter}


@router.post("/{resume_id}/rewrite")
async def rewrite_resume_endpoint(
    resume_id: int,
    request: RewriteRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = _get_resume_or_404(resume_id, current_user.id, db)
    if not resume.extracted_text:
        raise HTTPException(status_code=400, detail="No text extracted from resume")

    rewritten = await rewrite_resume(
        resume.extracted_text,
        request.target_role or "Software Engineer",
        request.focus_areas,
    )

    latest = (
        db.query(ResumeAnalysis)
        .filter(ResumeAnalysis.resume_id == resume.id)
        .order_by(ResumeAnalysis.created_at.desc())
        .first()
    )
    if latest:
        latest.rewritten_resume = rewritten
        db.commit()

    return {"rewritten_resume": rewritten}


@router.post("/compare")
async def compare_resume_versions(
    request: CompareRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume_a = _get_resume_or_404(request.resume_id_a, current_user.id, db)
    resume_b = _get_resume_or_404(request.resume_id_b, current_user.id, db)

    if not resume_a.extracted_text or not resume_b.extracted_text:
        raise HTTPException(status_code=400, detail="Both resumes must have extracted text")

    result = await compare_resumes(resume_a.extracted_text, resume_b.extracted_text)
    return result


@router.get("/{resume_id}/report")
def download_report(
    resume_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = _get_resume_or_404(resume_id, current_user.id, db)
    latest = (
        db.query(ResumeAnalysis)
        .filter(ResumeAnalysis.resume_id == resume.id)
        .order_by(ResumeAnalysis.created_at.desc())
        .first()
    )
    if not latest:
        raise HTTPException(status_code=404, detail="No analysis found for this resume")

    latest_match = (
        db.query(JobMatch)
        .filter(JobMatch.analysis_id == latest.id)
        .order_by(JobMatch.created_at.desc())
        .first()
    )

    match_data = None
    if latest_match:
        match_data = {
            "match_percentage": latest_match.match_percentage,
            "missing_keywords": latest_match.missing_keywords,
        }

    analysis_dict = {
        "ats_score": latest.ats_score,
        "grammar_analysis": latest.grammar_analysis,
        "missing_skills": latest.missing_skills,
        "missing_technologies": latest.missing_technologies,
        "strengths": latest.strengths,
        "weaknesses": latest.weaknesses,
        "improvements": latest.improvements,
        "ai_summary": latest.ai_summary,
    }

    pdf_bytes = generate_analysis_report_pdf(resume.original_filename, analysis_dict, match_data)

    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="report-{resume.id}.pdf"'},
    )


@router.delete("/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_resume(
    resume_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = _get_resume_or_404(resume_id, current_user.id, db)

    if os.path.exists(resume.file_path):
        os.remove(resume.file_path)

    db.delete(resume)
    db.commit()

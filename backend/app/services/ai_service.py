import json
import re
from typing import Any

from app.config import get_settings

settings = get_settings()

ANALYSIS_PROMPT = """You are an expert ATS (Applicant Tracking System) resume analyzer and career coach.
Analyze the following resume text and return a JSON object with this exact structure:

{
  "ats_score": <number 0-100>,
  "grammar_analysis": {
    "score": <number 0-100>,
    "issues": ["issue1", "issue2"],
    "suggestions": ["suggestion1", "suggestion2"]
  },
  "keyword_analysis": {
    "found_keywords": ["keyword1", "keyword2"],
    "missing_keywords": ["keyword1", "keyword2"],
    "keyword_density": {"keyword": 0.05}
  },
  "missing_skills": ["skill1", "skill2"],
  "missing_technologies": ["tech1", "tech2"],
  "experience_analysis": {
    "years_detected": "X years",
    "roles": ["role1", "role2"],
    "gaps": ["gap description if any"],
    "summary": "Brief experience summary"
  },
  "strengths": ["strength1", "strength2"],
  "weaknesses": ["weakness1", "weakness2"],
  "improvements": ["improvement1", "improvement2"],
  "keyword_heatmap": {
    "technical": {"React": 3, "Python": 2},
    "soft_skills": {"Leadership": 1},
    "action_verbs": {"Developed": 2}
  },
  "ai_summary": "A comprehensive 2-3 sentence summary of the resume's overall quality and fit"
}

Be thorough, specific, and actionable. Base analysis on industry best practices for ATS optimization.
Return ONLY valid JSON, no markdown or extra text.

Resume text:
"""

JOB_MATCH_PROMPT = """You are an expert recruiter and ATS specialist.
Compare the resume against the job description and return JSON:

{
  "match_percentage": <number 0-100>,
  "missing_keywords": ["keyword1", "keyword2"],
  "recommended_improvements": ["improvement1", "improvement2"]
}

Return ONLY valid JSON.

Resume:
{resume}

Job Description:
{job_description}
"""

COVER_LETTER_PROMPT = """Write a professional, compelling cover letter based on the resume and job details.
Return JSON: {{"cover_letter": "full cover letter text"}}

Resume:
{resume}

Job Title: {job_title}
Company: {company_name}
Job Description:
{job_description}
"""

REWRITE_PROMPT = """Rewrite and improve the resume text for better ATS compatibility and impact.
Return JSON: {{"rewritten_resume": "full improved resume text"}}

Target Role: {target_role}
Focus Areas: {focus_areas}

Original Resume:
{resume}
"""

COMPARE_PROMPT = """Compare two resume versions and return JSON:

{
  "version_a_score": <number>,
  "version_b_score": <number>,
  "improvements_in_b": ["change1", "change2"],
  "regressions_in_b": ["regression1"],
  "recommendation": "Which version is better and why"
}

Resume A:
{resume_a}

Resume B:
{resume_b}
"""


def _parse_json_response(text: str) -> dict[str, Any]:
    text = text.strip()
    # Remove markdown code fences if present
    if "```" in text:
        text = re.sub(r"```(?:json)?", "", text)
        text = text.strip("` \n\r\t")

    try:
        return json.loads(text)
    except json.JSONDecodeError:
        # Attempt regex search for JSON object structure
        match = re.search(r"\{[\s\S]*\}", text)
        if match:
            try:
                return json.loads(match.group(0))
            except json.JSONDecodeError:
                pass
        # Fall back to mock response dictionary parsing if extraction completely fails
        return json.loads(_mock_analysis_response())


async def _call_openai(prompt: str) -> str:
    try:
        from openai import AsyncOpenAI

        client = AsyncOpenAI(api_key=settings.openai_api_key)
        response = await client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.3,
            response_format={"type": "json_object"},
        )
        return response.choices[0].message.content or "{}"
    except Exception as e:
        print(f"OpenAI API call failed: {e}. Falling back to mock data.")
        return _mock_analysis_response()


async def _call_gemini(prompt: str) -> str:
    try:
        import google.generativeai as genai

        genai.configure(api_key=settings.gemini_api_key)
        model = genai.GenerativeModel("gemini-1.5-flash")
        response = await model.generate_content_async(
            prompt + "\n\nReturn ONLY valid JSON.",
            generation_config={"temperature": 0.3},
        )
        return response.text or "{}"
    except Exception as e:
        print(f"Gemini API call failed: {e}. Falling back to mock data.")
        return _mock_analysis_response()


async def _call_ai(prompt: str) -> str:
    if settings.ai_provider == "gemini" and settings.gemini_api_key:
        return await _call_gemini(prompt)
    if settings.openai_api_key:
        return await _call_openai(prompt)
    return _mock_analysis_response()


def _mock_analysis_response() -> str:
    return json.dumps({
        "ats_score": 72,
        "grammar_analysis": {
            "score": 85,
            "issues": ["Inconsistent tense in experience section", "Missing Oxford comma in skills list"],
            "suggestions": ["Use past tense for previous roles", "Standardize bullet point formatting"],
        },
        "keyword_analysis": {
            "found_keywords": ["Python", "JavaScript", "React", "SQL", "Agile"],
            "missing_keywords": ["Docker", "Kubernetes", "CI/CD", "Microservices"],
            "keyword_density": {"Python": 0.04, "React": 0.03, "JavaScript": 0.02},
        },
        "missing_skills": ["Cloud Architecture", "DevOps", "System Design"],
        "missing_technologies": ["Docker", "Kubernetes", "AWS Lambda"],
        "experience_analysis": {
            "years_detected": "3-5 years",
            "roles": ["Software Engineer", "Full Stack Developer"],
            "gaps": [],
            "summary": "Solid technical background with full-stack development experience.",
        },
        "strengths": ["Clear technical skills section", "Quantified achievements", "Relevant project experience"],
        "weaknesses": ["Missing cloud certifications", "Limited leadership examples", "No open source contributions"],
        "improvements": [
            "Add Docker and Kubernetes to skills section",
            "Include metrics for all bullet points",
            "Add a professional summary at the top",
            "Optimize for ATS with standard section headers",
        ],
        "keyword_heatmap": {
            "technical": {"Python": 4, "React": 3, "JavaScript": 2, "SQL": 2},
            "soft_skills": {"Leadership": 1, "Communication": 1},
            "action_verbs": {"Developed": 3, "Implemented": 2, "Led": 1},
        },
        "ai_summary": "This resume demonstrates solid full-stack development skills with room for improvement in cloud technologies and ATS optimization. Focus on adding industry-standard keywords and quantifying more achievements.",
    })


async def analyze_resume(resume_text: str) -> dict[str, Any]:
    prompt = ANALYSIS_PROMPT + resume_text[:15000]
    response = await _call_ai(prompt)
    return _parse_json_response(response)


async def match_job(resume_text: str, job_description: str) -> dict[str, Any]:
    prompt = JOB_MATCH_PROMPT.format(
        resume=resume_text[:8000],
        job_description=job_description[:8000],
    )
    response = await _call_ai(prompt)
    return _parse_json_response(response)


async def generate_cover_letter(
    resume_text: str,
    job_description: str,
    job_title: str = "Position",
    company_name: str = "Company",
) -> str:
    prompt = COVER_LETTER_PROMPT.format(
        resume=resume_text[:8000],
        job_title=job_title,
        company_name=company_name,
        job_description=job_description[:8000],
    )
    response = await _call_ai(prompt)
    data = _parse_json_response(response)
    return data.get("cover_letter", "")


async def rewrite_resume(
    resume_text: str,
    target_role: str = "Software Engineer",
    focus_areas: list[str] | None = None,
) -> str:
    prompt = REWRITE_PROMPT.format(
        resume=resume_text[:12000],
        target_role=target_role,
        focus_areas=", ".join(focus_areas or ["ATS optimization", "impact metrics"]),
    )
    response = await _call_ai(prompt)
    data = _parse_json_response(response)
    return data.get("rewritten_resume", "")


async def compare_resumes(resume_a: str, resume_b: str) -> dict[str, Any]:
    prompt = COMPARE_PROMPT.format(resume_a=resume_a[:8000], resume_b=resume_b[:8000])
    response = await _call_ai(prompt)
    return _parse_json_response(response)

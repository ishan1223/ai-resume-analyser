import io
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph
from reportlab.lib.styles import getSampleStyleSheet


def create_sample_pdf_bytes() -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter)
    styles = getSampleStyleSheet()
    story = [
        Paragraph(
            "John Doe Resume. Senior Software Engineer with 5 years experience in Python, FastAPI, React, JavaScript, SQL, and Docker. Developed scalable cloud applications.",
            styles["Normal"],
        )
    ]
    doc.build(story)
    return buffer.getvalue()


def get_auth_headers(client, email="resume_user@example.com"):
    signup_resp = client.post(
        "/api/auth/signup",
        json={
            "email": email,
            "full_name": "Resume Test User",
            "password": "Password123!",
        },
    )
    token = signup_resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_get_dashboard_empty(client):
    headers = get_auth_headers(client, "empty_dash@example.com")
    response = client.get("/api/resumes/dashboard", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["total_resumes"] == 0
    assert data["average_ats_score"] == 0.0
    assert data["recent_resumes"] == []


def test_upload_non_pdf_fails(client):
    headers = get_auth_headers(client, "non_pdf@example.com")
    response = client.post(
        "/api/resumes/upload",
        files={"file": ("resume.txt", b"plain text content", "text/plain")},
        headers=headers,
    )
    assert response.status_code == 400
    assert "Only PDF files are allowed" in response.json()["detail"]


def test_upload_and_analyze_resume(client):
    headers = get_auth_headers(client, "upload_user@example.com")
    pdf_bytes = create_sample_pdf_bytes()

    upload_resp = client.post(
        "/api/resumes/upload",
        files={"file": ("sample_resume.pdf", pdf_bytes, "application/pdf")},
        headers=headers,
    )
    assert upload_resp.status_code == 201
    resume_data = upload_resp.json()
    assert "id" in resume_data
    resume_id = resume_data["id"]

    analyze_resp = client.post(
        f"/api/resumes/{resume_id}/analyze",
        headers=headers,
    )
    assert analyze_resp.status_code == 200
    analysis_data = analyze_resp.json()
    assert "ats_score" in analysis_data
    assert analysis_data["ats_score"] > 0

    dash_resp = client.get("/api/resumes/dashboard", headers=headers)
    assert dash_resp.status_code == 200
    dash_data = dash_resp.json()
    assert dash_data["total_resumes"] == 1
    assert len(dash_data["recent_resumes"]) == 1
    assert dash_data["recent_resumes"][0]["ats_score"] == analysis_data["ats_score"]

import io
from datetime import datetime, timezone
from typing import Any, Optional

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle


def generate_analysis_report_pdf(
    resume_name: str,
    analysis: dict[str, Any],
    match_data: Optional[dict[str, Any]] = None,
) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, topMargin=0.75 * inch, bottomMargin=0.75 * inch)
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "CustomTitle",
        parent=styles["Heading1"],
        fontSize=24,
        spaceAfter=20,
        textColor=colors.HexColor("#111827"),
    )
    heading_style = ParagraphStyle(
        "CustomHeading",
        parent=styles["Heading2"],
        fontSize=14,
        spaceBefore=16,
        spaceAfter=8,
        textColor=colors.HexColor("#374151"),
    )
    body_style = ParagraphStyle(
        "CustomBody",
        parent=styles["Normal"],
        fontSize=10,
        spaceAfter=6,
        textColor=colors.HexColor("#4B5563"),
    )

    elements = []

    elements.append(Paragraph("Resume Analysis Report", title_style))
    elements.append(Paragraph(f"<b>Resume:</b> {resume_name}", body_style))
    elements.append(Paragraph(f"<b>Generated:</b> {datetime.now(timezone.utc).strftime('%B %d, %Y')}", body_style))
    elements.append(Spacer(1, 20))

    ats_score = analysis.get("ats_score", 0)
    score_color = "#059669" if ats_score >= 70 else "#D97706" if ats_score >= 50 else "#DC2626"
    elements.append(Paragraph(f'ATS Score: <font color="{score_color}"><b>{ats_score}/100</b></font>', heading_style))

    if analysis.get("ai_summary"):
        elements.append(Paragraph("AI Summary", heading_style))
        elements.append(Paragraph(analysis["ai_summary"], body_style))

    if match_data:
        elements.append(Paragraph("Job Match", heading_style))
        match_pct = match_data.get("match_percentage", 0)
        elements.append(Paragraph(f"<b>Match Percentage:</b> {match_pct}%", body_style))

    for section_title, key in [
        ("Strengths", "strengths"),
        ("Weaknesses", "weaknesses"),
        ("Missing Skills", "missing_skills"),
        ("Missing Technologies", "missing_technologies"),
        ("Suggested Improvements", "improvements"),
    ]:
        items = analysis.get(key, [])
        if items:
            elements.append(Paragraph(section_title, heading_style))
            for item in items:
                elements.append(Paragraph(f"• {item}", body_style))

    if match_data and match_data.get("missing_keywords"):
        elements.append(Paragraph("Missing Keywords (Job Match)", heading_style))
        for kw in match_data["missing_keywords"]:
            elements.append(Paragraph(f"• {kw}", body_style))

    grammar = analysis.get("grammar_analysis", {})
    if grammar:
        elements.append(Paragraph("Grammar Analysis", heading_style))
        elements.append(Paragraph(f"<b>Score:</b> {grammar.get('score', 'N/A')}/100", body_style))
        for issue in grammar.get("issues", []):
            elements.append(Paragraph(f"• Issue: {issue}", body_style))

    doc.build(elements)
    buffer.seek(0)
    return buffer.getvalue()

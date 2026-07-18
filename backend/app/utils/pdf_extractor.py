import fitz  # PyMuPDF


def extract_text_from_pdf(file_path: str) -> str:
    """Extract text content from a PDF file."""
    text_parts = []
    with fitz.open(file_path) as doc:
        for page in doc:
            text_parts.append(page.get_text())
    return "\n".join(text_parts).strip()


def validate_pdf_content(file_path: str) -> bool:
    """Validate that the file is a readable PDF with extractable text."""
    try:
        with fitz.open(file_path) as doc:
            if doc.page_count == 0:
                return False
            text = extract_text_from_pdf(file_path)
            return len(text.strip()) >= 50
    except Exception:
        return False

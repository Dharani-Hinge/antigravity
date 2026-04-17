import os
import uuid
from typing import Optional
import pypdf
import docx
import io
from fastapi import UploadFile

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "uploads/resumes")

def ensure_upload_dir():
    global UPLOAD_DIR
    try:
        if not os.path.exists(UPLOAD_DIR):
            os.makedirs(UPLOAD_DIR, exist_ok=True)
        
        # Always test write access
        test_file = os.path.join(UPLOAD_DIR, ".write_test")
        with open(test_file, "w") as f:
            f.write("test")
        os.remove(test_file)
    except (OSError, IOError) as e:
        print(f"[DEBUG] Primary upload dir {UPLOAD_DIR} is not writable: {e}. Falling back to /tmp.")
        UPLOAD_DIR = "/tmp/uploads/resumes"
        if not os.path.exists(UPLOAD_DIR):
            os.makedirs(UPLOAD_DIR, exist_ok=True)

def save_upload_file(upload_file: UploadFile) -> str:
    """Saves the uploaded file to the local filesystem and returns the file path."""
    ensure_upload_dir()
    
    file_extension = os.path.splitext(upload_file.filename)[1]
    unique_filename = f"{uuid.uuid4()}{file_extension}"
    file_path = os.path.join(UPLOAD_DIR, unique_filename)
    
    # For large files, we might need to read in chunks, but for resumes this is fine
    with open(file_path, "wb") as f:
        f.write(upload_file.file.read())
        
    return file_path

def extract_text_from_bytes(file_content: bytes, extension: str) -> str:
    """Extracts text content from PDF or DOCX bytes."""
    extension = extension.lower()
    if extension == ".pdf":
        return _extract_text_from_pdf_bytes(file_content)
    elif extension in [".docx", ".doc"]:
        return _extract_text_from_docx_bytes(file_content)
    else:
        try:
            return file_content.decode("utf-8")
        except:
            return ""

def _extract_text_from_pdf_bytes(file_content: bytes) -> str:
    text = ""
    try:
        reader = pypdf.PdfReader(io.BytesIO(file_content))
        for page in reader.pages:
            text += (page.extract_text() or "") + "\n"
    except Exception as e:
        print(f"Error extracting PDF bytes: {e}")
    return text

def _extract_text_from_docx_bytes(file_content: bytes) -> str:
    text = ""
    try:
        doc = docx.Document(io.BytesIO(file_content))
        for para in doc.paragraphs:
            text += para.text + "\n"
    except Exception as e:
        print(f"Error extracting DOCX bytes: {e}")
    return text

# Legacy functions kept but should be avoided
def extract_text_from_file(file_path: str) -> str:
    """Extracts text content from a PDF or DOCX file."""
    extension = os.path.splitext(file_path)[1].lower()
    try:
        with open(file_path, "rb") as f:
            return extract_text_from_bytes(f.read(), extension)
    except Exception as e:
        print(f"Error reading file {file_path}: {e}")
        return ""

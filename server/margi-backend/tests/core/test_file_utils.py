import pytest
import os
from unittest.mock import patch, MagicMock, mock_open
from fastapi import UploadFile

from app.core.file_utils import (
    ensure_upload_dir, 
    save_upload_file, 
    extract_text_from_file,
    _extract_text_from_pdf,
    _extract_text_from_docx,
    UPLOAD_DIR
)

@patch("app.core.file_utils.os.makedirs")
@patch("app.core.file_utils.os.path.exists", return_value=False)
def test_ensure_upload_dir(mock_exists, mock_makedirs):
    ensure_upload_dir()
    mock_makedirs.assert_called_once_with(UPLOAD_DIR, exist_ok=True)

@patch("app.core.file_utils.uuid.uuid4", return_value="test-1234")
@patch("app.core.file_utils.ensure_upload_dir")
@patch("builtins.open", new_callable=mock_open)
def test_save_upload_file(mock_file, mock_ensure, mock_uuid):
    # Removed strict spec=UploadFile to allow easy mocking of the file stream
    mock_upload = MagicMock() 
    mock_upload.filename = "my_resume.pdf"
    mock_upload.file.read.return_value = b"mock file binary data"
    
    file_path = save_upload_file(mock_upload)
    
    expected_path = os.path.join(UPLOAD_DIR, "test-1234.pdf")
    assert file_path == expected_path

@patch("app.core.file_utils._extract_text_from_pdf", return_value="PDF TEXT")
def test_extract_text_routing_pdf(mock_pdf_extract):
    result = extract_text_from_file("document.pdf")
    assert result == "PDF TEXT"
    mock_pdf_extract.assert_called_once_with("document.pdf")

@patch("app.core.file_utils._extract_text_from_docx", return_value="DOCX TEXT")
def test_extract_text_routing_docx(mock_docx_extract):
    result = extract_text_from_file("document.docx")
    assert result == "DOCX TEXT"
    mock_docx_extract.assert_called_once_with("document.docx")

@patch("builtins.open", new_callable=mock_open, read_data="PLAIN TEXT")
def test_extract_text_routing_txt(mock_file):
    result = extract_text_from_file("document.txt")
    assert result == "PLAIN TEXT"

@patch("app.core.file_utils.pypdf.PdfReader") # Capital P in 2
@patch("builtins.open", new_callable=mock_open)
def test_extract_from_pdf_internal(mock_file, mock_pdf_reader):
    mock_page = MagicMock()
    mock_page.extract_text.return_value = "Page 1 Content"
    mock_pdf_reader.return_value.pages = [mock_page, mock_page] 
    
    text = _extract_text_from_pdf("dummy.pdf")
    assert "Page 1 Content\nPage 1 Content\n" == text

@patch("app.core.file_utils.docx.Document")
def test_extract_from_docx_internal(mock_docx):
    mock_para1 = MagicMock()
    mock_para1.text = "Hello"
    mock_para2 = MagicMock()
    mock_para2.text = "World"
    
    mock_docx.return_value.paragraphs = [mock_para1, mock_para2]
    
    text = _extract_text_from_docx("dummy.docx")
    assert "Hello\nWorld\n" == text
import io
import os
import shutil
import tempfile
import pathlib
from typing import Optional, Dict, Any, List
import requests
from markitdown import MarkItDown, StreamInfo

# User Agent to avoid 403 blocks on Wikipedia / news sites
DEFAULT_USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
)

SUPPORTED_EXTENSIONS = {
    "Documents": [".pdf", ".docx", ".xlsx", ".xls", ".pptx", ".epub", ".msg"],
    "Data & Code": [".csv", ".tsv", ".json", ".xml", ".ipynb", ".txt", ".md", ".log", ".yaml", ".yml"],
    "Media": [".jpg", ".jpeg", ".png", ".webp", ".mp3", ".wav"],
    "Web & Archives": [".html", ".htm", ".zip"]
}

def get_markitdown_instance(
    openai_api_key: Optional[str] = None,
    openai_model: Optional[str] = None,
    custom_prompt: Optional[str] = None
) -> MarkItDown:
    """Create a configured MarkItDown instance."""
    session = requests.Session()
    session.headers.update({
        "User-Agent": DEFAULT_USER_AGENT,
        "Accept": "text/markdown, text/html;q=0.9, text/plain;q=0.8, */*;q=0.1"
    })
    
    kwargs: Dict[str, Any] = {
        "requests_session": session
    }
    
    if openai_api_key:
        try:
            from openai import OpenAI
            client = OpenAI(api_key=openai_api_key)
            kwargs["llm_client"] = client
            if openai_model:
                kwargs["llm_model"] = openai_model
            if custom_prompt:
                kwargs["llm_prompt"] = custom_prompt
        except Exception as e:
            print(f"Warning: Failed to initialize OpenAI client: {e}")

    return MarkItDown(**kwargs)


def convert_uploaded_file(
    filename: str,
    file_bytes: bytes,
    openai_api_key: Optional[str] = None,
    openai_model: Optional[str] = None,
    custom_prompt: Optional[str] = None
) -> Dict[str, Any]:
    """Convert an uploaded file bytes to Markdown using MarkItDown."""
    ext = pathlib.Path(filename).suffix.lower()
    
    # Save to a temporary file so complex file readers (e.g. pptx, pdf, zip) can seek/read reliably
    temp_dir = tempfile.mkdtemp(prefix="markitdown_")
    temp_file_path = os.path.join(temp_dir, filename)
    
    try:
        with open(temp_file_path, "wb") as f:
            f.write(file_bytes)
            
        md = get_markitdown_instance(
            openai_api_key=openai_api_key,
            openai_model=openai_model,
            custom_prompt=custom_prompt
        )
        
        result = md.convert(temp_file_path)
        markdown_text = result.text_content or result.markdown or ""
        
        return {
            "success": True,
            "filename": filename,
            "extension": ext,
            "title": result.title or filename,
            "markdown": markdown_text,
            "char_count": len(markdown_text),
            "word_count": len(markdown_text.split()) if markdown_text else 0,
            "size_bytes": len(file_bytes)
        }
    except Exception as e:
        return {
            "success": False,
            "filename": filename,
            "extension": ext,
            "error": str(e),
            "size_bytes": len(file_bytes)
        }
    finally:
        try:
            shutil.rmtree(temp_dir, ignore_errors=True)
        except Exception:
            pass


def convert_web_url(
    url: str,
    openai_api_key: Optional[str] = None,
    openai_model: Optional[str] = None,
    custom_prompt: Optional[str] = None
) -> Dict[str, Any]:
    """Convert a web page or online resource URL into Markdown."""
    try:
        md = get_markitdown_instance(
            openai_api_key=openai_api_key,
            openai_model=openai_model,
            custom_prompt=custom_prompt
        )
        
        result = md.convert(url)
        markdown_text = result.text_content or result.markdown or ""
        
        return {
            "success": True,
            "url": url,
            "title": result.title or url,
            "markdown": markdown_text,
            "char_count": len(markdown_text),
            "word_count": len(markdown_text.split()) if markdown_text else 0
        }
    except Exception as e:
        return {
            "success": False,
            "url": url,
            "error": str(e)
        }

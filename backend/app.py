import os
import sys
import pathlib
from typing import List, Optional
from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel

from backend.converter import (
    convert_uploaded_file,
    convert_web_url,
    SUPPORTED_EXTENSIONS
)

app = FastAPI(
    title="MarkItDown Web Studio",
    description="Modern web application powered by Microsoft MarkItDown for converting documents, data, and audio to clean Markdown.",
    version="1.0.0"
)

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
    BASE_DIR = pathlib.Path(sys._MEIPASS)
else:
    BASE_DIR = pathlib.Path(__file__).parent.parent
STATIC_DIR = BASE_DIR / "static"


class UrlConvertRequest(BaseModel):
    url: str
    openai_api_key: Optional[str] = None
    openai_model: Optional[str] = None
    custom_prompt: Optional[str] = None


@app.get("/api/health")
def health_check():
    return {"ready": True}


@app.get("/api/info")
def get_info():
    """Returns application status and supported formats."""
    return {
        "app_name": "MarkItDown Studio",
        "engine": "Microsoft MarkItDown (0.1.8+)",
        "supported_extensions": SUPPORTED_EXTENSIONS,
        "capabilities": [
            "PDF extraction with layout & tables",
            "Word DOCX & PowerPoint PPTX parsing",
            "Excel XLSX/XLS multi-sheet conversion",
            "CSV/JSON/XML data formatting",
            "EPUB & Outlook MSG emails",
            "Jupyter Notebook (.ipynb) formatting",
            "Web URLs & Wikipedia conversion",
            "Audio & Image transcription / metadata"
        ]
    }


@app.get("/api/samples")
def list_samples():
    """List bundled sample files available for instant testing."""
    samples_dir = BASE_DIR / "samples"
    if not samples_dir.exists():
        return {"samples": []}
    
    samples = []
    for f in samples_dir.iterdir():
        if f.is_file():
            samples.append({
                "filename": f.name,
                "size": f.stat().st_size,
                "ext": f.suffix.lower()
            })
    return {"samples": samples}


@app.post("/api/convert-sample/{sample_name}")
def convert_sample(sample_name: str):
    """Convert an existing sample file instantly."""
    sample_path = BASE_DIR / "samples" / sample_name
    if not sample_path.exists() or not sample_path.is_file():
        raise HTTPException(status_code=404, detail="Sample not found")
        
    with open(sample_path, "rb") as f:
        file_bytes = f.read()
        
    return convert_uploaded_file(
        filename=sample_name,
        file_bytes=file_bytes
    )



@app.post("/api/convert-file")
async def api_convert_file(
    file: UploadFile = File(...),
    openai_api_key: Optional[str] = Form(None),
    openai_model: Optional[str] = Form(None),
    custom_prompt: Optional[str] = Form(None)
):
    """Convert a single uploaded file to Markdown."""
    try:
        content = await file.read()
        if not content:
            raise HTTPException(status_code=400, detail="Uploaded file is empty.")
            
        result = convert_uploaded_file(
            filename=file.filename or "uploaded_file",
            file_bytes=content,
            openai_api_key=openai_api_key,
            openai_model=openai_model,
            custom_prompt=custom_prompt
        )
        return JSONResponse(content=result)
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"success": False, "filename": file.filename, "error": str(e)}
        )


@app.post("/api/convert-batch")
async def api_convert_batch(
    files: List[UploadFile] = File(...),
    openai_api_key: Optional[str] = Form(None),
    openai_model: Optional[str] = Form(None),
    custom_prompt: Optional[str] = Form(None)
):
    """Convert multiple uploaded files concurrently to Markdown."""
    results = []
    for file in files:
        try:
            content = await file.read()
            if not content:
                results.append({
                    "success": False,
                    "filename": file.filename,
                    "error": "File is empty"
                })
                continue
                
            res = convert_uploaded_file(
                filename=file.filename or "uploaded_file",
                file_bytes=content,
                openai_api_key=openai_api_key,
                openai_model=openai_model,
                custom_prompt=custom_prompt
            )
            results.append(res)
        except Exception as e:
            results.append({
                "success": False,
                "filename": file.filename,
                "error": str(e)
            })
    return JSONResponse(content={"results": results})


@app.post("/api/convert-url")
def api_convert_url(req: UrlConvertRequest):
    """Convert a web URL or online document into Markdown."""
    if not req.url or not req.url.strip():
        raise HTTPException(status_code=400, detail="URL cannot be empty.")
    
    clean_url = req.url.strip()
    if not (clean_url.startswith("http://") or clean_url.startswith("https://")):
        clean_url = "https://" + clean_url
        
    result = convert_web_url(
        url=clean_url,
        openai_api_key=req.openai_api_key,
        openai_model=req.openai_model,
        custom_prompt=req.custom_prompt
    )
    return JSONResponse(content=result)


# Mount static directory
if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")
    if (STATIC_DIR / "css").exists():
        app.mount("/css", StaticFiles(directory=str(STATIC_DIR / "css")), name="css")
    if (STATIC_DIR / "js").exists():
        app.mount("/js", StaticFiles(directory=str(STATIC_DIR / "js")), name="js")


@app.get("/")
def serve_index():
    index_path = STATIC_DIR / "index.html"
    if index_path.exists():
        return FileResponse(str(index_path))
    return JSONResponse({"status": "Frontend not found. Please build static/index.html"})

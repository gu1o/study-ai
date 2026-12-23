"""Web app: upload class PDFs, browse topics, practice with generated questions."""

import os
import sys
import time
from pathlib import Path

from fastapi import FastAPI, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, HTMLResponse, PlainTextResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from google.genai import errors as genai_errors

import db
import llm

UPLOAD_DIR = Path(os.environ.get("UPLOAD_DIR") or "uploads")
MAX_PDF_BYTES = 20 * 1024 * 1024  # Gemini inline request limit
MAX_ANSWER_CHARS = 5000

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
db.init()

ROOT = Path(__file__).parent
# Dev only: pages reload themselves when a template or static file changes. Templates are rendered
# server-side, so tools that hot-swap markup (Impeccable live) must see the rendered page, never the raw
# Jinja source. On with `uvicorn --reload` (the dev command) or DEV_RELOAD=1; production runs neither.
DEV_RELOAD = os.environ.get("DEV_RELOAD") == "1" or "--reload" in sys.argv
STARTED = str(time.time())

app = FastAPI()
templates = Jinja2Templates(directory=ROOT / "templates")
templates.env.globals["dev_reload"] = DEV_RELOAD
app.mount("/static", StaticFiles(directory=ROOT / "static"), name="static")

if DEV_RELOAD:

    @app.get("/__reload", include_in_schema=False)
    def reload_stamp():
        """Changes whenever a template or static file changes, or the server restarts."""
        # ponytail: polled scan of ~30 files; a file watcher if these folders ever get large
        newest = max(f.stat().st_mtime_ns for d in ("templates", "static") for f in (ROOT / d).rglob("*") if f.is_file())
        return PlainTextResponse(f"{STARTED}-{newest}", headers={"Cache-Control": "no-store"})


def pdf_path(doc_id: int) -> Path:
    return UPLOAD_DIR / f"{doc_id}.pdf"  # never use the uploaded filename on disk


def found(item):
    if item is None:
        raise HTTPException(404, "Não encontrado.")
    return item


def render(request: Request, name: str, **context):
    return templates.TemplateResponse(request, name, context)


@app.exception_handler(genai_errors.APIError)
def gemini_error(request: Request, exc: genai_errors.APIError):
    return HTMLResponse(
        f"<p>O Gemini não respondeu (erro {exc.code}). Tente de novo em instantes.</p>",
        status_code=503,
    )


@app.get("/")
def index(request: Request):
    return render(request, "index.html", documents=db.list_documents())


@app.post("/documents")
def upload_document(
    file: UploadFile,
    subject: str = Form(max_length=100),
    title: str = Form("", max_length=200),
    category: str = Form("", max_length=100),
):
    pdf = file.file.read(MAX_PDF_BYTES + 1)
    if len(pdf) > MAX_PDF_BYTES:
        raise HTTPException(413, "PDF maior que 20MB.")
    if not pdf.startswith(b"%PDF"):
        raise HTTPException(400, "O arquivo não é um PDF.")

    summary = llm.summarize(pdf)  # ponytail: synchronous (~1 min); move to a background task if it times out behind a proxy
    title = title.strip() or Path(file.filename or "aula").stem
    doc_id = db.add_document(subject.strip(), title, summary, category.strip())
    pdf_path(doc_id).write_bytes(pdf)
    return RedirectResponse(f"/documents/{doc_id}", status_code=303)


@app.get("/documents/{doc_id}")
def show_document(request: Request, doc_id: int):
    doc = found(db.get_document(doc_id))
    return render(request, "document.html", doc=doc, topics=db.list_topics(doc_id), stats=db.topic_stats(doc_id))


@app.post("/documents/{doc_id}/title")
def rename_document(doc_id: int, title: str = Form(max_length=200)):
    found(db.get_document(doc_id))
    if not title.strip():
        raise HTTPException(400, "O título não pode ficar vazio.")
    db.rename_document(doc_id, title.strip())
    return RedirectResponse(f"/documents/{doc_id}", status_code=303)


@app.post("/categories/rename")
def rename_category(old: str = Form(max_length=100), new: str = Form(max_length=100)):
    if not old.strip() or not new.strip():
        raise HTTPException(400, "A categoria não pode ficar vazia.")
    db.rename_category(old, new.strip())
    return RedirectResponse("/", status_code=303)


@app.post("/subjects/category")
def categorize_subject(subject: str = Form(max_length=100), category: str = Form(max_length=100)):
    if not category.strip():
        raise HTTPException(400, "Escolha ou digite uma categoria.")
    db.categorize_subject(subject, category.strip())
    return RedirectResponse("/", status_code=303)


@app.get("/documents/{doc_id}/pdf")
def document_pdf(doc_id: int):
    path = pdf_path(doc_id)
    if not path.exists():
        raise HTTPException(404, "PDF não encontrado.")
    return FileResponse(path, media_type="application/pdf")


@app.get("/topics/{topic_id}")
def show_topic(request: Request, topic_id: int):
    topic = found(db.get_topic(topic_id))
    return render(
        request,
        "topic.html",
        topic=topic,
        doc=db.get_document(topic["document_id"]),
        questions=db.list_questions(topic_id),
    )


@app.post("/topics/{topic_id}/questions")
def generate_questions(
    topic_id: int,
    difficulty: llm.Difficulty = Form("medium"),
    # an empty field arrives as "" and FastAPI reads it as missing: missing means none of that kind
    n_multiple_choice: int = Form(0, ge=0, le=10),
    n_open_ended: int = Form(0, ge=0, le=5),
):
    if n_multiple_choice + n_open_ended == 0:
        raise HTTPException(400, "Peça pelo menos uma questão.")
    topic = found(db.get_topic(topic_id))
    existing = [q["statement"] for q in db.list_questions(topic_id)]
    question_set = llm.generate_questions(
        pdf_path(topic["document_id"]).read_bytes(),
        llm.Topic.model_validate(topic),
        n_multiple_choice,
        n_open_ended,
        difficulty,
        existing,
    )
    db.add_questions(topic_id, difficulty, question_set)
    return RedirectResponse(f"/topics/{topic_id}", status_code=303)


@app.post("/questions/{question_id}/answer")
def answer_question(request: Request, question_id: int, answer: str = Form(max_length=MAX_ANSWER_CHARS)):
    question = found(db.get_question(question_id))

    if question["kind"] == "multiple_choice":
        if not answer.isdigit() or int(answer) >= len(question["options"]):
            raise HTTPException(400, "Alternativa inválida.")
        choice = int(answer)
        score = 10 if choice == question["correct_index"] else 0
        result = {"choice": choice}
    else:
        if not answer.strip():
            raise HTTPException(400, "Resposta vazia.")
        grade = llm.grade_answer(llm.OpenEnded.model_validate(question), answer)
        score = grade.score
        result = grade.model_dump()

    db.add_attempt(question_id, answer, score, result)
    return render(request, "_result.html", q=question, score=score, result=result)

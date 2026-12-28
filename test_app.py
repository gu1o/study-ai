"""Offline end-to-end check with Gemini stubbed out. Run: python test_app.py"""

import os
import tempfile

tmp = tempfile.mkdtemp()
os.environ.update(GEMINI_API_KEY="test", DB_PATH=f"{tmp}/test.db", UPLOAD_DIR=f"{tmp}/uploads")

from fastapi.testclient import TestClient  # noqa: E402

import app as web  # noqa: E402
import llm  # noqa: E402

# Fallback: a Gemini failure goes to OpenAI when it is configured; otherwise the Gemini error propagates.
_ask, _gemini, _openai, _client = llm._ask, llm._gemini, llm._openai, llm.openai_client
def gemini_down(*a):
    raise llm.genai_errors.APIError(503, {})
llm._gemini = gemini_down
llm._openai = lambda prompt, schema, pdf, images: schema(score=7, feedback="via openai", missing=[])
llm.openai_client = object()
assert _ask("p", llm.Grade).feedback == "via openai"
llm.openai_client = None
try:
    _ask("p", llm.Grade)
    raise AssertionError("expected Gemini error")
except llm.genai_errors.APIError:
    pass
llm._gemini, llm._openai, llm.openai_client = _gemini, _openai, _client

seen_avoid = []
# The document check and the summary's rules: a PDF with a figure, an icon-sized image and a page drawn in vector
import io  # noqa: E402

from PIL import Image  # noqa: E402
from pypdf import PdfReader, PdfWriter  # noqa: E402
from pypdf.generic import DecodedStreamObject, NameObject  # noqa: E402

import figures  # noqa: E402

pages = [Image.new("RGB", (400, 300), "white"), Image.new("RGB", (60, 60), "red")]
buf = io.BytesIO()
pages[0].save(buf, "PDF", save_all=True, append_images=pages[1:])
writer = PdfWriter(clone_from=PdfReader(io.BytesIO(buf.getvalue())))
drawing = writer.add_blank_page(400, 300)  # page 3: a "chart" of 40 bars drawn as paths
bars = DecodedStreamObject()
bars.set_data(b" ".join(b"%d 50 6 %d re f" % (20 + i * 9, 20 + i * 5) for i in range(40)))
drawing[NameObject("/Contents")] = writer._add_object(bars)
buf = io.BytesIO()
writer.write(buf)
sample_pdf = buf.getvalue()
assert list(figures.embedded_images(sample_pdf)) == ["p1-1"]  # the 60px image is an icon, left out
assert list(figures.rendered_pages(sample_pdf)) == [3]  # only the page with vector paths is rendered
page = figures.rendered_pages(sample_pdf)[3]
assert figures.crop(page, [100, 100, 900, 900]) and figures.crop(page, [0, 0, 50, 50]) is None
assert figures.crop(page, [500, 0, 400, 1000]) is None and figures.crop(page, [1, 2]) is None

sent = {}
def fake_ask(prompt, schema, pdf=None, images=None):
    sent.update(prompt=prompt, images=images)
    whole = [0, 0, 1000, 1000]
    return llm.DocumentSummary(has_formulas=False, overview="o", topics=[
        llm.Topic(title="T", summary="s", key_points=[], pages=[1],
                  formulas=[llm.Formula(latex="x^2", meaning="m")], notes=[],
                  figures=[llm.Figure(id="p1-1", caption="c", box=whole), llm.Figure(id="p9-9", caption="invented", box=whole),
                           llm.Figure(id="v3", caption="the chart", box=[100, 50, 800, 950]),
                           llm.Figure(id="v3", caption="no real box", box=[0, 0, 10, 10])]),
        llm.Topic(title="U", summary="s", key_points=[], pages=[1], formulas=[], notes=[],
                  figures=[llm.Figure(id="p1-1", caption="again", box=whole), llm.Figure(id="v3", caption="same page", box=whole),
                           llm.Figure(id="v2", caption="not rendered", box=whole)]),
    ])
llm._ask = fake_ask
summary, kept = llm.summarize(sample_pdf)
llm._ask = _ask
assert "imagens dele (2)" in sent["prompt"] and list(sent["images"]) == ["p1-1", "v3"]
assert [f.id for f in summary.topics[0].figures] == ["p1-1", "v3-1"]  # real ones; a pasted image once
assert [f.id for f in summary.topics[1].figures] == ["v3-2"]  # a page may serve several topics
assert summary.topics[0].formulas == []  # no formulas, since the model said the material has none
assert list(kept) == ["p1-1", "v3-1", "v3-2"]

llm.summarize = lambda pdf: (llm.DocumentSummary(has_formulas=True, overview="Visão geral", topics=[
    llm.Topic(title="Tópico A", summary="Primeiro.\n\nSegundo com \\(a+b\\).", key_points=["k1"], pages=[2, 3],
              formulas=[llm.Formula(latex="E = mc^2", meaning="energia")],
              notes=[llm.Note(kind="pitfall", text="não confunda")],
              figures=[llm.Figure(id="p2-1", caption="o gráfico", box=[0, 0, 1000, 1000])])]), {"p2-1": b"jpeg"})


seen_counts = []


def fake_generate(pdf, topic, n_mc, n_open, difficulty, avoid):
    seen_avoid.append(list(avoid))
    seen_counts.append((n_mc, n_open))
    return llm.QuestionSet(
        multiple_choice=[
            llm.MultipleChoice(statement="Qual a capital?", options=["a", "b", "c", "d"], correct_index=2,
                               explanation="porque c", source_page=2, source_quote="trecho")
        ],
        open_ended=[
            llm.OpenEnded(statement="Explique X.", rubric=["r1"], model_answer="ref", source_page=3, source_quote="t2")
        ],
    )


_gen_real = llm.generate_questions
llm.generate_questions = fake_generate
llm.grade_answer = lambda q, answer: llm.Grade(score=6, feedback="ok", missing=["r1"])

c = TestClient(web.app)

assert c.post("/documents", data={"subject": "Eng"}, files={"file": ("x.pdf", b"not a pdf")}).status_code == 400

r = c.post("/documents", data={"subject": "Eng"}, files={"file": ("Aula 1.pdf", b"%PDF-1.4 fake")})
assert r.status_code == 200 and "Tópico A" in r.text and "Aula 1" in r.text, r.text
assert c.get("/documents/1/pdf").content == b"%PDF-1.4 fake"
assert "Eng" in c.get("/").text
doc = c.get("/documents/1").text
assert "katex" in doc and 'data-tex="E = mc^2"' in doc and "Atenção" in doc and "<p>Segundo" in doc, doc
assert c.get("/documents/1/figures/p2-1").content == b"jpeg"
assert c.get("/documents/1/figures/..%2F1.pdf").status_code == 404 and c.get("/documents/1/figures/p9-9").status_code == 404
assert "o gráfico" in c.get("/topics/1").text

c.post("/documents", data={"subject": "Redes", "category": " Faculdade "}, files={"file": ("Aula 2.pdf", b"%PDF-1.4 fake")})
home = c.get("/").text
assert "Faculdade" in home and "Sem categoria" in home, home
assert home.index("Faculdade") < home.index("Sem categoria")  # uncategorized shelf goes last

r = c.post("/topics/1/questions", data={"difficulty": "hard", "n_multiple_choice": 1, "n_open_ended": 1})
assert "Qual a capital?" in r.text and "Explique X." in r.text
assert c.post("/topics/1/questions", data={"difficulty": "bogus"}).status_code == 422
c.post("/topics/1/questions", data={"n_multiple_choice": "", "n_open_ended": "2"})
assert seen_counts[-1] == (0, 2), seen_counts  # the empty field asks for none of that kind
assert seen_avoid == [[], ["Qual a capital?", "Explique X."]], seen_avoid

assert "Errado" in c.post("/questions/1/answer", data={"answer": "0"}).text
assert "Correto" in c.post("/questions/1/answer", data={"answer": "2"}).text
assert c.post("/questions/1/answer", data={"answer": "9"}).status_code == 400
assert "Nota: 6/10" in c.post("/questions/2/answer", data={"answer": "minha resposta"}).text
assert c.post("/questions/2/answer", data={"answer": "   "}).status_code == 400
assert c.get("/topics/999").status_code == 404

assert '3 respostas, média <span class="num">5,3</span> de 10' in c.get("/documents/1").text

print("ok")

# a kind asked zero times is never stored, even when the model writes some anyway
_ask_real = llm._ask
llm._ask = lambda prompt, schema, pdf=None, images=None: fake_generate(None, None, 0, 0, None, [])
qs = _gen_real("pdf", llm.Topic(title="T", summary="s", key_points=[], pages=[1], formulas=[], notes=[], figures=[]), 0, 1, "medium", [])
assert qs.multiple_choice == [] and len(qs.open_ended) == 1
llm._ask = _ask_real
assert c.post("/topics/1/questions", data={"n_multiple_choice": 0, "n_open_ended": 0}).status_code == 400
assert c.post("/topics/1/questions", data={"n_multiple_choice": "", "n_open_ended": ""}).status_code == 400  # empty fields are 0, not the defaults
assert c.post("/topics/1/questions", data={"n_multiple_choice": "", "n_open_ended": "0"}).status_code == 400

# topics saved before notes, formulas and figures existed still render and still get questions
with web.db._conn() as conn:
    conn.execute("INSERT INTO topics (document_id, position, data) VALUES (2, 9, ?)",
                 ('{"title": "Antigo", "summary": "s", "key_points": [], "pages": [1]}',))
old_id = max(t["id"] for t in web.db.list_topics(2))
assert "Antigo" in c.get("/documents/2").text and "katex" not in c.get(f"/topics/{old_id}").text
assert c.post(f"/topics/{old_id}/questions", data={"n_multiple_choice": 1}).status_code == 200

# renaming a book and a category
assert c.post("/documents/1/title", data={"title": "  "}).status_code == 400
assert "Aula renomeada" in c.post("/documents/1/title", data={"title": " Aula renomeada "}).text
home = c.post("/categories/rename", data={"old": "Faculdade", "new": "Mestrado"}).text
assert "<h2>Mestrado</h2>" in home and "<h2>Faculdade</h2>" not in home, home

# an uncategorized subject moves into a category
assert c.post("/subjects/category", data={"subject": "Eng", "category": " "}).status_code == 400
home = c.post("/subjects/category", data={"subject": "Eng", "category": "Mestrado"}).text
assert "Sem categoria" not in home and home.count('data-subject="Eng"') == 1, home

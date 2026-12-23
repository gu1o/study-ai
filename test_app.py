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
llm._openai = lambda prompt, schema, pdf: schema(score=7, feedback="via openai", missing=[])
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
llm.summarize = lambda pdf: llm.DocumentSummary(
    overview="Visão geral", topics=[llm.Topic(title="Tópico A", summary="s", key_points=["k1"], pages=[2, 3])]
)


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
llm._ask = lambda prompt, schema, pdf=None: fake_generate(None, None, 0, 0, None, [])
qs = _gen_real("pdf", llm.Topic(title="T", summary="s", key_points=[], pages=[1]), 0, 1, "medium", [])
assert qs.multiple_choice == [] and len(qs.open_ended) == 1
llm._ask = _ask_real
assert c.post("/topics/1/questions", data={"n_multiple_choice": 0, "n_open_ended": 0}).status_code == 400
assert c.post("/topics/1/questions", data={"n_multiple_choice": "", "n_open_ended": ""}).status_code == 400  # empty fields are 0, not the defaults
assert c.post("/topics/1/questions", data={"n_multiple_choice": "", "n_open_ended": "0"}).status_code == 400

# renaming a book and a category
assert c.post("/documents/1/title", data={"title": "  "}).status_code == 400
assert "Aula renomeada" in c.post("/documents/1/title", data={"title": " Aula renomeada "}).text
home = c.post("/categories/rename", data={"old": "Faculdade", "new": "Mestrado"}).text
assert "<h2>Mestrado</h2>" in home and "<h2>Faculdade</h2>" not in home, home

# an uncategorized subject moves into a category
assert c.post("/subjects/category", data={"subject": "Eng", "category": " "}).status_code == 400
home = c.post("/subjects/category", data={"subject": "Eng", "category": "Mestrado"}).text
assert "Sem categoria" not in home and home.count('data-subject="Eng"') == 1, home

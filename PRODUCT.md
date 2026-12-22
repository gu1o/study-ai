# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Today: a single student (the author), running the app on a local server to study from their own class PDFs.
Planned: publish it on a server so other students can use it. Accounts, data separation between users and hosting are not built yet (open decision).

The job: take the PDF of a class, understand it quickly, and practise until the weak topics are known and fixed.

## Product Purpose

study-ai turns class PDFs into a structured summary (an overview plus key topics, each with page references) and generates multiple-choice and open-ended questions per topic, grading the answers. Success means three things together:

- **Revisar rápido:** understand a class from its summary without rereading the whole PDF.
- **Praticar e medir:** answer questions and see the score per topic, so the student knows where they are weak.
- **Organizar o material:** every class shelved by category and subject (disciplina), easy to find again.

## Positioning

The source of truth is the student's own material: every summary topic and every question points back to the page of the PDF (and a literal quote) that supports it, so the study stays tied to what the class actually covered rather than generic content.

## Operating Context

Used across college and postgraduate courses, exam and certification prep (concursos, certificações) and self-directed study. The student uploads a class PDF (up to 20 MB), waits about a minute for the summary, reads it, then drills topic by topic. Sessions repeat over a semester or exam cycle, so the library grows and is revisited.

## Capabilities and Constraints

- Upload a PDF with subject, optional category and title; the LLM writes the summary (Gemini, falling back to OpenAI).
- Library ("estante") grouped by category ("estante" per category) and subject ("prateleira"), each class a book. Categories and class titles can be renamed; uncategorized subjects can be given a category.
- Per topic: generate questions (count per kind, difficulty fácil/média/difícil), answer in place, multiple choice graded instantly, open-ended graded by the LLM against a rubric. Per-topic attempt count and average score.
- Stack: Python + FastAPI, SQLite, Jinja templates + HTMX, plain CSS/JS. LLM calls take tens of seconds and are synchronous.
- Public repository: no secrets in code; deploy files and user data (PDFs, database) are not versioned.
- UI text is Brazilian Portuguese; code is English.
- Undecided: multi-user accounts, hosting, cost limits for LLM usage once others use it.

## Brand Commitments

Name: study-ai. Interface language: Portuguese (pt-BR).

## Evidence on Hand

No testimonials, usage metrics or user base yet. Do not invent numbers, quotes or claims.

## Product Principles

1. Stay tied to the source: summaries and questions always cite the class material.
2. Show progress honestly: long LLM waits are visible, failures are explained and nothing is half-saved.
3. Practice over reading: the summary exists to lead into questions and a measurable score.
4. Keep the library tidy without effort: grouping and renaming are quick and in place.

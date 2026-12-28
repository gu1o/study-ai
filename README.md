# study-ai

Ferramenta pessoal de estudo: você envia o PDF de uma aula, recebe um resumo organizado por tópicos e pratica cada tópico com questões geradas por IA, corrigidas na hora.

Tudo fica preso ao material da aula: cada tópico do resumo indica as páginas do PDF de onde saiu, e cada questão traz a página e o trecho literal que a sustenta.

## Funcionalidades

### Biblioteca (página inicial)

- **Envio de PDF** (até 20 MB) com disciplina, categoria opcional e título opcional (sem título, usa o nome do arquivo). Enquanto o resumo é escrito, cerca de um minuto e meio, um livro vazio aparece na prateleira e vai se enchendo com o tempo estimado.
- **Estante por categoria, prateleira por disciplina:** cada aula é um livro na prateleira da sua disciplina, e as disciplinas ficam agrupadas na estante da sua categoria.
- **Livros em 3D:** ao passar o mouse, o livro sai um pouco da prateleira e gira para mostrar a capa com o título. Ao clicar, ele abre em uma animação até a página do resumo.
- **Organização no lugar:** renomear uma categoria e dar uma categoria a disciplinas que ainda não têm, sem sair da página.

### Resumo da aula

- Visão geral da aula e lista numerada de tópicos, como o sumário de um livro. Cada tópico tem um resumo curto e objetivo, os pontos-chave e as páginas do PDF de origem.
- **Apontamentos do modelo** em cada tópico: dicas de estudo, confusões comuns e conexões com outros tópicos.
- **Figuras:** antes do resumo, o sistema separa as figuras do PDF: as imagens coladas nele (sem ícones e logos repetidos) e as páginas com muito desenho vetorial, renderizadas como imagem, onde ficam gráficos e diagramas desenhados pelo próprio PDF. O modelo põe até 3 por tópico, só onde ajudam. Nas páginas renderizadas, ele marca a área do gráfico e o sistema recorta só ela. Cada figura tem uma legenda do que observar e o link para a página.
- **Fórmulas:** o modelo diz primeiro se o material tem fórmulas (matemática, física, estatística...). Se tiver, cada tópico ganha suas fórmulas com o significado de cada símbolo, e a matemática no texto e nos pontos-chave aparece formatada (KaTeX).
- Esses recursos valem para PDFs enviados a partir desta versão; resumos antigos continuam como foram feitos.
- Link para abrir o PDF original.
- Renomear o título da aula.
- Por tópico: número de tentativas e nota média das respostas.

### Questões de um tópico

- **Gerar questões** escolhendo a quantidade de cada tipo (até 10 de múltipla escolha e 5 discursivas) e a dificuldade (fácil, média ou difícil). Um campo vazio conta como zero, e pedir zero dos dois tipos é recusado. As novas questões entram no fim da lista sem recarregar a página, e o modelo evita repetir enunciados que já existem.
- **Múltipla escolha:** correção imediata, com a explicação de por que a certa está certa e as outras estão erradas.
- **Discursiva:** a IA dá uma nota de 0 a 10 comparando a resposta com uma rubrica, comenta e lista os pontos que faltaram. Também mostra uma resposta modelo.
- Depois de responder, cada questão mostra a página e o trecho do PDF em que se baseia.
- O tempo estimado de geração depende da quantidade pedida e se ajusta sozinho com o tempo real das gerações anteriores.

### Falhas visíveis

As chamadas à IA levam dezenas de segundos. A interface mostra o progresso e, quando algo falha, explica o motivo em uma janela, sem salvar nada pela metade. Se o Gemini falhar, o sistema tenta de novo com espera crescente e, se ainda assim falhar, usa o OpenAI como alternativa (quando houver chave configurada).

## Como funciona

| Parte | O que faz |
|---|---|
| `llm.py` | As três chamadas à IA: `summarize` (PDF para resumo), `generate_questions` e `grade_answer`, com os esquemas Pydantic das respostas. Usa o Gemini e cai para o OpenAI se ele falhar. |
| `db.py` | Esquema e consultas do SQLite (`documents`, `topics`, `questions`, `attempts`). Tópicos e questões são guardados como JSON gerado a partir dos modelos do `llm.py`. |
| `app.py` | Rotas FastAPI que renderizam as páginas Jinja. As respostas às questões são enviadas com HTMX. |
| `templates/`, `static/` | Páginas, CSS e JavaScript puro (sem build). O sistema visual está descrito em `DESIGN.md`. |
| `test_app.py` | Teste de ponta a ponta sem rede, com a IA simulada. |

Stack: Python 3.12, FastAPI, SQLite (biblioteca padrão, sem ORM), Jinja + HTMX, `google-genai` e `openai`, `pypdf`, `pypdfium2` e Pillow para as figuras do PDF, KaTeX (CDN) para as fórmulas.

### Rotas

| Método | Rota | Função |
|---|---|---|
| GET | `/` | Biblioteca |
| POST | `/documents` | Enviar PDF e gerar o resumo |
| GET | `/documents/{id}` | Resumo da aula |
| GET | `/documents/{id}/pdf` | PDF original |
| GET | `/documents/{id}/figures/{figura}` | Figura extraída do PDF |
| POST | `/documents/{id}/title` | Renomear a aula |
| POST | `/categories/rename` | Renomear uma categoria |
| POST | `/subjects/category` | Dar uma categoria a uma disciplina |
| GET | `/topics/{id}` | Tópico e suas questões |
| POST | `/topics/{id}/questions` | Gerar questões |
| POST | `/questions/{id}/answer` | Responder e corrigir |

## Configuração

As chaves vêm só de variáveis de ambiente. Copie `.env.example` para `.env` e preencha:

| Variável | Uso |
|---|---|
| `GEMINI_API_KEY` | Obrigatória. Chave da API do Gemini. |
| `GEMINI_MODEL` | Opcional. Modelo do Gemini (tem um padrão no código). |
| `OPENAI_API_KEY` | Opcional. Ativa o OpenAI como alternativa quando o Gemini falha. |
| `OPENAI_MODEL` | Opcional. Modelo do OpenAI. |
| `DB_PATH` | Opcional. Caminho do banco SQLite (padrão `study.db`). |
| `UPLOAD_DIR` | Opcional. Pasta dos PDFs enviados (padrão `uploads`). |
| `DEV_RELOAD` | Opcional. `1` faz as páginas recarregarem sozinhas quando um template ou arquivo estático muda (já vale com `--reload`). |

O banco e os PDFs enviados são dados do usuário e não vão para o repositório.

## Rodando

Com Python 3.12 instalado:

```bash
pip install -r requirements.txt
uvicorn app:app --reload
```

Ou em um container, sem instalar Python na máquina (a aplicação fica em http://localhost:8010):

```bash
docker run -d --name study-ai-dev --user "$(id -u):$(id -g)" -e HOME=/tmp -v "$PWD":/app -w /app -p 8010:8000 \
  python:3.12-slim sh -c "pip install -q --user -r requirements.txt && python -m uvicorn app:app --host 0.0.0.0 --port 8000 --reload"
```

Teste rápido do resumo com um PDF real (usa a API de verdade):

```bash
python llm.py aula.pdf
```

## Testes

```bash
python test_app.py
# ou, no container
docker exec study-ai-dev python test_app.py
```

O teste usa um banco e uma pasta temporários e simula as respostas da IA, então não precisa de chave nem de rede. Imprime `ok` quando tudo passa.

## Ainda não existe

- Contas de usuário e separação de dados entre pessoas: hoje é uma ferramenta de uso individual, rodando localmente.
- Hospedagem e limites de custo de uso da IA.
- Excluir aulas ou questões pela interface.

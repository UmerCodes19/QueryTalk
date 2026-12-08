<div align="center">
  <h1>QueryTalk</h1>

  **Ask your database anything in plain English — a local-first, read-only SQL agent powered by Ollama, FastAPI, and `sqlglot`.**

  ![FastAPI](https://img.shields.io/badge/FastAPI-Backend-059669?style=for-the-badge&logo=fastapi&logoColor=white)
  ![React](https://img.shields.io/badge/React-19-1D4ED8?style=for-the-badge&logo=react&logoColor=white)
  ![Ollama](https://img.shields.io/badge/Ollama-Local_First-0F172A?style=for-the-badge&logo=ollama&logoColor=white)
  ![Docker](https://img.shields.io/badge/Docker-Compose-2563EB?style=for-the-badge&logo=docker&logoColor=white)

  <p>
    <a href="#how-it-works">How It Works</a> &bull;
    <a href="#read-only-guardrails">Guardrails</a> &bull;
    <a href="#system-flow--stack">Architecture</a> &bull;
    <a href="#quick-start">Quick Start</a> &bull;
    <a href="#configuration--tests">Config &amp; Tests</a>
  </p>
</div>

---

## How It Works

QueryTalk turns natural-language questions into validated `SELECT` queries, explains the reasoning before running anything, lets you edit the SQL inside a CodeMirror editor, and renders results as sortable tables and Recharts visualizations.

<div align="center">
  <img src="docs/assets/querytalk-preview.png" alt="QueryTalk Preview" width="800" />
</div>

- **Local by Default:** Runs against **Ollama** (`qwen2.5:7b`) so schemas and queries stay on your machine; OpenAI, Anthropic, and Gemini are optional.
- **Multi-Database:** Connects to SQLite (with a one-click built-in demo DB), PostgreSQL, and MySQL.
- **Inspect Before Running:** Review and modify generated SQL in `@uiw/react-codemirror` before execution.

---

## Read-Only Guardrails

Every query passes through multiple validation layers before reaching your database:

| Layer | Protection |
| :--- | :--- |
| **User Intent Pre-Check** | Detects write intent in natural language before calling the LLM |
| **LLM System Prompt** | Restricts generation to `SELECT` statements |
| **`sqlglot` AST Parsing** | Parses SQL into an AST and rejects non-`SELECT` statement types |
| **Keyword Blacklist** | Secondary regex scan for `INSERT`, `UPDATE`, `DELETE`, `DROP`, `ALTER`, `TRUNCATE` |
| **Stacked Statement Detection** | Rejects multi-statement (`;`) injection patterns |
| **Comment Stripping & `OUTFILE`** | Strips SQL comments and blocks file-writing `SELECT` variants |
| **Row Limit, Timeout & RO Mode** | Caps results at `1000` rows, `10s` timeout, and opens SQLite with `?mode=ro` |

---

## System Flow & Stack

```mermaid
flowchart LR
    subgraph Frontend["Frontend (React 19 + Vite)"]
        UI["ChatPanel & QueryThread"]
        Editor["SQLEditor (CodeMirror)"]
        Results["ResultsTable & ResultsChart"]
    end

    subgraph Backend["Backend (FastAPI)"]
        Routers["Routers (query, database, settings, health)"]
        Engine["query_engine"]
        Mapper["schema_mapper"]
        Validator["sql_validator (sqlglot)"]
        DBM["db_manager"]
    end

    LLM["Ollama / OpenAI / Anthropic / Gemini"]
    DB["SQLite / PostgreSQL / MySQL"]

    UI -->|"Question"| Routers
    Editor -->|"Edited SQL"| Routers
    Routers --> Engine
    Engine --> Mapper
    Engine -->|"Prompt + Schema"| LLM
    Engine --> Validator
    Validator -->|"Validated SELECT"| DBM
    DBM --> DB
    Routers -->|"Rows + Explanation"| Results
```

- **Backend:** Python 3.11+, FastAPI, Uvicorn, Pydantic Settings, SQLAlchemy, `sqlglot`, `httpx`
- **Frontend:** React 19, Vite 8, Tailwind CSS v4, `@uiw/react-codemirror`, Recharts, Framer Motion, Axios
- **Packaging & Tests:** Docker Compose, Nginx, optional Tauri v2 ([desktop/README.md](desktop/README.md)), `pytest`

---

## Quick Start

### Local with Ollama
**Prerequisites:** Python 3.11+, Node.js 18+, [Ollama](https://ollama.com/)

```bash
ollama pull qwen2.5:7b

git clone https://github.com/UmerCodes19/QueryTalk.git
cd QueryTalk
cp .env.example .env

# Backend (http://localhost:8000)
cd backend
pip install -r requirements.txt
python -m app.data.seed_demo
uvicorn app.main:app --reload

# Frontend (in a new terminal, http://localhost:5173)
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`, click **Connect Database**, and select **Try Demo**.

### Docker Compose
```bash
cp .env.example .env
docker-compose up --build
```
Open `http://localhost:3000`. Ensure Ollama is running on your host or uncomment the `ollama` service in [docker-compose.yml](docker-compose.yml).

---

## Configuration & Tests

See [.env.example](.env.example) for all settings (`LLM_PROVIDER`, `OLLAMA_HOST`, `OLLAMA_MODEL`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, `QUERY_TIMEOUT_SECONDS`, `QUERY_ROW_LIMIT`).

```bash
cd backend
pytest tests/ -v
```

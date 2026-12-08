<div align="center">
  <h1>🗣️ QueryTalk — Local-First SQL Agent</h1>

  **Ask your database anything in plain English — a privacy-friendly SQL agent that generates, explains, and executes read-only queries using Ollama or cloud LLMs.**

  ![FastAPI](https://img.shields.io/badge/FastAPI-Backend-059669?style=for-the-badge&logo=fastapi&logoColor=white)
  ![React](https://img.shields.io/badge/React-19-1D4ED8?style=for-the-badge&logo=react&logoColor=white)
  ![Ollama](https://img.shields.io/badge/Ollama-Local_First-0F172A?style=for-the-badge&logo=ollama&logoColor=white)
  ![Docker](https://img.shields.io/badge/Docker-Compose-2563EB?style=for-the-badge&logo=docker&logoColor=white)

  <p>
    <a href="#-what-is-querytalk">Overview</a> &bull;
    <a href="#-core-pillars--features">Features</a> &bull;
    <a href="#%EF%B8%8F-architecture--tech-stack">Architecture</a> &bull;
    <a href="#-getting-started">Getting Started</a> &bull;
    <a href="#-testing">Testing</a>
  </p>
</div>

---

## 📖 What is QueryTalk?

**QueryTalk** translates plain-English questions into validated `SELECT` queries, explains the AI's reasoning before running anything, lets you edit the generated SQL in a CodeMirror editor, and renders results as sortable tables and Recharts visualizations.

When using the default **Ollama** mode, your schema and queries stay completely on your machine.

---

## ✨ Core Pillars & Features

### 1. Natural Language to Explained SQL
- **Schema-Aware Generation:** `schema_mapper.py` formats your database schema into prompt context for accurate SQL generation.
- **Explain Before Executing:** Shows the model's reasoning alongside the query before execution.
- **Editable SQL:** Review and tweak generated SQL directly in `@uiw/react-codemirror` before running.

### 2. Defense-in-Depth Read-Only Safety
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

### 3. Interactive Tables, Charts & Demo DB
- **Table + Chart Results:** Sortable data tables paired with auto-generated bar and line charts (`recharts`).
- **One-Click Demo:** Includes a built-in sample SQLite database (`app/data/seed_demo.py`) so you can try it immediately.
- **Multi-Database:** Supports SQLite, PostgreSQL, and MySQL.

### 4. Local-First with Optional Cloud Providers
- **Local Default:** Uses **Ollama** (`qwen2.5:7b` by default) with zero API keys required.
- **Cloud Optional:** Supports OpenAI, Anthropic, and Google Gemini via `.env` or the in-app settings modal.

---

## 🏗️ Architecture & Tech Stack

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

### Tech Stack
- **Backend:** Python 3.11+, FastAPI, Uvicorn, Pydantic Settings, SQLAlchemy, `sqlglot`, `httpx`
- **Frontend:** React 19, Vite 8, Tailwind CSS v4, CodeMirror (`@uiw/react-codemirror`), Recharts, Framer Motion, Axios
- **LLM & Packaging:** Ollama (default), OpenAI / Anthropic / Gemini (optional), Docker Compose, Nginx, Tauri v2 (optional)
- **Testing:** `pytest`, `pytest-asyncio`

### Project Structure
```text
QueryTalk/
├── backend/
│   ├── app/
│   │   ├── data/              # Demo SQLite database (demo.db) and seed_demo.py
│   │   ├── models/schemas.py  # Pydantic request/response models
│   │   ├── routers/           # database, health, query, settings endpoints
│   │   ├── services/          # db_manager, query_engine, schema_mapper, sql_validator
│   │   ├── config.py          # Environment settings
│   │   └── main.py            # FastAPI entry point
│   ├── tests/test_sql_validator.py
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/                  # React 19 + Vite 8 + Tailwind CSS v4
├── desktop/README.md          # Optional Tauri v2 desktop packaging guide
├── docker-compose.yml
└── .env.example
```

---

## 🚀 Getting Started

### Option A: Run Locally with Ollama
**Prerequisites:** Python 3.11+, Node.js 18+, [Ollama](https://ollama.com/)

```bash
# 1. Pull the default model
ollama pull qwen2.5:7b

# 2. Clone and configure environment
git clone https://github.com/UmerCodes19/QueryTalk.git
cd QueryTalk
cp .env.example .env

# 3. Start the backend (http://localhost:8000)
cd backend
pip install -r requirements.txt
python -m app.data.seed_demo
uvicorn app.main:app --reload

# 4. In a new terminal, start the frontend (http://localhost:5173)
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`, click **Connect Database**, and choose **Try Demo**.

### Option B: Docker Compose
```bash
cp .env.example .env
docker-compose up --build
```
Open `http://localhost:3000`. Make sure Ollama is running on your host or uncomment the `ollama` service in [docker-compose.yml](docker-compose.yml).

### Option C: Optional Desktop Packaging
See [desktop/README.md](desktop/README.md) for optional Tauri v2 packaging instructions.

---

## 📝 Environment Variables

See [.env.example](.env.example) for all configuration options:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `LLM_PROVIDER` | `ollama` | Active provider: `ollama`, `openai`, `anthropic`, or `gemini` |
| `OLLAMA_HOST` | `http://localhost:11434` | Ollama server URL |
| `OLLAMA_MODEL` | `qwen2.5:7b` | Default Ollama model |
| `OPENAI_API_KEY` | — | OpenAI API key (when `LLM_PROVIDER=openai`) |
| `ANTHROPIC_API_KEY` | — | Anthropic API key (when `LLM_PROVIDER=anthropic`) |
| `GEMINI_API_KEY` | — | Google Gemini API key (when `LLM_PROVIDER=gemini`) |
| `QUERY_TIMEOUT_SECONDS` | `10` | Maximum query execution time |
| `QUERY_ROW_LIMIT` | `1000` | Maximum rows returned per query |

---

## 🧪 Testing

```bash
cd backend
pytest tests/ -v
```

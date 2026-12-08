# QueryTalk

**Ask your database anything in plain English.** QueryTalk is a local-first, read-only SQL agent that generates, explains, and executes SQL queries from natural language using a local LLM via Ollama, with optional cloud provider support.

FastAPI &middot; React 19 &middot; `sqlglot` &middot; Ollama &middot; Docker

---

## Overview

QueryTalk translates natural-language questions into validated `SELECT` queries, explains the reasoning before execution, lets you edit the generated SQL in a CodeMirror editor, and renders results as sortable tables and Recharts visualizations.

When using the default **Ollama** mode, queries and schema metadata stay on your machine.

---

## Key Features

- **Natural Language to SQL**: Converts plain-English questions into SQL with schema-aware prompt context (`schema_mapper.py`).
- **Explain Before Executing**: Displays the model's reasoning alongside the generated query before execution.
- **Editable SQL**: Review and modify generated SQL directly in `@uiw/react-codemirror` before running.
- **Table & Chart Results**: Interactive data tables paired with auto-generated bar/line charts (`recharts`).
- **Read-Only Safety**: Enforces `SELECT`-only execution across multiple validation layers (`sqlglot` AST parsing, keyword checks, stacked-statement blocking, row limits, and timeouts).
- **Multi-Database Support**: Supports SQLite (including a one-click built-in demo database), PostgreSQL, and MySQL.
- **Local-First with Optional Cloud Providers**: Defaults to local **Ollama**; optionally supports OpenAI, Anthropic, or Gemini via `.env` or the in-app settings modal.

---

## Safety Architecture (Defense in Depth)

| Layer | Protection |
| :--- | :--- |
| **User Intent Pre-Check** | Detects write intent in natural language before calling the LLM |
| **LLM System Prompt** | Restricts generation to `SELECT` statements |
| **`sqlglot` AST Parsing** | Parses SQL into an AST and rejects non-`SELECT` statement types |
| **Keyword Blacklist** | Secondary regex scan for `INSERT`, `UPDATE`, `DELETE`, `DROP`, `ALTER`, `TRUNCATE` |
| **Stacked Statement Detection** | Rejects multi-statement (`;`) injection patterns |
| **Comment Stripping** | Strips SQL comments to prevent obfuscation |
| **`INTO OUTFILE` Check** | Blocks file-writing `SELECT` variants |
| **Row Limit & Timeout** | Caps results at `1000` rows with a `10s` execution timeout (configurable) |
| **Read-Only Connection** | Opens SQLite connections with `?mode=ro` where supported |

---

## Architecture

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

### Project Structure

```text
QueryTalk/
├── backend/
│   ├── app/
│   │   ├── data/              # Demo SQLite database (demo.db) and seed_demo.py
│   │   ├── models/schemas.py  # Pydantic request/response models
│   │   ├── routers/           # database, health, query, settings endpoints
│   │   ├── services/
│   │   │   ├── db_manager.py      # Connection management & schema introspection
│   │   │   ├── query_engine.py    # NL -> SQL -> validate -> execute pipeline
│   │   │   ├── schema_mapper.py   # Schema-to-prompt formatting
│   │   │   └── sql_validator.py   # Multi-layer read-only SQL validator
│   │   ├── config.py          # Environment settings
│   │   └── main.py            # FastAPI entry point
│   ├── tests/
│   │   └── test_sql_validator.py
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/client.js      # Backend API client
│   │   └── components/        # ChatPanel, SQLEditor, ResultsTable, ResultsChart, Modals
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── desktop/README.md          # Optional Tauri v2 desktop packaging guide
├── docker-compose.yml
└── .env.example
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Python 3.11+, FastAPI, Uvicorn, Pydantic Settings, SQLAlchemy, `sqlglot`, `httpx` |
| **Frontend** | React 19, Vite 8, Tailwind CSS v4, CodeMirror (`@uiw/react-codemirror`), Recharts, Framer Motion, Axios |
| **LLM & Packaging** | Ollama (default), OpenAI / Anthropic / Gemini (optional), Docker Compose, Nginx, Tauri v2 (optional) |
| **Testing** | `pytest`, `pytest-asyncio` |

---

## Getting Started

### Option A: Run Locally with Ollama

**Prerequisites**: Python 3.11+, Node.js 18+, [Ollama](https://ollama.com/)

```bash
# 1. Start Ollama and pull the default model
ollama pull qwen2.5:7b

# 2. Clone and configure environment
git clone https://github.com/UmerCodes19/QueryTalk.git
cd QueryTalk
cp .env.example .env

# 3. Start the backend (runs on http://localhost:8000)
cd backend
pip install -r requirements.txt
python -m app.data.seed_demo
uvicorn app.main:app --reload

# 4. In a new terminal, start the frontend (runs on http://localhost:5173)
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`, click **Connect Database**, and select **Try Demo** to query the built-in sample database.

### Option B: Docker Compose

```bash
cp .env.example .env
docker-compose up --build
```

Open `http://localhost:3000`. Ensure Ollama is running on your host machine, or uncomment the `ollama` service in [docker-compose.yml](docker-compose.yml).

### Option C: Optional Desktop Packaging

See [desktop/README.md](desktop/README.md) for optional Tauri v2 desktop packaging instructions.

---

## Environment Variables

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

## Testing

Run the SQL validator test suite from `backend/`:

```bash
cd backend
pytest tests/ -v
```

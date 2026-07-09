# 🗣️ QueryTalk

**Ask your database anything in plain English.** QueryTalk is a local-first, privacy-friendly SQL agent that generates, explains, and executes SQL queries from natural language — powered by a local LLM via Ollama, with optional cloud API support.

> **No data leaves your machine** when using the default Ollama mode.

---

## ✨ Features

- 💬 **Natural Language → SQL**: Type questions like *"show me top 5 customers by revenue"* and get working SQL
- 🧠 **Explains Before Executing**: See the AI's reasoning before any query runs
- ✏️ **Editable SQL**: Review and modify generated SQL before execution
- 📊 **Table + Chart Results**: Sortable data tables with auto-generated bar/line charts
- 🔒 **Read-Only Safety**: Only SELECT queries allowed — INSERT/UPDATE/DELETE/DROP are blocked at multiple layers
- 🏠 **Local-First**: Default mode uses Ollama (local LLM) — no API keys, no cloud, no data leaving your machine
- ☁️ **Cloud Optional**: Plug in your own OpenAI, Anthropic, or Gemini API key if preferred
- 📁 **Multi-Database**: SQLite (file upload), PostgreSQL, and MySQL support
- 🎮 **One-Click Demo**: Built-in sample database to try immediately — zero setup

---

## 🚀 Quick Start

### Option A: Run Locally with Ollama (Free, Private)

**Prerequisites**: Python 3.11+, Node.js 18+, [Ollama](https://ollama.com/)

```bash
# 1. Install and start Ollama, then pull the model
ollama pull qwen2.5:7b

# 2. Clone and set up the backend
git clone https://github.com/your-username/QueryTalk.git
cd QueryTalk

cp .env.example .env
cd backend
pip install -r requirements.txt
python -m app.data.seed_demo      # Create the demo database
uvicorn app.main:app --reload     # Starts on :8000

# 3. In a new terminal, set up the frontend
cd frontend
npm install
npm run dev                       # Starts on :5173
```

Open **http://localhost:5173** → Click **"Connect Database"** → **"Try Demo"** → Start asking questions!

### Option B: Docker Compose (One Command)

```bash
cp .env.example .env
docker-compose up --build
```

Open **http://localhost:3000**. Make sure Ollama is running on your host machine, or uncomment the Ollama service in `docker-compose.yml`.

### Option C: Use with Your Own API Key (Optional)

1. Open the app and click the **status indicator** in the top-right
2. Select your provider (OpenAI, Anthropic, or Gemini)
3. Enter your API key and model name
4. Click **"Test Connection"** → **"Save Settings"**

Your key is stored only in the backend's memory — never hardcoded or transmitted elsewhere.

---

## 🏗️ Architecture

```
QueryTalk/
├── backend/             # Python FastAPI
│   ├── app/
│   │   ├── services/
│   │   │   ├── llm/     # Pluggable LLM adapters (Ollama, OpenAI, Anthropic, Gemini)
│   │   │   ├── sql_validator.py   # Multi-layer SQL safety (sqlglot AST + regex)
│   │   │   ├── db_manager.py      # Connection pool, schema introspection
│   │   │   ├── query_engine.py    # NL → SQL → validate → execute pipeline
│   │   │   └── schema_mapper.py   # Schema → LLM prompt context
│   │   ├── routers/     # FastAPI endpoints
│   │   ├── models/      # Pydantic schemas
│   │   └── data/        # Demo database + seeder
│   └── tests/           # Comprehensive test suite
├── frontend/            # React + Vite + Tailwind
│   └── src/
│       ├── components/  # Chat, Schema, Results, SQL Editor, Modals
│       └── api/         # Backend API client
├── desktop/             # Tauri scaffold (optional)
├── docker-compose.yml
└── .env.example
```

### Safety Stack (Defense in Depth)

| Layer | What it does |
|-------|-------------|
| **User intent pre-check** | Detects write-intent in natural language before calling LLM |
| **LLM system prompt** | Explicitly instructs model to only generate SELECT |
| **sqlglot AST parsing** | Parses SQL into AST, rejects non-SELECT statement types |
| **Keyword blacklist** | Secondary regex scan for INSERT/UPDATE/DELETE/DROP/etc. |
| **Stacked statement detection** | Rejects multiple statements (`;` injection) |
| **Comment stripping** | Removes SQL comments to prevent obfuscation |
| **INTO OUTFILE check** | Blocks file-writing SELECT variants |
| **Row limit + timeout** | Caps results at 1000 rows, 10s timeout |
| **Read-only connection** | SQLite opened with `?mode=ro` where supported |

---

## 🧪 Running Tests

```bash
cd backend
pip install -r requirements.txt
pytest tests/ -v
```

The SQL validator test suite (`test_sql_validator.py`) has 50+ test cases covering:
- ✅ Valid SELECT queries (joins, CTEs, window functions, unions)
- ❌ Direct write statements (INSERT, UPDATE, DELETE, DROP, ALTER, TRUNCATE)
- ❌ Stacked statements / SQL injection patterns
- ❌ Comment-based obfuscation
- ❌ INTO OUTFILE/DUMPFILE
- 🔬 Edge cases (empty input, keywords as identifiers, very long queries)

---

## 🌐 Deploy Your Own

### Backend (Render, Railway, etc.)

1. Push your repo to GitHub
2. Create a new Web Service pointing to the `/backend` directory
3. Build command: `pip install -r requirements.txt && python -m app.data.seed_demo`
4. Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. Set environment variables from `.env.example` (use a cloud LLM provider for deployed instances)

### Frontend (Vercel, Netlify, etc.)

1. Root directory: `frontend`
2. Build command: `npm run build`
3. Output directory: `dist`
4. Set the `VITE_API_URL` environment variable to your backend URL (or configure the proxy)

---

## 📝 Environment Variables

See [`.env.example`](.env.example) for all configuration options:

| Variable | Default | Description |
|----------|---------|-------------|
| `LLM_PROVIDER` | `ollama` | Active LLM: `ollama`, `openai`, `anthropic`, `gemini` |
| `OLLAMA_HOST` | `http://localhost:11434` | Ollama server URL |
| `OLLAMA_MODEL` | `qwen2.5:7b` | Model to use with Ollama |
| `OPENAI_API_KEY` | — | Your OpenAI key (if using OpenAI) |
| `ANTHROPIC_API_KEY` | — | Your Anthropic key (if using Anthropic) |
| `GEMINI_API_KEY` | — | Your Gemini key (if using Gemini) |
| `QUERY_TIMEOUT_SECONDS` | `10` | Max query execution time |
| `QUERY_ROW_LIMIT` | `1000` | Max rows returned per query |

---

## 📜 License

MIT

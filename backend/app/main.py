"""QueryTalk — FastAPI application entry point."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routers import database, health, query, settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup / shutdown lifecycle."""
    # Startup — pre-warm settings
    s = get_settings()
    print(f"QueryTalk backend starting...")
    print(f"  LLM Provider: {s.llm_provider.value}")
    print(f"  Ollama host:  {s.ollama_host}")
    print(f"  CORS origins: {s.cors_origin_list}")
    yield
    # Shutdown
    from app.services.db_manager import get_db_manager

    get_db_manager().disconnect()
    print("QueryTalk backend stopped.")


app = FastAPI(
    title="QueryTalk",
    description="Natural language SQL query agent — local-first, privacy-friendly.",
    version="1.0.0",
    lifespan=lifespan,
)

# ── CORS ───────────────────────────────────────────────────────────────
s = get_settings()
app.add_middleware(
    CORSMiddleware,
    allow_origins=s.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ────────────────────────────────────────────────────────────
app.include_router(health.router)
app.include_router(database.router)
app.include_router(query.router)
app.include_router(settings.router)


@app.get("/")
async def root():
    return {
        "app": "QueryTalk",
        "version": "1.0.0",
        "docs": "/docs",
    }

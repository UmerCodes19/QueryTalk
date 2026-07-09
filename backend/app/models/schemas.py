"""Pydantic schemas for API request/response models."""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any, Optional

from pydantic import BaseModel, Field


# ── Database ───────────────────────────────────────────────────────────


class DatabaseType(str, Enum):
    SQLITE = "sqlite"
    POSTGRES = "postgres"
    MYSQL = "mysql"


class ConnectRequest(BaseModel):
    connection_string: str = Field(..., description="SQLAlchemy-compatible connection string")
    db_type: DatabaseType = DatabaseType.POSTGRES


class ColumnInfo(BaseModel):
    name: str
    type: str
    nullable: bool = True
    primary_key: bool = False
    default: Optional[str] = None


class ForeignKeyInfo(BaseModel):
    column: str
    referred_table: str
    referred_column: str


class TableInfo(BaseModel):
    name: str
    columns: list[ColumnInfo]
    foreign_keys: list[ForeignKeyInfo] = []
    row_count: Optional[int] = None


class SchemaMap(BaseModel):
    tables: list[TableInfo]
    database_name: str = ""
    database_type: str = ""


# ── Query ──────────────────────────────────────────────────────────────


class QueryGenerateRequest(BaseModel):
    question: str = Field(..., min_length=1, description="Natural language question")


class QueryGenerateResponse(BaseModel):
    question: str
    explanation: str
    sql: str
    is_refused: bool = False
    refusal_reason: Optional[str] = None


class QueryExecuteRequest(BaseModel):
    sql: str = Field(..., min_length=1, description="SQL to execute (must be validated)")
    confirmed: bool = Field(
        default=False,
        description="User must explicitly confirm execution",
    )
    question: Optional[str] = None


class QueryResult(BaseModel):
    columns: list[str]
    rows: list[list[Any]]
    row_count: int
    truncated: bool = False
    execution_time_ms: float = 0.0


class QueryHistoryEntry(BaseModel):
    id: str
    question: str
    explanation: str
    sql: str
    result: Optional[QueryResult] = None
    error: Optional[str] = None
    answer_explanation: Optional[str] = None
    timestamp: datetime = Field(default_factory=datetime.now)


# ── LLM Settings ──────────────────────────────────────────────────────


class LLMSettingsUpdate(BaseModel):
    provider: str = Field(..., description="ollama | openai | anthropic | gemini")
    model: Optional[str] = None
    api_key: Optional[str] = None
    ollama_host: Optional[str] = None


class LLMSettingsResponse(BaseModel):
    provider: str
    model: str
    ollama_host: Optional[str] = None
    has_api_key: bool = False


class LLMTestResult(BaseModel):
    success: bool
    message: str
    provider: str


# ── General ────────────────────────────────────────────────────────────


class HealthResponse(BaseModel):
    status: str
    ollama_available: bool
    database_connected: bool
    llm_provider: str


class ErrorResponse(BaseModel):
    detail: str
    error_type: str = "general"

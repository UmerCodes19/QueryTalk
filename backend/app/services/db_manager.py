"""Database Manager — connection handling, schema introspection, and query execution.

Supports SQLite (file upload + demo), PostgreSQL, and MySQL.
Enforces read-only access, query timeouts, and row limits.
"""

from __future__ import annotations

import asyncio
import shutil
import time
import uuid
from pathlib import Path
from typing import Any, Optional

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.engine import Engine

from app.config import get_settings
from app.models.schemas import (
    ColumnInfo,
    ForeignKeyInfo,
    QueryResult,
    SchemaMap,
    TableInfo,
)


class DatabaseManager:
    """Manages database connections, introspection, and safe query execution."""

    def __init__(self):
        self._engine: Optional[Engine] = None
        self._schema: Optional[SchemaMap] = None
        self._db_type: str = ""
        self._db_name: str = ""

    @property
    def is_connected(self) -> bool:
        return self._engine is not None

    @property
    def schema(self) -> Optional[SchemaMap]:
        return self._schema

    @property
    def db_type(self) -> str:
        return self._db_type

    # ── Connection Methods ─────────────────────────────────────────────

    def connect_string(self, connection_string: str, db_type: str = "postgres") -> SchemaMap:
        """Connect using a SQLAlchemy connection string."""
        self.disconnect()

        engine_kwargs: dict[str, Any] = {}

        if "sqlite" in connection_string:
            db_type = "sqlite"
            engine_kwargs["connect_args"] = {"check_same_thread": False}

        self._engine = create_engine(
            connection_string,
            pool_pre_ping=True,
            **engine_kwargs,
        )
        self._db_type = db_type
        self._db_name = connection_string.split("/")[-1].split("?")[0]

        # Test the connection
        with self._engine.connect() as conn:
            conn.execute(text("SELECT 1"))

        self._schema = self._introspect()
        return self._schema

    def connect_sqlite_file(self, file_path: str) -> SchemaMap:
        """Connect to a SQLite file (uploaded or demo)."""
        path = Path(file_path)
        if not path.exists():
            raise FileNotFoundError(f"SQLite file not found: {file_path}")

        # Open in read-only mode via URI
        uri = f"sqlite:///file:{path.resolve()}?mode=ro&uri=true"
        try:
            return self.connect_string(uri, db_type="sqlite")
        except Exception:
            # Fallback without read-only mode (some SQLite versions)
            return self.connect_string(f"sqlite:///{path.resolve()}", db_type="sqlite")

    def connect_demo(self) -> SchemaMap:
        """Connect to the pre-seeded demo database."""
        settings = get_settings()
        demo_path = Path(settings.data_dir) / "demo.db"
        if not demo_path.exists():
            raise FileNotFoundError(
                "Demo database not found. Run seed_demo.py to create it."
            )

        # Copy demo to a temp location so it's truly read-only
        tmp_path = Path(settings.data_dir) / f"demo_session_{uuid.uuid4().hex[:8]}.db"
        shutil.copy2(demo_path, tmp_path)
        return self.connect_string(f"sqlite:///{tmp_path.resolve()}", db_type="sqlite")

    def save_uploaded_file(self, content: bytes, filename: str) -> str:
        """Save an uploaded SQLite file and return its path."""
        settings = get_settings()
        uploads_dir = Path(settings.data_dir) / "uploads"
        uploads_dir.mkdir(parents=True, exist_ok=True)

        safe_name = f"{uuid.uuid4().hex[:8]}_{filename}"
        file_path = uploads_dir / safe_name
        file_path.write_bytes(content)
        return str(file_path)

    def disconnect(self):
        """Close the current connection."""
        if self._engine:
            self._engine.dispose()
        self._engine = None
        self._schema = None
        self._db_type = ""
        self._db_name = ""

    # ── Schema Introspection ───────────────────────────────────────────

    def _introspect(self) -> SchemaMap:
        """Build a SchemaMap by inspecting the connected database."""
        if not self._engine:
            raise RuntimeError("No database connected")

        inspector = inspect(self._engine)
        tables: list[TableInfo] = []

        for table_name in inspector.get_table_names():
            # Columns
            columns = []
            pk_cols = set()
            try:
                pk_constraint = inspector.get_pk_constraint(table_name)
                pk_cols = set(pk_constraint.get("constrained_columns", []))
            except Exception:
                pass

            for col in inspector.get_columns(table_name):
                columns.append(
                    ColumnInfo(
                        name=col["name"],
                        type=str(col["type"]),
                        nullable=col.get("nullable", True),
                        primary_key=col["name"] in pk_cols,
                        default=str(col["default"]) if col.get("default") else None,
                    )
                )

            # Foreign keys
            foreign_keys = []
            try:
                for fk in inspector.get_foreign_keys(table_name):
                    for i, col in enumerate(fk.get("constrained_columns", [])):
                        referred_cols = fk.get("referred_columns", [])
                        foreign_keys.append(
                            ForeignKeyInfo(
                                column=col,
                                referred_table=fk.get("referred_table", ""),
                                referred_column=referred_cols[i] if i < len(referred_cols) else "",
                            )
                        )
            except Exception:
                pass

            # Row count (best-effort, skip if slow)
            row_count = None
            try:
                with self._engine.connect() as conn:
                    result = conn.execute(text(f'SELECT COUNT(*) FROM "{table_name}"'))
                    row_count = result.scalar()
            except Exception:
                pass

            tables.append(
                TableInfo(
                    name=table_name,
                    columns=columns,
                    foreign_keys=foreign_keys,
                    row_count=row_count,
                )
            )

        return SchemaMap(
            tables=tables,
            database_name=self._db_name,
            database_type=self._db_type,
        )

    # ── Query Execution ────────────────────────────────────────────────

    async def execute_query(self, sql: str) -> QueryResult:
        """Execute a validated SQL query with timeout and row limit.

        IMPORTANT: This method assumes the SQL has already been validated
        by sql_validator. Never call this directly with unvalidated SQL.
        """
        if not self._engine:
            raise RuntimeError("No database connected")

        settings = get_settings()
        timeout = settings.query_timeout_seconds
        row_limit = settings.query_row_limit

        # Add LIMIT if not already present (belt-and-suspenders)
        sql_upper = sql.upper().strip()
        if "LIMIT" not in sql_upper:
            sql = f"{sql.rstrip().rstrip(';')} LIMIT {row_limit}"

        start_time = time.monotonic()

        try:
            # Run in thread pool with timeout
            result = await asyncio.wait_for(
                asyncio.get_event_loop().run_in_executor(
                    None, self._execute_sync, sql
                ),
                timeout=timeout,
            )
            elapsed = (time.monotonic() - start_time) * 1000

            columns = list(result["columns"])
            rows = result["rows"]
            truncated = len(rows) >= row_limit

            if len(rows) > row_limit:
                rows = rows[:row_limit]
                truncated = True

            return QueryResult(
                columns=columns,
                rows=rows,
                row_count=len(rows),
                truncated=truncated,
                execution_time_ms=round(elapsed, 2),
            )

        except asyncio.TimeoutError:
            raise TimeoutError(
                f"Query timed out after {timeout}s. Try a more specific query "
                f"or add filters to reduce the result set."
            )

    def _execute_sync(self, sql: str) -> dict:
        """Synchronous query execution (runs in thread pool)."""
        with self._engine.connect() as conn:
            result = conn.execute(text(sql))
            columns = list(result.keys())
            rows = [list(row) for row in result.fetchall()]

            # Serialize non-JSON-compatible types
            for i, row in enumerate(rows):
                for j, val in enumerate(row):
                    if hasattr(val, "isoformat"):
                        rows[i][j] = val.isoformat()
                    elif isinstance(val, bytes):
                        rows[i][j] = val.hex()
                    elif not isinstance(val, (str, int, float, bool, type(None))):
                        rows[i][j] = str(val)

            return {"columns": columns, "rows": rows}


# ── Module-level singleton ─────────────────────────────────────────────
_db_manager: DatabaseManager | None = None


def get_db_manager() -> DatabaseManager:
    global _db_manager
    if _db_manager is None:
        _db_manager = DatabaseManager()
    return _db_manager

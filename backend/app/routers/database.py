"""Database connection and schema endpoints."""

from fastapi import APIRouter, HTTPException, UploadFile, File

from app.models.schemas import ConnectRequest, SchemaMap
from app.services.db_manager import get_db_manager

router = APIRouter(prefix="/api/database", tags=["database"])


@router.post("/connect", response_model=SchemaMap)
async def connect_database(request: ConnectRequest):
    """Connect to a database using a connection string."""
    db = get_db_manager()
    try:
        schema = db.connect_string(
            connection_string=request.connection_string,
            db_type=request.db_type.value,
        )
        return schema
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Connection failed: {str(e)}")


@router.post("/upload", response_model=SchemaMap)
async def upload_sqlite(file: UploadFile = File(...)):
    """Upload a SQLite file and connect to it."""
    if not file.filename or not file.filename.endswith((".db", ".sqlite", ".sqlite3")):
        raise HTTPException(
            status_code=400,
            detail="Please upload a SQLite file (.db, .sqlite, or .sqlite3)",
        )

    db = get_db_manager()
    try:
        content = await file.read()
        if len(content) > 100 * 1024 * 1024:  # 100MB limit
            raise HTTPException(status_code=400, detail="File too large (max 100MB)")

        file_path = db.save_uploaded_file(content, file.filename)
        schema = db.connect_sqlite_file(file_path)
        return schema
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Upload failed: {str(e)}")


@router.post("/demo", response_model=SchemaMap)
async def load_demo():
    """Load the pre-seeded demo database."""
    db = get_db_manager()
    try:
        schema = db.connect_demo()
        return schema
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load demo: {str(e)}")


@router.get("/schema", response_model=SchemaMap)
async def get_schema():
    """Get the current database schema."""
    db = get_db_manager()
    if not db.is_connected or not db.schema:
        raise HTTPException(status_code=400, detail="No database connected")
    return db.schema


@router.post("/disconnect")
async def disconnect():
    """Disconnect from the current database."""
    db = get_db_manager()
    db.disconnect()
    return {"status": "disconnected"}

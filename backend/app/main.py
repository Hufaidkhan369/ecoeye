from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pathlib import Path
from .db import init_db
from .routers import core, analysis, stats, community
from .config import settings
from .services.detection import MODEL_VERSION, MODEL_NOTE

app = FastAPI(title="EcoEye API", version="1.0.0", description="AI-powered satellite landfill detection & environmental intelligence platform")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(core.router)
app.include_router(analysis.router)
app.include_router(stats.router)
app.include_router(community.router)

FRONTEND_DIST = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"


@app.get("/api")
async def root():
    return {"name": "EcoEye", "status": "ok", "model_version": MODEL_VERSION, "model_note": MODEL_NOTE}


@app.on_event("startup")
async def on_startup():
    await init_db()


# Serve built frontend (single-service deploy). Must be last.
if FRONTEND_DIST.exists():
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_DIST / "assets")), name="assets")

    @app.get("/{full_path:path}")
    async def spa_fallback(full_path: str):
        file_path = FRONTEND_DIST / full_path
        if file_path.is_file():
            return FileResponse(str(file_path))
        return FileResponse(str(FRONTEND_DIST / "index.html"))
else:
    @app.get("/")
    async def root_fallback():
        return {"name": "EcoEye", "status": "ok", "message": "API running. Frontend not built (run frontend build).", "model_version": MODEL_VERSION}

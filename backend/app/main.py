from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import check_database_connection
from app.roadmap import router as roadmap_router
from app.tutor import router as tutor_router

app = FastAPI(
    title="AI Learning Platform API",
    description="FastAPI backend for the AI learning platform.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(tutor_router)
app.include_router(roadmap_router)


@app.get("/")
def root() -> dict[str, str]:
    return {"message": "AI Learning Platform API"}


@app.get("/api/health")
def health_check() -> dict[str, str | bool]:
    return {
        "status": "ok",
        "database": check_database_connection(),
    }


@app.get("/api/test")
def api_test() -> dict[str, str]:
    return {
        "message": "Frontend is connected to the FastAPI backend.",
        "platform": "AI Learning Platform",
    }

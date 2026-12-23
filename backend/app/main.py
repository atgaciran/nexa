import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.events import event_hub
from app.db.session import db
from app.db.sql_loader import sql_registry
from app.api.v1.api import api_router

# Configure root logger
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("nexa.main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application Lifespan Event Handler:
    - Connects to PostgreSQL database connection pool
    - Loads all manual raw SQL queries from database/queries/*.sql
    - Closes connection pool on shutdown
    """
    logger.info("Initializing Nexa HR Management System Backend...")
    # 1. Connect to PostgreSQL
    await db.connect()
    # 2. Load manual raw SQL queries
    sql_registry.load_all()
    logger.info("Nexa backend services ready.")
    
    yield
    
    # Clean shutdown
    logger.info("Shutting down Nexa HR Management System Backend...")
    await db.disconnect()


app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
    description="Asynchronous RESTful API backend for Nexa HR Management System with AI Unlimited-OCR Integration.",
    lifespan=lifespan,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url=f"{settings.API_V1_STR}/docs",
    redoc_url=f"{settings.API_V1_STR}/redoc",
)

# Set up CORS for Next.js frontend
if settings.BACKEND_CORS_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.BACKEND_CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

# Include API v1 router
app.include_router(api_router, prefix=settings.API_V1_STR)


@app.middleware("http")
async def broadcast_mutations_middleware(request: Request, call_next):
    response = await call_next(request)
    if (
        request.method in {"POST", "PUT", "PATCH", "DELETE"}
        and 200 <= response.status_code < 300
        and request.url.path.startswith(settings.API_V1_STR)
        and not request.url.path.endswith(("/auth/login", "/token"))
    ):
        parts = request.url.path[len(settings.API_V1_STR):].strip("/").split("/")
        topic = parts[0] if parts and parts[0] else "all"
        event_hub.publish(topic)
    return response


@app.get("/", tags=["Health Check"])
async def root():
    return {
        "project": settings.PROJECT_NAME,
        "status": "online",
        "version": "1.0.0",
        "docs": f"{settings.API_V1_STR}/docs",
    }


@app.get("/health", tags=["Health Check"])
async def health_check():
    db_status = "connected" if db.pool else "disconnected"
    return {
        "status": "healthy",
        "database": db_status,
        "ocr_engine": settings.OCR_ENGINE,
    }


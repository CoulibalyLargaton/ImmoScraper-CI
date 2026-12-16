"""Backend FastAPI pour ImmoScraper CI."""

import logging
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from structlog import get_logger

from .config import get_settings, setup_logging
from .database import db, init_indexes
from . import crud
from .routers import analytics, annonces, auth, users
from scraper.scheduler import start_scheduler_thread, get_status, _run_once

logger = get_logger(__name__)
settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Gestionnaire de cycle de vie de l'application."""
    # Démarrage
    setup_logging(settings)
    logger.info(
        " Démarrage de l'application",
        app_name=settings.app_name,
        version=settings.version,
        mongodb=settings.mongodb_db,
        scraper_enabled=settings.scraper_render_js
    )

    try:
        init_indexes()
        logger.info("Index MongoDB créés avec succès")
    except Exception as exc:
        logger.error("Erreur lors de la création des index", error=str(exc))
        raise

    if settings.seed_demo_data:
        try:
            crud.seed_database(db)
            logger.info("Base de données initialisée avec données de démonstration")
        except Exception as exc:
            logger.error("Erreur lors de l'initialisation de la base", error=str(exc))

    # Démarrage du scheduler scraper (désactivable via SCRAPER_ENABLED=false, ex: Render Free)
    if settings.scraper_enabled:
        try:
            start_scheduler_thread()
            logger.info("Scheduler scraper démarré")
        except Exception as exc:
            logger.error("Erreur démarrage scheduler", error=str(exc))
    else:
        logger.info("Scheduler scraper désactivé via SCRAPER_ENABLED=false")

    yield

    # Arrêt
    logger.info(" Arrêt de l'application")
    try:
        db.client.close()
        logger.info("Connexion MongoDB fermée")
    except Exception as exc:
        logger.error("Erreur lors de la fermeture de MongoDB", error=str(exc))


def create_app() -> FastAPI:
    """Factory pour créer l'application FastAPI."""
    app = FastAPI(
        title=settings.app_name,
        version=settings.version,
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )

    # Middleware CORS
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Middleware de logging des requêtes — durée corrigée
    @app.middleware("http")
    async def log_requests(request: Request, call_next):
        request_start = time.time()
        bound_logger = logger.bind(
            method=request.method,
            path=request.url.path,
            query_params=str(request.query_params),
        )
        try:
            response = await call_next(request)
            duration_ms = round((time.time() - request_start) * 1000, 2)
            bound_logger.info(
                "Requête traitée",
                status_code=response.status_code,
                duration_ms=duration_ms,
            )
            return response
        except Exception as exc:
            bound_logger.error("Erreur lors du traitement de la requête", error=str(exc))
            raise

    # Routers
    app.include_router(auth.router, prefix="/api")
    app.include_router(annonces.router, prefix="/api", tags=["annonces"])
    app.include_router(analytics.router, prefix="/api")
    app.include_router(users.router, prefix="/api")

    return app


app = create_app()


@app.get("/")
def root():
    """Endpoint racine avec informations de l'API."""
    return {
        "name": settings.app_name,
        "status": "ok",
        "version": settings.version,
        "database": "mongodb",
        "docs": "/docs",
        "health": "/api/healthz",
    }


@app.get("/api/healthz")
def healthz():
    """Health check général."""
    try:
        db.client.admin.command("ping")
        db_status = "ok"
    except Exception:
        db_status = "error"

    return {
        "status": "ok" if db_status == "ok" else "degraded",
        "database": db_status,
    }


@app.get("/api/scraper/status")
def scraper_status():
    """Retourne l'état courant du scheduler."""
    return get_status()


@app.post("/api/scraper/run")
def scraper_run_now():
    """Déclenche un scraping immédiat depuis l'interface."""
    import threading
    status = get_status()
    if not settings.scraper_enabled:
        return {"message": "Scraping embarqué désactivé (SCRAPER_ENABLED=false)", "status": status}
    if status["status"] == "running":
        return {"message": "Scraping déjà en cours", "status": status}
    threading.Thread(target=_run_once, daemon=True, name="scraper-manual").start()
    return {"message": "Scraping déclenché"}
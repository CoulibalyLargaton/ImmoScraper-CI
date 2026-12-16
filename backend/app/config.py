"""Configuration centralisée avec gestion d'erreurs et validation."""

from functools import lru_cache
from pathlib import Path
from typing import Optional

from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field, field_validator
import structlog

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    """Configuration de l'application avec variables d'environnement."""

    model_config = SettingsConfigDict(
        env_file=(BACKEND_DIR / ".env", ".env"),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore"
    )

    # Application
    app_name: str = "ImmoScraper CI API"
    version: str = "1.0.0"
    debug: bool = False
    seed_demo_data: bool = Field(
        default=False,
        description="Insérer les données de démonstration si la base est vide"
    )

    # API
    api_host: str = Field(default="0.0.0.0", description="Host d'écoute de l'API")
    api_port: int = Field(default=8000, ge=1, le=65535, description="Port d'écoute de l'API")
    api_workers: int = Field(default=1, ge=1, description="Nombre de workers Uvicorn")

    # CORS
    cors_origins: str = Field(
        default="",
        description="Origines CORS séparées par des virgules (définir dans CORS_ORIGINS)"
    )

    # MongoDB
    mongodb_url: str = Field(default="", description="URL de connexion MongoDB (définir dans MONGODB_URL)")
    mongodb_db: str = Field(default="immoscraper_ci", description="Nom de la base MongoDB")
    mongodb_connect_timeout: int = Field(default=5000, ge=1000, description="Timeout connexion MongoDB (ms)")
    mongodb_server_selection_timeout: int = Field(default=5000, ge=1000, description="Timeout sélection serveur MongoDB (ms)")

    # Scraper
    scraper_enabled: bool = Field(default=True, description="Activer le scheduler scraper embarqué au démarrage")
    scraper_timeout: int = Field(default=20, ge=5, le=120, description="Timeout requêtes HTTP (secondes)")
    scraper_delay_seconds: float = Field(default=1.5, ge=0.1, le=10.0, description="Délai entre requêtes (secondes)")
    scraper_max_pages_per_source: int = Field(default=80, ge=1, le=500, description="Pages max par source")
    scraper_max_details_per_source: int = Field(default=2000, ge=1, le=10000, description="Annonces max par source")
    scraper_min_static_detail_links: int = Field(default=3, ge=1, le=20, description="Seuil fallback statique")
    scraper_scroll_passes: int = Field(default=8, ge=1, le=50, description="Passages scroll maximal")
    scraper_load_more_clicks: int = Field(default=8, ge=0, le=30, description="Clics 'charger plus' max")
    scraper_render_js: bool = Field(default=True, description="Activer Playwright par défaut")
    scraper_interval_hours: float = Field(default=4.0, ge=0.5, le=24.0, description="Intervalle scheduler (heures)")

    # Sécurité
    secret_key: Optional[str] = Field(default=None, description="Clé secrète JWT")
    algorithm: str = Field(default="HS256", description="Algorithme JWT")
    access_token_expire_minutes: int = Field(default=30, ge=1, le=1440, description="Expiration token (minutes)")

    # Logging
    log_level: str = Field(default="INFO", description="Niveau de logging")
    log_format: str = Field(default="json", description="Format logs: json ou text")

    @field_validator("cors_origins")
    @classmethod
    def validate_cors_origins(cls, v: str) -> list[str]:
        """Convertit la chaîne CORS en liste."""
        return [origin.strip() for origin in v.split(",") if origin.strip()]

    @field_validator("log_level")
    @classmethod
    def validate_log_level(cls, v: str) -> str:
        """Valide le niveau de log."""
        valid_levels = {"DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"}
        normalized = v.upper()
        if normalized not in valid_levels:
            raise ValueError(f"Niveau de log invalide: {v}. Valides: {valid_levels}")
        return normalized


@lru_cache()
def get_settings() -> Settings:
    """Singleton de configuration avec cache."""
    return Settings()


def setup_logging(settings: Settings) -> None:
    """Configure le logging structuré."""
    import logging.config

    if settings.log_format == "json":
        structlog.configure(
            processors=[
                structlog.stdlib.filter_by_level,
                structlog.stdlib.add_logger_name,
                structlog.stdlib.add_log_level,
                structlog.stdlib.PositionalArgumentsFormatter(),
                structlog.processors.TimeStamper(fmt="iso"),
                structlog.processors.StackInfoRenderer(),
                structlog.processors.format_exc_info,
                structlog.processors.JSONRenderer()
            ],
            context_class=dict,
            logger_factory=structlog.stdlib.LoggerFactory(),
            cache_logger_on_first_use=True,
        )
    else:
        structlog.configure(
            processors=[
                structlog.stdlib.filter_by_level,
                structlog.stdlib.add_logger_name,
                structlog.stdlib.add_log_level,
                structlog.processors.TimeStamper(fmt="%Y-%m-%d %H:%M:%S"),
                structlog.processors.ConsoleRenderer(colors=True)
            ],
            context_class=dict,
            logger_factory=structlog.stdlib.LoggerFactory(),
            cache_logger_on_first_use=True,
        )

    # Configuration logging standard
    logging.basicConfig(
        format="%(message)s",
        stream=None,
        level=getattr(logging, settings.log_level),
    )

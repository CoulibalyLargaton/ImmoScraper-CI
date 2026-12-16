"""Logging structuré pour le scraper."""

import logging
import sys
from typing import Any

import structlog

from app.config import get_settings


def configure_logger() -> structlog.BoundLogger:
    """Configure et retourne un logger structuré."""
    settings = get_settings()

    # Configuration structlog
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

    # Configuration logging Python standard
    logging.basicConfig(
        format="%(message)s",
        stream=sys.stdout,
        level=getattr(logging, settings.log_level, logging.INFO),
    )

    # Réduire le bruit des bibliothèques tierces
    logging.getLogger("playwright").setLevel(logging.WARNING)
    logging.getLogger("urllib3").setLevel(logging.WARNING)
    logging.getLogger("requests").setLevel(logging.WARNING)
    logging.getLogger("bs4").setLevel(logging.WARNING)

    return structlog.get_logger("scraper")


def log_http_error(url: str, status_code: int | None, error: str | None = None) -> None:
    """Log une erreur HTTP de manière standardisée."""
    logger = configure_logger()
    logger.error(
        "Échec requête HTTP",
        url=url,
        status_code=status_code,
        error=error,
        event_type="http_error"
    )


def log_scraping_progress(
    source: str,
    page: int,
    links_found: int,
    total_links: int,
    duration_seconds: float | None = None
) -> None:
    """Log le progrès du scraping."""
    logger = configure_logger()
    logger.info(
        "Progrès scraping",
        source=source,
        page=page,
        links_found=links_found,
        total_links=total_links,
        duration_seconds=duration_seconds,
        event_type="scraping_progress"
    )


def log_extraction_result(
    url: str,
    success: bool,
    fields_missing: list[str] | None = None,
    extract_time_ms: float | None = None
) -> None:
    """Log le résultat d'extraction d'une annonce."""
    logger = configure_logger()
    if success:
        logger.info(
            "Annonce extraite",
            url=url,
            extract_time_ms=extract_time_ms,
            event_type="extraction_success"
        )
    else:
        logger.warning(
            "Échec extraction annonce",
            url=url,
            missing_fields=fields_missing or [],
            extract_time_ms=extract_time_ms,
            event_type="extraction_failure"
        )

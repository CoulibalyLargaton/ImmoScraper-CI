from __future__ import annotations

import os
import threading
import time
from datetime import datetime, timezone

from app.config import get_settings
from .scraper import run_scraping


INTERVAL_HOURS = get_settings().scraper_interval_hours

# ── État partagé (lisible depuis l'API) ──────────────────────────
_state: dict = {
    "status": "idle",           # idle | running | error
    "last_run_at": None,        # ISO datetime dernière exécution
    "last_run_duration_s": None,# durée en secondes
    "last_count": 0,            # nb annonces synchronisées
    "next_run_at": None,        # ISO datetime prochain passage
    "error": None,              # message d'erreur si status=error
    "total_runs": 0,
}
_lock = threading.Lock()


def get_status() -> dict:
    """Retourne l'état courant du scheduler (appelable depuis l'API)."""
    with _lock:
        return dict(_state)


def _update(**kwargs) -> None:
    with _lock:
        _state.update(kwargs)


def _run_once() -> None:
    started = datetime.now(timezone.utc)
    _update(
        status="running",
        last_run_at=started.isoformat(),
        error=None,
        next_run_at=None,
    )
    print(f"[scheduler] ══ Démarrage scraping : {started.isoformat()} ══")
    try:
        count = run_scraping()
        duration = (datetime.now(timezone.utc) - started).total_seconds()
        # ✅ total_runs incrémenté sous lock séparé pour éviter la race condition
        with _lock:
            _state["total_runs"] += 1

        _update(
            status="idle",
            last_run_duration_s=round(duration, 1),
            last_count=count,
        )
        print(f"[scheduler] ✓ Terminé en {duration:.0f}s — {count} annonce(s).")
    except Exception as exc:
        duration = (datetime.now(timezone.utc) - started).total_seconds()
        _update(
            status="error",
            last_run_duration_s=round(duration, 1),
            error=str(exc),
        )
        print(f"[scheduler] ✗ Erreur après {duration:.0f}s : {exc}")


def start_scheduler() -> None:
    interval_seconds = max(60, int(INTERVAL_HOURS * 3600))
    print(f"[scheduler] Intervalle : {INTERVAL_HOURS:g}h ({interval_seconds}s)")

    while True:
        _run_once()

        # Calcul précis du prochain passage APRÈS la fin du scraping
        next_run = datetime.now(timezone.utc).timestamp() + interval_seconds
        _update(next_run_at=datetime.fromtimestamp(next_run, tz=timezone.utc).isoformat())
        print(f"[scheduler] Prochain passage dans {INTERVAL_HOURS:g}h.")

        # Attente par tranches de 30s pour pouvoir interrompre proprement
        elapsed = 0
        while elapsed < interval_seconds:
            time.sleep(30)
            elapsed += 30


def start_scheduler_thread() -> threading.Thread:
    """Lance le scheduler dans un thread daemon (appelé depuis main.py)."""
    thread = threading.Thread(target=start_scheduler, daemon=True, name="scraper-scheduler")
    thread.start()
    print("[scheduler] Thread démarré en arrière-plan.")
    return thread


if __name__ == "__main__":
    start_scheduler()
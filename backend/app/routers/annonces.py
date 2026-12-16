"""Routers pour les annonces immobilières."""

from datetime import datetime, timezone
from math import ceil
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pymongo.database import Database

from .. import crud, schemas
from ..database import get_db

router = APIRouter()


def get_search_filters(
    q: str | None = Query(None, max_length=200, description="Recherche texte"),
    type: str | None = Query(None, max_length=50, description="Type de bien"),
    commune: str | None = Query(None, max_length=100, description="Commune"),
    priceMin: int | None = Query(None, ge=0, description="Prix minimum"),
    priceMax: int | None = Query(None, ge=0, description="Prix maximum"),
    reliabilityMin: float | None = Query(None, ge=1, le=5, description="Score minimal"),
    hideSuspicious: bool = Query(False, description="Cacher les annonces suspectes"),
    sortBy: str = Query(
        "recent",
        pattern=r"^(recent|price_asc|price_desc|reliability)$",
        description="Tri"
    ),
    page: int = Query(1, ge=1, description="Page"),
    limit: int = Query(12, ge=1, le=50, description="Par page"),
) -> dict[str, Any]:
    """Construit le dictionnaire de filtres depuis les query params."""
    return {
        "q": q,
        "type": type,
        "commune": commune,
        "priceMin": priceMin,
        "priceMax": priceMax,
        "reliabilityMin": reliabilityMin,
        "hideSuspicious": hideSuspicious,
        "sortBy": sortBy,
        "page": page,
        "limit": limit,
    }


@router.get("/listings")
@router.get("/annonces")
def list_annonces(
    params: dict[str, Any] = Depends(get_search_filters),
    db: Database = Depends(get_db)
):
    """Liste paginée des annonces avec filtres."""
    try:
        items, total, page, limit = crud.get_annonces(db, params)
        pages = max(1, ceil(total / limit))
        return {
            "data": [crud.annonce_to_dict(item) for item in items],
            "total": total,
            "page": page,
            "limit": limit,
            "totalPages": pages,
            "pages": pages,
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Erreur lors de la récupération des annonces") from exc


@router.post("/listings")
@router.post("/annonces")
def create_annonce(
    payload: schemas.AnnonceCreate,
    db: Database = Depends(get_db)
):
    """Crée une nouvelle annonce."""
    try:
        annonce = crud.create_annonce(db, payload)
        return crud.annonce_to_dict(annonce, detail=True)
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Erreur lors de la création de l'annonce") from exc


@router.get("/listings/recent")
@router.get("/annonces/recent")
def recent_annonces(
    limit: int = Query(8, ge=1, le=24),
    db: Database = Depends(get_db)
):
    """Récupère les annonces les plus récentes."""
    items = list(db.annonces.find({}).sort("publishedAt", -1).limit(limit))
    return [crud.annonce_to_dict(item) for item in items]


@router.get("/listings/stats")
@router.get("/annonces/stats")
def stats(db: Database = Depends(get_db)):
    """Statistiques globales de la base."""
    try:
        # Utiliser l'heure UTC (Côte d'Ivoire UTC+0) pour les statistiques
        now = datetime.now(timezone.utc)
        today_start = datetime(now.year, now.month, now.day, tzinfo=timezone.utc)

        last = db.annonces.find_one(sort=[("updatedAt", -1)])
        new_today = db.annonces.count_documents({"publishedAt": {"$gte": today_start}})
        
        # Récupérer la date du dernier scraping depuis le scheduler
        from scraper.scheduler import get_status
        scheduler_status = get_status()
        last_scraping = scheduler_status.get("last_run_at")

        return {
            "totalListings": db.annonces.count_documents({}),
            "activeSources": len(db.annonces.distinct("source")),
            "newToday": new_today,
            "lastUpdate": last_scraping or (last["updatedAt"].isoformat() if last else None),
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Erreur lors du calcul des statistiques") from exc


@router.get("/listings/map")
@router.get("/annonces/map")
def map_annonces(
    params: dict[str, Any] = Depends(get_search_filters),
    db: Database = Depends(get_db)
):
    """Récupère les annonces avec coordonnées géographiques."""
    items, _, _, _ = crud.get_annonces(db, {**params, "limit": 50})
    return [
        {
            "id": str(item.get("legacyId") or item["_id"]),
            "lat": item.get("lat"),
            "lng": item.get("lng"),
            "price": item.get("price"),
            "title": item.get("title"),
            "type": item.get("type"),
            "reliabilityScore": item.get("reliabilityScore"),
            "photo": item.get("photo"),
            "caution": item.get("caution"),
            "surface": item.get("surface"),
        }
        for item in items
        if item.get("lat") is not None and item.get("lng") is not None
    ]


@router.get("/filtres")
def filtres(db: Database = Depends(get_db)):
    """Retourne les valeurs distinctes pour les filtres."""
    try:
        return {
            "types": db.annonces.distinct("type"),
            "communes": db.annonces.distinct("commune"),
            "quartiers": [item for item in db.annonces.distinct("quartier") if item],
            "sources": db.annonces.distinct("source"),
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Erreur lors de la récupération des filtres") from exc


@router.get("/top")
def top(
    limit: int = Query(5, ge=1, le=20),
    db: Database = Depends(get_db)
):
    """Top annonces par score de fiabilité."""
    items = list(db.annonces.find({}).sort("reliabilityScore", -1).limit(limit))
    return [crud.annonce_to_dict(item) for item in items]


@router.get("/listings/{annonce_id}")
@router.get("/annonces/{annonce_id}")
def get_annonce(
    annonce_id: str,
    db: Database = Depends(get_db)
):
    """Récupère une annonce par son ID."""
    annonce = db.annonces.find_one(crud.id_filter(annonce_id))
    if not annonce:
        raise HTTPException(status_code=404, detail="Annonce introuvable")
    return crud.annonce_to_dict(annonce, detail=True)


@router.get("/listings/{annonce_id}/similar")
@router.get("/annonces/{annonce_id}/similar")
def similar_annonces(
    annonce_id: str,
    limit: int = Query(4, ge=1, le=20),
    db: Database = Depends(get_db)
):
    """Annonces similaires (même commune)."""
    annonce = db.annonces.find_one(crud.id_filter(annonce_id))
    if not annonce:
        return []

    items = list(
        db.annonces.find({
            "_id": {"$ne": annonce["_id"]},
            "commune": annonce.get("commune"),
        })
        .limit(limit)
    )
    if not items:
        items = list(
            db.annonces.find({"_id": {"$ne": annonce["_id"]}})
            .limit(limit)
        )
    return [crud.annonce_to_dict(item) for item in items]


@router.post("/listings/{annonce_id}/report")
@router.post("/annonces/{annonce_id}/report")
def report_annonce(
    annonce_id: str,
    db: Database = Depends(get_db)
):
    """Signale une annonce (incrémente le compteur)."""
    result = db.annonces.update_one(
        crud.id_filter(annonce_id),
        {"$inc": {"reportCount": 1}}
    )
    if not result.matched_count:
        raise HTTPException(status_code=404, detail="Annonce introuvable")

    annonce = db.annonces.find_one(crud.id_filter(annonce_id))
    if annonce and annonce.get("reportCount", 0) >= 3:
        db.annonces.update_one(
            {"_id": annonce["_id"]},
            {"$set": {"isSuspicious": True}}
        )
    return {"success": True}


@router.post("/comparator")
def comparator(
    payload: schemas.ComparatorPayload,
    db: Database = Depends(get_db)
):
    """Compare plusieurs annonces et retourne les meilleures par critère."""
    try:
        listing_ids = payload.listingIds or []
        if not listing_ids:
            raise HTTPException(status_code=400, detail="Aucun ID d'annonce fourni")

        filters = [crud.id_filter(item) for item in listing_ids]
        listings = list(db.annonces.find({"$or": filters})) if filters else []
        data = [crud.annonce_to_dict(item, detail=True) for item in listings]

        if not data:
            return {"listings": [], "bestByPrice": None, "bestByReliability": None, "bestByCautionRatio": None}

        best_price = min(
            data,
            key=lambda item: item["price"] / max(item["surface"] or 1, 1),
            default=None
        )
        best_reliability = max(
            data,
            key=lambda item: item["reliabilityScore"],
            default=None
        )
        best_caution = min(
            data,
            key=lambda item: item.get("caution", 0) / max(item["price"] or 1, 1),
            default=None
        )

        return {
            "listings": data,
            "bestByPrice": best_price["id"] if best_price else None,
            "bestByReliability": best_reliability["id"] if best_reliability else None,
            "bestByCautionRatio": best_caution["id"] if best_caution else None,
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Erreur lors de la comparaison") from exc

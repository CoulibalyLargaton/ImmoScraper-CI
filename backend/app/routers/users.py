from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from pymongo.database import Database

from .. import crud
from ..database import get_db

router = APIRouter(tags=["users"])


@router.get("/users/me/dashboard")
def dashboard(db: Database = Depends(get_db)):
    matches = list(db.annonces.find({}).sort("publishedAt", -1).limit(2))
    return {
        "favoritesCount": db.favorites.count_documents({}),
        "alertsCount": 0,
        "savedSearchesCount": db.search_history.count_documents({}),
        "recentSearches": list(db.search_history.find({}, {"_id": 0}).sort("createdAt", -1).limit(3)),
        "alertMatches": [crud.annonce_to_dict(item) for item in matches],
    }


@router.get("/favorites")
def favorites():
    return []


@router.post("/favorites")
@router.delete("/favorites/{annonce_id}")
def mutate_favorite(annonce_id: str | None = None):
    return {"success": True}


@router.get("/search-history")
def search_history(db: Database = Depends(get_db)):
    return list(db.search_history.find({}, {"_id": 0}).sort("createdAt", -1))


@router.post("/search-history")
def add_search_history(payload: dict, db: Database = Depends(get_db)):
    db.search_history.insert_one({**payload, "createdAt": datetime.now(timezone.utc)})
    return {"success": True}


@router.delete("/search-history")
@router.delete("/search-history/{history_id}")
def delete_search_history(history_id: str | None = None):
    return {"success": True}


@router.get("/alerts")
def alerts():
    return []


@router.post("/alerts")
@router.delete("/alerts/{alert_id}")
@router.post("/alerts/{alert_id}/toggle")
def mutate_alert(alert_id: str | None = None):
    return {"success": True}


@router.put("/users/me")
@router.delete("/users/me/delete")
def mutate_user():
    return {"success": True}


@router.get("/admin/{path:path}")
@router.post("/admin/{path:path}")
@router.put("/admin/{path:path}")
@router.delete("/admin/{path:path}")
def admin_fallback(path: str, db: Database = Depends(get_db)):
    return {
        "totalListings": db.annonces.count_documents({}),
        "activeListings": db.annonces.count_documents({"isSuspicious": False}),
        "pendingModeration": db.annonces.count_documents({"isSuspicious": True}),
        "totalUsers": db.users.count_documents({}),
        "activeAlerts": 0,
        "scrapingStatus": [],
        "data": [],
    }

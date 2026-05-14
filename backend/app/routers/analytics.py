from collections import Counter, defaultdict

from fastapi import APIRouter, Depends, Query, Request
from pymongo.database import Database

from .. import crud
from ..database import get_db

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/market")
def market(request: Request, db: Database = Depends(get_db)):
    return crud.market_stats(db, dict(request.query_params))


@router.get("/price-trends")
def price_trends(db: Database = Depends(get_db)):
    rows = list(db.annonces.find({}).sort("publishedAt", 1))
    buckets = defaultdict(list)
    for row in rows:
        buckets[row["publishedAt"].strftime("%Y-%m")].append(row.get("price", 0))
    return [{"month": month, "avgPrice": round(sum(prices) / len(prices))} for month, prices in buckets.items()]


@router.get("/price-by-quarter")
def price_by_quartier(db: Database = Depends(get_db)):
    rows = list(db.annonces.find({}))
    buckets = defaultdict(list)
    communes = {}
    for row in rows:
        key = row.get("quartier") or row.get("commune")
        buckets[key].append(row.get("price", 0))
        communes[key] = row.get("commune")
    return [
        {
            "quartier": quartier,
            "commune": communes[quartier],
            "count": len(prices),
            "avgPrice": round(sum(prices) / len(prices)),
            "medianPrice": sorted(prices)[len(prices) // 2],
        }
        for quartier, prices in buckets.items()
    ]


@router.get("/type-distribution")
def type_distribution(db: Database = Depends(get_db)):
    rows = list(db.annonces.find({}, {"type": 1}))
    total = max(1, len(rows))
    counts = Counter(row.get("type") for row in rows)
    return [{"name": key, "type": key, "count": value, "percentage": round(value * 100 / total, 1)} for key, value in counts.items()]


@router.get("/top-quartiers")
def top_quartiers(limit: int = Query(5, ge=1, le=20), db: Database = Depends(get_db)):
    return sorted(price_by_quartier(db), key=lambda item: item["count"], reverse=True)[:limit]

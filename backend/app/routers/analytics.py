from collections import Counter, defaultdict
from statistics import median

from fastapi import APIRouter, Depends, Query, Request
from pymongo.database import Database

from .. import crud
from ..database import get_db

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/market")
def market(request: Request, db: Database = Depends(get_db)):
    return crud.market_stats(db, dict(request.query_params))


@router.get("/price-trends")
def price_trends(request: Request, db: Database = Depends(get_db)):
    filters = crud.build_filter(dict(request.query_params))
    rows = list(db.annonces.find(filters).sort("publishedAt", 1))
    buckets = defaultdict(list)
    for row in rows:
        price = row.get("price")
        if not crud.is_valid_market_price(price):
            continue
        published_at = row.get("publishedAt")
        if hasattr(published_at, "strftime"):
            month_key = published_at.strftime("%Y-%m")
        elif isinstance(published_at, str) and len(published_at) >= 7:
            month_key = published_at[:7]
        else:
            continue
        buckets[month_key].append(price)
    return [
        {"month": month, "avgPrice": round(sum(prices) / len(prices)), "count": len(prices)}
        for month, prices in buckets.items()
    ]


@router.get("/price-by-quarter")
def price_by_quartier(request: Request, db: Database = Depends(get_db)):
    filters = crud.build_filter(dict(request.query_params))
    rows = list(db.annonces.find(filters))
    buckets = defaultdict(list)
    counts = Counter()
    communes = {}
    for row in rows:
        key = row.get("quartier") or row.get("commune") or "Non renseigné"
        counts[key] += 1
        communes[key] = row.get("commune") or "Non renseignée"
        price = row.get("price")
        if crud.is_valid_market_price(price):
            buckets[key].append(price)

    result = []
    for quartier, total_count in counts.items():
        prices = buckets.get(quartier, [])
        result.append({
            "quartier": quartier,
            "commune": communes[quartier],
            "count": total_count,
            "avgPrice": round(sum(prices) / len(prices)) if prices else 0,
            "medianPrice": round(median(prices)) if prices else 0,
        })
    return sorted(result, key=lambda item: item["count"], reverse=True)


@router.get("/type-distribution")
def type_distribution(request: Request, db: Database = Depends(get_db)):
    filters = crud.build_filter(dict(request.query_params))
    rows = list(db.annonces.find(filters, {"type": 1}))
    total = len(rows)
    if total == 0:
        return []
    counts = Counter(row.get("type") or "Autre" for row in rows)
    return [
        {"name": key, "type": key, "count": value, "percentage": round(value * 100 / total, 1)}
        for key, value in counts.most_common()
    ]


@router.get("/top-quartiers")
def top_quartiers(request: Request, limit: int = Query(5, ge=1, le=20), db: Database = Depends(get_db)):
    return price_by_quartier(request, db)[:limit]

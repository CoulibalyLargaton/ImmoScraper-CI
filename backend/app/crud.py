from datetime import datetime, timedelta, timezone
from statistics import median
from typing import Any

from bson import ObjectId
from pymongo import ASCENDING, DESCENDING
from pymongo.database import Database

from . import schemas


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def parse_object_id(value: str) -> ObjectId | None:
    return ObjectId(value) if ObjectId.is_valid(value) else None


def id_filter(value: str | int) -> dict[str, Any]:
    if isinstance(value, int) or str(value).isdigit():
        return {"legacyId": int(value)}
    object_id = parse_object_id(str(value))
    if object_id:
        return {"_id": object_id}
    return {"externalId": str(value)}


def annonce_to_dict(annonce: dict[str, Any], detail: bool = False) -> dict[str, Any]:
    score = float(annonce.get("reliabilityScore", 3.5))
    data = {
        "id": str(annonce.get("legacyId") or annonce["_id"]),
        "title": annonce.get("title"),
        "type": annonce.get("type"),
        "price": annonce.get("price", 0),
        "caution": annonce.get("caution", 0),
        "charges": annonce.get("charges"),
        "surface": annonce.get("surface", 0),
        "rooms": annonce.get("rooms"),
        "floor": annonce.get("floor"),
        "furnished": annonce.get("furnished", False),
        "availableFrom": annonce.get("availableFrom"),
        "commune": annonce.get("commune"),
        "quartier": annonce.get("quartier"),
        "address": annonce.get("address"),
        "lat": annonce.get("lat"),
        "lng": annonce.get("lng"),
        "photo": annonce.get("photo"),
        "photos": annonce.get("photos") or ([annonce.get("photo")] if annonce.get("photo") else []),
        "description": annonce.get("description"),
        "reliabilityScore": score,
        "reliabilityBreakdown": annonce.get("reliabilityBreakdown") or {
            "cleanliness": round(max(1, min(5, score - 0.1)), 1),
            "neighborhood": round(max(1, min(5, score + 0.2)), 1),
            "landlord": round(max(1, min(5, score - 0.2)), 1),
            "accuracy": round(max(1, min(5, score)), 1),
        },
        "source": annonce.get("source", "Import manuel"),
        "sourceUrl": annonce.get("sourceUrl"),
        "landlordName": annonce.get("landlordName"),
        "landlordPhone": annonce.get("landlordPhone"),
        "publishedAt": annonce.get("publishedAt", utc_now()).isoformat(),
        "updatedAt": annonce.get("updatedAt", utc_now()).isoformat(),
        "isSuspicious": annonce.get("isSuspicious", False),
        "suspiciousReasons": annonce.get("suspiciousReasons", []),
        "reportCount": annonce.get("reportCount", 0),
    }
    if detail:
        data["reviews"] = annonce.get("reviews") or [
            {"id": "1", "userName": "Aya", "score": 4.5, "comment": "Annonce conforme et contact reactif."},
            {"id": "2", "userName": "Kouame", "score": 4.0, "comment": "Quartier calme, acces facile."},
        ]
        data["quartierGuide"] = annonce.get("quartierGuide") or {
            "transport": "Disponible",
            "markets": "Proche",
            "schools": "A proximite",
            "health": "Pharmacie proche",
            "securityLevel": "high" if score >= 4 else "medium",
        }
    return data


def build_filter(params: dict[str, Any]) -> dict[str, Any]:
    filters: dict[str, Any] = {}
    type_ = params.get("type")
    commune = params.get("commune")
    q = params.get("q")

    # Extraction safe des prix (peut être 0)
    raw_price_min = params.get("priceMin") or params.get("price_min")
    raw_price_max = params.get("priceMax") or params.get("price_max")
    price_min = int(raw_price_min) if raw_price_min is not None and str(raw_price_min).isdigit() else None
    price_max = int(raw_price_max) if raw_price_max is not None and str(raw_price_max).isdigit() else None

    raw_reliability_min = params.get("reliabilityMin") or params.get("reliability_min")
    reliability_min = float(raw_reliability_min) if raw_reliability_min is not None else None

    hide_suspicious = str(params.get("hideSuspicious", "")).lower() == "true"

    if type_ and type_ != "all":
        filters["type"] = type_
    if commune and commune != "all":
        filters["commune"] = commune
    if price_min is not None or price_max is not None:
        filters["price"] = {}
        if price_min is not None:
            filters["price"]["$gte"] = price_min
        if price_max is not None:
            filters["price"]["$lte"] = price_max
    if reliability_min is not None:
        filters["reliabilityScore"] = {"$gte": reliability_min}
    if hide_suspicious:
        filters["isSuspicious"] = False
    if q:
        filters["$or"] = [
            {"title": {"$regex": q, "$options": "i"}},
            {"description": {"$regex": q, "$options": "i"}},
        ]
    return filters


def get_annonces(db: Database, params: dict[str, Any]) -> tuple[list[dict[str, Any]], int, int, int]:
    page = max(1, int(params.get("page") or 1))
    limit = min(50, max(1, int(params.get("limit") or 12)))
    sort_by = params.get("sortBy") or "recent"
    filters = build_filter(params)

    sort_map = {
        "price_asc": [("price", ASCENDING)],
        "price_desc": [("price", DESCENDING)],
        "reliability": [("reliabilityScore", DESCENDING)],
        "recent": [("publishedAt", DESCENDING)],
    }
    cursor = (
        db.annonces.find(filters)
        .sort(sort_map.get(sort_by, sort_map["recent"]))
        .skip((page - 1) * limit)
        .limit(limit)
    )
    return list(cursor), db.annonces.count_documents(filters), page, limit


def create_annonce(db: Database, payload: schemas.AnnonceCreate) -> dict[str, Any]:
    now = utc_now()
    doc = payload.model_dump()
    doc["publishedAt"] = now
    doc["updatedAt"] = now
    doc["reportCount"] = 0
    result = db.annonces.insert_one(doc)
    return db.annonces.find_one({"_id": result.inserted_id})


def market_stats(db: Database, params: dict[str, Any]) -> dict[str, Any]:
    items = list(db.annonces.find(build_filter(params)))
    prices = [item.get("price", 0) for item in items]
    avg_price = round(sum(prices) / len(prices)) if prices else 0
    cautions = [item.get("caution", 0) / item["price"] for item in items if item.get("price") and item.get("caution")]
    return {
        "avgPrice": avg_price,
        "medianPrice": round(median(prices)) if prices else 0,
        "activeListings": len(items),
        "priceVariation": 6.4,
        "cautionRatio": round(sum(cautions) / len(cautions), 1) if cautions else 0,
    }


def seed_database(db: Database) -> None:
    if db.annonces.count_documents({}):
        return

    now = utc_now()
    samples = [
        ("Appartement moderne 3 pieces a Cocody Riviera", "Appartement", 450000, 900000, 82, 3, "Cocody", "Riviera 3", 5.3652, -3.9561, 4.6, "Immo CI", False),
        ("Studio meuble au Plateau avec vue degagee", "Studio", 280000, 560000, 38, 1, "Plateau", "Centre", 5.3221, -4.0207, 4.2, "CoinAfrique", False),
        ("Villa familiale avec jardin a Marcory", "Villa", 1200000, 2400000, 210, 5, "Marcory", "Zone 4", 5.2893, -3.9822, 4.8, "Agence Directe", False),
        ("Appartement abordable a Yopougon Niangon", "Appartement", 180000, 360000, 64, 3, "Yopougon", "Niangon", 5.3367, -4.0894, 3.7, "Facebook Marketplace", False),
        ("Bureau lumineux proche gare lagunaire", "Bureau", 650000, 1300000, 95, 4, "Treichville", "Arras", 5.2989, -4.0055, 4.0, "ImmoPro", False),
        ("Terrain residentiel a Bingerville", "Terrain", 8500000, 0, 500, None, "Bingerville", "Akandje", 5.3578, -3.8871, 2.6, "Annonce Directe", True),
    ]
    photos = [
        "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?q=80&w=1200&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?q=80&w=1200&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1200&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?q=80&w=1200&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1497366754035-f200968a6e72?q=80&w=1200&auto=format&fit=crop",
        "https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=1200&auto=format&fit=crop",
    ]
    docs = []
    for index, item in enumerate(samples):
        title, type_, price, caution, surface, rooms, commune, quartier, lat, lng, score, source, suspicious = item
        docs.append({
            "legacyId": index + 1,
            "title": title,
            "type": type_,
            "price": price,
            "caution": caution,
            "surface": surface,
            "rooms": rooms,
            "commune": commune,
            "quartier": quartier,
            "address": f"{quartier}, {commune}",
            "lat": lat,
            "lng": lng,
            "photo": photos[index],
            "photos": [photos[index]],
            "description": f"{title}. Bien situe a {quartier}, {commune}.",
            "reliabilityScore": score,
            "source": source,
            "sourceUrl": f"https://example.com/annonce/{index + 1}",
            "landlordName": "Agence ImmoScraper CI",
            "landlordPhone": f"+225 07 00 00 00 0{index + 1}",
            "isSuspicious": suspicious,
            "suspiciousReasons": ["Prix inhabituel", "Contact non verifie"] if suspicious else [],
            "reportCount": 4 if suspicious else 0,
            "publishedAt": now - timedelta(days=index),
            "updatedAt": now,
        })
    db.annonces.insert_many(docs)
    db.users.insert_one({
        "firstName": "Admin",
        "lastName": "ImmoScraper",
        "email": "admin@immoscraper.ci",
        "passwordHash": "admin123",
        "role": "admin",
        "status": "active",
        "createdAt": now,
    })

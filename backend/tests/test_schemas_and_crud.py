"""Tests unitaires pour les schémas Pydantic et les utilitaires CRUD."""

from datetime import datetime, timezone

import pytest
from pydantic import ValidationError

from app import crud, schemas


@pytest.mark.unit
def test_annonce_create_validation():
    payload = schemas.AnnonceCreate(
        title="Appartement 3 pièces Cocody",
        type="appartement",
        price=450000,
        commune="Cocody",
        transactionType="Location",
        sourceUrl="https://example.com/annonce/123",
    )
    assert payload.type == "Appartement"
    assert payload.transactionType == "Location"


@pytest.mark.unit
def test_annonce_create_invalid_url():
    with pytest.raises(ValidationError):
        schemas.AnnonceCreate(
            title="Appartement 3 pièces",
            type="Appartement",
            price=450000,
            commune="Cocody",
            sourceUrl="not-a-valid-url",
        )


@pytest.mark.unit
def test_build_filter_handles_zero_price():
    filters = crud.build_filter({
        "type": "Villa",
        "commune": "Cocody",
        "priceMin": 0,
        "priceMax": 500000,
        "reliabilityMin": 4.0,
        "hideSuspicious": True,
        "q": "Riviera",
    })
    assert filters["type"] == "Villa"
    assert filters["commune"] == "Cocody"
    assert filters["price"] == {"$gte": 0, "$lte": 500000}
    assert filters["reliabilityScore"] == {"$gte": 4.0}
    assert filters["isSuspicious"] is False
    assert "$or" in filters


@pytest.mark.unit
def test_annonce_to_dict_handles_datetime_and_string_dates():
    now = datetime.now(timezone.utc)
    doc = {
        "_id": "abc123",
        "legacyId": 42,
        "title": "Test Studio",
        "type": "Studio",
        "price": 200000,
        "commune": "Plateau",
        "publishedAt": now,
        "updatedAt": "2026-01-01T00:00:00+00:00",
    }
    result = crud.annonce_to_dict(doc)
    assert result["id"] == "42"
    assert result["publishedAt"] == now.isoformat()
    assert result["updatedAt"] == "2026-01-01T00:00:00+00:00"


@pytest.mark.unit
def test_clean_photos_filters_map_icons_and_sets_primary():
    primary, photos = crud.clean_photos(
        None,
        [
            "https://maps.gstatic.com/mapfiles/api-3/images/spotlight-poi3.png",
            "https://maps.gstatic.com/mapfiles/transparent.png",
            "https://cdn.example.com/villa-1.jpg",
            "https://cdn.example.com/villa-2.jpg",
        ],
    )
    assert primary == "https://cdn.example.com/villa-1.jpg"
    assert photos == [
        "https://cdn.example.com/villa-1.jpg",
        "https://cdn.example.com/villa-2.jpg",
    ]


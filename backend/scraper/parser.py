import hashlib
import re
from typing import Any


KNOWN_COMMUNES = [
    "Abobo", "Adjamé", "Attécoubé", "Cocody", "Koumassi", "Marcory",
    "Plateau", "Port-Bouet", "Port-Bouët", "Treichville", "Yopougon",
    "Bingerville", "Grand-Bassam", "Songon", "Anyama", "Bonoua", "Assinie",
]


def clean_text(value: str | None) -> str:
    return re.sub(r"\s+", " ", value or "").strip()


MIN_VALID_PRICE = 10_000
MAX_VALID_PRICE = 5_000_000_000

VALID_PROPERTY_TYPES = {
    "Appartement", "Villa", "Maison", "Terrain", "Studio",
    "Bureau", "Commerce", "Immeuble", "Penthouse", "Duplex", "Triplex",
}


def parse_price(value: str | int | float | None) -> int:
    if value is None:
        return 0
    if isinstance(value, (int, float)):
        amount = int(value)
    else:
        text = value.replace(".", "").replace(",", "")
        digits = re.sub(r"\D+", "", text)
        amount = int(digits) if digits else 0
    if amount < MIN_VALID_PRICE or amount > MAX_VALID_PRICE:
        return 0
    return amount


def parse_number(value: str | int | float | None) -> float | None:
    if value is None:
        return None
    if isinstance(value, (int, float)):
        return float(value)
    match = re.search(r"(\d+(?:[.,]\d+)?)", value.replace(" ", ""))
    return float(match.group(1).replace(",", ".")) if match else None


def parse_int(value: str | int | None) -> int | None:
    number = parse_number(value)
    return int(number) if number is not None else None


def parse_surface(value: str | int | float | None) -> float | None:
    """Parse une valeur de surface (m², ha, etc.) en mètres carrés."""
    if value is None:
        return None
    text = str(value).lower()
    number = parse_number(text)
    if number is None:
        return None
    if "ha" in text or "hectare" in text:
        return number * 10000
    return number


def infer_type(text: str | None) -> str:
    value = clean_text(text).lower()
    if "terrain" in value or "parcelle" in value:
        return "Terrain"
    if "studio" in value:
        return "Studio"
    if "villa" in value:
        return "Villa"
    if "bureau" in value:
        return "Bureau"
    if "commerce" in value or "magasin" in value or "boutique" in value:
        return "Commerce"
    if "immeuble" in value:
        return "Immeuble"
    if "maison" in value:
        return "Maison"
    if "penthouse" in value:
        return "Penthouse"
    return "Appartement"


def infer_transaction(text: str | None, source_url: str | None = None) -> str | None:
    value = f"{text or ''} {source_url or ''}".lower()
    if any(word in value for word in ["location", "louer", "à louer", "a louer", "/locations", "a-louer"]):
        return "Location"
    if any(word in value for word in ["vente", "vendre", "à vendre", "a vendre", "/ventes", "en-vente"]):
        return "Vente"
    return None


def infer_commune(*values: str | None) -> str:
    text = " ".join(clean_text(value) for value in values if value).lower()
    for commune in KNOWN_COMMUNES:
        if commune.lower() in text:
            return "Port-Bouet" if commune == "Port-Bouët" else commune
    return "Abidjan"


def source_id(source_url: str | None, title: str, source_name: str | None = None) -> str:
    """
    Génère un ID externe unique et stable pour une annonce.

    Utilise un hash SHA256 basé sur la combinaison source + URL + titre
    pour éviter les collisions entre différentes sources.
    """
    from hashlib import sha256

    source = source_name or "unknown"
    seed = f"{source}|{source_url or ''}|{title or ''}".strip("|")
    return sha256(seed.encode("utf-8")).hexdigest()[:24]  # 24 premiers caractères


def normalize_listing(raw: dict[str, Any]) -> dict[str, Any]:
    title = clean_text(raw.get("title")) or "Annonce sans titre"
    source_url = raw.get("sourceUrl")
    address = clean_text(raw.get("address"))
    description = clean_text(raw.get("description"))
    raw_type = clean_text(raw.get("type"))
    normalized_raw_type = raw_type.title() if raw_type else ""
    if normalized_raw_type in VALID_PROPERTY_TYPES:
        type_ = normalized_raw_type
    else:
        type_ = infer_type(f"{title} {raw_type} {description}")
    transaction = clean_text(raw.get("transactionType")) or infer_transaction(f"{title} {description}", source_url)
    rooms = raw.get("rooms") if raw.get("rooms") is not None else parse_int(title)
    surface = parse_surface(raw.get("surface"))

    photo = raw.get("photo")
    photos = raw.get("photos") or ([photo] if photo else [])

    source_name = clean_text(raw.get("source"))
    return {
        "externalId": raw.get("externalId") or source_id(source_url, title, source_name),
        "title": title,
        "type": type_,
        "price": parse_price(raw.get("price")),
        "caution": parse_price(raw.get("caution")),
        "charges": parse_price(raw.get("charges")) if raw.get("charges") else None,
        "surface": surface or 1,
        "rooms": parse_int(rooms),
        "floor": clean_text(raw.get("floor")) or None,
        "furnished": bool(raw.get("furnished") or "meubl" in title.lower()),
        "availableFrom": clean_text(raw.get("availableFrom")) or None,
        "commune": clean_text(raw.get("commune")) or infer_commune(title, address, description),
        "quartier": clean_text(raw.get("quartier")) or None,
        "address": address or None,
        "lat": raw.get("lat"),
        "lng": raw.get("lng"),
        "photo": photo,
        "photos": photos,
        "description": description,
        "reliabilityScore": float(raw.get("reliabilityScore") or 3.5),
        "source": source_name or "Scraper",
        "sourceUrl": source_url,
        "transactionType": transaction,
        "landlordName": clean_text(raw.get("landlordName")) or None,
        "landlordPhone": clean_text(raw.get("landlordPhone")) or None,
        "isSuspicious": bool(raw.get("isSuspicious", False)),
        "suspiciousReasons": raw.get("suspiciousReasons") or [],
        "rawData": raw.get("rawData") or {},
        "amenities": raw.get("amenities") or [],
    }

"""Schémas Pydantic pour validation des données."""

from datetime import datetime
from typing import Any
from urllib.parse import urlparse

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
    constr,
)
import re


def validate_url(v: str | None) -> str | None:
    """Valide qu'une chaîne est une URL bien formée."""
    if v is None:
        return v
    parsed = urlparse(v)
    if not parsed.scheme or not parsed.netloc:
        raise ValueError("URL invalide")
    return v


def validate_phone_fr(v: str | None) -> str | None:
    """Valide un numéro de téléphone français/ivoirien."""
    if v is None:
        return v
    # Nettoie le numéro
    cleaned = re.sub(r"[^\d+]", "", v)
    if not cleaned.startswith("+") and not cleaned.startswith("0"):
        cleaned = "+" + cleaned
    # Validation basique: +225 suivi de 8-10 chiffres, ou 0 suivi de 8 chiffres
    pattern = r"^(?:\+225[0-9]{8,10}|0[0-9]{8})$"
    if not re.match(pattern, cleaned):
        raise ValueError("Format de téléphone invalide")
    return v


class AnnonceBase(BaseModel):
    """Schéma de base pour une annonce immobilière."""

    model_config = ConfigDict(
        str_strip_whitespace=True,
        validate_assignment=True,
        extra="ignore"
    )

    title: str = Field(
        min_length=3,
        max_length=500,
        description="Titre de l'annonce"
    )
    type: str = Field(
        min_length=2,
        max_length=50,
        description="Type de bien (Appartement, Villa, Terrain, etc.)"
    )
    price: int = Field(
        ge=0,
        le=10_000_000_000,
        description="Prix en CFA"
    )
    caution: int = Field(
        default=0,
        ge=0,
        description="Montant de la caution en CFA"
    )
    charges: int | None = Field(
        default=None,
        ge=0,
        description="Charges mensuelles en CFA"
    )
    surface: float | None = Field(
        default=None,
        gt=0,
        le=1_000_000,
        description="Surface en m²"
    )
    rooms: int | None = Field(
        default=None,
        ge=0,
        le=50,
        description="Nombre de pièces"
    )
    floor: str | None = Field(
        default=None,
        max_length=20,
        description="Étage ou niveau"
    )
    furnished: bool = Field(
        default=False,
        description="Bien meublé"
    )
    availableFrom: str | None = Field(
        default=None,
        max_length=50,
        description="Disponible à partir de"
    )
    commune: str = Field(
        min_length=2,
        max_length=100,
        description="Commune"
    )
    quartier: str | None = Field(
        default=None,
        max_length=100,
        description="Quartier"
    )
    address: str | None = Field(
        default=None,
        max_length=500,
        description="Adresse complète"
    )
    lat: float | None = Field(
        default=None,
        ge=-90,
        le=90,
        description="Latitude"
    )
    lng: float | None = Field(
        default=None,
        ge=-180,
        le=180,
        description="Longitude"
    )
    photo: str | None = Field(
        default=None,
        description="URL photo principale"
    )
    photos: list[str] = Field(
        default_factory=list,
        description="Liste des URLs photos"
    )
    description: str | None = Field(
        default=None,
        max_length=10000,
        description="Description détaillée"
    )
    reliabilityScore: float = Field(
        default=3.5,
        ge=1,
        le=5,
        description="Score de fiabilité (1-5)"
    )
    source: str = Field(
        default="Import manuel",
        min_length=2,
        max_length=100,
        description="Source de l'annonce"
    )
    sourceUrl: str | None = Field(
        default=None,
        description="URL source de l'annonce"
    )
    transactionType: str | None = Field(
        default=None,
        pattern=r"^(Vente|Location)$",
        description="Type de transaction"
    )
    landlordName: str | None = Field(
        default=None,
        max_length=100,
        description="Nom du propriétaire/agent"
    )
    landlordPhone: str | None = Field(
        default=None,
        max_length=30,
        description="Téléphone du propriétaire/agent"
    )
    isSuspicious: bool = Field(
        default=False,
        description="Annonce suspectsignaleur"
    )
    suspiciousReasons: list[str] = Field(
        default_factory=list,
        description="Raisons de suspicion"
    )
    rawData: dict[str, Any] = Field(
        default_factory=dict,
        description="Données brutes"
    )
    amenities: list[str] = Field(
        default_factory=list,
        description="Équipements/amenités"
    )

    @field_validator("type")
    @classmethod
    def normalize_type(cls, v: str) -> str:
        """Normalise le type de bien."""
        normalized = v.strip().title()
        types = {
            "Appartement", "Villa", "Maison", "Terrain", "Studio",
            "Bureau", "Commerce", "Immeuble", "Penthouse", "Duplex", "Triplex"
        }
        if normalized not in types:
            # Tentative de correspondance approximative
            lowered = v.lower()
            if "terrain" in lowered:
                return "Terrain"
            if "studio" in lowered:
                return "Studio"
            if "villa" in lowered:
                return "Villa"
            if "bureau" in lowered:
                return "Bureau"
            if "commerce" in lowered or "magasin" in lowered:
                return "Commerce"
            if "immeuble" in lowered:
                return "Immeuble"
            if "maison" in lowered:
                return "Maison"
            return "Appartement"
        return normalized

    @field_validator("transactionType")
    @classmethod
    def normalize_transaction(cls, v: str | None) -> str | None:
        """Normalise le type de transaction."""
        if v is None:
            return v
        lowered = v.lower()
        if "vente" in lowered or "vendre" in lowered:
            return "Vente"
        if "location" in lowered or "louer" in lowered:
            return "Location"
        return v

    @field_validator("sourceUrl")
    @classmethod
    def validate_source_url(cls, v: str | None) -> str | None:
        return validate_url(v)

    @field_validator("photo")
    @classmethod
    def validate_photo_url(cls, v: str | None) -> str | None:
        return validate_url(v)

    @field_validator("photos")
    @classmethod
    def validate_photos_urls(cls, v: list[str]) -> list[str]:
        return [validate_url(url) for url in v if url]


class AnnonceCreate(AnnonceBase):
    """Schéma pour création d'une annonce."""

    externalId: str | None = Field(
        default=None,
        min_length=5,
        max_length=100,
        description="ID externe unique (généré automatiquement si non fourni)"
    )


class AnnonceUpdate(BaseModel):
    """Schéma pour mise à jour partielle d'une annonce."""

    model_config = ConfigDict(str_strip_whitespace=True, extra="ignore")

    title: str | None = None
    type: str | None = None
    price: int | None = Field(None, ge=0)
    caution: int | None = Field(None, ge=0)
    charges: int | None = Field(None, ge=0)
    surface: float | None = Field(None, gt=0)
    rooms: int | None = Field(None, ge=0)
    floor: str | None = None
    furnished: bool | None = None
    availableFrom: str | None = None
    commune: str | None = None
    quartier: str | None = None
    address: str | None = None
    lat: float | None = None
    lng: float | None = None
    photo: str | None = None
    photos: list[str] | None = None
    description: str | None = None
    reliabilityScore: float | None = Field(None, ge=1, le=5)
    source: str | None = None
    sourceUrl: str | None = None
    transactionType: str | None = None
    landlordName: str | None = None
    landlordPhone: str | None = None
    isSuspicious: bool | None = None
    suspiciousReasons: list[str] | None = None
    amenities: list[str] | None = None


class AnnonceOut(AnnonceBase):
    """Schéma de sortie pour une annonce."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    publishedAt: datetime
    updatedAt: datetime
    reportCount: int = 0


class ListingPage(BaseModel):
    """Schéma pour une page de listings."""

    data: list[AnnonceOut]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    limit: int = Field(ge=1, le=50)
    totalPages: int = Field(ge=0)
    pages: int = Field(ge=0)


class RegisterPayload(BaseModel):
    """Schéma pour inscription utilisateur."""

    firstName: str = Field(min_length=2, max_length=50)
    lastName: str = Field(min_length=2, max_length=50)
    email: str = Field(pattern=r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$")
    password: str = Field(min_length=8, max_length=100)

    @field_validator("firstName", "lastName")
    @classmethod
    def normalize_names(cls, v: str) -> str:
        return v.strip().title()


class LoginPayload(BaseModel):
    """Schéma pour connexion."""

    email: str = Field(pattern=r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$")
    password: str = Field(min_length=1)


class ComparatorPayload(BaseModel):
    """Schéma pour comparer plusieurs annonces."""

    listingIds: list[str] = Field(min_length=1, max_length=10)


class AuthResponse(BaseModel):
    """Réponse d'authentification."""

    token: str
    user: dict[str, Any]


class SearchFilters(BaseModel):
    """Filtres de recherche d'annonces."""

    q: str | None = Field(default=None, max_length=200)
    type: str | None = Field(default=None, max_length=50)
    commune: str | None = Field(default=None, max_length=100)
    priceMin: int | None = Field(default=None, ge=0)
    priceMax: int | None = Field(default=None, ge=0)
    reliabilityMin: float | None = Field(default=None, ge=1, le=5)
    hideSuspicious: bool = Field(default=False)
    sortBy: str = Field(
        default="recent",
        pattern=r"^(recent|price_asc|price_desc|reliability)$"
    )
    page: int = Field(default=1, ge=1)
    limit: int = Field(default=12, ge=1, le=50)

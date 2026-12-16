from pymongo import MongoClient
from pymongo.database import Database

from .config import get_settings

settings = get_settings()

MONGODB_URL = settings.mongodb_url
MONGODB_DB = settings.mongodb_db

client = MongoClient(
    MONGODB_URL,
    connectTimeoutMS=settings.mongodb_connect_timeout,
    serverSelectionTimeoutMS=settings.mongodb_server_selection_timeout,
)
db = client[MONGODB_DB]


def init_indexes() -> None:
    """Crée tous les indexes MongoDB nécessaires."""
    annonces = db.annonces

    # Index simples
    annonces.create_index("title")
    annonces.create_index("type")
    annonces.create_index("commune")
    annonces.create_index("quartier")
    annonces.create_index("price")
    annonces.create_index("reliabilityScore")
    annonces.create_index("publishedAt")
    annonces.create_index("source")

    # Index uniques pour éviter les doublons
    annonces.create_index("externalId", unique=True, sparse=True)
    annonces.create_index("sourceUrl", unique=True, sparse=True)

    # Index composés pour requêtes fréquentes (filtres API)
    annonces.create_index([("commune", 1), ("type", 1), ("price", 1)])
    annonces.create_index([("commune", 1), ("transactionType", 1)])
    annonces.create_index([("type", 1), ("price", 1)])
    annonces.create_index([("reliabilityScore", -1), ("publishedAt", -1)])
    annonces.create_index([("isSuspicious", 1), ("publishedAt", -1)])

    # Index pour géorecherche
    annonces.create_index([("lat", 1), ("lng", 1)])

    # Users
    db.users.create_index("email", unique=True)
    db.users.create_index("role")

    # Search history
    db.search_history.create_index([("userId", 1), ("createdAt", -1)])
    db.search_history.create_index("createdAt")

    # Favorites
    db.favorites.create_index([("userId", 1), ("annonceId", 1)], unique=True)
    db.favorites.create_index("userId")

    print("[database] Index MongoDB créés avec succès")


def get_db() -> Database:
    return db

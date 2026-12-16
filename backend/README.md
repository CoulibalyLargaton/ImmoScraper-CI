# ImmoScraper CI — Backend & Scraper

API REST FastAPI connectée à MongoDB (Atlas ou local) + scraper immobilier Playwright / BeautifulSoup.

## Prérequis

- Python 3.11+
- MongoDB Atlas (recommandé) ou MongoDB local

## Installation & configuration locale

```bash
# Depuis la racine du dépôt
python -m venv backend/.venv
backend/.venv/Scripts/python -m pip install -r backend/requirements.txt
backend/.venv/Scripts/python -m playwright install chromium
copy backend\.env.example backend\.env
```

Renseignez ensuite `backend/.env` (voir [.env.example](.env.example)) :
- `MONGODB_URL` : URI MongoDB Atlas (`mongodb+srv://...`) ou local
- `MONGODB_DB` : nom de la base (`immoscraper_ci`)
- `CORS_ORIGINS` : origines autorisées séparées par des virgules
- `SCRAPER_ENABLED` : `true` en local, `false` sur Render Free (le scraping tourne via GitHub Actions)
- `SCRAPER_RENDER_JS` : `true` pour Playwright, `false` pour requêtes HTTP statiques uniquement
- `SEED_DEMO_DATA` : `false` par défaut

## Commandes

```bash
# Lancer l'API FastAPI (depuis la racine)
backend/.venv/Scripts/python -m uvicorn app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000

# Lancer un scraping ponctuel (depuis backend/)
cd backend
.venv/Scripts/python -m scraper.scraper

# Lancer les tests unitaires (depuis backend/)
cd backend
.venv/Scripts/python -m pytest tests/ -v
```

## Endpoints principaux

- `GET /api/healthz` — État de l'API et de MongoDB
- `GET /api/listings` — Recherche paginée avec filtres (`type`, `commune`, `priceMin`, `priceMax`, `sortBy`, etc.)
- `GET /api/listings/{id}` — Détail d'une annonce
- `GET /api/filtres` — Valeurs distinctes disponibles (`types`, `communes`, `sources`)
- `GET /api/analytics/*` — KPIs marché, tendances des prix, prix par quartier, répartition par type
- `POST /api/comparator` — Comparaison multi-annonces
- `GET /docs` — Documentation interactive Swagger

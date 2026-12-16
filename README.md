# ImmoScraper CI

Plateforme d'agrégation et d'analyse d'annonces immobilières en Côte d'Ivoire : frontend React/Vite, backend FastAPI, base MongoDB Atlas et scraper Playwright/BeautifulSoup.

## URLs de production (Render Free + MongoDB Atlas M0)

- **Site web (Frontend)** : https://immoscraper-web.onrender.com
- **API Backend (FastAPI)** : https://immoscraper-api.onrender.com
- **Documentation API (Swagger)** : https://immoscraper-api.onrender.com/docs
- **Health check** : https://immoscraper-api.onrender.com/api/healthz

> Note : sur le plan gratuit Render, le backend s'endort après 15 minutes d'inactivité (le premier appel met ~30–50 s à le réveiller).

## Structure du projet

```text
ImmoScraper-CI/
├── frontend/                   # Application React + Vite + Tailwind CSS (voir frontend/README.md)
├── backend/                    # API FastAPI + scraper immobilier + tests (voir backend/README.md)
├── .github/workflows/
│   └── scraper.yml             # Scraping planifié gratuit toutes les 6h (Playwright -> MongoDB Atlas)
├── render.yaml                 # Blueprint de déploiement Render (Static Site + Web Service)
├── AGENTS.md
└── README.md
```

## Démarrage rapide en local

Consultez les guides détaillés :
- **[frontend/README.md](frontend/README.md)** — Installation, variables `.env`, `npm run dev`, `typecheck`, `build`.
- **[backend/README.md](backend/README.md)** — Environnement virtuel Python, variables `backend/.env`, lancement FastAPI, scraper, tests `pytest`.

## Déploiement & Automatisation (100 % gratuit)

1. **Base de données** : MongoDB Atlas (cluster gratuit M0 `immoscraper-cluster`, accès réseau `0.0.0.0/0`).
2. **Hébergement Render** : déployé via [render.yaml](render.yaml) (`immoscraper-api` + `immoscraper-web`).
   - `immoscraper-api` : `MONGODB_URL`, `CORS_ORIGINS=https://immoscraper-web.onrender.com`, `SCRAPER_ENABLED=false`.
   - `immoscraper-web` : `VITE_API_URL=https://immoscraper-api.onrender.com`.
3. **Scraping automatique (GitHub Actions)** : ajoutez le secret `MONGODB_URL` dans *Settings → Secrets and variables → Actions* du dépôt GitHub pour que [.github/workflows/scraper.yml](.github/workflows/scraper.yml) mette à jour MongoDB Atlas toutes les 6 heures.

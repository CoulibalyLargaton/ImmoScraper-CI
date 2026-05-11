# ImmoScraper CI

Application React/Vite avec backend FastAPI, base MongoDB et structure de scraping.

## Prerequis

- Node.js 20 ou plus recent
- npm
- Python 3.11 ou plus recent
- MongoDB local ou distant

## Installation

```bash
npm install
python -m venv backend/.venv
backend/.venv/Scripts/python -m pip install -r backend/requirements.txt
backend/.venv/Scripts/python -m playwright install chromium
```

## Lancement

Terminal 1, backend :

```bash
set MONGODB_URL=mongodb://localhost:27017
set MONGODB_DB=immoscraper_ci
backend/.venv/Scripts/python -m uvicorn app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```

Terminal optionnel, scraping automatique toutes les 4 heures :

```bash
cd backend
.venv/Scripts/python -m scraper.scheduler
```

Pour lancer un scraping ponctuel :

```bash
cd backend
.venv/Scripts/python -m scraper.scraper
```

Variables utiles pour le scraper :

```bash
set SCRAPER_RENDER_JS=true
set SCRAPER_MAX_PAGES_PER_SOURCE=80
set SCRAPER_MAX_DETAILS_PER_SOURCE=2000
set SCRAPER_INTERVAL_HOURS=4
```

Terminal 2, frontend :

```bash
npm run dev
```

Ouvrir ensuite le frontend :

```text
http://localhost:5173/
```

Documentation API :

```text
http://127.0.0.1:8000/docs
```

## Remarques

- Par defaut, Vite redirige `/api` vers FastAPI sur `http://127.0.0.1:8000`.
- Le backend utilise MongoDB via `MONGODB_URL` et `MONGODB_DB`.
- Les collections `annonces`, `users`, `favorites` et `search_history` sont creees automatiquement avec quelques annonces de demonstration.
- Pour reutiliser l'ancien mock integre a Vite sans lancer FastAPI : `VITE_USE_MOCK_API=true npm run dev`.
- Le dossier `node_modules` n'est pas inclus. Il sera cree automatiquement par `npm install`.

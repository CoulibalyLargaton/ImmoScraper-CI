# Commandes utiles pour le projet ImmoScraper CI

## Backend (`backend/`)

### Lancement du serveur FastAPI
```bash
backend/.venv/Scripts/python -m uvicorn app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```

### Lancement du scraping manuel
```bash
cd backend
.venv/Scripts/python -m scraper.scraper
```

### Lancement du scheduler (scraping automatique local)
```bash
cd backend
.venv/Scripts/python -m scraper.scheduler
```

### Tests unitaires
```bash
cd backend
.venv/Scripts/python -m pytest tests/ -v
```

### Installation des dépendances & Playwright
```bash
backend/.venv/Scripts/python -m pip install -r backend/requirements.txt
backend/.venv/Scripts/python -m playwright install chromium
```

## Frontend (`frontend/`)

### Lancement du serveur de développement Vite
```bash
cd frontend
npm run dev
```

### Vérification TypeScript & Build de production
```bash
cd frontend
npm run typecheck
npm run build
```

## Variables d'environnement principales

### Backend (`backend/.env`, voir `backend/.env.example`)
- `MONGODB_URL` - URL de connexion MongoDB (Atlas ou local)
- `MONGODB_DB` - Nom de la base (`immoscraper_ci`)
- `CORS_ORIGINS` - Origines CORS autorisées (séparées par des virgules)
- `SCRAPER_ENABLED` - `true`/`false` (mettre `false` sur Render Free)
- `SCRAPER_RENDER_JS` - `true`/`false` (utiliser Playwright)
- `SEED_DEMO_DATA` - `true`/`false` (défaut `false`)
- `LOG_LEVEL` - `DEBUG`, `INFO`, `WARNING`, `ERROR`

### Frontend (`frontend/.env`, voir `frontend/.env.example`)
- `VITE_API_PROXY_TARGET` - Cible du proxy Vite en développement local
- `VITE_API_URL` - URL publique du backend FastAPI en production
- `VITE_USE_MOCK_API` - `true`/`false` (défaut `false`)
- `PORT` - Port du serveur Vite (défaut `5173`)

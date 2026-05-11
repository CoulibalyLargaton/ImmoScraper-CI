# Commandes utiles pour le projet ImmoScraper CI

## Backend

### Lancement du serveur FastAPI
```bash
cd backend
.venv/Scripts/python -m uvicorn app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```

### Lancement du scraping manuel
```bash
cd backend
.venv/Scripts/python -m scraper.scraper
```

### Scraping d'une URL spécifique
```bash
cd backend
.venv/Scripts/python -m scraper.scraper --url https://example.com/bien/123
```

### Lancement du scheduler (scraping automatique)
```bash
cd backend
.venv/Scripts/python -m scraper.scheduler
```

### Tests unitaires
```bash
cd backend
.venv/Scripts/python -m pytest tests/ -v
```

### Tests avec couverture
```bash
cd backend
.venv/Scripts/python -m pytest tests/ --cov=scraper --cov=app --cov-report=html
```

### Vérification de syntaxe (lint)
```bash
cd backend
.venv/Scripts/python -m py_compile app/*.py scraper/*.py
```

### Installation des dépendances
```bash
cd backend
.venv/Scripts/python -m pip install -r requirements.txt
```

### Installation Playwright ( navigateurs )
```bash
cd backend
.venv/Scripts/python -m playwright install chromium
```

## Frontend

### Lancement du serveur de développement Vite
```bash
npm run dev
```

### Build de production
```bash
npm run build
```

### Lint (si ESLint configuré)
```bash
npm run lint
```

## Base de données

### Connexion à MongoDB (shell)
```bash
mongosh mongodb://localhost:27017/immoscraper_ci
```

### Vider la collection annonces (ATTENTION!)
```bash
mongosh --eval 'db.annonces.deleteMany({})' immoscraper_ci
```

## Variables d'environnement principales

- `MONGODB_URL` - URL de connexion MongoDB
- `MONGODB_DB` - Nom de la base
- `SCRAPER_RENDER_JS` - true/false (utiliser Playwright)
- `SCRAPER_TIMEOUT` - timeout requêtes (secondes)
- `SCRAPER_DELAY_SECONDS` - délai entre requêtes
- `SCRAPER_MAX_PAGES_PER_SOURCE` - limite pages par source
- `SCRAPER_MAX_DETAILS_PER_SOURCE` - limite annonces par source
- `LOG_LEVEL` - DEBUG, INFO, WARNING, ERROR

## Documentation API

- Swagger UI: http://127.0.0.1:8000/docs
- ReDoc: http://127.0.0.1:8000/redoc
- Health check: http://127.0.0.1:8000/api/healthz

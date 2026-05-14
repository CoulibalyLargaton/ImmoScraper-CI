# ImmoScraper CI

Application React/Vite avec backend FastAPI, base MongoDB et structure de scraping.

## Prérequis

- Node.js 20 ou plus récent
- npm
- Python 3.11 ou plus récent (compatible avec Python 3.14)
- MongoDB local ou distant

## Installation

### 1. Installer les dépendances du frontend

```bash
npm install
```

### 2. Créer l'environnement virtuel Python et installer les dépendances du backend

**Sur Windows :**
```bash
python -m venv backend/.venv
backend/.venv/Scripts/python -m pip install -r backend/requirements.txt
backend/.venv/Scripts/python -m playwright install chromium
```

**Sur Linux/Mac :**
```bash
python3 -m venv backend/.venv
backend/.venv/bin/python -m pip install -r backend/requirements.txt
backend/.venv/bin/python -m playwright install chromium
```

### 3. Configuration de l'environnement

Copiez le fichier d'exemple et adaptez-le selon vos besoins :

```bash
copy backend\.env.example backend\.env
```

Éditez `backend/.env` pour configurer :
- `MONGODB_URL` : URL de connexion MongoDB (par défaut: `mongodb://localhost:27017`)
- `MONGODB_DB` : Nom de la base de données (par défaut: `immoscraper_ci`)

## Lancement

### Backend (Terminal 1)

**Sur Windows :**
```bash
set MONGODB_URL=mongodb://localhost:27017
set MONGODB_DB=immoscraper_ci
backend/.venv/Scripts/python -m uvicorn app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```

**Sur Linux/Mac :**
```bash
export MONGODB_URL=mongodb://localhost:27017
export MONGODB_DB=immoscraper_ci
backend/.venv/bin/python -m uvicorn app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```

Le backend sera accessible sur : http://127.0.0.1:8000
Documentation API (Swagger) : http://127.0.0.1:8000/docs

### Frontend (Terminal 2)

```bash
npm run dev
```

Le frontend sera accessible sur : http://localhost:5173/

## Scraping

### Scraping manuel (ponctuel)

**Sur Windows :**
```bash
cd backend
.venv/Scripts/python -m scraper.scraper
```

**Sur Linux/Mac :**
```bash
cd backend
.venv/bin/python -m scraper.scraper
```

### Scraping d'une URL spécifique

**Sur Windows :**
```bash
cd backend
.venv/Scripts/python -m scraper.scraper --url https://example.com/bien/123
```

**Sur Linux/Mac :**
```bash
cd backend
.venv/bin/python -m scraper.scraper --url https://example.com/bien/123
```

### Scraping automatique (scheduler)

Lance le scraping automatiquement toutes les 4 heures :

**Sur Windows :**
```bash
cd backend
.venv/Scripts/python -m scraper.scheduler
```

**Sur Linux/Mac :**
```bash
cd backend
.venv/bin/python -m scraper.scheduler
```

## Variables d'environnement utiles pour le scraper

Vous pouvez configurer ces variables dans `backend/.env` ou les définir avant le lancement :

- `SCRAPER_RENDER_JS` : true/false (utiliser Playwright pour le rendu JS)
- `SCRAPER_TIMEOUT` : timeout des requêtes en secondes
- `SCRAPER_DELAY_SECONDS` : délai entre les requêtes
- `SCRAPER_MAX_PAGES_PER_SOURCE` : limite de pages par source
- `SCRAPER_MAX_DETAILS_PER_SOURCE` : limite d'annonces par source
- `SCRAPER_INTERVAL_HOURS` : intervalle entre les scrapings automatiques
- `LOG_LEVEL` : DEBUG, INFO, WARNING, ERROR

## Tests

### Tests unitaires backend

**Sur Windows :**
```bash
cd backend
.venv/Scripts/python -m pytest tests/ -v
```

**Sur Linux/Mac :**
```bash
cd backend
.venv/bin/python -m pytest tests/ -v
```

### Tests avec couverture

**Sur Windows :**
```bash
cd backend
.venv/Scripts/python -m pytest tests/ --cov=scraper --cov=app --cov-report=html
```

**Sur Linux/Mac :**
```bash
cd backend
.venv/bin/python -m pytest tests/ --cov=scraper --cov=app --cov-report=html
```

## Remarques importantes

- Par défaut, Vite redirige `/api` vers FastAPI sur `http://127.0.0.1:8000`.
- Le backend utilise MongoDB via `MONGODB_URL` et `MONGODB_DB`.
- Les collections `annonces`, `users`, `favorites` et `search_history` sont créées automatiquement.
- Pour réutiliser l'ancien mock intégré à Vite sans lancer FastAPI : `VITE_USE_MOCK_API=true npm run dev`.
- Les dossiers `node_modules`, `.venv`, `__pycache__`, et `.dist` ne sont pas inclus dans ce zip. Ils seront créés automatiquement lors de l'installation.
- Ce projet est compatible avec Python 3.11 à 3.14.

## Structure du projet

```
ImmoScraper-CI-simple/
├── backend/              # API FastAPI + scraper
│   ├── app/             # Application FastAPI
│   ├── scraper/         # Logique de scraping
│   ├── tests/           # Tests unitaires
│   ├── .env.example     # Exemple de configuration
│   └── requirements.txt # Dépendances Python
├── src/                 # Application React
├── public/              # Assets statiques
├── package.json         # Dépendances Node.js
└── README.md            # Ce fichier
```

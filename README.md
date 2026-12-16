# ImmoScraper CI

Plateforme d'agrégation et d'analyse d'annonces immobilières en Côte d'Ivoire : frontend React/Vite, backend FastAPI, base MongoDB Atlas et scraper Playwright/BeautifulSoup.

## Structure du projet

```text
ImmoScraper-CI/
├── frontend/                   # Application React + Vite + Tailwind CSS
│   ├── src/
│   ├── public/
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
├── backend/                    # API FastAPI + scraper immobilier
│   ├── app/
│   ├── scraper/
│   ├── tests/
│   ├── .env.example
│   ├── pytest.ini
│   └── requirements.txt
├── .github/workflows/
│   └── scraper.yml             # Scraping planifié gratuit (Playwright -> MongoDB Atlas)
├── render.yaml                 # Blueprint de déploiement Render (Static Site + Web Service)
├── AGENTS.md
└── README.md
```

## Prérequis

- Node.js 20+ et npm
- Python 3.11+
- Base MongoDB (MongoDB Atlas M0 gratuit recommandé, ou MongoDB local)

## Installation locale

### 1. Frontend

```bash
cd frontend
npm install
copy .env.example .env
```

### 2. Backend

**Sur Windows :**
```bash
python -m venv backend/.venv
backend/.venv/Scripts/python -m pip install -r backend/requirements.txt
backend/.venv/Scripts/python -m playwright install chromium
copy backend\.env.example backend\.env
```

**Sur Linux/Mac :**
```bash
python3 -m venv backend/.venv
backend/.venv/bin/python -m pip install -r backend/requirements.txt
backend/.venv/bin/python -m playwright install chromium
cp backend/.env.example backend/.env
```

Renseignez ensuite `MONGODB_URL` et `CORS_ORIGINS` dans `backend/.env` et `VITE_API_PROXY_TARGET` dans `frontend/.env`.

## Lancement local

### Backend (Terminal 1)
```bash
backend/.venv/Scripts/python -m uvicorn app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```

### Frontend (Terminal 2)
```bash
cd frontend
npm run dev
```

## Tests & vérifications

### Backend (`pytest`)
```bash
cd backend
.venv/Scripts/python -m pytest tests/ -v
```

### Frontend (`typecheck` & `build`)
```bash
cd frontend
npm run typecheck
npm run build
```

## Déploiement gratuit (Render + MongoDB Atlas + GitHub Actions)

1. **MongoDB Atlas (M0 Free)** : créez un cluster gratuit, ajoutez un utilisateur DB et autorisez `0.0.0.0/0` dans *Network Access*.
2. **Render (Blueprint)** : importez ce dépôt sur Render en utilisant [render.yaml](render.yaml). Renseignez les variables d'environnement demandées :
   - `immoscraper-api` : `MONGODB_URL` (URI Atlas) et `CORS_ORIGINS` (URL publique du frontend Render)
   - `immoscraper-web` : `VITE_API_URL` (URL publique du backend Render)
3. **GitHub Actions (Scraper Playwright)** : dans *Settings → Secrets and variables → Actions*, ajoutez le secret `MONGODB_URL`. Le workflow `.github/workflows/scraper.yml` s'exécute automatiquement toutes les 6 heures (et peut être lancé manuellement).

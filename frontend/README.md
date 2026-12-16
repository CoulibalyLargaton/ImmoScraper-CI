# ImmoScraper CI — Frontend

Application web React 19 + TypeScript + Vite + Tailwind CSS v4.

## Prérequis

- Node.js 20+
- npm

## Installation & configuration locale

```bash
cd frontend
npm install
copy .env.example .env   # Linux/Mac: cp .env.example .env
```

Variables disponibles dans `frontend/.env` (voir [.env.example](.env.example)) :
- `VITE_API_PROXY_TARGET` : cible du proxy Vite en développement local (ex. `http://127.0.0.1:8000`).
- `VITE_API_URL` : URL publique du backend FastAPI en production (ex. `https://immoscraper-api.onrender.com`). Laisser vide en local pour utiliser le proxy Vite.
- `VITE_USE_MOCK_API` : `true` pour utiliser l'API de démo intégrée à Vite sans backend (`false` par défaut).
- `PORT` : port du serveur de développement (défaut `5173`).

## Commandes

```bash
npm run dev        # Serveur de développement Vite
npm run typecheck  # Vérification TypeScript stricte
npm run build      # Build de production dans dist/public/
npm run preview    # Prévisualisation du build de production
```

## Déploiement Render (Static Site)

- **Root Directory** : `frontend`
- **Build Command** : `npm ci && npm run build`
- **Publish Directory** : `dist/public`
- **Rewrite SPA** : `/*` → `/index.html`
- **Variable d'environnement** : `VITE_API_URL=https://immoscraper-api.onrender.com`

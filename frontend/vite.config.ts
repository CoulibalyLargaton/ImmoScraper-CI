import { defineConfig, loadEnv } from "vite";
import type { Plugin } from "vite";
import type { ServerResponse } from "node:http";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

type Listing = {
  id: string;
  title: string;
  type: string;
  price: number;
  caution: number;
  charges?: number;
  surface: number;
  rooms?: number;
  floor?: string;
  furnished?: boolean;
  availableFrom?: string;
  commune: string;
  quartier: string;
  address: string;
  lat: number;
  lng: number;
  photos: string[];
  photo: string;
  reliabilityScore: number;
  reliabilityBreakdown: {
    cleanliness: number;
    neighborhood: number;
    landlord: number;
    accuracy: number;
  };
  source: string;
  sourceUrl: string;
  landlordName: string;
  landlordPhone: string;
  publishedAt: string;
  updatedAt: string;
  isSuspicious: boolean;
  suspiciousReasons: string[];
  reportCount: number;
};

const mockListings: Listing[] = [
  {
    id: "1",
    title: "Appartement moderne 3 pieces a Cocody Riviera",
    type: "Appartement",
    price: 450000,
    caution: 900000,
    charges: 35000,
    surface: 82,
    rooms: 3,
    floor: "2e etage",
    furnished: false,
    availableFrom: "Immediatement",
    commune: "Cocody",
    quartier: "Riviera 3",
    address: "Riviera 3, proche rond-point Ado",
    lat: 5.3652,
    lng: -3.9561,
    photos: ["https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?q=80&w=1200&auto=format&fit=crop"],
    photo: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?q=80&w=1200&auto=format&fit=crop",
    reliabilityScore: 4.6,
    reliabilityBreakdown: { cleanliness: 4.5, neighborhood: 4.8, landlord: 4.4, accuracy: 4.7 },
    source: "Immo CI",
    sourceUrl: "https://example.com/annonce/1",
    landlordName: "Agence Riviera Home",
    landlordPhone: "+225 07 00 00 00 01",
    publishedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isSuspicious: false,
    suspiciousReasons: [],
    reportCount: 0,
  },
  {
    id: "2",
    title: "Studio meuble au Plateau avec vue degagee",
    type: "Studio",
    price: 280000,
    caution: 560000,
    charges: 25000,
    surface: 38,
    rooms: 1,
    floor: "7e etage",
    furnished: true,
    availableFrom: "Cette semaine",
    commune: "Plateau",
    quartier: "Centre",
    address: "Avenue Houdaille, Plateau",
    lat: 5.3221,
    lng: -4.0207,
    photos: ["https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?q=80&w=1200&auto=format&fit=crop"],
    photo: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?q=80&w=1200&auto=format&fit=crop",
    reliabilityScore: 4.2,
    reliabilityBreakdown: { cleanliness: 4.1, neighborhood: 4.5, landlord: 3.9, accuracy: 4.3 },
    source: "CoinAfrique",
    sourceUrl: "https://example.com/annonce/2",
    landlordName: "Koffi Immobilier",
    landlordPhone: "+225 07 00 00 00 02",
    publishedAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date().toISOString(),
    isSuspicious: false,
    suspiciousReasons: [],
    reportCount: 0,
  },
  {
    id: "3",
    title: "Villa familiale avec jardin a Marcory",
    type: "Villa",
    price: 1200000,
    caution: 2400000,
    charges: 80000,
    surface: 210,
    rooms: 5,
    floor: "RDC",
    furnished: false,
    availableFrom: "15 jours",
    commune: "Marcory",
    quartier: "Zone 4",
    address: "Zone 4, rue du Canal",
    lat: 5.2893,
    lng: -3.9822,
    photos: ["https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1200&auto=format&fit=crop"],
    photo: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1200&auto=format&fit=crop",
    reliabilityScore: 4.8,
    reliabilityBreakdown: { cleanliness: 4.8, neighborhood: 4.7, landlord: 4.9, accuracy: 4.8 },
    source: "Agence Directe",
    sourceUrl: "https://example.com/annonce/3",
    landlordName: "Marcory Prestige",
    landlordPhone: "+225 07 00 00 00 03",
    publishedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    updatedAt: new Date().toISOString(),
    isSuspicious: false,
    suspiciousReasons: [],
    reportCount: 0,
  },
  {
    id: "4",
    title: "Appartement abordable a Yopougon Niangon",
    type: "Appartement",
    price: 180000,
    caution: 360000,
    charges: 10000,
    surface: 64,
    rooms: 3,
    floor: "1er etage",
    furnished: false,
    availableFrom: "Immediatement",
    commune: "Yopougon",
    quartier: "Niangon",
    address: "Niangon Sud, Yopougon",
    lat: 5.3367,
    lng: -4.0894,
    photos: ["https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?q=80&w=1200&auto=format&fit=crop"],
    photo: "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?q=80&w=1200&auto=format&fit=crop",
    reliabilityScore: 3.7,
    reliabilityBreakdown: { cleanliness: 3.8, neighborhood: 3.6, landlord: 3.7, accuracy: 3.8 },
    source: "Facebook Marketplace",
    sourceUrl: "https://example.com/annonce/4",
    landlordName: "Particulier",
    landlordPhone: "+225 07 00 00 00 04",
    publishedAt: new Date(Date.now() - 3 * 86400000).toISOString(),
    updatedAt: new Date().toISOString(),
    isSuspicious: false,
    suspiciousReasons: [],
    reportCount: 1,
  },
  {
    id: "5",
    title: "Bureau lumineux proche gare lagunaire",
    type: "Bureau",
    price: 650000,
    caution: 1300000,
    charges: 50000,
    surface: 95,
    rooms: 4,
    floor: "3e etage",
    furnished: false,
    availableFrom: "Immediatement",
    commune: "Treichville",
    quartier: "Arras",
    address: "Avenue 8, Treichville",
    lat: 5.2989,
    lng: -4.0055,
    photos: ["https://images.unsplash.com/photo-1497366754035-f200968a6e72?q=80&w=1200&auto=format&fit=crop"],
    photo: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?q=80&w=1200&auto=format&fit=crop",
    reliabilityScore: 4.0,
    reliabilityBreakdown: { cleanliness: 4.2, neighborhood: 3.9, landlord: 4.1, accuracy: 3.8 },
    source: "ImmoPro",
    sourceUrl: "https://example.com/annonce/5",
    landlordName: "Business Immo CI",
    landlordPhone: "+225 07 00 00 00 05",
    publishedAt: new Date(Date.now() - 4 * 86400000).toISOString(),
    updatedAt: new Date().toISOString(),
    isSuspicious: false,
    suspiciousReasons: [],
    reportCount: 0,
  },
  {
    id: "6",
    title: "Terrain residentiel a Bingerville",
    type: "Terrain",
    price: 8500000,
    caution: 0,
    surface: 500,
    commune: "Bingerville",
    quartier: "Akandje",
    address: "Akandje, Bingerville",
    lat: 5.3578,
    lng: -3.8871,
    photos: ["https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=1200&auto=format&fit=crop"],
    photo: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=1200&auto=format&fit=crop",
    reliabilityScore: 2.6,
    reliabilityBreakdown: { cleanliness: 3.0, neighborhood: 3.2, landlord: 2.0, accuracy: 2.1 },
    source: "Annonce Directe",
    sourceUrl: "https://example.com/annonce/6",
    landlordName: "Particulier",
    landlordPhone: "+225 07 00 00 00 06",
    publishedAt: new Date(Date.now() - 5 * 86400000).toISOString(),
    updatedAt: new Date().toISOString(),
    isSuspicious: true,
    suspiciousReasons: ["Prix inhabituellement bas", "Contact non verifie"],
    reportCount: 4,
  },
];

function listingSummary(listing: Listing) {
  return {
    id: listing.id,
    title: listing.title,
    type: listing.type,
    price: listing.price,
    caution: listing.caution,
    surface: listing.surface,
    rooms: listing.rooms,
    commune: listing.commune,
    quartier: listing.quartier,
    photo: listing.photo,
    reliabilityScore: listing.reliabilityScore,
    source: listing.source,
    publishedAt: listing.publishedAt,
    isSuspicious: listing.isSuspicious,
    lat: listing.lat,
    lng: listing.lng,
  };
}

function sendJson(res: ServerResponse, body: unknown, status = 200) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

function mockApiPlugin(): Plugin {
  return {
    name: "immoscraper-dev-api",
    configureServer(server) {
      server.middlewares.use("/api", (req, res, next) => {
        const requestUrl = new URL(req.url ?? "/", `http://${req.headers.host || "vite.local"}`);
        const pathname = requestUrl.pathname;

        let listings = mockListings.slice();
        const type = requestUrl.searchParams.get("type");
        const commune = requestUrl.searchParams.get("commune");
        const priceMin = Number(requestUrl.searchParams.get("priceMin") || 0);
        const priceMax = Number(requestUrl.searchParams.get("priceMax") || 0);
        const reliabilityMin = Number(requestUrl.searchParams.get("reliabilityMin") || 0);
        const hideSuspicious = requestUrl.searchParams.get("hideSuspicious") === "true";
        const q = requestUrl.searchParams.get("q")?.toLowerCase();

        if (type && type !== "all") listings = listings.filter((l) => l.type === type);
        if (commune && commune !== "all") listings = listings.filter((l) => l.commune === commune);
        if (priceMin) listings = listings.filter((l) => l.price >= priceMin);
        if (priceMax) listings = listings.filter((l) => l.price <= priceMax);
        if (reliabilityMin) listings = listings.filter((l) => l.reliabilityScore >= reliabilityMin);
        if (hideSuspicious) listings = listings.filter((l) => !l.isSuspicious);
        if (q) listings = listings.filter((l) => l.title.toLowerCase().includes(q));

        if (pathname === "/healthz") return sendJson(res, { status: "ok" });
        if (pathname === "/listings/stats") {
          return sendJson(res, {
            totalListings: mockListings.length,
            activeSources: new Set(mockListings.map((l) => l.source)).size,
            lastUpdate: new Date().toISOString(),
            newToday: 1,
          });
        }
        if (pathname === "/listings/recent") {
          return sendJson(res, mockListings.slice(0, Number(requestUrl.searchParams.get("limit") || 8)).map(listingSummary));
        }
        if (pathname === "/listings") {
          return sendJson(res, {
            data: listings.map(listingSummary),
            total: listings.length,
            page: 1,
            limit: listings.length,
            totalPages: 1,
            pages: 1,
          });
        }
        if (pathname === "/listings/map") {
          return sendJson(res, listings.map((l) => ({
            id: l.id,
            lat: l.lat,
            lng: l.lng,
            price: l.price,
            title: l.title,
            type: l.type,
            reliabilityScore: l.reliabilityScore,
            photo: l.photo,
            caution: l.caution,
            surface: l.surface,
          })));
        }

        const listingMatch = pathname.match(/^\/listings\/([^/]+)$/);
        if (listingMatch) {
          const listing = mockListings.find((l) => l.id === listingMatch[1]);
          if (!listing) return sendJson(res, { error: "Not found" }, 404);
          return sendJson(res, {
            ...listing,
            reviews: [
              { id: "1", score: 4.5, text: "Annonce conforme et contact reactif.", date: "2026-05-01", category: "accuracy" },
              { id: "2", score: 4.0, text: "Quartier calme, acces facile.", date: "2026-04-28", category: "neighborhood" },
            ],
            quartierGuide: {
              transport: ["Woro-woro", "Gbaka", "Taxi compteur"],
              markets: ["Marche local", "Supermarche proche"],
              schools: ["Ecole primaire", "College moderne"],
              health: ["Pharmacie", "Clinique de quartier"],
              securityLevel: listing.reliabilityScore >= 4 ? "high" : listing.reliabilityScore >= 3 ? "medium" : "low",
            },
          });
        }

        const similarMatch = pathname.match(/^\/listings\/([^/]+)\/similar$/);
        if (similarMatch) {
          const current = mockListings.find((l) => l.id === similarMatch[1]);
          return sendJson(res, mockListings.filter((l) => l.id !== current?.id && l.commune === current?.commune).map(listingSummary));
        }

        if (pathname === "/analytics/market") {
          const avgPrice = listings.reduce((sum, l) => sum + l.price, 0) / Math.max(1, listings.length);
          return sendJson(res, {
            avgPrice: Math.round(avgPrice),
            medianPrice: listings[Math.floor(listings.length / 2)]?.price ?? 0,
            activeListings: listings.length,
            priceVariation: 6.4,
            cautionRatio: 2,
          });
        }
        if (pathname === "/analytics/type-distribution") {
          return sendJson(res, ["Appartement", "Studio", "Villa", "Bureau", "Terrain"].map((item) => {
            const count = mockListings.filter((l) => l.type === item).length;
            return { type: item, count, percentage: Math.round((count / mockListings.length) * 1000) / 10 };
          }));
        }
        if (pathname === "/analytics/price-trends") {
          return sendJson(res, [
            { month: "2026-01", type: "Appartement", avgPrice: 320000 },
            { month: "2026-02", type: "Appartement", avgPrice: 350000 },
            { month: "2026-03", type: "Appartement", avgPrice: 390000 },
            { month: "2026-04", type: "Appartement", avgPrice: 420000 },
          ]);
        }
        if (pathname === "/analytics/price-by-quarter") {
          return sendJson(res, mockListings.map((l) => ({
            quartier: l.quartier,
            avgPrice: l.price,
            medianPrice: l.price,
            count: 1,
          })));
        }
        if (pathname === "/analytics/top-quartiers") {
          return sendJson(res, mockListings.slice(0, 5).map((l) => ({
            quartier: l.quartier,
            commune: l.commune,
            count: 1,
            minPrice: l.price,
            maxPrice: l.price,
            avgPrice: l.price,
            variation: 4.2,
          })));
        }

        if (pathname.startsWith("/admin/")) {
          return sendJson(res, {
            totalListings: mockListings.length,
            activeListings: mockListings.filter((l) => !l.isSuspicious).length,
            pendingModeration: mockListings.filter((l) => l.isSuspicious || l.reportCount > 0).length,
            totalUsers: 2,
            activeAlerts: 3,
            scrapingStatus: [],
          });
        }

        if (req.method === "POST" || req.method === "PUT" || req.method === "DELETE") {
          return sendJson(res, { success: true });
        }

        next();
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const rawPort = env.PORT || process.env.PORT || "5173";
  const port = Number(rawPort);
  if (Number.isNaN(port) || port <= 0) {
    throw new Error(`Invalid PORT value: "${rawPort}"`);
  }

  const basePath = env.BASE_PATH || process.env.BASE_PATH || "/";
  const backendUrl = env.VITE_API_PROXY_TARGET || env.VITE_API_URL || process.env.VITE_API_PROXY_TARGET || process.env.VITE_API_URL || "";
  const useMockApi = (env.VITE_USE_MOCK_API || process.env.VITE_USE_MOCK_API) === "true";

  return {
    base: basePath,
    plugins: [
      ...(useMockApi ? [mockApiPlugin()] : []),
      react(),
      tailwindcss(),
    ],
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "src"),
      },
      dedupe: ["react", "react-dom"],
    },
    root: path.resolve(import.meta.dirname),
    build: {
      outDir: path.resolve(import.meta.dirname, "dist/public"),
      emptyOutDir: true,
    },
    server: {
      port,
      strictPort: false,
      host: "0.0.0.0",
      allowedHosts: true,
      proxy: !useMockApi && backendUrl ? {
        "/api": {
          target: backendUrl,
          changeOrigin: true,
        },
      } : undefined,
      fs: {
        strict: true,
      },
    },
    preview: {
      port,
      host: "0.0.0.0",
      allowedHosts: true,
    },
  };
});

export const API_BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export function apiUrl(path: string): string {
  if (!API_BASE_URL || path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalized}`;
}

/**
 * Redirige automatiquement tous les appels relatifs `/api/...` vers `VITE_API_URL`
 * lorsqu'un backend distant est configuré (ex: Render Static Site -> Render Web Service).
 * Si `VITE_API_URL` est vide, les appels restent relatifs (proxy Vite en dev ou Rewrite Render).
 */
export function configureApiBaseUrl(): void {
  if (!API_BASE_URL || typeof window === "undefined") {
    return;
  }
  const originalFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    if (typeof input === "string" && input.startsWith("/api")) {
      return originalFetch(apiUrl(input), init);
    }
    if (input instanceof URL && input.pathname.startsWith("/api") && input.origin === window.location.origin) {
      return originalFetch(apiUrl(`${input.pathname}${input.search}`), init);
    }
    return originalFetch(input, init);
  };
}

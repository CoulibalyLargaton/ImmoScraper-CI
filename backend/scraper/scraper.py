from __future__ import annotations

import os
import time
from datetime import datetime, timezone
from typing import Any, Iterable
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

from app.config import get_settings

from .parser import clean_text, infer_commune, infer_transaction, infer_type, normalize_listing, parse_int, parse_price, parse_surface


HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.8",
}

_settings = get_settings()
REQUEST_TIMEOUT = _settings.scraper_timeout
REQUEST_DELAY = _settings.scraper_delay_seconds
MAX_PAGES_PER_SOURCE = _settings.scraper_max_pages_per_source
MAX_DETAILS_PER_SOURCE = _settings.scraper_max_details_per_source
RENDER_JS = _settings.scraper_render_js
MIN_STATIC_DETAIL_LINKS = _settings.scraper_min_static_detail_links
SCROLL_PASSES = _settings.scraper_scroll_passes
LOAD_MORE_CLICKS = _settings.scraper_load_more_clicks
_PLAYWRIGHT = None
_BROWSER = None

# ──────────────────────────────────────────────
# SOURCES
# render_js: True  → Playwright obligatoire
# render_js: False → requests + BeautifulSoup
# ──────────────────────────────────────────────
SOURCES = [
    # ── Sites déjà existants ──────────────────
    {
        "name": "MD Immobilier",
        "render_js": True,
        "list_urls": [
            "https://www.mdimmo-ci.com/fr/ventes",
            "https://www.mdimmo-ci.com/fr/locations",
        ],
        "detail_contains": ["/fr/vente/", "/fr/location/", "/fr/ventes/", "/fr/locations/"],
        "detail_regex": [r"/fr/propriete/"],
    },
    {
        "name": "Twins Immobilier",
        "render_js": True,
        "list_urls": [
            "https://twins-immobilier.com/departement/abidjan/",
            "https://twins-immobilier.com/action/locations/",
            "https://twins-immobilier.com/action/ventes/",
        ],
        "detail_contains": ["/properties/", "/property/", "/immobilier/", "/listing/"],
        "detail_regex": [r"/properties?/"],
    },
    {
        "name": "Moboo",
        "render_js": True,
        "list_urls": [
            "https://moboo.ci/statut/a-louer/",
            "https://moboo.ci/statut/en-vente/",
            "https://moboo.ci/Type%20de%20bien/terrain/",
            "https://moboo.ci/appartement-2-pieces-a-louer-en-cote-divoire/",
            "https://moboo.ci/studio-a-louer-en-cote-divoire/",
        ],
        "detail_urls": [
            "https://moboo.ci/bien/offre-speciale-terrain/",
            "https://moboo.ci/bien/vente-terrain/",
            "https://moboo.ci/bien/terrain-a-vendre-a-angre/",
            "https://moboo.ci/bien/terrain-en-vente-83/",
            "https://moboo.ci/bien/terrain-a-assinie/",
            "https://moboo.ci/bien/terrain-en-vente-a-koumassi/",
        ],
        "detail_contains": ["/bien/"],
        "detail_regex": [r"/bien/"],
    },

    # ── Nouveaux sites statiques (requests) ───
    {
        "name": "AnnoncesImmo CI",
        "render_js": False,
        "list_urls": [
            "https://www.annoncesimmo-ci.com/annonces/",
            "https://www.annoncesimmo-ci.com/location/",
            "https://www.annoncesimmo-ci.com/vente/",
            "https://www.annoncesimmo-ci.com/terrain/",
        ],
        "detail_contains": ["/annonce/", "/detail/", "/bien/", "/propriete/"],
        "detail_regex": [r"/annonce[s]?/[\w-]+", r"/bien-\d+", r"/propriete-\d+"],
    },
    {
        "name": "Keur-Immo CI",
        "render_js": False,
        "list_urls": [
            "https://keur-immo.com/cote-divoire/",
            "https://keur-immo.com/cote-divoire/a-louer/",
            "https://keur-immo.com/cote-divoire/a-vendre/",
        ],
        "detail_contains": ["/properties/", "/property/", "/bien/", "/annonce/"],
        "detail_regex": [r"/propert(?:y|ies)/[\w-]+", r"/annonce/[\w-]+"],
    },
    {
        "name": "Immobilier Côte d'Ivoire",
        "render_js": False,
        "list_urls": [
            "https://www.immobilier-cotedivoire.com/annonces/",
            "https://www.immobilier-cotedivoire.com/location/",
            "https://www.immobilier-cotedivoire.com/vente/",
        ],
        "detail_contains": ["/annonce/", "/detail/", "/bien/"],
        "detail_regex": [r"/annonce[s]?/\d+", r"/bien/[\w-]+"],
    },
    {
        "name": "Immooz CI",
        "render_js": False,
        "list_urls": [
            "https://immooz.com/ci/",
            "https://immooz.com/ci/location/",
            "https://immooz.com/ci/vente/",
            "https://immooz.com/ci/terrain/",
        ],
        "detail_contains": ["/annonce/", "/bien/", "/property/", "/detail/"],
        "detail_regex": [r"/annonce[s]?/\d+", r"/bien/[\w-]+"],
    },

    # ── Nouveaux sites dynamiques (Playwright) ─
    {
        "name": "IvoireDomi",
        "render_js": True,
        "list_urls": [
            "https://ivoiredomi.ci/annonces/",
            "https://ivoiredomi.ci/location/",
            "https://ivoiredomi.ci/vente/",
            "https://ivoiredomi.ci/terrain/",
        ],
        "detail_contains": ["/annonce/", "/detail/", "/propriete/", "/bien/"],
        "detail_regex": [r"/annonce[s]?/[\w-]+", r"/propriete/[\w-]+"],
    },
    {
        "name": "Immo CI",
        "render_js": True,
        "list_urls": [
            "https://immo.ci/annonces/",
            "https://immo.ci/location/",
            "https://immo.ci/vente/",
            "https://immo.ci/terrain/",
        ],
        "detail_contains": ["/annonce/", "/bien/", "/propriete/"],
        "detail_regex": [r"/annonce[s]?/\d+", r"/bien/[\w-]+"],
    },
    {
        "name": "Citu CI",
        "render_js": True,
        "list_urls": [
            "https://citu.ci/acheter/",
            "https://citu.ci/louer/",
        ],
        "detail_contains": ["/annonce/", "/bien/", "/property/", "/detail/"],
        "detail_regex": [r"/annonce[s]?/[\w-]+", r"/bien/[\w-]+"],
    },
    {
        "name": "BienIvoire",
        "render_js": True,
        "list_urls": [
            "https://bienivoire.com/annonces/",
            "https://bienivoire.com/location/",
            "https://bienivoire.com/vente/",
        ],
        "detail_contains": ["/annonce/", "/bien/", "/property/"],
        "detail_regex": [r"/annonce[s]?/[\w-]+", r"/bien/[\w-]+"],
    },
    {
        "name": "Babistay",
        "render_js": True,
        "list_urls": [
            "https://www.babistay.com/location/",
            "https://www.babistay.com/vente/",
            "https://www.babistay.com/annonces/",
        ],
        "detail_contains": ["/annonce/", "/bien/", "/property/", "/logement/"],
        "detail_regex": [r"/annonce[s]?/[\w-]+", r"/logement/[\w-]+"],
    },
]


# ──────────────────────────────────────────────
# FETCH HTML
# ──────────────────────────────────────────────

def fetch_html_static(url: str) -> str | None:
    try:
        response = requests.get(url, headers=HEADERS, timeout=REQUEST_TIMEOUT)
        response.raise_for_status()
        return response.text
    except requests.RequestException as exc:
        print(f"[scraper] Page indisponible {url}: {exc}")
        # Retourner un HTML vide au lieu de None pour continuer le traitement
        return "<html><body></body></html>"


def _ensure_browser() -> None:
    global _PLAYWRIGHT, _BROWSER
    try:
        from playwright.sync_api import sync_playwright
    except Exception:
        raise RuntimeError("Playwright non installé. Lancez: playwright install chromium")

    if _PLAYWRIGHT is None:
        _PLAYWRIGHT = sync_playwright().start()
    if _BROWSER is None:
        _BROWSER = _PLAYWRIGHT.chromium.launch(
            headless=True,
            args=[
                "--disable-dev-shm-usage",
                "--disable-gpu",
                "--no-sandbox",
                "--disable-blink-features=AutomationControlled",
            ],
        )


def fetch_html_browser(url: str) -> str | None:
    global _PLAYWRIGHT, _BROWSER
    try:
        _ensure_browser()
    except RuntimeError as exc:
        print(f"[scraper] {exc}")
        return "<html><body></body></html>"

    try:
        print(f"[scraper] Playwright → {url}")
        page = _BROWSER.new_page(
            user_agent=HEADERS["User-Agent"],
            extra_http_headers={"Accept-Language": "fr-FR,fr;q=0.9"},
        )
        page.set_viewport_size({"width": 1366, "height": 1800})

        # Masquer les traces d'automatisation
        page.add_init_script("""
            Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
            window.chrome = { runtime: {} };
        """)

        page.goto(url, wait_until="domcontentloaded", timeout=REQUEST_TIMEOUT * 1000)

        try:
            page.wait_for_load_state("networkidle", timeout=8000)
        except Exception:
            pass

        # Clics "Charger plus"
        for _ in range(LOAD_MORE_CLICKS):
            clicked = page.evaluate("""() => {
                const pattern = /voir plus|charger|load more|show more|plus d'annonces|suivant|next/i;
                const candidates = Array.from(document.querySelectorAll(
                    'button, a, input[type="button"], input[type="submit"]'
                ));
                const target = candidates.find(el =>
                    pattern.test(el.innerText || el.textContent || el.value || '')
                );
                if (!target) return false;
                target.scrollIntoView({ block: 'center' });
                target.click();
                return true;
            }""")
            if not clicked:
                break
            page.wait_for_timeout(1200)

        # Scroll progressif
        last_height = 0
        for _ in range(SCROLL_PASSES):
            height = page.evaluate("document.body.scrollHeight")
            page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
            page.wait_for_timeout(900)
            if height == last_height:
                break
            last_height = height

        try:
            page.wait_for_load_state("networkidle", timeout=5000)
        except Exception:
            pass

        html = page.content()
        page.close()
        return html

    except Exception as exc:
        print(f"[scraper] Page indisponible {url}: {exc}")
        try:
            if 'page' in locals():
                page.close()
        except:
            pass
        # Retourner un HTML vide au lieu de None pour continuer le traitement
        return "<html><body></body></html>"


def close_browser() -> None:
    global _PLAYWRIGHT, _BROWSER
    if _BROWSER is not None:
        _BROWSER.close()
        _BROWSER = None
    if _PLAYWRIGHT is not None:
        _PLAYWRIGHT.stop()
        _PLAYWRIGHT = None


def fetch_html(url: str, render_js: bool = False) -> str | None:
    """Choisit automatiquement Playwright ou requests selon render_js."""
    if render_js and RENDER_JS:
        rendered = fetch_html_browser(url)
        if rendered:
            return rendered
    return fetch_html_static(url)


# ──────────────────────────────────────────────
# DISCOVERY
# ──────────────────────────────────────────────

def absolute_url(base_url: str, href: str | None) -> str | None:
    if not href or href.startswith("#") or href.startswith("mailto:") or href.startswith("tel:"):
        return None
    return urljoin(base_url, href.split("#")[0])


def same_domain(url: str, base_url: str) -> bool:
    return urlparse(url).netloc.replace("www.", "") == urlparse(base_url).netloc.replace("www.", "")


def discover_pagination(soup: BeautifulSoup, base_url: str, source: dict[str, Any]) -> list[str]:
    urls = {base_url}
    for anchor in soup.select("a[href]"):
        href = absolute_url(base_url, anchor.get("href"))
        if not href or not same_domain(href, base_url):
            continue
        text = clean_text(anchor.get_text(" "))
        path = urlparse(href).path.lower()
        if (
            text.isdigit()
            or any(token in text.lower() for token in ["suivant", "next", "prochain", "older", "plus"])
            or "/page/" in path
            or "paged=" in href
            or "?page=" in href
            or "&page=" in href
            or "page/" in path
            or "/p/" in path
        ):
            urls.add(href)
        if len(urls) >= MAX_PAGES_PER_SOURCE:
            break
    return list(urls)


def discover_detail_urls(soup: BeautifulSoup, base_url: str, source: dict[str, Any]) -> list[str]:
    import re

    urls: list[str] = []
    seen: set[str] = set()
    contains = source.get("detail_contains", [])
    regexes = [re.compile(pattern, re.IGNORECASE) for pattern in source.get("detail_regex", [])]

    for anchor in soup.select("a[href]"):
        href = absolute_url(base_url, anchor.get("href"))
        if not href or href in seen or not same_domain(href, base_url):
            continue
        path = urlparse(href).path.lower()
        img_node = anchor.find("img", alt=True)
        label = (
            clean_text(anchor.get_text(" "))
            or clean_text(anchor.get("title"))
            or (clean_text(img_node["alt"]) if img_node else "")
        )
        looks_like_detail = any(token in path for token in contains)
        matches_regex = any(pattern.search(path) for pattern in regexes)
        has_property_title = any(
            word in label.lower()
            for word in ["appartement", "studio", "terrain", "villa", "maison", "immeuble", "penthouse", "bureau", "commerce", "duplex", "triplex"]
        )
        if looks_like_detail or matches_regex or has_property_title:
            seen.add(href)
            urls.append(href)
        if len(urls) >= MAX_DETAILS_PER_SOURCE:
            break
    return urls


# ──────────────────────────────────────────────
# EXTRACTION
# ──────────────────────────────────────────────

def first_text(soup: BeautifulSoup, selectors: Iterable[str]) -> str | None:
    for selector in selectors:
        node = soup.select_one(selector)
        if node:
            text = clean_text(node.get_text(" "))
            if text:
                return text
    return None


def image_from_node(node, page_url: str) -> str | None:
    src = (
        node.get("content")
        or node.get("src")
        or node.get("data-src")
        or node.get("data-lazy-src")
        or node.get("data-original")
    )
    if not src and node.get("srcset"):
        src = node.get("srcset").split(",")[-1].strip().split(" ")[0]
    if not src or src.startswith("data:"):
        return None
    return urljoin(page_url, src)


BLOCKED_IMAGE_TOKENS = [
    "logo", "favicon", "avatar", "placeholder", "blank", "spinner",
    "whatsapp", "facebook", "instagram", "linkedin", "twitter",
    "moboo-ac", "banner", "icon", "badge",
    "maps.gstatic.com", "maps.googleapis.com", "gstatic.com",
    "openstreetmap", "leaflet", "transparent", "spotlight",
    "marker", "sprite", "pixel", "gravatar", "emoji",
]


def is_property_image(src: str) -> bool:
    lowered = src.lower()
    allowed_ext = [".jpg", ".jpeg", ".png", ".webp"]
    return (
        not any(token in lowered for token in BLOCKED_IMAGE_TOKENS)
        and any(ext in lowered for ext in allowed_ext)
    )


SIMILAR_HEADING_TOKENS = (
    "similaire", "similar", "related", "autres biens",
    "autres annonces", "vous aimerez", "recommand", "voir aussi",
)


def _is_image_href(href: str) -> bool:
    lowered = href.lower().split("?", 1)[0]
    return any(lowered.endswith(ext) for ext in (".jpg", ".jpeg", ".png", ".webp", ".gif"))


def _is_inside_non_gallery(node: Any, page_url: str = "") -> bool:
    page_path = urlparse(page_url).path.rstrip("/") if page_url else ""
    for parent in node.parents:
        if not getattr(parent, "name", None):
            continue
        if parent.name in {"header", "footer", "nav", "aside"}:
            return True
        if parent.name == "a":
            href = (parent.get("href") or "").strip()
            if href and not href.startswith(("#", "javascript:")) and not _is_image_href(href):
                resolved = urljoin(page_url, href) if page_url else href
                resolved_path = urlparse(resolved).path.rstrip("/")
                if resolved_path and resolved_path != page_path:
                    return True
        classes = " ".join(parent.get("class") or []).lower()
        el_id = str(parent.get("id") or "").lower()
        marker_text = f"{classes} {el_id}"
        if any(
            token in marker_text
            for token in ("similar", "related", "recommend", "leaflet", "gm-style", "google-map", "map-container")
        ):
            return True
        if parent.name in {"section", "div"} and not parent.find("h1"):
            heading = parent.find(["h2", "h3", "h4"])
            if heading:
                heading_text = clean_text(heading.get_text(" ")).lower()
                if any(tok in heading_text for tok in SIMILAR_HEADING_TOKENS):
                    return True
    return False


def first_image(soup: BeautifulSoup, page_url: str) -> str | None:
    for selector in [
        ".property-gallery img",
        ".swiper-slide img",
        ".carousel img",
        ".listing_detail img",
        ".property img",
        "article img",
        "main img",
        "meta[property='og:image']",
        "meta[name='twitter:image']",
        "img",
    ]:
        for node in soup.select(selector):
            if node.name == "img" and _is_inside_non_gallery(node, page_url):
                continue
            src = image_from_node(node, page_url)
            if src and is_property_image(src):
                return src
    return None


def all_images(soup: BeautifulSoup, page_url: str) -> list[str]:
    images: list[str] = []
    # 1. Priorité aux conteneurs de galerie de l'annonce
    gallery_selectors = [
        ".property-gallery img",
        ".gallery img",
        ".swiper-slide img",
        ".carousel img",
        ".slider img",
        ".listing_detail img",
        ".property-images img",
        "main img",
        "article img",
    ]
    for selector in gallery_selectors:
        for img in soup.select(selector):
            if _is_inside_non_gallery(img, page_url):
                continue
            absolute = image_from_node(img, page_url)
            if absolute and is_property_image(absolute) and absolute not in images:
                images.append(absolute)
        if images:
            return images[:12]

    # 2. Fallback sur les images de la page hors header/footer/nav/map/similaires
    for img in soup.select("img"):
        if _is_inside_non_gallery(img, page_url):
            continue
        absolute = image_from_node(img, page_url)
        if absolute and is_property_image(absolute) and absolute not in images:
            images.append(absolute)
    return images[:12]


def re_search(pattern: str, text: str, ignore_case: bool = True) -> str | None:
    import re
    flags = re.IGNORECASE if ignore_case else 0
    match = re.search(pattern, text, flags)
    return match.group(1) if match else None


def extract_price(text: str) -> str | None:
    return re_search(
        r"((?:\d[\d\s.,]*)\s*(?:CFA|FCFA|XOF|F\s*CFA)(?:\s*/\s*(?:mois|m²|m2))?)",
        text,
    )


def extract_metric(text: str, keyword: str) -> int | None:
    match = re_search(rf"(\d+)\s*{keyword}", text)
    return parse_int(match) if match else None


def extract_surface(text: str) -> str | None:
    return re_search(r"(\d+(?:[.,]\d+)?\s*(?:m²|m2|ha|hectares?))", text, ignore_case=True)


def key_value_details(soup: BeautifulSoup) -> dict[str, str]:
    details: dict[str, str] = {}
    text = soup.get_text("\n")
    lines = [clean_text(line) for line in text.splitlines() if clean_text(line)]
    for index, line in enumerate(lines):
        if ":" in line:
            key, value = line.split(":", 1)
            if key and value:
                details[clean_text(key)] = clean_text(value)
        elif index + 1 < len(lines) and line.lower() in {
            "prix", "type de bien", "statut du bien", "commune",
            "ville", "adresse", "id du bien", "surface", "pièces",
        }:
            details[line] = lines[index + 1]
    return details


def extract_amenities(soup: BeautifulSoup) -> list[str]:
    amenities: list[str] = []
    for node in soup.select(
        ".property_features li, .features li, .amenities li, "
        ".property_features a, .detail_features li, .equipements li"
    ):
        value = clean_text(node.get_text(" "))
        if value and value not in amenities:
            amenities.append(value)
    return amenities[:80]


GENERIC_TITLES = {
    "maisons", "terrains", "appartements", "locations", "ventes",
    "properties listed in locations", "properties listed in ventes",
    "annonces", "immobilier", "accueil", "home",
}


def extract_listing_detail(url: str, source: dict[str, Any]) -> dict[str, Any] | None:
    render_js = source.get("render_js", False)
    html = fetch_html(url, render_js=render_js)
    if not html:
        return None

    soup = BeautifulSoup(html, "html.parser")

    # Fallback Playwright si le titre est absent sur un site statique
    if not render_js and not first_text(soup, ["h1", ".entry-title", ".property_title", ".property-title"]):
        rendered = fetch_html_browser(url)
        if rendered:
            soup = BeautifulSoup(rendered, "html.parser")

    full_text = clean_text(soup.get_text(" "))
    details = key_value_details(soup)

    title = first_text(soup, ["h1", ".entry-title", ".property_title", ".property-title", "title"])
    if not title or clean_text(title).lower() in GENERIC_TITLES:
        return None

    price = details.get("Prix") or extract_price(full_text)
    type_ = details.get("Type de bien") or first_text(soup, [".property_categs", ".property-type", ".type"])
    status = details.get("Statut du Bien") or infer_transaction(full_text, url)
    address = details.get("Adresse") or first_text(soup, [".property_address", ".address", ".property-location"])
    description = (
        first_text(soup, [".description", ".property_description", ".entry-content", "article"])
        or full_text[:1800].rsplit(" ", 1)[0]
    )
    raw_surface = details.get("Surface") or extract_surface(full_text)
    rooms = details.get("Pièces") or details.get("Pieces") or extract_metric(full_text, r"pi[eè]ces?")
    bedrooms = details.get("Chambres") or details.get("Des lits") or extract_metric(full_text, r"chambres?|lits?")
    phone = re_search(r"((?:\+?225)?\s*(?:0?\d[\s.-]?){8,12})", full_text)

    photos = all_images(soup, url)
    photo = first_image(soup, url) or (photos[0] if photos else None)

    return {
        "title": title,
        "type": type_ or infer_type(f"{title} {description}"),
        "transactionType": status,
        "price": price,
        "surface": raw_surface,
        "rooms": rooms,
        "commune": details.get("Commune") or details.get("Ville") or infer_commune(title, address, description),
        "quartier": None,
        "address": address,
        "photo": photo,
        "photos": photos,
        "description": description,
        "source": source["name"],
        "sourceUrl": url,
        "landlordName": first_text(soup, [
            ".agent_name", ".agent-name", ".author",
            ".wpestate_agent_details_wrapper h3", ".contact-name",
        ]),
        "landlordPhone": phone,
        "amenities": extract_amenities(soup),
        "rawData": {
            "details": details,
            "bedrooms": bedrooms,
            "scrapedFrom": url,
            "scrapedAt": datetime.now(timezone.utc).isoformat(),
        },
    }


# ──────────────────────────────────────────────
# SCRAPING PAR SOURCE
# ──────────────────────────────────────────────

def scrape_source(source: dict[str, Any]) -> list[dict[str, Any]]:
    render_js = source.get("render_js", False)
    listings: list[dict[str, Any]] = []
    detail_urls: list[str] = []
    seen: set[str] = set()
    visited_pages: set[str] = set()
    pages_to_visit: list[str] = list(source["list_urls"])

    # URLs de détail pré-définies (ex: Moboo)
    for detail_url in source.get("detail_urls", []):
        seen.add(detail_url)
        detail_urls.append(detail_url)

    # Phase 1 : découverte des URLs de détail
    while pages_to_visit and len(visited_pages) < MAX_PAGES_PER_SOURCE:
        list_url = pages_to_visit.pop(0)
        if list_url in visited_pages:
            continue
        visited_pages.add(list_url)

        html = fetch_html(list_url, render_js=render_js)
        if not html:
            continue

        soup = BeautifulSoup(html, "html.parser")
        details_found = discover_detail_urls(soup, list_url, source)

        # Si trop peu de liens trouvés en mode JS → essai statique
        if render_js and len(details_found) < MIN_STATIC_DETAIL_LINKS:
            static_html = fetch_html_static(list_url)
            if static_html:
                static_soup = BeautifulSoup(static_html, "html.parser")
                static_details = discover_detail_urls(static_soup, list_url, source)
                if len(static_details) > len(details_found):
                    details_found = static_details

        # Pagination
        for page_url in discover_pagination(soup, list_url, source):
            if (
                page_url not in visited_pages
                and page_url not in pages_to_visit
                and len(visited_pages) + len(pages_to_visit) < MAX_PAGES_PER_SOURCE
            ):
                pages_to_visit.append(page_url)

        for detail_url in details_found:
            if detail_url not in seen:
                seen.add(detail_url)
                detail_urls.append(detail_url)

        print(f"[scraper] {source['name']} — page {len(visited_pages)}: {len(details_found)} liens, total {len(detail_urls)}")
        time.sleep(REQUEST_DELAY)

    # Phase 2 : extraction du détail de chaque annonce
    print(f"[scraper] {source['name']} — extraction de {min(len(detail_urls), MAX_DETAILS_PER_SOURCE)} annonces...")
    for detail_url in detail_urls[:MAX_DETAILS_PER_SOURCE]:
        listing = extract_listing_detail(detail_url, source)
        if listing:
            listings.append(listing)
        time.sleep(REQUEST_DELAY)

    return listings


# ──────────────────────────────────────────────
# UPSERT MONGODB
# ──────────────────────────────────────────────

def upsert_listing(raw: dict[str, Any]) -> bool:
    normalized = normalize_listing(raw)
    if normalized.get("photo") and not is_property_image(normalized["photo"]):
        normalized["photo"] = None
    normalized["photos"] = [p for p in normalized.get("photos", []) if is_property_image(p)]
    now = datetime.now(timezone.utc)
    normalized["updatedAt"] = now
    normalized["scrapedAt"] = now

    from app.database import get_db

    result = get_db().annonces.update_one(
        {"externalId": normalized["externalId"]},
        {
            "$set": normalized,
            "$setOnInsert": {
                "publishedAt": now,
                "reportCount": 0,
            },
        },
        upsert=True,
    )
    return bool(result.upserted_id)


# ──────────────────────────────────────────────
# POINT D'ENTRÉE
# ──────────────────────────────────────────────

def run_scraping(url: str | None = None) -> int:
    sources = SOURCES
    if url:
        sources = [{
            "name": "Source personnalisée",
            "render_js": True,
            "list_urls": [url],
            "detail_contains": ["/bien/", "/property/", "/fr/vente/", "/fr/location/", "/annonce/"],
            "detail_regex": [r"/annonce[s]?/[\w-]+"],
        }]

    saved = 0
    inserted = 0
    try:
        for source in sources:
            print(f"\n[scraper] ══ Source : {source['name']} (JS={source.get('render_js', False)}) ══")
            for raw in scrape_source(source):
                if upsert_listing(raw):
                    inserted += 1
                saved += 1
    finally:
        close_browser()

    print(f"\n[scraper] ✓ {saved} annonce(s) synchronisée(s), {inserted} nouvelle(s).")
    return saved


if __name__ == "__main__":
    print(f"{run_scraping()} annonce(s) synchronisée(s)")
"""Tests unitaires pour le module scraper.parser."""

import pytest

from scraper.parser import (
    clean_text,
    infer_commune,
    infer_transaction,
    infer_type,
    normalize_listing,
    parse_int,
    parse_number,
    parse_price,
    parse_surface,
    source_id,
)


@pytest.mark.unit
def test_clean_text():
    assert clean_text("  Appartement   3 pièces \n Cocody ") == "Appartement 3 pièces Cocody"
    assert clean_text(None) == ""


@pytest.mark.unit
def test_parse_price():
    assert parse_price("450 000 FCFA") == 450000
    assert parse_price("1.200.000") == 1200000
    assert parse_price(350000) == 350000
    assert parse_price(None) == 0


@pytest.mark.unit
def test_parse_surface_and_numbers():
    assert parse_number("85,5 m²") == 85.5
    assert parse_int("3 pièces") == 3
    assert parse_surface("85,5 m²") == 85.5
    assert parse_surface("2 ha") == 20000.0
    assert parse_surface(None) is None


@pytest.mark.unit
def test_inferences():
    assert infer_type("Villa duplex 5 pieces") == "Villa"
    assert infer_type("Terrain titré Bingerville") == "Terrain"
    assert infer_type("Studio meublé Plateau") == "Studio"
    assert infer_transaction("Appartement à louer Cocody") == "Location"
    assert infer_transaction("Villa à vendre", "https://example.com/ventes/1") == "Vente"
    assert infer_commune("Riviera 3, Cocody") == "Cocody"
    assert infer_commune("Port-Bouët Vridi") == "Port-Bouet"
    assert infer_commune("Lieu inconnu") == "Abidjan"


@pytest.mark.unit
def test_source_id_and_normalize_listing():
    id1 = source_id("https://example.com/1", "Titre A", "Source1")
    id2 = source_id("https://example.com/1", "Titre A", "Source2")
    assert len(id1) == 24
    assert id1 != id2

    normalized = normalize_listing({
        "title": "Appartement 3 pieces meuble Cocody",
        "price": "450 000 FCFA",
        "surface": "85 m2",
        "source": "TestSource",
        "sourceUrl": "https://example.com/1",
    })
    assert normalized["price"] == 450000
    assert normalized["surface"] == 85.0
    assert normalized["commune"] == "Cocody"
    assert normalized["furnished"] is True
    assert normalized["rooms"] == 3


@pytest.mark.unit
def test_scraper_all_images_excludes_similar_cards_and_map_icons():
    from bs4 import BeautifulSoup
    from scraper.scraper import all_images

    html = """
    <html><body>
      <main>
        <h1>2 pieces abobo</h1>
        <div class="grid">
          <img src="https://cdn.example.com/real-1.jpg" />
          <img src="https://cdn.example.com/real-2.jpg" />
        </div>
        <div class="gm-style">
          <img src="https://maps.gstatic.com/mapfiles/api-3/images/spotlight-poi3.png" />
        </div>
        <section>
          <h2>Biens similaires</h2>
          <a href="/annonce/autre-bien-123">
            <img src="https://cdn.example.com/similar-1.jpg" />
          </a>
          <a href="/annonce/autre-bien-456">
            <img src="https://cdn.example.com/similar-2.jpg" />
          </a>
        </section>
      </main>
    </body></html>
    """
    soup = BeautifulSoup(html, "html.parser")
    imgs = all_images(soup, "https://moboo.ci/annonce/2-pieces-abobo")
    assert imgs == [
        "https://cdn.example.com/real-1.jpg",
        "https://cdn.example.com/real-2.jpg",
    ]


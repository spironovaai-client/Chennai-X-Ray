from asyncio import run
from xml.etree import ElementTree

from app.routes import pages
from scripts.export_static import export_site


def test_cloudflare_export_includes_routes_headers_and_optional_analytics(tmp_path, monkeypatch):
    output = tmp_path / "dist"
    monkeypatch.setattr(pages, "ANALYTICS_TOKEN", "")
    run(export_site(output))

    for path in pages.PAGES:
        filename = "index.html" if path == "/" else f"{path.lstrip('/')}.html"
        assert f'<link rel="canonical" href="{pages.SITE_URL}{path}">' in (output / filename).read_text()

    sitemap = ElementTree.parse(output / "sitemap.xml")
    assert {item.text for item in sitemap.findall(".//{*}loc")} == {
        pages.SITE_URL + path for path in pages.PAGES
    }
    assert 'name="robots" content="noindex"' in (output / "404.html").read_text()
    assert (output / "static/video/home-intro-mobile.mp4").is_file()
    assert not (output / ".env").exists()
    headers = (output / "_headers").read_text()
    assert "https://static.cloudflareinsights.com" in headers
    assert "Referrer-Policy: same-origin" in headers
    assert "form-action 'none'" in headers
    assert "data-cf-beacon" not in (output / "index.html").read_text()
    booking = (output / "book-appointment.html").read_text()
    assert 'type="date" value=""' in booking
    assert ' min="' not in booking

    monkeypatch.setattr(pages, "ANALYTICS_TOKEN", "test-beacon-token")
    run(export_site(output))
    assert 'data-cf-beacon=\'{"token": "test-beacon-token"}\'' in (output / "index.html").read_text()
    assert "data-cf-beacon" not in (output / "404.html").read_text()

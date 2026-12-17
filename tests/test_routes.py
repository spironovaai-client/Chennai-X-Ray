from html.parser import HTMLParser
from urllib.parse import urlsplit
from xml.etree import ElementTree

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.routes.pages import PAGES, SITE_URL

client = TestClient(app)


class PageLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = set()
        self.ids = set()

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if values.get("id"):
            self.ids.add(values["id"])
        if tag == "a" and values.get("href"):
            self.links.add(values["href"])


@pytest.mark.parametrize("path", PAGES)
def test_page_metadata_and_internal_links(path):
    response = client.get(path)
    assert response.status_code == 200
    assert f'<link rel="canonical" href="{SITE_URL}{path}">' in response.text
    assert '<meta name="description" content="' in response.text
    assert 'application/ld+json' in response.text
    assert 'form-action \'none\'' in response.headers["content-security-policy"]
    page = PageLinks()
    page.feed(response.text)
    for link in page.links:
        target = urlsplit(link)
        if target.scheme or target.netloc:
            continue
        assert target.path in PAGES or not target.path or target.path.startswith("/static/"), link
        if target.path.startswith("/static/"):
            assert client.head(target.path).is_success, link
        if target.fragment:
            destination = PageLinks()
            destination.feed(client.get(target.path or path).text)
            assert target.fragment in destination.ids, link


def test_sitemap_robots_and_not_found():
    sitemap = ElementTree.fromstring(client.get("/sitemap.xml").text)
    urls = {element.text for element in sitemap.findall(".//{*}loc")}
    assert urls == {SITE_URL + path for path in PAGES}
    assert f"Sitemap: {SITE_URL}/sitemap.xml" in client.get("/robots.txt").text
    for path in ("/missing-page", "/static/images/missing-image.webp"):
        response = client.get(path)
        assert response.status_code == 404
        assert "This page could not be found" in response.text
        assert 'name="robots" content="noindex"' in response.text


def test_booking_has_no_submission_endpoint_and_whitelists_prefill():
    route = "/book-appointment"
    assert client.post(route, data={"customer-name": "Test"}).status_code == 405
    assert 'value="Chest"' in client.get(route, params={"type": "Chest"}).text
    assert "PRIVATE_TEST_ENTRY" not in client.get(route, params={"type": "PRIVATE_TEST_ENTRY"}).text

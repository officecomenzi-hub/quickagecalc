"""Verify site chrome across the built sitemap: python tests/site-chrome.py."""
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.tags = []
        self.ids = set()
        self.chrome_links = set()
        self.section = None
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        self.tags.append((tag, attrs))
        if "id" in attrs:
            self.ids.add(attrs["id"])
        if tag in {"header", "footer"} and f"data-qac-site-{tag}" in attrs:
            self.section = tag
        if tag == "a" and self.section:
            self.chrome_links.add((self.section, attrs["href"]))

    def handle_endtag(self, tag):
        if tag == self.section:
            self.section = None


root = Path("public")
sitemap = ET.parse(root / "sitemap.xml").findall(".//{*}loc")
routes = {urlsplit(element.text.strip()).path for element in sitemap}
assert routes
pages = {route: Page(root / route.lstrip("/") / "index.html") for route in routes}
required = {
    ("header", "/numerology-calculator/"),
    ("header", "/numerology-calculator/#free-calculator"),
    *(("footer", link) for link in [
        "/privacy/", "/about/", "/contact/",
        "https://www.facebook.com/quickagecalc/",
        "https://www.instagram.com/quickagecalc/",
        "https://www.youtube.com/@quickagecalc",
    ]),
}
year = str(datetime.now(timezone.utc).year)
for route, page in pages.items():
    for tag in ("header", "footer"):
        instances = [attrs for name, attrs in page.tags if tag == name]
        assert len(instances) == 1 and f"data-qac-site-{tag}" in instances[0], (route, tag)
    assert required <= page.chrome_links, route
    assert any(tag == "time" and attrs.get("datetime") == year for tag, attrs in page.tags), route

for _, href in set.union(*(page.chrome_links for page in pages.values())):
    parts = urlsplit(href)
    if not parts.netloc:
        assert parts.path in pages, href
        assert not parts.fragment or parts.fragment in pages[parts.path].ids, href

home = pages["/"].tags
feature_position = next(i for i, (_, attrs) in enumerate(home) if attrs.get("id") == "qac-featured-tools")
footer_position = next(i for i, (tag, _) in enumerate(home) if tag == "footer")
assert feature_position < footer_position
print(f"Verified one shared header/footer and navigation destinations across {len(pages)} sitemap pages.")

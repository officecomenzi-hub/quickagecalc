"""Render shared navigation and footer into the published static HTML."""

from datetime import datetime, timezone
from html import escape
from pathlib import Path
import re


AGE_TOOLS = (
    ("/date-difference/", "Date Difference"),
    ("/birthday-countdown/", "Birthday Countdown"),
    ("/age-difference/", "Age Difference"),
    ("/age-in-any-year/", "Age in Any Year"),
    ("/what-year-was-i-born/", "Birth Year Calculator"),
    ("/what-generation-am-i/", "Generation Calculator"),
    ("/born-in-year/", "Age by Birth Year"),
    ("/retirement-calculator/", "Retirement Calculator"),
    ("/pregnancy-due-date/", "Pregnancy Due Date"),
    ("/dog-age/", "Dog Age Calculator"),
    ("/cat-age/", "Cat Age Calculator"),
    ("/age-questions/", "More Age Tools"),
)
NUMEROLOGY_TOOLS = (
    ("/numerology-calculator/#free-calculator", "Free Life Path & Personal Year Calculator"),
    ("/love-compatibility-calculator/", "Love Compatibility"),
    ("/destiny-matrix-calculator/", "Destiny Matrix"),
    ("/name-numerology-calculator/", "Name Numerology"),
    ("/angel-numbers/", "Angel Numbers"),
    ("/daily-numerology/", "Daily Numerology"),
)
REPORT = "/numerology-calculator/"
INFO = (("/privacy/", "Privacy Policy"), ("/about/", "About"), ("/contact/", "Contact"))
SOCIAL = (
    ("https://www.facebook.com/quickagecalc/", "Facebook"),
    ("https://www.instagram.com/quickagecalc/", "Instagram"),
    ("https://www.youtube.com/@quickagecalc", "YouTube"),
)


def link(href, label, route="", css_class=""):
    active = ' aria-current="page"' if href == route else ""
    classes = f' class="{css_class}"' if css_class else ""
    return f'<a href="{escape(href, quote=True)}"{classes}{active}>{escape(label)}</a>'


def menu(label, links, route):
    items = "".join(f"<li>{link(href, title, route)}</li>" for href, title in links)
    return (
        f'<details class="qac-site-menu" name="qac-primary-menus"><summary>{escape(label)}</summary>'
        f'<ul>{items}</ul></details>'
    )


def header(route, theme):
    return f'''<header class="qac-site-header {theme}" data-qac-site-header>
  <div class="qac-site-inner">
    {link("/", "QuickAgeCalc", css_class="qac-site-brand")}
    <nav class="qac-site-nav" aria-label="Main navigation">
      {link("/", "Home", route)}
      {menu("Age & Date Tools", AGE_TOOLS, route)}
      {menu("Numerology", NUMEROLOGY_TOOLS, route)}
      {link(REPORT, "2027 Destiny Code", route, "qac-site-cta")}
    </nav>
  </div>
</header>'''


def footer(route, theme, year):
    def group(links):
        return "".join(f"<li>{link(href, title, route)}</li>" for href, title in links)

    explore = (
        ("/", "Age Calculator"), ("/date-difference/", "Date Difference"),
        ("/numerology-calculator/#free-calculator", "Free Numerology Calculator"),
        (REPORT, "2027 Destiny Code"), *NUMEROLOGY_TOOLS[1:4],
    )
    return f'''<footer class="qac-site-footer {theme}" data-qac-site-footer>
  <nav aria-label="Footer navigation">
    <ul class="qac-site-footer-links">{group(explore)}</ul>
    <ul class="qac-site-footer-links">{group(INFO)}</ul>
  </nav>
  <ul class="qac-site-footer-links" aria-label="Social profiles">{group(SOCIAL)}</ul>
  <p>Free online age and date tools. Free calculator inputs stay in your browser.</p>
  <p>Numerology is for entertainment and self-discovery.</p>
  <p>© <time data-qac-copyright datetime="{year}">{year}</time> QuickAgeCalc</p>
</footer>'''


def add_site_chrome(html, route, year):
    if not re.search(r"<body(?:\s[^>]*)?>", html, re.I) or "data-qac-site-header" in html:
        return html
    dark_paths = {REPORT, *(url for url, _ in NUMEROLOGY_TOOLS if "#" not in url)}
    theme = "qac-site-dark" if any(route.startswith(url) for url in dark_paths) else ""
    # Run after homepage feature insertion, so the existing footer marker is still
    # available to that transform. Legacy header/footer markup contains navigation
    # only (the report's entertainment disclaimer is kept in the common footer).
    for tag in ("header", "footer"):
        html = re.sub(rf"<{tag}\b[^>]*>.*?</{tag}\s*>", "", html, count=1, flags=re.I | re.S)
    assets = (
        '<link rel="stylesheet" href="/site-chrome.css">\n'
        '<script src="/site-chrome.js" defer></script>\n'
    )
    html = re.sub(r"</head>", lambda m: assets + m[0], html, count=1, flags=re.I)
    html = re.sub(r"<body\b[^>]*>", lambda m: m[0] + "\n" + header(route, theme), html, count=1, flags=re.I)
    return re.sub(r"</body>", lambda m: footer(route, theme, year) + "\n" + m[0], html, count=1, flags=re.I)


def main(root):
    year = datetime.now(timezone.utc).year
    for page in root.rglob("*.html"):
        route = "/" + page.relative_to(root).as_posix().removesuffix("index.html")
        original = page.read_text(encoding="utf-8")
        updated = add_site_chrome(original, route, year)
        if updated != original:
            page.write_text(updated, encoding="utf-8")


if __name__ == "__main__":
    import sys

    main(Path(sys.argv[1]))

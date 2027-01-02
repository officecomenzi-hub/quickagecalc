#!/usr/bin/env bash
set -euo pipefail

python -m pip install --disable-pip-version-check pillow

mkdir -p public
cp -r index.html robots.txt sitemap.xml favicon.ico social-card.jpg nav.js about age-difference birthday-countdown contact date-difference privacy retirement-calculator born-in-year pregnancy-due-date dog-age cat-age how-old-am-i-in-days how-old-am-i-in-weeks how-old-am-i-in-months how-old-am-i-in-hours how-old-am-i-in-minutes born-in-the-1960s age-questions age-in-any-year what-year-was-i-born what-generation-am-i numerology-calculator public/
cp -r born-pages/* public/
cp -r affiliates public/
cp -r make-a-wish public/
test -s public/make-a-wish/index.html
test -s public/make-a-wish/wish.mjs
test -s public/make-a-wish/emerald.jpg
node scripts/test-make-a-wish.mjs
test -s public/affiliates/index.html
cp -r promo public/
cp -r angel-numbers love-compatibility-calculator daily-numerology destiny-matrix-calculator name-numerology-calculator public/
# Explicitly publish editorial guides from the source tree.
cp -r how-to-calculate-your-personal-year-number-for-2027 morning-and-evening-mantras public/
test -s public/how-to-calculate-your-personal-year-number-for-2027/index.html
test -s public/morning-and-evening-mantras/index.html

preview=public/numerology-calculator/2027-destiny-code-sample.pdf
node --experimental-default-type=module --input-type=module - "$preview" <<'JS'
import {writeFileSync} from "node:fs";
import {report} from "./src/report-generator.js";
writeFileSync(process.argv[2],report({life:4,year:8,birthday:4},{sample:true}));
JS
preview_prefix=public/numerology-calculator/report-preview
if command -v pdftoppm >/dev/null 2>&1; then
    pdftoppm -scale-to 560 -jpeg -jpegopt quality=88 "$preview" "$preview_prefix"
else
    # Cloudflare's build image does not include Poppler.
    python -m pip install --disable-pip-version-check pypdfium2==5.13.0
    python - "$preview" "$preview_prefix" <<'PY'
import sys

from pypdfium2 import PdfDocument

with PdfDocument(sys.argv[1]) as document:
    digits = len(str(len(document)))
    for index in range(len(document)):
        page = document[index]
        bitmap = page.render(scale=560 / max(page.get_size()))
        try:
            output = f"{sys.argv[2]}-{index + 1:0{digits}d}.jpg"
            bitmap.to_pil().convert("RGB").save(output, quality=88)
        finally:
            bitmap.close()
            page.close()
PY
fi

python - <<'PY'
from datetime import datetime
from html import escape
from pathlib import Path
import re

current_year = datetime.utcnow().year
image_url = "https://quickagecalc.com/social-card.jpg"
measurement_id = "G-M2VQC91TBY"
ad_placeholder_style = '<style id="qac-hide-ad-placeholders">.ad-slot{display:none!important;height:0!important;margin:0!important;padding:0!important;border:0!important;overflow:hidden!important}</style>'
analytics_tag = f'''<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id={measurement_id}"></script>
<script id="qac-ga4">
  window.dataLayer = window.dataLayer || [];
  function gtag(){{dataLayer.push(arguments);}}
  gtag('js', new Date());
  gtag('config', '{measurement_id}');
</script>'''
homepage_schema = '''<script type="application/ld+json" id="qac-homepage-schema">
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://quickagecalc.com/#organization",
      "name": "QuickAgeCalc",
      "url": "https://quickagecalc.com/",
      "logo": {
        "@type": "ImageObject",
        "url": "https://quickagecalc.com/social-card.jpg"
      }
    },
    {
      "@type": "WebSite",
      "@id": "https://quickagecalc.com/#website",
      "url": "https://quickagecalc.com/",
      "name": "QuickAgeCalc",
      "description": "Free online age and date calculators for exact ages, birthdays, date differences and related calculations.",
      "publisher": {
        "@id": "https://quickagecalc.com/#organization"
      },
      "inLanguage": "en"
    }
  ]
}
</script>'''
homepage_featured_style = '''<style id="qac-featured-tools-style">
.qac-featured-tools{margin:0 0 20px}.qac-featured-tools h2{font-family:'Playfair Display',serif;font-size:1.45rem;margin-bottom:8px}.qac-featured-tools>p{color:var(--muted);font-size:14px;line-height:1.6;margin-bottom:14px}.qac-featured-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.qac-featured-card{display:block;background:var(--white);border:1.5px solid var(--border);border-radius:var(--radius);padding:18px;text-decoration:none;color:var(--text);transition:border-color .2s,box-shadow .2s,transform .2s}.qac-featured-card:hover{border-color:var(--accent);box-shadow:var(--shadow);transform:translateY(-1px)}.qac-featured-icon{display:block;font-size:24px;margin-bottom:8px}.qac-featured-name{display:block;font-size:15px;font-weight:700;margin-bottom:4px}.qac-featured-desc{display:block;font-size:12px;line-height:1.5;color:var(--muted)}@media(max-width:540px){.qac-featured-grid{grid-template-columns:1fr}}
</style>'''
homepage_featured_section = '''<section class="qac-featured-tools" id="qac-featured-tools" aria-labelledby="qac-featured-title">
  <h2 id="qac-featured-title">Popular Age Tools</h2>
  <p>Answer common age questions for past years, future years, birth years and generations.</p>
  <div class="qac-featured-grid">
    <a class="qac-featured-card" href="/age-in-any-year/"><span class="qac-featured-icon" aria-hidden="true">📆</span><span class="qac-featured-name">Age in Any Year</span><span class="qac-featured-desc">Find your age on a past or future date.</span></a>
    <a class="qac-featured-card" href="/what-year-was-i-born/"><span class="qac-featured-icon" aria-hidden="true">🔎</span><span class="qac-featured-name">What Year Was I Born?</span><span class="qac-featured-desc">Calculate a birth year from an age.</span></a>
    <a class="qac-featured-card" href="/what-generation-am-i/"><span class="qac-featured-icon" aria-hidden="true">👥</span><span class="qac-featured-name">What Generation Am I?</span><span class="qac-featured-desc">Check whether you are Gen X, Millennial, Gen Z or Gen Alpha.</span></a>
    <a class="qac-featured-card" href="/age-questions/"><span class="qac-featured-icon" aria-hidden="true">💡</span><span class="qac-featured-name">Age Questions & Answers</span><span class="qac-featured-desc">Explore quick answers and the right calculator for each question.</span></a>
  </div>
</section>'''

old_2025_card = '<a class="year-link" href="/born-in-2025/"><span class="yl-year">2025</span><span class="yl-age">0 or 1 years old</span><span class="yl-gen gen-alpha">Gen Alpha</span></a>'
new_2026_card = '<a class="year-link" href="/born-in-2026/"><span class="yl-year">2026</span><span class="yl-age">0 years old</span><span class="yl-gen gen-alpha">Gen Alpha</span></a>'

for path in Path("public").rglob("*.html"):
    text = path.read_text(encoding="utf-8")

    text = re.sub(r'© 20\d{2} QuickAgeCalc', f'© {current_year} QuickAgeCalc', text)
    text = re.sub(r'&copy; 20\d{2} QuickAgeCalc', f'&copy; {current_year} QuickAgeCalc', text)
    text = re.sub(r'© 20\d{2} QuickCalcs', f'© {current_year} QuickCalcs', text)
    text = text.replace('max="2025"', f'max="{current_year}"')
    text = text.replace('bY > 2025', f'bY > {current_year}')
    text = text.replace('1960–2025', f'1960–{current_year}')
    text = text.replace('between 1960 and 2025', f'between 1960 and {current_year}')

    if path.as_posix().endswith('born-in-year/index.html') and new_2026_card not in text:
        text = text.replace(old_2025_card, old_2025_card + '\n      ' + new_2026_card)

    if path.as_posix().endswith('born-in-1965/index.html'):
        snippet_title = '1965 to 2026 Age: 60 or 61 + Exact Calculator'
        snippet_description = 'From 1965 to 2026 is 61 years. If you were born in 1965, you are 60 before your birthday and 61 after it. Calculate your exact age.'
        text = re.sub(r'<title>.*?</title>', f'<title>{snippet_title}</title>', text, count=1, flags=re.IGNORECASE | re.DOTALL)
        text = re.sub(r'<meta name="description" content=".*?">', f'<meta name="description" content="{snippet_description}">', text, count=1, flags=re.IGNORECASE | re.DOTALL)
        text = re.sub(r'<meta property="og:title" content=".*?">', f'<meta property="og:title" content="{snippet_title}">', text, count=1, flags=re.IGNORECASE | re.DOTALL)
        text = re.sub(r'<meta property="og:description" content=".*?">', f'<meta property="og:description" content="{snippet_description}">', text, count=1, flags=re.IGNORECASE | re.DOTALL)
        text = re.sub(r'<meta name="twitter:title" content=".*?">', f'<meta name="twitter:title" content="{snippet_title}">', text, count=1, flags=re.IGNORECASE | re.DOTALL)
        text = re.sub(r'<meta name="twitter:description" content=".*?">', f'<meta name="twitter:description" content="{snippet_description}">', text, count=1, flags=re.IGNORECASE | re.DOTALL)
        text = text.replace('<h1>Born in 1965?<br><span>Age in 2026, Days Old &amp; Gen X Facts</span></h1>', '<h1>1965 to 2026 Age:<br><span>60 or 61 Years Old</span></h1>', 1)
        text = text.replace('<p>Exact age calculation for anyone born in 1965 — years, months, days, and hours.</p>', '<p>See the direct 1965-to-2026 answer first, then calculate your exact age from your complete birth date.</p>', 1)
        text = text.replace('<div class="updated">Updated for 2026</div>', '<div class="updated">Last reviewed July 30, 2026</div>', 1)

    if path.as_posix().endswith('born-in-1961/index.html'):
        snippet_title = '1961 to 2026 Age: 64 or 65 + Exact Calculator'
        snippet_description = 'From 1961 to 2026 is 65 years. If you were born in 1961, you are 64 before your birthday and 65 after it. Calculate your exact age.'
        text = re.sub(r'<title>.*?</title>', f'<title>{snippet_title}</title>', text, count=1, flags=re.IGNORECASE | re.DOTALL)
        text = re.sub(r'<meta name="description" content=".*?">', f'<meta name="description" content="{snippet_description}">', text, count=1, flags=re.IGNORECASE | re.DOTALL)
        text = re.sub(r'<meta property="og:title" content=".*?">', f'<meta property="og:title" content="{snippet_title}">', text, count=1, flags=re.IGNORECASE | re.DOTALL)
        text = re.sub(r'<meta property="og:description" content=".*?">', f'<meta property="og:description" content="{snippet_description}">', text, count=1, flags=re.IGNORECASE | re.DOTALL)
        text = re.sub(r'<meta name="twitter:title" content=".*?">', f'<meta name="twitter:title" content="{snippet_title}">', text, count=1, flags=re.IGNORECASE | re.DOTALL)
        text = re.sub(r'<meta name="twitter:description" content=".*?">', f'<meta name="twitter:description" content="{snippet_description}">', text, count=1, flags=re.IGNORECASE | re.DOTALL)
        text = text.replace('<h1>Born in 1961?<br><span>Age in 2026, Days Old &amp; Baby Boomer Facts</span></h1>', '<h1>1961 to 2026 Age:<br><span>64 or 65 Years Old</span></h1>', 1)
        text = text.replace('<p>Exact age calculation for anyone born in 1961 — years, months, days, and hours.</p>', '<p>See the direct 1961-to-2026 answer first, then calculate your exact age from your complete birth date.</p>', 1)
        text = text.replace('<div class="updated">Updated for 2026</div>', '<div class="updated">Last reviewed July 30, 2026</div>', 1)

    if path.as_posix().endswith('born-in-1962/index.html'):
        snippet_title = '1962 to 2026 Age: 63 or 64 + Exact Calculator'
        snippet_description = 'From 1962 to 2026 is 64 years. If you were born in 1962, you are 63 before your birthday and 64 after it. Calculate your exact age.'
        text = re.sub(r'<title>.*?</title>', f'<title>{snippet_title}</title>', text, count=1, flags=re.IGNORECASE | re.DOTALL)
        text = re.sub(r'<meta name="description" content=".*?">', f'<meta name="description" content="{snippet_description}">', text, count=1, flags=re.IGNORECASE | re.DOTALL)
        text = re.sub(r'<meta property="og:title" content=".*?">', f'<meta property="og:title" content="{snippet_title}">', text, count=1, flags=re.IGNORECASE | re.DOTALL)
        text = re.sub(r'<meta property="og:description" content=".*?">', f'<meta property="og:description" content="{snippet_description}">', text, count=1, flags=re.IGNORECASE | re.DOTALL)
        text = re.sub(r'<meta name="twitter:title" content=".*?">', f'<meta name="twitter:title" content="{snippet_title}">', text, count=1, flags=re.IGNORECASE | re.DOTALL)
        text = re.sub(r'<meta name="twitter:description" content=".*?">', f'<meta name="twitter:description" content="{snippet_description}">', text, count=1, flags=re.IGNORECASE | re.DOTALL)
        text = text.replace('<h1>Born in 1962?<br><span>Age in 2026, Days Old &amp; Baby Boomer Facts</span></h1>', '<h1>1962 to 2026 Age:<br><span>63 or 64 Years Old</span></h1>', 1)
        text = text.replace('<p>Exact age calculation for anyone born in 1962 — years, months, days, and hours.</p>', '<p>See the direct 1962-to-2026 answer first, then calculate your exact age from your complete birth date.</p>', 1)
        text = text.replace('<div class="updated">Updated for 2026</div>', '<div class="updated">Last reviewed July 31, 2026</div>', 1)

    if 'id="qac-hide-ad-placeholders"' not in text and "</head>" in text:
        text = text.replace("</head>", ad_placeholder_style + "\n</head>", 1)

    if not set(path.parts).intersection({'numerology-calculator','angel-numbers','love-compatibility-calculator','daily-numerology','destiny-matrix-calculator','name-numerology-calculator','magical-card','make-a-wish','how-to-calculate-your-personal-year-number-for-2027','morning-and-evening-mantras'}) and 'id="qac-ga4"' not in text and measurement_id not in text and "</head>" in text:
        text = text.replace("</head>", analytics_tag + "\n</head>", 1)

    if path.as_posix() == 'public/index.html':
        if 'id="qac-homepage-schema"' not in text and "</head>" in text:
            text = text.replace("</head>", homepage_schema + "\n</head>", 1)
        if 'id="qac-featured-tools-style"' not in text and "</head>" in text:
            text = text.replace("</head>", homepage_featured_style + "\n</head>", 1)
        if 'id="qac-featured-tools"' not in text:
            footer_marker = '<footer>'
            if footer_marker in text:
                text = text.replace(footer_marker, homepage_featured_section + "\n\n  " + footer_marker, 1)
            else:
                text = text.replace('</body>', homepage_featured_section + '\n</body>', 1)

    title_match = re.search(r'<title>(.*?)</title>', text, re.IGNORECASE | re.DOTALL)
    description_match = re.search(r'<meta\s+name=["\']description["\']\s+content=["\'](.*?)["\']\s*/?>', text, re.IGNORECASE | re.DOTALL)
    canonical_match = re.search(r'<link\s+rel=["\']canonical["\']\s+href=["\'](.*?)["\']\s*/?>', text, re.IGNORECASE | re.DOTALL)

    page_title = re.sub(r'\s+', ' ', title_match.group(1)).strip() if title_match else 'QuickAgeCalc'
    page_description = re.sub(r'\s+', ' ', description_match.group(1)).strip() if description_match else 'Free online age and date calculators.'
    page_url = canonical_match.group(1).strip() if canonical_match else 'https://quickagecalc.com/'

    text = text.replace(
        '<meta name="twitter:card" content="summary">',
        '<meta name="twitter:card" content="summary_large_image">'
    )

    tags = []
    if 'property="og:site_name"' not in text:
        tags.append('<meta property="og:site_name" content="QuickAgeCalc">')
    if 'property="og:type"' not in text:
        tags.append('<meta property="og:type" content="website">')
    if 'property="og:title"' not in text:
        tags.append(f'<meta property="og:title" content="{escape(page_title, quote=True)}">')
    if 'property="og:description"' not in text:
        tags.append(f'<meta property="og:description" content="{escape(page_description, quote=True)}">')
    if 'property="og:url"' not in text:
        tags.append(f'<meta property="og:url" content="{escape(page_url, quote=True)}">')
    if 'property="og:image"' not in text:
        tags.extend([
            f'<meta property="og:image" content="{image_url}">',
            '<meta property="og:image:type" content="image/jpeg">',
            '<meta property="og:image:width" content="400">',
            '<meta property="og:image:height" content="210">',
            '<meta property="og:image:alt" content="QuickAgeCalc free age and date calculators">',
        ])
    if 'name="twitter:card"' not in text:
        tags.append('<meta name="twitter:card" content="summary_large_image">')
    if 'name="twitter:title"' not in text:
        tags.append(f'<meta name="twitter:title" content="{escape(page_title, quote=True)}">')
    if 'name="twitter:description"' not in text:
        tags.append(f'<meta name="twitter:description" content="{escape(page_description, quote=True)}">')
    if 'name="twitter:image"' not in text:
        tags.append(f'<meta name="twitter:image" content="{image_url}">')
    if 'name="twitter:image:alt"' not in text:
        tags.append('<meta name="twitter:image:alt" content="QuickAgeCalc free age and date calculators">')
    if tags and "</head>" in text:
        text = text.replace("</head>", "\n".join(tags) + "\n</head>", 1)

    # Load shared navigation on every public site page, including legacy pages.
    if '</body>' in text.lower() and not re.search(r'<script\b[^>]*\bsrc=["\'](?:/|https://quickagecalc\.com/)nav\.js(?:\?[^"\']*)?["\']', text, re.IGNORECASE):
        text = re.sub(r'</body>', '<script src="/nav.js" defer></script>\n</body>', text, count=1, flags=re.IGNORECASE)

    path.write_text(text, encoding="utf-8")
PY

python scripts/generate_social_images.py public

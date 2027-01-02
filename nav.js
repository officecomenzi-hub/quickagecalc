// QuickAgeCalc - Global Navigation
// Edit this file when adding a primary tool. It safely runs after the page body exists.

(function () {
  function addContextualBirthYearLinks(current) {
    var yearMatch = current.match(/^\/born-in(?:\/|-)(196\d)\/$/);
    if (!yearMatch) return;
    if (document.getElementById('qac-contextual-tools')) return;

    var birthYear = yearMatch[1];
    var generationLabel = parseInt(birthYear, 10) <= 1964 ? 'Baby Boomer' : 'Generation X';
    var section = document.createElement('section');
    section.id = 'qac-contextual-tools';
    section.className = 'card qac-contextual-tools';
    section.setAttribute('aria-labelledby', 'qac-contextual-tools-title');
    section.innerHTML = '<h2 id="qac-contextual-tools-title">Explore More About Your Age</h2>' +
      '<p>Use these related pages to compare nearby birth years, check another year, and confirm your generation.</p>' +
      '<div class="qac-contextual-grid">' +
        '<a href="/born-in-the-1960s/"><strong>1960s Age Guide</strong><span>Compare ages in 2026 for every birth year from 1960 to 1969.</span></a>' +
        '<a href="/age-in-any-year/"><strong>Age in Any Year</strong><span>See how old someone born in ' + birthYear + ' was or will be in any year.</span></a>' +
        '<a href="/what-generation-am-i/"><strong>What Generation Am I?</strong><span>Confirm the ' + generationLabel + ' range and nearby cutoff years.</span></a>' +
        '<a href="/age-questions/"><strong>Age Questions & Answers</strong><span>Find quick answers and the best calculator for common age questions.</span></a>' +
      '</div>';

    var firstContentCard = document.querySelector('.card.content');
    var yearNav = document.querySelector('.year-nav');
    if (firstContentCard && firstContentCard.parentNode) {
      firstContentCard.insertAdjacentElement('afterend', section);
    } else if (yearNav && yearNav.parentNode) {
      yearNav.insertAdjacentElement('afterend', section);
    }
  }

  function addDecadeNavigation(current) {
    var yearMatch = current.match(/^\/born-in(?:\/|-)(19[6-9]\d|200\d)\/$/);
    var hubMatch = current.match(/^\/born-in-the-(1960s|1970s|1980s|1990s|2000s)\/$/);
    var isBirthYearIndex = current === '/born-in-year/';
    if (!yearMatch && !hubMatch && !isBirthYearIndex) return;
    if (document.getElementById('qac-decade-navigation')) return;

    var activeDecade = '';
    var intro = 'Open a decade guide to compare ages in 2026 and reach every individual birth-year calculator.';
    if (yearMatch) {
      var birthYear = parseInt(yearMatch[1], 10);
      activeDecade = String(Math.floor(birthYear / 10) * 10) + 's';
      intro = 'Born in ' + birthYear + '? Open the ' + activeDecade + ' guide or compare nearby birth-year decades.';
    } else if (hubMatch) {
      activeDecade = hubMatch[1];
      intro = 'Compare this decade with nearby birth-year guides and open the central age-by-year index.';
    }

    var decades = ['1960s', '1970s', '1980s', '1990s', '2000s'];
    var links = decades.map(function (decade) {
      var activeClass = decade === activeDecade ? ' class="active"' : '';
      return '<a href="/born-in-the-' + decade + '/"' + activeClass + '><strong>' + decade + '</strong><span>Age by year and generation</span></a>';
    }).join('');

    var section = document.createElement('section');
    section.id = 'qac-decade-navigation';
    section.className = 'card qac-decade-navigation';
    section.setAttribute('aria-labelledby', 'qac-decade-navigation-title');
    section.innerHTML = '<h2 id="qac-decade-navigation-title">Browse Birth-Year Decades</h2>' +
      '<p>' + intro + '</p>' +
      '<div class="qac-decade-grid">' + links +
        '<a href="/born-in-year/"><strong>All years</strong><span>1960 through 2026</span></a>' +
      '</div>';

    var firstContentCard = document.querySelector('.card.content');
    var hero = document.querySelector('.hero');
    var firstCard = document.querySelector('.card');
    if (yearMatch && firstContentCard && firstContentCard.parentNode) {
      firstContentCard.insertAdjacentElement('afterend', section);
    } else if (hero && hero.parentNode) {
      hero.insertAdjacentElement('afterend', section);
    } else if (firstCard && firstCard.parentNode) {
      firstCard.parentNode.insertBefore(section, firstCard);
    }
  }

  function addLastReviewedNote(current) {
    var reviewedPages = {
      '/': { iso: '2026-07-25', label: 'July 25, 2026' },
      '/age-in-any-year/': { iso: '2026-07-28', label: 'July 28, 2026' },
      '/what-year-was-i-born/': { iso: '2026-07-18', label: 'July 18, 2026' },
      '/what-generation-am-i/': { iso: '2026-07-28', label: 'July 28, 2026' },
      '/age-questions/': { iso: '2026-07-28', label: 'July 28, 2026' },
      '/born-in-year/': { iso: '2026-08-09', label: 'August 9, 2026' }
    };
    var review = reviewedPages[current];
    if (!review || document.getElementById('qac-last-reviewed')) return;
    var heading = document.querySelector('h1');
    if (!heading) return;
    var note = document.createElement('p');
    note.id = 'qac-last-reviewed';
    note.className = 'qac-last-reviewed';
    note.innerHTML = 'Last reviewed: <time datetime="' + review.iso + '">' + review.label + '</time>';
    heading.insertAdjacentElement('afterend', note);
  }

  function addDogAgeMethodologyNote(current) {
    if (current !== '/dog-age/' || document.getElementById('qac-dog-age-methodology')) return;
    var existingMethodology = Array.prototype.some.call(document.querySelectorAll('h2'), function (heading) {
      return heading.textContent.trim() === 'Methodology & Sources' || heading.textContent.trim() === 'Sources & Methodology';
    });
    if (existingMethodology) return;
    var contentCard = document.querySelector('.card.content');
    if (!contentCard || !contentCard.parentNode) return;

    var note = document.createElement('section');
    note.id = 'qac-dog-age-methodology';
    note.className = 'card qac-source-note';
    note.setAttribute('aria-labelledby', 'qac-dog-age-methodology-title');
    note.innerHTML = '<h2 id="qac-dog-age-methodology-title">Sources & Methodology</h2>' +
      '<p>Dog-to-human age conversions are approximate comparisons, not medical equivalents. Dogs mature quickly early in life, and aging varies with body size, breed, health and individual lifespan.</p>' +
      '<ul>' +
        '<li><a href="https://www.aaha.org/resources/life-stage-canine-2019/" target="_blank" rel="noopener noreferrer">AAHA Canine Life Stage Guidelines</a> — veterinary guidance emphasizes individualized life stages and considers age, size, breed and lifestyle.</li>' +
        '<li><a href="https://pubmed.ncbi.nlm.nih.gov/23535614/" target="_blank" rel="noopener noreferrer">Kraus et al., The American Naturalist</a> — research across dog breeds found a strong relationship between larger body size, faster aging and shorter lifespan.</li>' +
      '</ul>' +
      '<p class="qac-source-note-small">QuickAgeCalc uses a practical size-adjusted comparison table for general context. For an individual dog’s health, life stage or senior-care decisions, ask a veterinarian.</p>';
    contentCard.insertAdjacentElement('afterend', note);
  }

  function addSharePanel() {
    if (document.getElementById('qac-share-panel')) return;
    var footer = document.querySelector('.qac-global-footer') || document.querySelector('footer');
    if (!footer || !footer.parentNode) return;

    // Birthday receipts carry private session/access data in the URL fragment.
    var birthdayCard = /^\/birthday-in-numbers\/magical-card(?:\/|\/index\.html)?$/.test(window.location.pathname);
    if (birthdayCard && window.location.hash) return;
    var shareUrl = birthdayCard ? window.location.origin + '/birthday-in-numbers/magical-card/' : window.location.href;
    var pageUrl = encodeURIComponent(shareUrl);
    var pageTitle = encodeURIComponent(document.title);
    var panel = document.createElement('section');
    panel.id = 'qac-share-panel';
    panel.className = 'qac-share-panel';
    panel.setAttribute('aria-label', 'Share this page');
    panel.innerHTML = '<span class="qac-share-label">Share this page</span>' +
      '<div class="qac-share-buttons">' +
        '<a class="qac-share-button" target="_blank" rel="noopener noreferrer" href="https://www.facebook.com/sharer/sharer.php?u=' + pageUrl + '">Facebook</a>' +
        '<a class="qac-share-button" target="_blank" rel="noopener noreferrer" href="https://www.linkedin.com/sharing/share-offsite/?url=' + pageUrl + '">LinkedIn</a>' +
        '<a class="qac-share-button" target="_blank" rel="noopener noreferrer" href="https://twitter.com/intent/tweet?url=' + pageUrl + '&text=' + pageTitle + '">X</a>' +
        '<a class="qac-share-button" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=' + pageTitle + '%20' + pageUrl + '">WhatsApp</a>' +
        '<a class="qac-share-button" href="mailto:?subject=' + pageTitle + '&body=' + pageUrl + '">Email</a>' +
        '<button class="qac-share-button qac-native-share" type="button" hidden>Share…</button>' +
      '</div>';
    footer.parentNode.insertBefore(panel, footer);

    var nativeButton = panel.querySelector('.qac-native-share');
    if (nativeButton && navigator.share) {
      nativeButton.hidden = false;
      nativeButton.addEventListener('click', function () {
        navigator.share({ title: document.title, url: shareUrl }).catch(function () {});
      });
    }
  }

  function initQuickAgeCalcNavigation() {

    var ageTools = [
      ['/#age-calculator', 'Exact Age Calculator'], ['/date-difference/', 'Date Difference'],
      ['/birthday-countdown/', 'Birthday Countdown'], ['/age-difference/', 'Age Difference'],
      ['/age-in-any-year/', 'Age in Any Year'], ['/born-in-year/', 'Birth Year Guides'],
      ['/what-year-was-i-born/', 'Birth Year Calculator'], ['/what-generation-am-i/', 'Generation Calculator'],
      ['/retirement-calculator/', 'Retirement Calculator'], ['/pregnancy-due-date/', 'Pregnancy Due Date'],
      ['/dog-age/', 'Dog Age'], ['/cat-age/', 'Cat Age'], ['/age-questions/', 'Age Questions']
    ];
    var numerologyTools = [
      ['/make-a-wish/', 'Free 2027 Mantra'], ['/numerology-calculator/', 'Numerology 2027'], ['/angel-numbers/', 'Angel Numbers'],
      ['/love-compatibility-calculator/', 'Love Compatibility'], ['/daily-numerology/', 'Daily Numerology'],
      ['/destiny-matrix-calculator/', 'Destiny Matrix'], ['/name-numerology-calculator/', 'Name Numerology'],
      ['/how-to-calculate-your-personal-year-number-for-2027/', '2027 Personal Year Guide'], ['/morning-and-evening-mantras/', 'Morning & Evening Mantras']
    ];
    var current = window.location.pathname.replace(/\/?$/, '/');
    function active(href) { return href === '/' ? current === '/' : current.startsWith(href); }
    function link(tool) {
      return '<a href="' + tool[0] + '"' + (active(tool[0]) ? ' class="active"' : '') + (current === tool[0] ? ' aria-current="page"' : '') + '>' + tool[1] + '</a>';
    }
    function group(label, tools) {
      return '<details class="qac-menu-group"><summary' + (tools.some(function(t){return active(t[0]);}) ? ' class="active"' : '') + '>' + label + '</summary><div class="qac-menu-links">' + tools.map(link).join('') + '</div></details>';
    }
    var headerHTML = '<header class="qac-global-header"><div class="qac-header-inner"><a class="logo" href="/"><span>Quick</span>AgeCalc</a><nav aria-label="Main navigation">' +
      link(['/', 'Home']) + group('Numerology', numerologyTools.filter(function(t){return t[0] !== '/make-a-wish/';})) +
      link(['/make-a-wish/', 'Free 2027 Mantra']) + link(['/birthday-in-numbers/magical-card/', 'Magical Birthday Card']) +
      link(['/affiliates/', 'Affiliate Program']) + '<a class="qac-destiny-cta" href="/numerology-calculator/#purchase">2027 Destiny Code</a>' +
      group('Age &amp; Date Tools', ageTools) + '</nav></div></header>';
    var year = new Date().getFullYear();
    var footerHTML = '<footer class="qac-global-footer"><div class="qac-footer-inner">' +
      '<div class="qac-footer-grid"><div><strong>QuickAgeCalc</strong><p>Free online age, date and numerology tools.</p></div>' +
      '<div><strong>Age &amp; Date Tools</strong>' + ageTools.slice(0,8).map(link).join('') + '</div>' +
      '<div><strong>Numerology</strong>' + numerologyTools.map(link).join('') + '</div></div>' +
      '<p class="qac-footer-legal">© ' + year + ' QuickAgeCalc · <a href="/privacy/">Privacy Policy</a> · <a href="/about/">About</a> · <a href="/contact/">Contact</a> · <a href="/affiliates/">Affiliate Program</a></p>' +
      '<p class="qac-social-links"><a href="https://www.facebook.com/quickagecalc/" target="_blank" rel="noopener noreferrer">Facebook</a> · <a href="https://www.instagram.com/quickagecalc/" target="_blank" rel="noopener noreferrer">Instagram</a> · <a href="https://www.youtube.com/@quickagecalc" target="_blank" rel="noopener noreferrer">YouTube</a></p>' +
      '<p class="qac-footer-note">Numerology is for entertainment and self-reflection only. For information about data processing, see our <a href="/privacy/">Privacy Policy</a>.</p></div></footer>';

    var style = document.createElement('style');
    style.textContent = '.qac-global-header{background:#fff;border-bottom:1px solid #e2e6ea;padding:14px 0;margin-bottom:32px}.qac-header-inner{max-width:980px;margin:0 auto;padding:0 20px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px}.qac-global-header .logo{font-family:"Playfair Display",serif;font-size:1.3rem;color:#2563eb;text-decoration:none}.qac-global-header .logo span{color:#1a202c}.qac-global-header nav{display:flex;gap:4px;flex-wrap:wrap}.qac-global-header nav a{font-size:12px;color:#6b7280;text-decoration:none;padding:6px 8px;border-radius:6px;transition:background .2s,color .2s;white-space:nowrap}.qac-global-header nav a:hover,.qac-global-header nav a.active{background:#eff6ff;color:#2563eb}.qac-global-header nav a.active{font-weight:700}.qac-global-footer{text-align:center;padding:28px 20px;font-size:13px;color:#6b7280;border-top:1px solid #e2e6ea;margin-top:0}.qac-global-footer a{color:#6b7280;text-decoration:none}.qac-global-footer a:hover{color:#2563eb}.qac-social-links{margin:10px 0 0}.qac-footer-note{margin-top:8px}.qac-share-panel{max-width:980px;margin:30px auto 0;padding:20px;text-align:center;border-top:1px solid #e2e6ea}.qac-share-label{display:block;font-size:13px;font-weight:700;color:#374151;margin-bottom:10px}.qac-share-buttons{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}.qac-share-button{display:inline-flex;align-items:center;justify-content:center;min-height:36px;padding:8px 12px;border:1px solid #dbe3ec;border-radius:8px;background:#fff;color:#2563eb!important;font:600 12px/1.2 Arial,sans-serif;text-decoration:none;cursor:pointer}.qac-share-button:hover{background:#eff6ff;border-color:#93c5fd}.qac-last-reviewed{display:inline-block;margin:8px 0 0;padding:6px 10px;border:1px solid #bfdbfe;border-radius:999px;background:#eff6ff;color:#1e40af;font-size:12px;font-weight:700;line-height:1.3}.qac-source-note h2{font-family:"Playfair Display",serif;font-size:1.35rem;margin-bottom:10px}.qac-source-note p,.qac-source-note li{font-size:14px;line-height:1.7;color:#374151}.qac-source-note ul{margin:12px 0 12px 20px}.qac-source-note li{margin-bottom:8px}.qac-source-note a{color:#2563eb}.qac-source-note-small{color:#6b7280!important;font-size:13px!important}.ad-slot{display:none!important;height:0!important;margin:0!important;padding:0!important;border:0!important;overflow:hidden!important}.qac-contextual-tools h2,.qac-decade-navigation h2{font-family:"Playfair Display",serif;font-size:1.35rem;margin-bottom:8px}.qac-contextual-tools>p,.qac-decade-navigation>p{font-size:14px;line-height:1.65;color:#6b7280;margin-bottom:14px}.qac-contextual-grid,.qac-decade-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.qac-contextual-grid a,.qac-decade-grid a{display:block;border:1px solid #e2e6ea;border-radius:10px;padding:14px;text-decoration:none;color:#1a202c;background:#f7f8fa}.qac-contextual-grid a:hover,.qac-decade-grid a:hover,.qac-decade-grid a.active{border-color:#2563eb;background:#eff6ff}.qac-contextual-grid strong,.qac-decade-grid strong{display:block;font-size:14px;margin-bottom:4px}.qac-contextual-grid span,.qac-decade-grid span{display:block;font-size:12px;line-height:1.5;color:#6b7280}@media(max-width:760px){.qac-header-inner{justify-content:center}.qac-global-header .logo{width:100%;text-align:center}.qac-global-header nav{justify-content:center}}@media(max-width:540px){.qac-contextual-grid,.qac-decade-grid{grid-template-columns:1fr}.qac-share-buttons{gap:6px}.qac-share-button{flex:1 1 42%}}';
    style.textContent += ".qac-global-header{position:relative;z-index:20;color:#1a202c;background:#fff}.qac-global-header .qac-header-inner{max-width:1120px;gap:12px;padding:0 20px}.qac-global-header nav{align-items:center;gap:8px;overflow:visible}.qac-global-header nav>a,.qac-global-header summary{font:600 14px/1.4 Arial,sans-serif;padding:10px 12px;color:#374151;border-radius:8px;cursor:pointer}.qac-global-header summary:hover,.qac-global-header summary.active{background:#eff6ff;color:#2563eb}.qac-global-header .qac-menu-group{position:relative;margin:0;padding:0;background:transparent;border:0;box-shadow:none;width:auto}.qac-global-header .qac-menu-links{position:absolute;top:100%;left:0;min-width:220px;max-height:65vh;overflow:auto;background:white;border:1px solid #e2e6ea;border-radius:10px;padding:6px;box-shadow:0 8px 24px #0002;z-index:30}.qac-global-header .qac-menu-links a{display:block;white-space:normal;padding:10px;font-size:13px}.qac-global-header nav .qac-destiny-cta{background:#6940bb;color:white!important}.qac-global-header nav .qac-destiny-cta:hover{background:#543099}.qac-global-footer{background:#151427;color:#d4d1e4;padding:32px 20px;text-align:center;clear:both}.qac-global-footer .qac-footer-inner{max-width:1060px;margin:auto}.qac-global-footer .qac-footer-grid{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:24px;text-align:left;padding-bottom:24px}.qac-global-footer .qac-footer-grid strong{display:block;color:white;margin-bottom:10px;font-size:15px}.qac-global-footer .qac-footer-grid a{display:block;margin:6px 0}.qac-global-footer a{color:#e0ddf4;text-decoration:none}.qac-global-footer a:hover,.qac-global-footer a:focus-visible{color:white;text-decoration:underline}.qac-global-footer .qac-footer-legal{border-top:1px solid #414052;padding-top:18px}.qac-global-footer p{line-height:1.65;color:#d4d1e4}.qac-global-header :focus-visible,.qac-global-footer :focus-visible{outline:2px solid #8b5cf6;outline-offset:3px}@media(max-width:760px){.qac-global-header .qac-header-inner{justify-content:center}.qac-global-header nav{justify-content:center;width:100%;gap:3px}.qac-global-header nav>a,.qac-global-header summary{font-size:12px;padding:8px}.qac-global-header .qac-menu-links{left:50%;transform:translateX(-50%);min-width:180px;max-width:85vw}.qac-global-footer .qac-footer-grid{grid-template-columns:1fr 1fr;gap:16px}.qac-global-footer .qac-footer-grid>div:first-child{grid-column:1/-1}}";
    style.textContent += ".qac-global-header nav .qac-destiny-cta{background:#e8c986;color:#211936!important}.qac-global-header nav .qac-destiny-cta:hover{background:#f4dca6}.qac-global-header nav>.qac-menu-group:last-child .qac-menu-links{left:auto;right:0}@media(max-width:760px){.qac-global-header nav>.qac-menu-group:last-child .qac-menu-links{left:50%;right:auto}}";
    document.head.appendChild(style);

    var header = document.querySelector('header');
    var footer = document.querySelector('footer');
    if (header) header.outerHTML = headerHTML;
    else document.body.insertAdjacentHTML('afterbegin', headerHTML);
    if (footer) footer.outerHTML = footerHTML;
    else document.body.insertAdjacentHTML('beforeend', footerHTML);
    var groups = document.querySelectorAll('.qac-menu-group');
    groups.forEach(function (menu) {
      menu.addEventListener('toggle', function () {
        if (menu.open) groups.forEach(function (other) { if (other !== menu) other.open = false; });
      });
      menu.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') { menu.open = false; menu.querySelector('summary').focus(); }
      });
    });
    document.addEventListener('click', function(e) {
      groups.forEach(function(menu) { if (!menu.contains(e.target)) menu.open = false; });
    });

    addLastReviewedNote(current);
    addDogAgeMethodologyNote(current);
    addDecadeNavigation(current);
    addContextualBirthYearLinks(current);
    addSharePanel();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initQuickAgeCalcNavigation, { once: true });
  } else {
    initQuickAgeCalcNavigation();
  }
})();

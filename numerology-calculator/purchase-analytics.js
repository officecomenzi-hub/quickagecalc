(() => {
  const measurementId = "G-M2VQC91TBY";
  const preference = "qac_numerology_analytics";
  const receipt = /\/(?:success|order)(?:\.html)?\/?$/.test(location.pathname);
  let choice;
  let loaded = false;

  if (location.hostname !== "quickagecalc.com") return;
  try {
    choice = localStorage.getItem(preference);
  } catch {
    // The preference can still be applied to this page if storage is blocked.
  }

  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }

  function consent(value) {
    return {
      analytics_storage: value,
      ad_storage: value,
      ad_user_data: value,
      ad_personalization: "denied",
    };
  }

  function enableAnalytics() {
    if (loaded) return;
    gtag("consent", "default", consent("denied"));
    gtag("consent", "update", consent("granted"));
    gtag("js", new Date());

    // Strip order links and allow only campaign parameters on public landing pages.
    const page = new URL(location.pathname, location.origin);
    if (!receipt) {
      const current = new URL(location.href);
      for (const name of ["gclid", "gbraid", "wbraid", "utm_source", "utm_medium", "utm_campaign", "utm_id", "utm_content", "utm_term"]) {
        const value = current.searchParams.get(name);
        if (value) page.searchParams.set(name, value);
      }
    }
    gtag("config", measurementId, {
      page_location: page.href,
      send_page_view: !receipt,
      ...(receipt ? { ignore_referrer: true } : {}),
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + measurementId;
    document.head.append(script);
    loaded = true;
  }

  window.qacPurchaseAnalytics = {
    track(purchase) {
      if (choice !== "allow" || !purchase) return;
      enableAnalytics();
      gtag("event", "purchase", { ...purchase, send_to: measurementId });
    },
  };
  if (receipt) return;
  if (choice === "allow") enableAnalytics();

  const prompt = document.createElement("aside");
  prompt.setAttribute("aria-label", "Analytics preferences");
  prompt.style.cssText = "max-width:980px;margin:12px auto;padding:12px 20px;font-size:.95rem";
  const description = document.createElement("span");
  description.textContent = "Allow Google Analytics to measure visits and which ads lead to purchases? ";
  const allow = document.createElement("button");
  allow.type = "button";
  allow.textContent = "Allow analytics";
  const decline = document.createElement("button");
  decline.type = "button";
  decline.textContent = "Continue without analytics";
  decline.style.marginLeft = "8px";
  prompt.append(description, allow, decline);
  prompt.hidden = Boolean(choice);
  (document.querySelector("[data-analytics-anchor]") || document.querySelector("main")).before(prompt);

  const settings = document.createElement("button");
  settings.type = "button";
  settings.textContent = "Analytics settings";
  settings.onclick = () => {
    prompt.hidden = false;
    allow.focus();
    prompt.scrollIntoView({ block: "nearest" });
  };
  (document.querySelector("footer") || document.querySelector("main")).append(" ", settings);

  function choose(value) {
    choice = value;
    try {
      localStorage.setItem(preference, value);
    } catch {
      // Analytics still respects the choice on the current page.
    }
    if (loaded) gtag("consent", "update", consent(value === "allow" ? "granted" : "denied"));
    else if (value === "allow") enableAnalytics();
    prompt.hidden = true;
    settings.focus({ preventScroll: true });
  }
  allow.onclick = () => choose("allow");
  decline.onclick = () => choose("decline");
})();

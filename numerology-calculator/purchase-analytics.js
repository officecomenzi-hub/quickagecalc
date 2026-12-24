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

  // Keep the consent choice visible without pushing the mobile hero below the fold.
  // Local storage, default-denied tracking, and the two choices remain unchanged.
  const prompt = document.createElement("aside");
  prompt.setAttribute("aria-label", "Analytics preferences");
  prompt.style.cssText = "box-sizing:border-box;position:fixed;z-index:1000;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom, 0px));max-width:520px;margin:0 auto;padding:12px;background:#fff;color:#272336;border:1px solid #ddd7e5;border-radius:12px;box-shadow:0 6px 24px #100b2033;font:14px/1.35 system-ui,sans-serif;text-align:left";
  const description = document.createElement("span");
  description.textContent = "Allow Google Analytics to measure visits and ad performance?";
  description.style.cssText = "display:block;margin:0 0 9px;color:#272336;font:14px/1.35 system-ui,sans-serif";
  const actions = document.createElement("div");
  actions.style.cssText = "display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px";
  const buttonStyle = "box-sizing:border-box;width:100%;min-width:0;min-height:44px;margin:0;padding:7px 8px;border:1px solid #77698b;border-radius:7px;background:#f8f6fb;color:#302641;font:600 13px/1.2 system-ui,sans-serif;cursor:pointer;white-space:normal;overflow-wrap:anywhere";
  const allow = document.createElement("button");
  allow.type = "button";
  allow.textContent = "Allow analytics";
  allow.style.cssText = buttonStyle;
  const decline = document.createElement("button");
  decline.type = "button";
  decline.textContent = "Continue without analytics";
  decline.style.cssText = buttonStyle;
  // Match keyboard focus on both controls, independent of the page's product theme.
  for (const button of [allow, decline]) {
    button.onfocus = () => { button.style.outline = "2px solid #5b4088"; button.style.outlineOffset = "2px"; };
    button.onblur = () => { button.style.outline = ""; button.style.outlineOffset = ""; };
  }
  actions.append(allow, decline);
  prompt.append(description, actions);
  prompt.hidden = Boolean(choice);
  (document.querySelector("[data-analytics-anchor]") || document.querySelector("main")).before(prompt);

  const settings = document.createElement("button");
  settings.type = "button";
  settings.textContent = "Analytics settings";
  settings.style.cssText = "display:inline-block;background:transparent;color:inherit;border:0;border-radius:4px;padding:4px 6px;margin:0;font:inherit;font-size:12px;text-decoration:underline;cursor:pointer";
  settings.onclick = () => {
    prompt.hidden = false;
    allow.focus({ preventScroll: true });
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

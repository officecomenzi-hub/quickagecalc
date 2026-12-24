import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../numerology-calculator/purchase-analytics.js", import.meta.url), "utf8");
const fixture = { transaction_id: "opaque", value: 7.99, currency: "USD", items: [] };

function page(url, consent) {
  const elements = [];
  const scripts = [];
  const dataLayer = [];
  const element = () => ({
    style: {},
    setAttribute() {},
    append() {},
    before() {},
    focus() {},
  });
  const doc = {
    createElement(tag) {
      const node = element();
      elements.push({ tag, node });
      return node;
    },
    querySelector: () => element(),
    head: { append: script => scripts.push(script) },
  };
  const window = { dataLayer };
  vm.runInNewContext(source, {
    document: doc,
    window,
    URL,
    location: new URL(url),
    localStorage: {
      getItem: () => consent,
      setItem: (_, value) => { consent = value; },
    },
  });
  return { elements, scripts, dataLayer, window };
}

const fresh = page("https://quickagecalc.com/love-compatibility-calculator/");
const prompt = fresh.elements.find(({ tag }) => tag === "aside").node;
const acceptButton = fresh.elements.find(({ node }) => node.textContent === "Allow analytics").node;
const declineButton = fresh.elements.find(({ node }) => node.textContent === "Continue without analytics").node;
assert.equal(prompt.hidden, false);
assert.match(prompt.style.cssText, /position:fixed/);
assert.match(prompt.style.cssText, /safe-area-inset-bottom/);
assert.equal(acceptButton.style.cssText, declineButton.style.cssText);
declineButton.onclick();
assert.equal(prompt.hidden, true);
assert.equal(fresh.scripts.length, 0);
fresh.elements.find(({ node }) => node.textContent === "Analytics settings").node.onclick();
assert.equal(prompt.hidden, false);
const remembered = page("https://quickagecalc.com/name-numerology-calculator/", "decline");
assert.equal(remembered.elements.find(({ tag }) => tag === "aside").node.hidden, true);
assert.equal(remembered.scripts.length, 0);

const landing = page("https://quickagecalc.com/numerology-calculator/?gclid=ad123&dob=2000-01-01");
assert.equal(landing.scripts.length, 0);
landing.elements.find(({ node }) => node.textContent === "Allow analytics").node.onclick();
assert.equal(landing.scripts.length, 1);
const config = landing.dataLayer.find(command => command[0] === "config")[2];
assert.equal(config.page_location, "https://quickagecalc.com/numerology-calculator/?gclid=ad123");
assert.equal(config.send_page_view, true);
assert.equal(config.ignore_referrer, undefined);
landing.elements.find(({ node }) => node.textContent === "Continue without analytics").node.onclick();
assert.equal(landing.dataLayer.at(-1)[2].analytics_storage, "denied");

for (const path of ["order.html", "success", "success.html"]) {
  const url = "https://quickagecalc.com/numerology-calculator/" + path + "?session_id=private#access=secret";
  const accepted = page(url, "allow");
  accepted.window.qacPurchaseAnalytics.track(null);
  assert.equal(accepted.scripts.length, 0);
  accepted.window.qacPurchaseAnalytics.track(fixture);
  assert.equal(accepted.scripts.length, 1);
  const event = accepted.dataLayer.find(command => command[0] === "event");
  const config = accepted.dataLayer.find(command => command[0] === "config")[2];
  assert.equal(config.send_page_view, false);
  assert.equal(config.ignore_referrer, true);
  assert.ok(!JSON.stringify(accepted.dataLayer).includes("private"));
  assert.ok(!JSON.stringify(accepted.dataLayer).includes("secret"));
  assert.equal(event[1], "purchase");
  assert.equal(event[2].transaction_id, "opaque");
  assert.equal(event[2].send_to, "G-M2VQC91TBY");

  for (const declined of ["decline", undefined]) {
    const visitor = page(url, declined);
    visitor.window.qacPurchaseAnalytics.track(fixture);
    assert.equal(visitor.dataLayer.length, 0);
    assert.equal(visitor.scripts.length, 0);
  }
}
console.log("Purchase analytics consent, attribution parameters, and receipt privacy tests passed");

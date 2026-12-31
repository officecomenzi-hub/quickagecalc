export const productIds = Object.freeze(["annual", "love", "matrix", "name"]);

const annualLivePrices = {
  launch: { id: "price_1UhYdoQuRZe2c5xENjCatoZo", amount: 799 },
  standard: { id: "price_1UhYeRQuRZe2c5xEBXcpCvhW", amount: 2900 },
  current: { id: "price_1UizRqQuRZe2c5xE6OTWFjak", amount: 1990 },
  newyear: { id: "price_1Uso4zQuRZe2c5xEwcuPGzjb", amount: 199 },
};
export const annualLivePrice = annualLivePrices.current;
export const newYearStart = Date.parse("2026-12-31T00:00:00Z");
export const newYearEnd = Date.parse("2027-01-01T05:00:00Z");
export function activeAnnualPeriod(now = Date.now()) {
  return now >= newYearStart && now < newYearEnd ? "newyear" : "current";
}
export function activeAnnualPrice(now = Date.now()) {
  return annualLivePrices[activeAnnualPeriod(now)];
}
// Stripe requires at least 30 minutes from creation; no new offer sessions
// are created after the deadline, but a checkout started late can finish shortly after.
export function promoSessionExpiry(now = Date.now()) {
  return Math.max(Math.floor(now / 1000) + 1860, newYearEnd / 1000);
}

export const annualLiveAmounts = new Map(
  Object.values(annualLivePrices).map(({ id, amount }) => [id, amount]),
);

const otherReports = {
  love: { id: "price_1UhYedQuRZe2c5xEYLvqRWa8", amount: 999 },
  matrix: { id: "price_1UhYeuQuRZe2c5xE6T3SmqwM", amount: 1499 },
  name: { id: "price_1UhYfaQuRZe2c5xEEzYFzKRg", amount: 499 },
};
const bundlePrices = {
  launch: { id: "price_1UhYfjQuRZe2c5xE8Z56lUij", amount: 2499 },
  current: { id: "price_1UizTGQuRZe2c5xEeorYft2h", amount: 3890 },
};

export function quoteCart(selection, period = "current") {
  if (
    !Object.hasOwn(annualLivePrices, period) ||
    !Array.isArray(selection) || selection.length < 1 || selection.length > productIds.length ||
    new Set(selection).size !== selection.length || selection.some(id => !productIds.includes(id))
  ) throw Error("Invalid selection");

  const catalog = { annual: annualLivePrices[period], ...otherReports };
  const products = productIds.filter(id => selection.includes(id));
  const items = products.map(id => ({ id, amount: catalog[id].amount }));
  const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
  const bundle = products.length === productIds.length && Object.hasOwn(bundlePrices, period);
  const total = bundle ? bundlePrices[period].amount : subtotal;
  return { products, currency: "usd", period, subtotal, total, discount: subtotal - total, bundle, items };
}

export function cartPriceIds(quote) {
  const { period } = quote;
  const catalog = { annual: annualLivePrices[period], ...otherReports };
  const entries = quote.bundle ? [["bundle", bundlePrices[period]]] : quote.products.map(id => [id, catalog[id]]);
  return entries.map(([id, entry]) => ({ id, price: entry.id, quantity: 1 }));
}

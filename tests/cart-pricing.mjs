import assert from "node:assert/strict";
import { quoteCart, cartPriceIds, productIds } from "../src/cart-pricing.js";

const periods = {
  current: { annual: 1990, bundle: 3890 },
  launch: { annual: 799, bundle: 2499 },
  standard: { annual: 2900, bundle: null },
};
for (const [period, amounts] of Object.entries(periods)) {
  for (let mask = 1; mask < 16; mask++) {
    const ids = productIds.filter((_, index) => mask & (1 << index));
    const quote = quoteCart(ids, period);
    const prices = { annual: amounts.annual, love: 999, matrix: 1499, name: 499 };
    const subtotal = ids.reduce((sum, id) => sum + prices[id], 0);
    const total = ids.length === 4 && amounts.bundle !== null ? amounts.bundle : subtotal;
    assert.equal(quote.subtotal, subtotal);
    assert.equal(quote.total, total);
    assert.equal(quote.discount, subtotal - total);
    assert.equal(cartPriceIds(quote).length, quote.bundle ? 1 : ids.length);
    assert.deepEqual(quoteCart([...ids].reverse(), period), quote);
  }
}
for (const bad of [[], ["annual", "annual"], ["bundle"], ["unknown"], null, "annual", ["annual", {}]]) {
  assert.throws(() => quoteCart(bad));
}
assert.throws(() => quoteCart(["annual"], "toString"));
assert.equal(quoteCart(productIds).discount, 1097);
assert.equal(cartPriceIds(quoteCart(["annual"]))[0].price, "price_1UizRqQuRZe2c5xE6OTWFjak");
assert.equal(cartPriceIds(quoteCart(productIds))[0].price, "price_1UizTGQuRZe2c5xEeorYft2h");
assert.equal(cartPriceIds(quoteCart(productIds, "launch"))[0].price, "price_1UhYfjQuRZe2c5xE8Z56lUij");
console.log("All cart combinations, current prices and previous price schedules passed");

assert.equal(quoteCart(['annual'],'newyear').total,199);
assert.equal(quoteCart(productIds,'newyear').total,3196);
assert.equal(cartPriceIds(quoteCart(['annual'],'newyear'))[0].price,'price_1Uso4zQuRZe2c5xEwcuPGzjb');

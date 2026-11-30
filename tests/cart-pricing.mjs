import assert from "node:assert/strict";
import {quoteCart,cartPriceIds,productIds,launchEnds} from "../src/cart-pricing.js";
const env={STRIPE_ANNUAL_LAUNCH_PRICE_ID:"price_annualLaunch",STRIPE_ANNUAL_STANDARD_PRICE_ID:"price_annualStandard",STRIPE_LOVE_PRICE_ID:"price_love",STRIPE_MATRIX_PRICE_ID:"price_matrix",STRIPE_NAME_PRICE_ID:"price_name",STRIPE_BUNDLE_PRICE_ID:"price_bundle"};
for(const now of [launchEnds-1,launchEnds,launchEnds+1])for(let mask=1;mask<16;mask++){
 const ids=productIds.filter((_,i)=>mask&(1<<i));
 const q=quoteCart(ids,now);
 const expected=ids.reduce((sum,id)=>sum+({annual:now<launchEnds?799:2900,love:999,matrix:1499,name:499}[id]),0);
 assert.equal(q.subtotal,expected);
 assert.equal(q.total,ids.length===4&&now<launchEnds?2499:expected);
 assert.equal(q.discount,q.subtotal-q.total);
 assert.equal(cartPriceIds(q,env).length,q.bundle?1:ids.length);
 assert.deepEqual(quoteCart([...ids].reverse(),now),q);
}
for(const bad of [[],["annual","annual"],["bundle"],["unknown"],null,"annual",["annual",{}]])assert.throws(()=>quoteCart(bad));
assert.throws(()=>cartPriceIds(quoteCart(["love"]),{}));
assert.equal(quoteCart(["annual","love","name"],launchEnds-1).total,2297);
assert.equal(quoteCart(productIds,launchEnds).total,5897);
console.log("All 15 cart combinations, launch boundary and Stripe price mapping passed");

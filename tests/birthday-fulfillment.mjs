import assert from "node:assert/strict";
import worker from "../worker.js";

const origin = "https://quickagecalc.com";
const sessionId = "cs_live_birthdayFixture";
const price = "price_birthdayFixture";
const env = {
  CHECKOUT_BIRTHDAY_LIVE_ENABLED: "true",
  STRIPE_BIRTHDAY_PRICE_ID: price,
  STRIPE_LIVE_SECRET_KEY: "sk_live_fixture",
  STRIPE_LIVE_WEBHOOK_SECRET: "whsec_birthday_fixture",
  RESEND_API_KEY: "re_fixture",
  REPORT_LINK_SECRET: "fixture-only-birthday-fulfillment-secret",
};
const dob = "1978-02-13";
const name = "Alex Test";
const message = "May your year shine! ✨";
const originalFetch = globalThis.fetch;
let stripeOrder;
let email;
let sendCount = 0;
globalThis.fetch = async (input, options) => {
  const url = new URL(input);
  if (url.hostname === "api.resend.com") {
    email = JSON.parse(options.body);
    assert.equal(options.headers["Idempotency-Key"], `birthday-destiny/${sessionId}`);
    sendCount++;
    return new Response(null, {status: 200});
  }
  assert.equal(url.hostname, "api.stripe.com");
  assert.equal(options.headers.Authorization, `Bearer ${env.STRIPE_LIVE_SECRET_KEY}`);
  if (url.pathname === "/v1/checkout/sessions") {
    assert.equal(options.body.get("managed_payments[enabled]"), "false");
    assert.equal(options.body.get("line_items[0][price]"), price);
    assert.equal(options.body.get("line_items[0][quantity]"), "1");
    assert.equal(options.body.get("success_url"), `${origin}/birthday-in-numbers/magical-card/#session_id={CHECKOUT_SESSION_ID}`);
    const metadata = Object.fromEntries([...options.body].filter(([key]) => key.startsWith("metadata[")).map(([key, value]) => [key.slice(9, -1), value]));
    assert.ok(metadata.qac_card_0);
    for (const value of [dob, name, message]) assert.ok(!JSON.stringify(metadata).includes(value));
    assert.ok(Object.values(metadata).every(value => value.length <= 450));
    stripeOrder = {id: sessionId, livemode: true, mode: "payment", status: "open", payment_status: "unpaid", currency: "usd", amount_total: 299, amount_subtotal: 299, url: "https://checkout.stripe.com/c/pay/fixture", metadata, customer_details: {email: "alex@example.com"}};
    return Response.json(stripeOrder);
  }
  if (url.pathname.endsWith("/line_items")) return Response.json({has_more: false, data: [{quantity: 1, price: {id: price}}]});
  assert.equal(url.pathname, `/v1/checkout/sessions/${sessionId}`);
  return Response.json(stripeOrder);
};

function request(path, body, extraHeaders) {
  return worker.fetch(new Request(origin + path, {method: "POST", headers: {Origin: origin, "Content-Type": "application/json", ...extraHeaders}, body: JSON.stringify(body)}), env);
}

try {
  const api = "/api/numerology/birthday/";
  const checkout = await request(api + "checkout", {amount: 299, dob, name, message, theme: "blue"});
  assert.equal(checkout.status, 200);
  assert.equal((await checkout.json()).url, stripeOrder.url);
  const ownerCookie = checkout.headers.get("set-cookie").split(";")[0];
  const order = {session_id: sessionId};
  assert.equal((await request(api + "order", order, {Cookie: ownerCookie})).status, 403);
  stripeOrder.status = "complete";
  stripeOrder.payment_status = "paid";
  const direct = await request(api + "order", order, {Cookie: ownerCookie});
  assert.equal(direct.status, 200);
  const directCard = await direct.json();
  assert.equal(directCard.reading.name, name);
  assert.equal(directCard.reading.message, message);
  assert.equal(directCard.reading.theme, "blue");
  assert.equal(directCard.reading.stats.born, "February 13, 1978");
  assert.ok(directCard.purchase);
  assert.equal((await request(api + "order", order)).status, 403);

  const event = {livemode: true, type: "checkout.session.completed", data: {object: stripeOrder}};
  const webhook = "/api/numerology/webhook";
  assert.equal((await request(webhook, event)).status, 400);
  assert.equal(sendCount, 0);
  const timestamp = Math.floor(Date.now() / 1000);
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(env.STRIPE_LIVE_WEBHOOK_SECRET), {name: "HMAC", hash: "SHA-256"}, false, ["sign"]);
  const signed = await crypto.subtle.sign("HMAC", key, encoder.encode(`${timestamp}.${JSON.stringify(event)}`));
  const signature = Buffer.from(signed).toString("hex");
  assert.equal((await request(webhook, event, {"Stripe-Signature": `t=${timestamp},v1=${signature}`})).status, 200);
  assert.equal(sendCount, 1);
  assert.deepEqual(email.to, ["alex@example.com"]);
  const link = new URL(email.text.match(/https:\/\/[^\s]+/)[0]);
  assert.equal(link.origin, origin);
  const recovery = Object.fromEntries(new URLSearchParams(link.hash.slice(1)));
  const recovered = await request(api + "order", recovery);
  assert.equal(recovered.status, 200);
  const recoveredCard = await recovered.json();
  assert.deepEqual(recoveredCard.reading, directCard.reading);
  assert.equal(recoveredCard.purchase, null);
  assert.equal((await request(api + "order", {...recovery, access: "a".repeat(64)})).status, 403);
  console.log("Birthday checkout, signed webhook, email and private recovery tests passed");
} finally {
  globalThis.fetch = originalFetch;
}

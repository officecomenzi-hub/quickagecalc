import assert from "node:assert/strict";
import {createHmac} from "node:crypto";
import test from "node:test";
import {
  deriveGumroadReports, fetchVerifiedGumroadSale, parseGumroadPing,
  renderGumroadFile, verifyGumroadPing
} from "../src/gumroad-integration.js";

const saleId = "demo_id-1==";
const productId = "FvoXFZERJ5dmIpGFJX4w1w==";
const sale = {id:saleId, product_id:productId, seller_id:"T3hSD-wg3nbROFbxKg22qQ=="};
const api = fields => async (url, options) => {
  assert.equal(new URL(url).pathname, "/v2/sales/demo_id-1%3D%3D");
  assert.equal(options.headers.Authorization, "Bearer test-token");
  assert.equal(options.redirect, "error");
  return Response.json({success:true, sale:{...sale, ...fields}});
};

test("signed Ping accepts an encoded Gumroad sale ID and rejects tampering or stale signatures", async () => {
  const raw = new URLSearchParams({sale_id:saleId, resource_name:"refund"}).toString();
  const secret = "local-test-secret-only-1234567890";
  const timestamp = 1780000000;
  const header = t => "t=" + t + ",v1=" + createHmac("sha256", secret).update(t + "." + raw).digest("hex");
  assert.deepEqual(parseGumroadPing(raw), {saleId, resource:"refund", test:false});
  assert.equal(await verifyGumroadPing(raw, header(timestamp), secret, timestamp), true);
  assert.equal(await verifyGumroadPing(raw + "&test=true", header(timestamp), secret, timestamp), false);
  assert.equal(await verifyGumroadPing(raw, header(timestamp), secret, timestamp + 301), false);
  assert.equal(await verifyGumroadPing(raw, header(timestamp + "x"), secret, timestamp), false);
});

test("seller-scoped lookup accepts a bundle and rejects ineligible sales", async () => {
  const lookup = fields => fetchVerifiedGumroadSale(saleId, "test-token", api(fields));
  assert.equal((await lookup({seller_id:undefined, refunded:"false"})).product.type, "bundle");
  assert.equal((await lookup({disputed:true, dispute_won:true})).product.type, "bundle");
  for (const fields of [
    {id:"different=="}, {seller_id:"different=="}, {product_id:"constructor"},
    {refunded:true}, {partially_refunded:true}, {chargedback:true},
    {disputed:true, dispute_won:"false"}, {test:true}, {is_test:true},
  ]) await assert.rejects(lookup(fields));
});

test("bundle derives only report numbers and renders four PDFs and the annual wallpaper", () => {
  const dob = "1978-02-13";
  const name = "Jane Example";
  const reports = deriveGumroadReports("bundle", {
    annualDob:dob, loveDobA:dob, loveDobB:"1980-03-14", matrixDob:dob, name
  });
  assert.deepEqual(Object.keys(reports), ["annual", "love", "matrix", "name"]);
  assert.ok(!JSON.stringify(reports).includes(dob));
  assert.ok(!JSON.stringify(reports).includes(name));
  for (const product of Object.keys(reports)) {
    const data = renderGumroadFile("bundle", reports, product, "pdf");
    assert.equal(Buffer.from(data).subarray(0, 4).toString(), "%PDF");
  }
  assert.match(renderGumroadFile("bundle", reports, "annual", "svg"), /^<svg/);
  assert.equal(renderGumroadFile("annual", reports, "name", "pdf"), null);
  assert.equal(renderGumroadFile("bundle", reports, "name", "svg"), null);
  assert.throws(() => deriveGumroadReports("bundle", {annualDob:"bad"}));
});

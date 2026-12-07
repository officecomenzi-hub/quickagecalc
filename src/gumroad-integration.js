// Gumroad integration primitives for the isolated fulfillment flow.
import {deriveCart} from "./cart-checkout.js";
import {fromNumbers} from "./numerology-engine.js";
import {report, wallpaper} from "./report-generator.js";
import {premiumReport} from "./premium-reports.js";
export const GUMROAD_PRODUCTS = Object.freeze({
  "Gpym9ZeFUiP6YdVeH-pmfA==": {type:"annual", cents:1990},
  "sVGtjZdTIDXuBsYyyj_sAw==": {type:"love", cents:999},
  "rwKJ7cODrDj6MzKqVksJqQ==": {type:"matrix", cents:1499},
  "qNIWoluzj3fZSkKl_qVDrA==": {type:"name", cents:499},
  "FvoXFZERJ5dmIpGFJX4w1w==": {type:"bundle", cents:2499}
});
const bundleProducts = Object.freeze(["annual", "love", "matrix", "name"]);
const saleIdPattern = /^[A-Za-z0-9_-]+={0,2}$/;
const validSaleId = id => typeof id === "string" && id.length <= 200 && saleIdPattern.test(id);
const trueFlag = value => value === true || value === "true";

export function gumroadReportProducts(type) {
  if (type === "bundle") return bundleProducts;
  if (!bundleProducts.includes(type)) throw Error("Unknown Gumroad report");
  return [type];
}

export function deriveGumroadReports(type, personalization) {
  return deriveCart(gumroadReportProducts(type), personalization);
}

export function renderGumroadFile(type, reports, product, format) {
  if (!gumroadReportProducts(type).includes(product) || !Object.hasOwn(reports, product)) return null;
  if (format === "svg" && product === "annual") return wallpaper(fromNumbers(...reports.annual));
  if (format !== "pdf") return null;
  return product === "annual" ? report(fromNumbers(...reports.annual)) : premiumReport(product, reports[product]);
}

const encoder = new TextEncoder();
const signedBytes = (timestamp, raw) => {
  const prefix=encoder.encode(timestamp+".");
  const body=typeof raw==="string"?encoder.encode(raw):new Uint8Array(raw);
  const bytes=new Uint8Array(prefix.length+body.length);
  bytes.set(prefix); bytes.set(body,prefix.length);
  return bytes;
};
export async function verifyGumroadPing(raw, header, secret, nowSeconds=Date.now()/1000) {
  if(typeof secret!=="string"||secret.length<32||typeof header!=="string")return false;
  const fields=Object.fromEntries(header.split(",").map(s=>s.trim().split(/=(.*)/s).slice(0,2)));
  const {t,v1}=fields;
  if(!/^[0-9]{10,12}$/.test(t||"")||! /^[a-f0-9]{64}$/.test(v1||"") ||
      Math.abs(nowSeconds-Number(t))>300)return false;
  const key=await crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
  const sig=Uint8Array.from(v1.match(/../g),h=>parseInt(h,16));
  return crypto.subtle.verify("HMAC",key,sig,signedBytes(t,raw));
}
export function parseGumroadPing(raw) {
  const form=new URLSearchParams(raw);
  const saleId=form.get("sale_id");
  const resource=form.get("resource_name")||"sale";
  if(!validSaleId(saleId)||!["sale","refund","dispute","dispute_won"].includes(resource))return null;
  return {saleId,resource,test:form.get("test")==="true"};
}
export async function fetchVerifiedGumroadSale(saleId, token, fetcher=fetch) {
  if(!validSaleId(saleId)||!token)throw Error("Invalid sale lookup");
  const response=await fetcher("https://api.gumroad.com/v2/sales/"+encodeURIComponent(saleId),{
    headers:{Authorization:"Bearer "+token},redirect:"error"
  });
  if(!response.ok)throw Error("Gumroad sale verification failed");
  const data=await response.json(), sale=data?.sale;
  if(data?.success!==true||!sale||sale.id!==saleId)throw Error("Sale not verified");
  // The sales endpoint is scoped to the seller token. Check seller_id when returned.
  if(sale.seller_id!=null&&sale.seller_id!=="T3hSD-wg3nbROFbxKg22qQ==")throw Error("Unexpected seller");
  if(!Object.hasOwn(GUMROAD_PRODUCTS,sale.product_id))throw Error("Unexpected product");
  if([sale.refunded,sale.partially_refunded,sale.chargedback].some(trueFlag)||
      (trueFlag(sale.disputed)&&!trueFlag(sale.dispute_won)))
    throw Error("Sale is refunded or disputed");
  if(trueFlag(sale.test)||trueFlag(sale.is_test))throw Error("Test sale");
  // A discount may reduce the paid price, so do not equate paid amount with list price.
  // Never grant access based on the unverified Ping payload.
  return {sale,product:GUMROAD_PRODUCTS[sale.product_id]};
}

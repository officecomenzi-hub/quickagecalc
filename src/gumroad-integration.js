// Gumroad integration primitives. NOT connected to production routing until
// personalized inputs, durable order state, and fulfillment are implemented.
export const GUMROAD_PRODUCTS = Object.freeze({
  "Gpym9ZeFUiP6YdVeH-pmfA==": {type:"annual", cents:1990},
  "sVGtjZdTIDXuBsYyyj_sAw==": {type:"love", cents:999},
  "rwKJ7cODrDj6MzKqVksJqQ==": {type:"matrix", cents:1499},
  "qNIWoluzj3fZSkKl_qVDrA==": {type:"name", cents:499},
  "FvoXFZERJ5dmIpGFJX4w1w==": {type:"bundle", cents:2499}
});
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
  if(!/[0-9]{10,}/.test(t||"")||! /^[a-f0-9]{64}$/.test(v1||"") ||
      Math.abs(nowSeconds-Number(t))>300)return false;
  const key=await crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
  const sig=Uint8Array.from(v1.match(/../g),h=>parseInt(h,16));
  return crypto.subtle.verify("HMAC",key,sig,signedBytes(t,raw));
}
export function parseGumroadPing(raw) {
  const form=new URLSearchParams(raw);
  const saleId=form.get("sale_id");
  const resource=form.get("resource_name")||"sale";
  if(!saleId||saleId.length>200||!["sale","refund","dispute","dispute_won"].includes(resource))return null;
  return {saleId,resource,test:form.get("test")==="true"};
}
export async function fetchVerifiedGumroadSale(saleId, token, fetcher=fetch) {
  if(!/^[a-zA-Z0-9_-]{1,200}$/.test(saleId)||!token)throw Error("Invalid sale lookup");
  const response=await fetcher("https://api.gumroad.com/v2/sales/"+encodeURIComponent(saleId),{
    headers:{Authorization:"Bearer "+token},redirect:"error"
  });
  if(!response.ok)throw Error("Gumroad sale verification failed");
  const data=await response.json(), sale=data?.sale;
  if(data?.success!==true||!sale||sale.id!==saleId)throw Error("Sale not verified");
  if(sale.seller_id!=="T3hSD-wg3nbROFbxKg22qQ==")throw Error("Unexpected seller");
  const product=GUMROAD_PRODUCTS[sale.product_id];
  if(!product)throw Error("Unexpected product");
  if(sale.refunded||sale.partially_refunded||sale.chargedback||sale.disputed&&!sale.dispute_won)
    throw Error("Sale is refunded or disputed");
  if(sale.test===true||sale.test==="true")throw Error("Test sale");
  // A discount may reduce the paid price, so do not equate paid amount with list price.
  // Never grant access based on the unverified Ping payload.
  return {sale,product};
}

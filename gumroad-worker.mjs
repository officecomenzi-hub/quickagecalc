import {
  deriveGumroadReports, fetchVerifiedGumroadSale, gumroadReportProducts,
  parseGumroadPing, renderGumroadFile, verifyGumroadPing,
} from "./src/gumroad-integration.js";
import {orderPage} from "./src/gumroad-order-page.mjs";

const headers = {
  "Cache-Control":"no-store", "Referrer-Policy":"no-referrer",
  "X-Content-Type-Options":"nosniff", "X-Frame-Options":"DENY",
};
const json = (body,status=200) => Response.json(body,{status,headers});
const encoder = new TextEncoder();
const denied = () => json({error:"Order unavailable."},403);

async function accessSignature(secret, saleId, signature) {
  const operation = signature ? "verify" : "sign";
  const key = await crypto.subtle.importKey("raw",encoder.encode(secret),
    {name:"HMAC",hash:"SHA-256"},false,[operation]);
  const message = encoder.encode("gumroad-order:" + saleId);
  if (signature) return crypto.subtle.verify("HMAC",key,
    Uint8Array.from(signature.match(/../g),value=>parseInt(value,16)),message);
  return Array.from(new Uint8Array(await crypto.subtle.sign("HMAC",key,message)),
    value=>value.toString(16).padStart(2,"0")).join("");
}

async function limitedBody(request) {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const buffer = new Uint8Array(16_384);
  let length = 0;
  while (true) {
    const {value,done} = await reader.read();
    if (done) return buffer.subarray(0,length);
    if (length + value.length > buffer.length) {
      await reader.cancel();
      return null;
    }
    buffer.set(value,length);
    length += value.length;
  }
}

const reportNames = {
  annual:"2027 Destiny Code", love:"Love Compatibility Report",
  matrix:"Destiny Matrix Report", name:"Name Numerology Report", bundle:"Complete Numerology Bundle",
};

function orderEmail(productType, link) {
  const name = reportNames[productType];
  const subject = "Your QuickAgeCalc order: " + name;
  const instruction = "Open your private order page to personalize your report and download the PDF.";
  const recovery = "Keep this email. You can use the same private link to download your report again.";
  const url = link.href.replace(/&/g,"&amp;").replace(/"/g,"&quot;");
  return {
    subject,
    text:`Thank you for your order!\n\n${name}\n\n${instruction}\n${recovery}\n\n${link.href}`,
    html:`<!doctype html><html lang="en"><body style="margin:0;padding:24px;background:#f5f1f8;font-family:Arial,sans-serif;color:#2b2040">
      <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden">
        <div style="background:#2b2040;color:#f6dfa3;padding:18px 26px;font-size:18px;font-weight:bold">QuickAgeCalc</div>
        <div style="padding:26px">
          <h1 style="font-size:24px;margin:0 0 16px">Thank you for your order!</h1>
          <p style="font-size:17px;font-weight:bold;margin:0 0 12px">${name}</p>
          <p style="line-height:1.55;margin:0 0 20px">${instruction}</p>
          <p style="margin:0 0 24px"><a href="${url}" style="display:inline-block;background:#62428c;color:#fff;text-decoration:none;padding:13px 20px;border-radius:7px;font-weight:bold">Open my report</a></p>
          <p style="line-height:1.55;margin:0 0 10px">${recovery}</p>
          <p style="font-size:13px;line-height:1.55;margin:0"><a href="${url}" style="color:#62428c">Open your private order page if the button does not work.</a></p>
        </div>
      </div>
    </body></html>`,
  };
}

async function handlePing(request,env,fetcher,now) {
  if (!request.headers.get("Content-Type")?.startsWith("application/x-www-form-urlencoded")) {
    return json({error:"Unsupported Ping format."},415);
  }
  const bytes = await limitedBody(request);
  if (!bytes) return json({error:"Invalid Ping body."},400);
  const signature = request.headers.get(env.GUMROAD_SIGNATURE_HEADER || "X-Gumroad-Signature");
  if (!await verifyGumroadPing(bytes,signature,env.GUMROAD_PING_SECRET,now/1000)) return denied();
  const ping = parseGumroadPing(new TextDecoder().decode(bytes));
  if (!ping) return json({error:"Invalid Ping."},400);
  if (ping.test || ping.resource !== "sale") return json({ok:true});
  const {sale,product} = await fetchVerifiedGumroadSale(ping.saleId,env.GUMROAD_API_TOKEN,fetcher);
  if (typeof sale.email !== "string" || !sale.email || !Number.isInteger(sale.price) || sale.price <= 0) {
    return json({error:"Order is missing its paid amount or email."},422);
  }
  await env.ORDERS.prepare(
    "INSERT OR IGNORE INTO gumroad_orders (sale_id,product_type,created_at) VALUES (?,?,?)"
  ).bind(sale.id,product.type,now).run();
  const order = await lookupOrder(env,sale.id);
  if (!order || order.product_type !== product.type) throw Error("Order mismatch");
  if (order.sent) return json({ok:true});
  // Stop retrying an ambiguous send before Resend's idempotency window expires.
  if (now - order.created_at >= 23 * 60 * 60 * 1000) {
    return json({error:"Delivery requires review."},503);
  }
  const link = new URL("/order",env.GUMROAD_ORDER_ORIGIN);
  link.hash = new URLSearchParams({sale:sale.id,access:await accessSignature(env.GUMROAD_LINK_SECRET,sale.id)});
  const sent = await fetcher("https://api.resend.com/emails",{
    method:"POST",redirect:"manual",headers:{
      Authorization:"Bearer " + env.RESEND_API_KEY,
      "Content-Type":"application/json","Idempotency-Key":"gumroad-order/" + sale.id,
    },
    body:JSON.stringify({
      from:"QuickAgeCalc <reports@quickagecalc.com>",to:[sale.email],
      ...orderEmail(product.type,link),
    }),
  });
  if (!sent.ok) throw Error("Order email failed");
  await env.ORDERS.prepare("UPDATE gumroad_orders SET sent = 1 WHERE sale_id = ?").bind(sale.id).run();
  return json({ok:true});
}

function lookupOrder(env,id) {
  return env.ORDERS.prepare("SELECT product_type, created_at, sent, reports FROM gumroad_orders WHERE sale_id = ?")
    .bind(id).first();
}

async function handleOrder(request,env,path,fetcher) {
  if (request.headers.get("Origin") !== env.GUMROAD_ORDER_ORIGIN ||
      !request.headers.get("Content-Type")?.startsWith("application/json")) return denied();
  const bytes = await limitedBody(request);
  if (!bytes) return json({error:"Invalid order request."},400);
  let input;
  try { input = JSON.parse(new TextDecoder().decode(bytes)); } catch { return json({error:"Invalid order request."},400); }
  if (typeof input?.sale !== "string" || !/^[A-Za-z0-9_-]{1,198}={0,2}$/.test(input.sale) ||
      typeof input.access !== "string" || !/^[a-f0-9]{64}$/.test(input.access) ||
      !await accessSignature(env.GUMROAD_LINK_SECRET,input.sale,input.access)) return denied();
  let order = await lookupOrder(env,input.sale);
  if (!order) return denied();
  // Recheck Gumroad for every access so a refund or dispute stops future downloads.
  let verified;
  try { verified = await fetchVerifiedGumroadSale(input.sale,env.GUMROAD_API_TOKEN,fetcher); }
  catch { return denied(); }
  if (verified.product.type !== order.product_type || !Number.isInteger(verified.sale.price) || verified.sale.price <= 0) return denied();
  const products = gumroadReportProducts(order.product_type);
  if (path === "/api/personalize") {
    let reports;
    try { reports = deriveGumroadReports(order.product_type,input.personalization); }
    catch { return json({error:"Check the dates and name entered."},400); }
    await env.ORDERS.prepare("UPDATE gumroad_orders SET reports = COALESCE(reports, ?) WHERE sale_id = ?")
      .bind(JSON.stringify(reports),input.sale).run();
    order = await lookupOrder(env,input.sale);
  }
  if (path !== "/api/file") return json({products,personalized:!!order.reports});
  if (!order.reports) return json({error:"Personalize your order first."},409);
  const file = renderGumroadFile(order.product_type,JSON.parse(order.reports),input.product,input.format);
  if (!file) return json({error:"File unavailable."},404);
  return new Response(file,{headers:{...headers,
    "Content-Type":input.format === "svg" ? "image/svg+xml" : "application/pdf",
    "Content-Disposition":'attachment; filename="quickagecalc-' + input.product + "." + input.format + '"',
    "Content-Security-Policy":"default-src 'none'; sandbox",
  }});
}

export async function handleRequest(request,env,fetcher=(input,init)=>globalThis.fetch(input,init),now=Date.now()) {
  const {origin,pathname} = new URL(request.url);
  if (origin !== env.GUMROAD_ORDER_ORIGIN || !origin.startsWith("https://")) return json({error:"Not found."},404);
  if (request.method === "GET" && pathname === "/order") return orderPage(headers);
  if (request.method !== "POST") return json({error:"Not found."},404);
  if (!env.ORDERS || !env.GUMROAD_API_TOKEN || !env.RESEND_API_KEY ||
      (env.GUMROAD_LINK_SECRET?.length ?? 0) < 32 || (env.GUMROAD_PING_SECRET?.length ?? 0) < 32 ||
      env.GUMROAD_LINK_SECRET === env.GUMROAD_PING_SECRET) return json({error:"Service unavailable."},503);
  try {
    if (pathname === "/api/ping") return await handlePing(request,env,fetcher,now);
    if (["/api/order","/api/personalize","/api/file"].includes(pathname)) {
      return await handleOrder(request,env,pathname,fetcher);
    }
    return json({error:"Not found."},404);
  } catch {
    return json({error:"Order processing temporarily unavailable."},502);
  }
}
export default {fetch(request,env) {return handleRequest(request,env);}};

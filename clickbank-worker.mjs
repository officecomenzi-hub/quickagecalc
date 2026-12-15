import {deriveGumroadReports, gumroadReportProducts, renderGumroadFile} from "./src/gumroad-integration.js";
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
  const message = encoder.encode("clickbank-order:" + saleId);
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

const acknowledge = () => new Response("OK", {headers});

async function decryptNotification(envelope, secret) {
  const { iv, notification } = envelope;
  if (typeof iv !== "string" || typeof notification !== "string") throw Error("Invalid envelope");
  const decode = value => Uint8Array.from(atob(value), character => character.charCodeAt(0));
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-1", encoder.encode(secret)));
  const hex = Array.from(digest, value => value.toString(16).padStart(2, "0")).join("");
  const key = await crypto.subtle.importKey("raw", encoder.encode(hex.slice(0, 32)), "AES-CBC", false, ["decrypt"]);
  const plaintext = await crypto.subtle.decrypt({name:"AES-CBC", iv:decode(iv)}, key, decode(notification));
  return JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(plaintext));
}

async function handleIns(request, env, fetcher, now) {
  const bytes = await limitedBody(request);
  if (!bytes) return json({error:"Invalid notification."}, 400);
  let orderEvent;
  try {
    orderEvent = await decryptNotification(JSON.parse(new TextDecoder().decode(bytes)), env.CLICKBANK_INS_SECRET);
  } catch {
    return denied();
  }
  if (orderEvent?.transactionType === "TEST") return acknowledge();
  if (orderEvent?.vendor !== "quickage" || orderEvent.role !== "VENDOR" ||
      !Array.isArray(orderEvent.lineItems) || !orderEvent.lineItems.some(item => item?.itemNo === "2027")) {
    return acknowledge();
  }
  const { receipt:id, transactionType:event } = orderEvent;
  const test = env.CLICKBANK_MODE === "test";
  if (!/^[A-Za-z0-9_-]{8,21}$/.test(id ?? "")) return denied();
  if ((test ? ["TEST_RFND"] : ["RFND","CGBK"]).includes(event)) {
    await env.ORDERS.prepare(
      "INSERT INTO clickbank_orders (sale_id,product_type,created_at,revoked) VALUES (?,'annual',?,1) ON CONFLICT(sale_id) DO UPDATE SET revoked=1"
    ).bind(id,now).run();
    return acknowledge();
  }
  if (event !== (test ? "TEST_SALE" : "SALE")) return acknowledge();
  const email = test ? env.CLICKBANK_TEST_EMAIL : orderEvent.customer?.billing?.email;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email ?? "")) return denied();
  await env.ORDERS.prepare(
    "INSERT OR IGNORE INTO clickbank_orders (sale_id,product_type,created_at) VALUES (?,'annual',?)"
  ).bind(id,now).run();
  const order = await lookupOrder(env,id);
  if (order.revoked || order.sent) return acknowledge();
  if (now - order.created_at >= 23 * 60 * 60 * 1000) return json({error:"Delivery requires review."},503);
  const link = new URL("/order",env.CLICKBANK_ORDER_ORIGIN);
  link.hash = new URLSearchParams({sale:id,access:await accessSignature(env.CLICKBANK_LINK_SECRET,id)});
  const sent = await fetcher("https://api.resend.com/emails",{
    method:"POST",redirect:"manual",headers:{
      Authorization:"Bearer " + env.RESEND_API_KEY,
      "Content-Type":"application/json","Idempotency-Key":"clickbank-order/" + id,
    },
    body:JSON.stringify({
      from:"QuickAgeCalc <reports@quickagecalc.com>",to:[email],
      ...orderEmail("annual",link),
    }),
  });
  if (!sent.ok) throw Error("Order email failed");
  await env.ORDERS.prepare("UPDATE clickbank_orders SET sent = 1 WHERE sale_id = ?").bind(id).run();
  return acknowledge();
}

function lookupOrder(env,id) {
  return env.ORDERS.prepare("SELECT product_type, created_at, sent, reports, revoked FROM clickbank_orders WHERE sale_id = ?")
    .bind(id).first();
}

async function handleOrder(request,env,path) {
  if (request.headers.get("Origin") !== env.CLICKBANK_ORDER_ORIGIN ||
      !request.headers.get("Content-Type")?.startsWith("application/json")) return denied();
  const bytes = await limitedBody(request);
  if (!bytes) return json({error:"Invalid order request."},400);
  let input;
  try { input = JSON.parse(new TextDecoder().decode(bytes)); } catch { return json({error:"Invalid order request."},400); }
  if (typeof input?.sale !== "string" || !/^[A-Za-z0-9_-]{8,21}$/.test(input.sale) ||
      typeof input.access !== "string" || !/^[a-f0-9]{64}$/.test(input.access) ||
      !await accessSignature(env.CLICKBANK_LINK_SECRET,input.sale,input.access)) return denied();
  let order = await lookupOrder(env,input.sale);
  if (!order || order.revoked) return denied();
  const products = gumroadReportProducts(order.product_type);
  if (path === "/api/personalize") {
    let reports;
    try { reports = deriveGumroadReports(order.product_type,input.personalization); }
    catch { return json({error:"Check the dates and name entered."},400); }
    await env.ORDERS.prepare("UPDATE clickbank_orders SET reports = COALESCE(reports, ?) WHERE sale_id = ?")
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
  const {origin,pathname,search,searchParams} = new URL(request.url);
  const isNotification = request.method === "POST" && pathname === "/api/ins/" + env.CLICKBANK_INS_PATH_TOKEN;
  const expectedOrigin = isNotification ? env.CLICKBANK_INS_ORIGIN ?? env.CLICKBANK_ORDER_ORIGIN : env.CLICKBANK_ORDER_ORIGIN;
  if (origin !== expectedOrigin || !origin.startsWith("https://")) return json({error:"Not found."},404);
  if (request.method === "GET" && pathname === "/order") return orderPage(headers);
  if (request.method === "GET" && pathname === "/thank-you" && search) {
    // Fulfillment uses the INS notification. Do not retain return parameters in the visible URL.
    return new Response(null, {status:303, headers:{...headers, Location:origin + "/thank-you"}});
  }
  if (env.CLICKBANK_MODE === "live" && ["GET","HEAD"].includes(request.method) && pathname === "/pitch") {
    return new Response(null, {status:302, headers:{...headers, Location:"https://quickagecalc.com/numerology-calculator/"}});
  }
  if (env.CLICKBANK_MODE === "live" && request.method === "GET" && pathname === "/thank-you") {
    return new Response('<!doctype html><html lang="en"><meta charset="utf-8"><title>Your order | QuickAgeCalc</title><main><h1>Your QuickAgeCalc order</h1><p>Open the private order link from your confirmation email to access your report.</p><p><a href="https://quickagecalc.com/contact/">Contact QuickAgeCalc</a> if you need help.</p></main></html>', {
      headers:{...headers,"Content-Type":"text/html; charset=utf-8","X-Robots-Tag":"noindex"},
    });
  }
  if (request.method === "GET" && ["/pitch","/thank-you"].includes(pathname)) {
    const testPreview = env.CLICKBANK_MODE === "test" && searchParams.get("checkout") === "test";
    return landingPage(pathname, env, testPreview);
  }
  if (request.method !== "POST") return json({error:"Not found."},404);
  if (!env.ORDERS || !["test","live"].includes(env.CLICKBANK_MODE) || !env.RESEND_API_KEY ||
      (env.CLICKBANK_LINK_SECRET?.length ?? 0) < 32 ||
      (env.CLICKBANK_INS_PATH_TOKEN?.length ?? 0) < 32 || !env.CLICKBANK_INS_SECRET) {
    return json({error:"Service unavailable."},503);
  }
  try {
    if (isNotification) return await handleIns(request,env,fetcher,now);
    if (["/api/order","/api/personalize","/api/file"].includes(pathname)) {
      return await handleOrder(request,env,pathname);
    }
    return json({error:"Not found."},404);
  } catch {
    return json({error:"Order processing temporarily unavailable."},502);
  }
}
export default {fetch(request,env) {return handleRequest(request,env);}};

function landingPage(path, env, testPreview) {
  const pitch = path === "/pitch";
  const title = pitch ? "2027 Destiny Code" : "Thank you for your order";
  const copy = pitch
    ? '<p>Explore your Personal Year with a personalized 33-page numerology report, 12 monthly readings, a daily calendar and a phone wallpaper.</p><p><strong>$19.90 USD</strong> one-time payment. The report opens in any PDF reader.</p><p>After checkout, we email a private link to personalize and download your report. For entertainment and self-reflection.</p>'
    : '<p>Check the email address you used at checkout for your private QuickAgeCalc link. Open it, enter your birth date and download your personalized report.</p><p>If you need help, include your ClickBank receipt number when contacting us.</p><p>Your charge will appear as ClickBank or CLKBANK*COM on your statement.</p>';
  const checkoutEnabled = env.CLICKBANK_MODE === "live" && env.CLICKBANK_CHECKOUT_ENABLED === "true";
  const testNotice = testPreview ? "<p>Checkout test. Use a test card generated by ClickBank.</p>" : "";
  const purchase = pitch && (checkoutEnabled || testPreview)
    ? testNotice + '<p><a href="https://quickage.pay.clickbank.net/?cbitems=2027">Continue to ClickBank checkout</a></p>' : "";
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | QuickAgeCalc</title><style>body{font:18px/1.6 system-ui;background:#241431;color:#fff4db;margin:0}main{max-width:680px;margin:10vh auto;padding:24px}a{color:#f6d88c}</style><main><p>QuickAgeCalc</p><h1>${title}</h1>${copy}${purchase}<footer><p>For Product Support, please contact the seller <a href="https://quickagecalc.com/contact/">here</a>.<br>For Order Support, please contact ClickBank <a href="https://www.clkbank.com/">here</a>.</p><p>ClickBank is the retailer of products on this site. CLICKBANK® is a registered trademark of Click Sales, Inc., a Delaware corporation located at 1444 S. Entertainment Ave., Suite 410 Boise, ID 83709, USA and used by permission. ClickBank's role as retailer does not constitute an endorsement, approval or review of this product or any claim, statement or opinion used in promotion of this product.</p></footer></main></html>`, {
    headers:{...headers,"Content-Type":"text/html; charset=utf-8","X-Robots-Tag":"noindex"},
  });
}

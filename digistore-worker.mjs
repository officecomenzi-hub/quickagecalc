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
  const message = encoder.encode("digistore-order:" + saleId);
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

export async function verifyDigistoreSignature(params, secret) {
  const values = new Map();
  for (const [name, value] of params) {
    if (!/^[a-z0-9_-]+$/i.test(name) || values.has(name.toLowerCase())) return false;
    values.set(name.toLowerCase(), [name, value]);
  }
  const supplied = values.get("sha_sign")?.[1];
  if (!/^[a-f0-9]{128}$/i.test(supplied ?? "")) return false;
  values.delete("sha_sign");
  const input = [...values.values()]
    .filter(([, value]) => value !== "")
    .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
    .map(([name, value]) => name + "=" + value + secret)
    .join("");
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-512", encoder.encode(input)));
  let difference = 0;
  for (let i = 0; i < digest.length; i++) {
    difference |= digest[i] ^ parseInt(supplied.slice(2*i, 2*i+2), 16);
  }
  return difference === 0;
}

async function handleIpn(request, env, fetcher, now) {
  if (!request.headers.get("Content-Type")?.startsWith("application/x-www-form-urlencoded")) {
    return json({error:"Unsupported IPN format."},415);
  }
  const bytes = await limitedBody(request);
  if (!bytes) return json({error:"Invalid IPN body."},400);
  const fields = new URLSearchParams(new TextDecoder().decode(bytes));
  const merchantMatches = env.DIGISTORE_MERCHANT_ID
    ? fields.get("merchant_id") === env.DIGISTORE_MERCHANT_ID
    : fields.get("merchant_name") === env.DIGISTORE_MERCHANT_NAME;
  if (!merchantMatches || !await verifyDigistoreSignature(fields,env.DIGISTORE_IPN_SECRET)) return denied();
  const event = fields.get("event");
  const mode = fields.get("api_mode");
  if (event === "connection_test" && mode === "test") return acknowledge();
  if (mode !== env.DIGISTORE_MODE || fields.get("product_id") !== "785424") return acknowledge();
  const id = fields.get("order_id");
  if (!/^[A-Za-z0-9_-]{1,15}$/.test(id ?? "")) return denied();
  if (["on_refund","on_chargeback","last_paid_day"].includes(event)) {
    await env.ORDERS.prepare(
      "INSERT INTO digistore_orders (sale_id,product_type,created_at,revoked) VALUES (?,'annual',?,1) ON CONFLICT(sale_id) DO UPDATE SET revoked=1"
    ).bind(id,now).run();
    return acknowledge();
  }
  if (event !== "on_payment") return acknowledge();
  if (fields.get("transaction_type") !== "payment" || fields.get("billing_type") !== "single_payment" ||
      !/^\d+\.\d{2}$/.test(fields.get("transaction_amount") ?? "") ||
      Number(fields.get("transaction_amount")) <= 0) return denied();
  const email = mode === "test" ? env.DIGISTORE_TEST_EMAIL : fields.get("email");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email ?? "")) return denied();
  await env.ORDERS.prepare(
    "INSERT OR IGNORE INTO digistore_orders (sale_id,product_type,created_at) VALUES (?,'annual',?)"
  ).bind(id,now).run();
  const order = await lookupOrder(env,id);
  if (order.revoked || order.sent) return acknowledge();
  if (now - order.created_at >= 23 * 60 * 60 * 1000) return json({error:"Delivery requires review."},503);
  const link = new URL("/order",env.DIGISTORE_ORDER_ORIGIN);
  link.hash = new URLSearchParams({sale:id,access:await accessSignature(env.DIGISTORE_LINK_SECRET,id)});
  const sent = await fetcher("https://api.resend.com/emails",{
    method:"POST",redirect:"manual",headers:{
      Authorization:"Bearer " + env.RESEND_API_KEY,
      "Content-Type":"application/json","Idempotency-Key":"digistore-order/" + id,
    },
    body:JSON.stringify({
      from:"QuickAgeCalc <reports@quickagecalc.com>",to:[email],
      ...orderEmail("annual",link),
    }),
  });
  if (!sent.ok) throw Error("Order email failed");
  await env.ORDERS.prepare("UPDATE digistore_orders SET sent = 1 WHERE sale_id = ?").bind(id).run();
  return acknowledge();
}

function lookupOrder(env,id) {
  return env.ORDERS.prepare("SELECT product_type, created_at, sent, reports, revoked FROM digistore_orders WHERE sale_id = ?")
    .bind(id).first();
}

async function handleOrder(request,env,path) {
  if (request.headers.get("Origin") !== env.DIGISTORE_ORDER_ORIGIN ||
      !request.headers.get("Content-Type")?.startsWith("application/json")) return denied();
  const bytes = await limitedBody(request);
  if (!bytes) return json({error:"Invalid order request."},400);
  let input;
  try { input = JSON.parse(new TextDecoder().decode(bytes)); } catch { return json({error:"Invalid order request."},400); }
  if (typeof input?.sale !== "string" || !/^[A-Za-z0-9_-]{1,15}$/.test(input.sale) ||
      typeof input.access !== "string" || !/^[a-f0-9]{64}$/.test(input.access) ||
      !await accessSignature(env.DIGISTORE_LINK_SECRET,input.sale,input.access)) return denied();
  let order = await lookupOrder(env,input.sale);
  if (!order || order.revoked) return denied();
  const products = gumroadReportProducts(order.product_type);
  if (path === "/api/personalize") {
    let reports;
    try { reports = deriveGumroadReports(order.product_type,input.personalization); }
    catch { return json({error:"Check the dates and name entered."},400); }
    await env.ORDERS.prepare("UPDATE digistore_orders SET reports = COALESCE(reports, ?) WHERE sale_id = ?")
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

function digistorePage(title, content) {
  return new Response(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${title} | QuickAgeCalc</title>
</head>
<body>
  <main>${content}</main>
</body>
</html>`,{headers:{...headers,"Content-Type":"text/html; charset=utf-8","Content-Security-Policy":"default-src 'none'; frame-ancestors 'none'; base-uri 'none'"}});
}

function deliveryInstructions() {
  return digistorePage("Get your 2027 Destiny Code", `
    <h1>Get your 2027 Destiny Code</h1>
    <p>After your payment is confirmed, QuickAgeCalc sends a private link to the address you used at checkout.</p>
    <ol>
      <li>Open the QuickAgeCalc email and follow the private link.</li>
      <li>Enter your birth date on the personalization page.</li>
      <li>Download your personalized PDF report and phone wallpaper.</li>
    </ol>
    <p>If you can't find the email, check your spam folder. For help, email <a href="mailto:officecomenzi@gmail.com">officecomenzi@gmail.com</a> and include your Digistore24 order ID.</p>
    <p>The debit will be performed by Digistore24.com.</p>
    <p>Your credit card statement will show a charge from Digistore24.</p>`);
}

function productPage() {
  return digistorePage("2027 Destiny Code Numerology Report", `
    <h1>2027 Destiny Code Numerology Report</h1>
    <p>A personalized English-language PDF for reflecting on the year ahead, plus a downloadable phone wallpaper.</p>
    <ul>
      <li>Your Life Path and 2027 Personal Year, based on the birth date you provide after purchase.</li>
      <li>Twelve monthly readings and a symbolic daily calendar.</li>
      <li>Reflection prompts for relationships, work, and money.</li>
    </ul>
    <p>After payment, QuickAgeCalc emails a private personalization link. Enter your birth date to generate the report and download both digital files.</p>
    <p>Numerology is a symbolic tool for entertainment and reflection.</p>
    <p>$19.90 USD before applicable tax, one-time payment.</p>
    <p><a href="https://www.checkout-ds24.com/product/785424">Continue to Digistore24 checkout</a></p>
    <p>Product support: <a href="mailto:officecomenzi@gmail.com">officecomenzi@gmail.com</a></p>`);
}

export async function handleRequest(request,env,fetcher=(input,init)=>globalThis.fetch(input,init),now=Date.now()) {
  const {origin,pathname} = new URL(request.url);
  if (origin !== env.DIGISTORE_ORDER_ORIGIN || !origin.startsWith("https://")) return json({error:"Not found."},404);
  if (request.method === "GET" && pathname === "/order") return orderPage(headers);
  if (request.method === "GET" && pathname === "/2027-destiny-code") return productPage();
  if (["GET","POST"].includes(request.method) && pathname === "/order-delivery") return deliveryInstructions();
  if (request.method !== "POST") return json({error:"Not found."},404);
  if (!env.ORDERS || !(env.DIGISTORE_MERCHANT_ID || env.DIGISTORE_MERCHANT_NAME) || !["test","live"].includes(env.DIGISTORE_MODE) || !env.RESEND_API_KEY ||
      (env.DIGISTORE_LINK_SECRET?.length ?? 0) < 32 || (env.DIGISTORE_IPN_SECRET?.length ?? 0) < 32 ||
      env.DIGISTORE_LINK_SECRET === env.DIGISTORE_IPN_SECRET) return json({error:"Service unavailable."},503);
  try {
    if (pathname === "/api/ipn") return await handleIpn(request,env,fetcher,now);
    if (["/api/order","/api/personalize","/api/file"].includes(pathname)) {
      return await handleOrder(request,env,pathname);
    }
    return json({error:"Not found."},404);
  } catch {
    return json({error:"Order processing temporarily unavailable."},502);
  }
}
export default {fetch(request,env) {return handleRequest(request,env);}};

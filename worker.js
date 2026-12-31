import {handleBirthday,deliverBirthday} from "./src/birthday-checkout.js";
import {handleCart,deliverCart} from "./src/cart-checkout.js";
import {profile,fromNumbers} from "./src/numerology-engine.js";
import {report,wallpaper} from "./src/report-generator.js";
import {purchaseEvent} from "./src/purchase-event.js";
import {activeAnnualPrice,activeAnnualPeriod,annualLiveAmounts,newYearEnd,promoSessionExpiry} from "./src/cart-pricing.js";
const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
const json=(data,status=200)=>Response.json(data,{status,headers});
const price="price_1UglJUJkPCQ2VHCMn4Rce6Xj";
const fulfillmentConfigured=env=>env.STRIPE_WEBHOOK_SECRET?.startsWith("whsec_")&&env.RESEND_API_KEY&&env.REPORT_LINK_SECRET?.length>=32&&env.STRIPE_SECRET_KEY?.startsWith("sk_test_")&&env.STRIPE_PRICE_ID===price;
const testAmount=799;
function liveEnvironment(env) {
  return {...env, STRIPE_SECRET_KEY: env.STRIPE_LIVE_SECRET_KEY, STRIPE_WEBHOOK_SECRET: env.STRIPE_LIVE_WEBHOOK_SECRET};
}
function liveReady(env) {
  return !!(/^(?:sk|rk)_live_/.test(env.STRIPE_LIVE_SECRET_KEY || "") &&
    env.STRIPE_LIVE_WEBHOOK_SECRET?.startsWith("whsec_") &&
    env.RESEND_API_KEY && env.REPORT_LINK_SECRET?.length >= 32);
}
const configured=env=>fulfillmentConfigured(env)&&env.CHECKOUT_TEST_ENABLED==="true";
async function stripe(env,path,body){const r=await fetch("https://api.stripe.com/v1/"+path,{method:body?"POST":"GET",headers:{Authorization:"Bearer "+env.STRIPE_SECRET_KEY,...(body?{"Content-Type":"application/x-www-form-urlencoded"}:{})},body});if(!r.ok){const error=Error("Stripe request failed");error.stripeStatus=r.status;const data=await r.json().catch(()=>null);error.stripeCode=data?.error?.code||data?.error?.type;error.stripeDetails=data?.error?.message;throw error}return r.json()}
function cookie(req){return (req.headers.get("Cookie")||"").match(/(?:^|;\s*)qac_order=([a-f0-9]{64})(?:;|$)/)?.[1]}
function token(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,"0")).join("")}
async function digest(s){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,"0")).join("")}
async function signature(env,id){const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(env.REPORT_LINK_SECRET),{name:"HMAC",hash:"SHA-256"},false,["sign"]);return Array.from(new Uint8Array(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode("destiny2027:"+id))),x=>x.toString(16).padStart(2,"0")).join("")}
async function verified(env,id){const live=id.startsWith("cs_live_");const expectedPrices=live?annualLiveAmounts:new Map([[price,testAmount]]);const s=await stripe(env,"checkout/sessions/"+encodeURIComponent(id));if(s.livemode!==live||s.mode!=="payment"||s.status!=="complete"||s.payment_status!=="paid"||s.currency!=="usd"||s.metadata?.qac_product!=="DESTINY2027")return null;const items=await stripe(env,"checkout/sessions/"+encodeURIComponent(id)+"/line_items");if(items.data?.length!==1||!expectedPrices.has(items.data[0].price?.id)||expectedPrices.get(items.data[0].price?.id)!==s.amount_total||items.data[0].quantity!==1)return null;return s}
async function deliver(env,s,origin){const email=s.customer_details?.email;if(!email)throw Error("Missing customer email");const link=origin+"/numerology-calculator/success#"+new URLSearchParams({session_id:s.id,access:await signature(env,s.id)});const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"destiny2027/"+s.id},body:JSON.stringify({from:"QuickAgeCalc <reports@quickagecalc.com>",to:[email],subject:s.livemode?"Your 2027 Destiny Code is ready!":"Your 2027 Destiny Code is ready! (TEST)",text:"Thank you for choosing QuickAgeCalc!\n\nYour personalized 2027 Destiny Code report and phone wallpaper are ready.\nDownload your files securely: "+link+"\n\nKeep this private link to access your order on another device. Please do not share it.\n\nThank you for being part of QuickAgeCalc.\n\nNumerology is intended for entertainment and self-reflection only. It does not predict or guarantee future events.",html:"<div style=\"background:#100b20;color:#f6ebdf;padding:28px;font:16px/1.6 Arial,sans-serif\"><div style=\"max-width:560px;margin:auto;background:#241632;border:1px solid #735b42;border-radius:16px;padding:24px\"><p style=\"color:#e8c78b;letter-spacing:2px\">QUICKAGECALC</p><h1 style=\"color:#f2d69f;font-family:Georgia,serif\">Thank you for choosing QuickAgeCalc!</h1><p>Your personalized 2027 Destiny Code report and phone wallpaper are ready.</p><p><a style=\"display:inline-block;background:#e8c78b;color:#1b1028;padding:14px 22px;border-radius:8px;font-weight:bold;text-decoration:none\" href=\""+link.replace(/&/g,"&amp;")+"\">Access my report &amp; wallpaper</a></p><p>Keep this private link to access your order on another device. Please do not share it.</p><p>Numerology is intended for entertainment and self-reflection only. It does not predict or guarantee future events.</p><p>QuickAgeCalc</p></div></div>"})});if(!r.ok)throw Error("Email delivery failed")}
async function webhookValid(env,raw,header){const parts=(header||"").split(",");const t=parts.find(x=>x.startsWith("t="))?.slice(2);if(!t||!/^\d+$/.test(t)||Math.abs(Date.now()/1000-Number(t))>300)return false;const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(env.STRIPE_WEBHOOK_SECRET),{name:"HMAC",hash:"SHA-256"},false,["verify"]);for(const part of parts.filter(x=>/^v1=[a-f0-9]{64}$/.test(x))){const sig=Uint8Array.from(part.slice(3).match(/../g),x=>parseInt(x,16));if(await crypto.subtle.verify("HMAC",key,sig,new TextEncoder().encode(t+"."+raw)))return true}return false}
export default {async fetch(req,env){const u=new URL(req.url),path=u.pathname;
if(!path.startsWith("/api/numerology/"))return env.ASSETS.fetch(req);
const liveCheckout = env.CHECKOUT_LIVE_ENABLED === "true";
const now = Date.now();
const currentAnnualPrice = activeAnnualPrice(now);
const promoActive = liveCheckout && activeAnnualPeriod(now) === 'newyear';
const checkoutAmount = liveCheckout ? currentAnnualPrice.amount : testAmount;
const checkoutEnabled = liveCheckout ? liveReady(env) && u.hostname === "quickagecalc.com" : !!configured(env);
const cartServices={
 ready:liveReady(env), cookie, token, digest,
 signature:id=>signature(env,"cart:"+id),
 stripe:(route,body)=>stripe(liveEnvironment(env),route,body),
};
const birthdayServices={...cartServices,signature:id=>signature(env,"birthday:"+id)};
if(path.startsWith("/api/numerology/birthday-test/")){
 if(u.origin!==env.BIRTHDAY_TEST_ORIGIN||u.hostname!=="quickagecalc.com")return json({error:"Not found."},404);
 const recipient=env.BIRTHDAY_TEST_RECIPIENT;
 const test={origin:u.origin,query:"?checkout=qa",recipient,async authorized(request){
    const token=request.headers.get("X-QuickAgeCalc-Birthday-Test");
    return /^[a-f0-9]{64}$/.test(token||"")&&await digest(token)===env.BIRTHDAY_TEST_TOKEN_HASH;
 }};
 try{
   const ready=/^(?:sk|rk)_test_/.test(env.STRIPE_SECRET_KEY||"")&&Boolean(env.RESEND_API_KEY)&&env.REPORT_LINK_SECRET?.length>=32&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient||"");
   return await handleBirthday(req,env,{...birthdayServices,ready,test,stripe:(route,body)=>stripe(env,route,body)});
 }catch(error){
   if(error.stripeStatus&&await test.authorized(req)){
    const code=/^[a-z0-9_]{1,60}$/.test(error.stripeCode||"")?error.stripeCode:"api_error";
    const details=typeof error.stripeDetails==="string"?error.stripeDetails.slice(0,320):undefined;
    return json({error:`Stripe Test rejected the request (${error.stripeStatus}, ${code}).`,details},502);
   }
   return json({error:"Unable to process this birthday order."},502);
 }
}
if(path.startsWith("/api/numerology/birthday/")){
 try{return await handleBirthday(req,env,birthdayServices)}catch{return json({error:"Unable to process this birthday order."},502)}
}
if(path.startsWith("/api/numerology/cart/")){
 try{return await handleCart(req,env,cartServices)}catch{return json({error:"Unable to process this order."},502)}
}
if(path==="/api/numerology/status"&&req.method==="GET")return json({enabled:checkoutEnabled,test:!liveCheckout,amount:checkoutAmount,...(promoActive?{promoEndsAt:new Date(newYearEnd).toISOString()}: {})});

if(path==="/api/numerology/checkout"&&!checkoutEnabled)return json({error:"Checkout is not available."},503);
try{
if(path==="/api/numerology/webhook"&&req.method==="POST"){const raw=await req.text();if(raw.length>262144)return json({error:"Invalid signature"},400);const event=JSON.parse(raw);const live=event.livemode===true;const paymentEnv=live?liveEnvironment(env):env;if(!(live?liveReady(env):fulfillmentConfigured(env))||!await webhookValid(paymentEnv,raw,req.headers.get("Stripe-Signature")))return json({error:"Invalid signature"},400);if(event.type!=="checkout.session.completed")return json({received:true});const obj=event.data?.object;if(live&&obj?.metadata?.qac_product==="NUMEROLOGY_CART_V1"){if(!await deliverCart(obj.id,env,cartServices))return json({error:"Payment not verified"},409);return json({received:true})}if(live&&obj?.metadata?.qac_product==="BIRTHDAY_DESTINY_2027_V1"){if(!await deliverBirthday(obj.id,env,birthdayServices))return json({error:"Payment not verified"},409);return json({received:true})}if(obj?.metadata?.qac_product!=="DESTINY2027")return json({received:true});const id=obj.id;if(typeof id!=="string"||!/^cs_(?:test|live)_[a-zA-Z0-9]+$/.test(id)||id.startsWith("cs_live_")!==live)return json({error:"Invalid session"},400);const session=await verified(paymentEnv,id);if(!session)return json({error:"Payment not verified"},409);await deliver(env,session,"https://quickagecalc.com");return json({received:true})}
if(path==="/api/numerology/checkout"&&req.method==="POST"){
if(req.headers.get("Origin")!==u.origin)return json({error:"Invalid origin"},403);
if(!req.headers.get("Content-Type")?.startsWith("application/json"))return json({error:"Invalid request"},415);
const raw=await req.text();if(raw.length>256)return json({error:"Invalid request"},400);
let dob, amount;try{({dob,amount}=JSON.parse(raw));profile(dob)}catch{return json({error:"Invalid birth date"},400)}
if(amount!==checkoutAmount)return json({error:"The price has changed. Reload the page to review the current price."},409);
const owner=cookie(req)||token(),hash=await digest(owner),p=profile(dob);
// Retain only derived numerology numbers, never the original birth date.
const form=new URLSearchParams({"mode":"payment","line_items[0][price]":liveCheckout?currentAnnualPrice.id:price,"line_items[0][quantity]":"1","success_url":u.origin+"/numerology-calculator/success.html#session_id={CHECKOUT_SESSION_ID}","cancel_url":u.origin+"/numerology-calculator/#purchase","metadata[qac_product]":"DESTINY2027","metadata[qac_owner]":hash,"metadata[qac_numbers]":[p.life,p.year,p.birthday].join(",")});
if(promoActive)form.set("expires_at",String(promoSessionExpiry(now)));
const session=await stripe(liveCheckout?liveEnvironment(env):env,"checkout/sessions",form);if(session.livemode!==liveCheckout||session.currency!=="usd"||session.amount_total!==checkoutAmount||!session.url)return json({error:"Invalid checkout session"},502);
return Response.json({url:session.url},{headers:{...headers,"Set-Cookie":"qac_order="+owner+"; Path=/api/numerology/; Secure; HttpOnly; SameSite=Lax; Max-Age=2592000"}});
}
if((path==="/api/numerology/download"||path==="/api/numerology/deliver")&&req.method==="POST"){
if(req.headers.get("Origin")!==u.origin)return json({error:"Invalid origin"},403);
const raw=await req.text();if(raw.length>512)return json({error:"Invalid request"},400);
const {session_id:id,format,access}=JSON.parse(raw);const owner=cookie(req);
if(typeof id!=="string"||!/^cs_(?:test|live)_[a-zA-Z0-9]+$/.test(id))return json({error:"Order not found"},403);
const live=id.startsWith("cs_live_");
if(!(live?liveReady(env):fulfillmentConfigured(env)))return json({error:"Order service is not available."},503);
const s=await verified(live?liveEnvironment(env):env,id);if(!s)return json({error:"Payment not verified"},403);
const browserOK=owner&&s.metadata.qac_owner===await digest(owner);
const linkOK=typeof access==="string"&&/^[a-f0-9]{64}$/.test(access)&&access===await signature(env,id);
if(!browserOK&&!linkOK)return json({error:"Order not found"},403);
if(path.endsWith("/deliver")){
 if(!browserOK)return json({error:"Invalid request"},403);
 const purchase=live?await purchaseEvent(id,s.amount_total,[
  {id:"annual",name:"2027 Destiny Code",amount:s.amount_total},
 ]):null;
 try{
  await deliver(env,s,"https://quickagecalc.com");
  return json({sent:true,purchase});
 }catch{
  return json({sent:false,purchase},502);
 }
}
if(!["pdf","svg"].includes(format))return json({error:"Invalid format"},400);
const p=fromNumbers(...String(s.metadata.qac_numbers||"").split(",").map(Number));const body=format==="pdf"?report(p):wallpaper(p);
return new Response(body,{headers:{...headers,"Content-Type":format==="pdf"?"application/pdf":"image/svg+xml","Content-Disposition":"attachment; filename=destiny-2027."+format,"Content-Security-Policy":"default-src 'none'; sandbox"}});
}
return json({error:"Not found"},404);
}catch{return json({error:"Unable to process request. Please try again or contact support."},502)}
}};

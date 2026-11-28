import {profile,fromNumbers} from "./src/numerology-engine.js";
import {report,wallpaper} from "./src/report-generator.js";
const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
const json=(data,status=200)=>Response.json(data,{status,headers});
const price="price_1UglJUJkPCQ2VHCMn4Rce6Xj";
const fulfillmentConfigured=env=>env.STRIPE_WEBHOOK_SECRET?.startsWith("whsec_")&&env.RESEND_API_KEY&&env.REPORT_LINK_SECRET?.length>=32&&env.STRIPE_SECRET_KEY?.startsWith("sk_test_")&&env.STRIPE_PRICE_ID===price;
const configured=env=>fulfillmentConfigured(env)&&env.CHECKOUT_TEST_ENABLED==="true";
async function stripe(env,path,body){const r=await fetch("https://api.stripe.com/v1/"+path,{method:body?"POST":"GET",headers:{Authorization:"Bearer "+env.STRIPE_SECRET_KEY,...(body?{"Content-Type":"application/x-www-form-urlencoded"}:{})},body});if(!r.ok)throw Error("Stripe request failed");return r.json()}
function cookie(req){return (req.headers.get("Cookie")||"").match(/(?:^|;\s*)qac_order=([a-f0-9]{64})(?:;|$)/)?.[1]}
function token(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,"0")).join("")}
async function digest(s){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,"0")).join("")}
async function signature(env,id){const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(env.REPORT_LINK_SECRET),{name:"HMAC",hash:"SHA-256"},false,["sign"]);return Array.from(new Uint8Array(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode("destiny2027:"+id))),x=>x.toString(16).padStart(2,"0")).join("")}
async function verified(env,id){const s=await stripe(env,"checkout/sessions/"+encodeURIComponent(id));if(s.livemode!==false||s.mode!=="payment"||s.status!=="complete"||s.payment_status!=="paid"||s.currency!=="usd"||s.amount_total!==799||s.metadata?.qac_product!=="DESTINY2027")return null;const items=await stripe(env,"checkout/sessions/"+encodeURIComponent(id)+"/line_items");if(items.data?.length!==1||items.data[0].price?.id!==price||items.data[0].quantity!==1)return null;return s}
async function deliver(env,s,origin){const email=s.customer_details?.email;if(!email)throw Error("Missing customer email");const link=origin+"/numerology-calculator/success#"+new URLSearchParams({session_id:s.id,access:await signature(env,s.id)});const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"destiny2027/"+s.id},body:JSON.stringify({from:"QuickAgeCalc <reports@quickagecalc.com>",to:[email],subject:"Your 2027 Destiny Code is ready! (TEST)",text:"Your personalized numerology report and phone wallpaper are ready. Access your files: "+link+"\nKeep this private link to access your order on another device.\nNumerology is intended for entertainment and self-reflection only. It does not predict or guarantee future events."})});if(!r.ok)throw Error("Email delivery failed")}
async function webhookValid(env,raw,header){const parts=(header||"").split(",");const t=parts.find(x=>x.startsWith("t="))?.slice(2);if(!t||!/^\d+$/.test(t)||Math.abs(Date.now()/1000-Number(t))>300)return false;const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(env.STRIPE_WEBHOOK_SECRET),{name:"HMAC",hash:"SHA-256"},false,["verify"]);for(const part of parts.filter(x=>/^v1=[a-f0-9]{64}$/.test(x))){const sig=Uint8Array.from(part.slice(3).match(/../g),x=>parseInt(x,16));if(await crypto.subtle.verify("HMAC",key,sig,new TextEncoder().encode(t+"."+raw)))return true}return false}
export default {async fetch(req,env){const u=new URL(req.url),path=u.pathname;
if(!path.startsWith("/api/numerology/"))return env.ASSETS.fetch(req);
if(path==="/api/numerology/status"&&req.method==="GET")return json({enabled:!!configured(env),test:true});
if(!fulfillmentConfigured(env))return json({error:"Order service is not available."},503);
if(path==="/api/numerology/checkout"&&!configured(env))return json({error:"Checkout is not available."},503);
try{
if(path==="/api/numerology/webhook"&&req.method==="POST"){const raw=await req.text();if(raw.length>262144||!await webhookValid(env,raw,req.headers.get("Stripe-Signature")))return json({error:"Invalid signature"},400);const event=JSON.parse(raw);if(event.livemode!==false||event.type!=="checkout.session.completed")return json({received:true});const obj=event.data?.object;if(obj?.metadata?.qac_product!=="DESTINY2027")return json({received:true});const id=obj.id;if(typeof id!=="string"||!/^cs_test_[a-zA-Z0-9]+$/.test(id))return json({error:"Invalid session"},400);const session=await verified(env,id);if(!session)return json({error:"Payment not verified"},409);await deliver(env,session,"https://quickagecalc.com");return json({received:true})}
if(path==="/api/numerology/checkout"&&req.method==="POST"){
if(req.headers.get("Origin")!==u.origin)return json({error:"Invalid origin"},403);
if(!req.headers.get("Content-Type")?.startsWith("application/json"))return json({error:"Invalid request"},415);
const raw=await req.text();if(raw.length>256)return json({error:"Invalid request"},400);
let dob;try{dob=JSON.parse(raw).dob;profile(dob)}catch{return json({error:"Invalid birth date"},400)}
const owner=cookie(req)||token(),hash=await digest(owner),p=profile(dob);
// Retain only derived numerology numbers, never the original birth date.
const form=new URLSearchParams({"mode":"payment","line_items[0][price]":price,"line_items[0][quantity]":"1","success_url":u.origin+"/numerology-calculator/success.html?session_id={CHECKOUT_SESSION_ID}","cancel_url":u.origin+"/numerology-calculator/","metadata[qac_product]":"DESTINY2027","metadata[qac_owner]":hash,"metadata[qac_numbers]":[p.life,p.year,p.birthday].join(",")});
const session=await stripe(env,"checkout/sessions",form);if(session.livemode!==false||!session.url)return json({error:"Invalid test session"},502);
return Response.json({url:session.url},{headers:{...headers,"Set-Cookie":"qac_order="+owner+"; Path=/api/numerology/; Secure; HttpOnly; SameSite=Lax; Max-Age=2592000"}});
}
if((path==="/api/numerology/download"||path==="/api/numerology/deliver")&&req.method==="POST"){
if(req.headers.get("Origin")!==u.origin)return json({error:"Invalid origin"},403);
const raw=await req.text();if(raw.length>512)return json({error:"Invalid request"},400);
const {session_id:id,format,access}=JSON.parse(raw);const owner=cookie(req);
if(typeof id!=="string"||!/^cs_test_[a-zA-Z0-9]+$/.test(id))return json({error:"Order not found"},403);
const s=await verified(env,id);if(!s)return json({error:"Payment not verified"},403);
const browserOK=owner&&s.metadata.qac_owner===await digest(owner);
const linkOK=typeof access==="string"&&/^[a-f0-9]{64}$/.test(access)&&access===await signature(env,id);
if(!browserOK&&!linkOK)return json({error:"Order not found"},403);
if(path.endsWith("/deliver")){if(!browserOK)return json({error:"Invalid request"},403);await deliver(env,s,"https://quickagecalc.com");return json({sent:true})}
if(!["pdf","svg"].includes(format))return json({error:"Invalid format"},400);
const p=fromNumbers(...String(s.metadata.qac_numbers||"").split(",").map(Number));const body=format==="pdf"?report(p):wallpaper(p);
return new Response(body,{headers:{...headers,"Content-Type":format==="pdf"?"application/pdf":"image/svg+xml","Content-Disposition":"attachment; filename=destiny-2027."+format,"Content-Security-Policy":"default-src 'none'; sandbox"}});
}
return json({error:"Not found"},404);
}catch{return json({error:"Unable to process request. Please try again or contact support."},502)}
}};

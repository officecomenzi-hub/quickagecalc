import {birthdayProfile,birthdayReading} from "./birthday-reading.js";
import {lifeStats,dateOnly} from "../born-pages/birthday-in-numbers/magical-card/life-stats.js";
import {purchaseEvent} from "./purchase-event.js";
const tag="BIRTHDAY_DESTINY_2027_V1",amount=299,currency="usd",base="/birthday-in-numbers/magical-card/";
const reply=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"}});
const validId=(id,live)=>typeof id==="string"&&(/^cs_live_[a-zA-Z0-9]+$/.test(id)&&live||/^cs_test_[a-zA-Z0-9]+$/.test(id)&&!live);
const priceConfigured=env=>/^price_[a-zA-Z0-9]+$/.test(env.STRIPE_BIRTHDAY_PRICE_ID||"");
const encoder=new TextEncoder();
async function personalizationKey(env){
 const seed=await crypto.subtle.digest("SHA-256",encoder.encode("qac-birthday-personalization-v1:"+env.REPORT_LINK_SECRET));
 return crypto.subtle.importKey("raw",seed,"AES-GCM",false,["encrypt","decrypt"]);
}
async function sealPersonalization(env,owner,value){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:encoder.encode(owner)},await personalizationKey(env),encoder.encode(JSON.stringify(value))));
 return btoa(String.fromCharCode(...iv,...encrypted)).match(/.{1,450}/g);
}
async function openPersonalization(env,metadata){
 const encoded=[metadata.qac_card_0,metadata.qac_card_1,metadata.qac_card_2,metadata.qac_card_3].filter(Boolean).join("");
 const bytes=Uint8Array.from(atob(encoded),char=>char.charCodeAt(0));
 const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.slice(0,12),additionalData:encoder.encode(metadata.qac_owner)},await personalizationKey(env),bytes.slice(12));
 return JSON.parse(new TextDecoder().decode(plain));
}
export function matchesBirthdayPayment(s,items,price,live=true){
 const item=items?.data?.[0];
 const validPrice=live?item?.price?.id===price:item?.price?.currency===currency&&item.price.unit_amount===amount;
 return s?.livemode===live&&s.mode==="payment"&&s.status==="complete"&&s.payment_status==="paid"&&s.currency===currency&&s.amount_total===amount&&s.amount_subtotal===amount&&s.metadata?.qac_product===tag&&items?.has_more===false&&items?.data?.length===1&&item?.quantity===1&&validPrice;
}
async function validated(id,env,services){
 const live=!services.test;
 if(!validId(id,live)||(live&&!priceConfigured(env)))return null;
 const path="checkout/sessions/"+encodeURIComponent(id),session=await services.stripe(path);
 if(!matchesBirthdayPayment(session,await services.stripe(path+"/line_items"),env.STRIPE_BIRTHDAY_PRICE_ID,live))return null;
 if(services.test&&session.customer_details?.email!==services.test.recipient)return null;
 try{
  const m=session.metadata;
  if(!m.qac_card_0)return {session,reading:birthdayReading(JSON.parse(m.qac_numbers))};
  const {dob,asof,name,theme,message}=await openPersonalization(env,m);
  const reading=birthdayReading(birthdayProfile(dob));
  reading.stats=lifeStats(dob,asof);
  reading.name=name||"Birthday Star";
  reading.theme=theme;
  reading.message=message||"May your day be filled with love, joy, magic, and beautiful new beginnings.";
  return {session,reading};
 }catch{return null}
}
export async function deliverBirthday(id,env,services){
 const order=await validated(id,env,services);if(!order)return false;
 const email=order.session.customer_details?.email;if(!email)throw Error("Missing customer email");
 const link=(services.test?.origin||"https://quickagecalc.com")+base+(services.test?.query||"")+"#"+new URLSearchParams({session_id:id,access:await services.signature(id)});
 const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"birthday-destiny/"+id},body:JSON.stringify({from:"QuickAgeCalc <reports@quickagecalc.com>",to:[email],subject:(services.test?"[TEST] ":"")+"Your 2027 Destiny Card is ready!",text:"Your complete personalized birthday card is ready. Open your private card to view, print or save it: "+link+"\nKeep this link private. Numerology and tarot are for entertainment and reflection."})});
 if(!r.ok)throw Error("Email delivery failed");return true
}
export async function handleBirthday(req,env,services){
 const url=new URL(req.url),action=url.pathname.split("/").at(-1);
 const live=!services.test;
 const authorizedTest=services.test&&await services.test.authorized(req);
 const enabled=services.ready&&(live?priceConfigured(env)&&env.CHECKOUT_BIRTHDAY_LIVE_ENABLED==="true"&&url.hostname==="quickagecalc.com":authorizedTest);
 if(req.method==="GET"&&action==="status")return reply({enabled,amount,currency,...(enabled&&!live?{test:true}:{})});
 if(req.method!=="POST"||req.headers.get("Origin")!==url.origin||!req.headers.get("Content-Type")?.startsWith("application/json"))return reply({error:"Invalid request."},403);
 const raw=await req.text();if(raw.length>1024)return reply({error:"Invalid request."},400);
 let input;try{input=JSON.parse(raw);if(!input||typeof input!=="object")throw Error()}catch{return reply({error:"Invalid request."},400)}
 if(action==="checkout"){
  if(!enabled)return reply({error:"Birthday checkout is not available yet."},503);
  if(input.amount!==amount)return reply({error:"Price changed. Reload the page."},409);
  const today=new Date().toISOString().slice(0,10);const asof=dateOnly(input.asof)&&Math.abs(+dateOnly(input.asof)- +dateOnly(today))<=86400000?input.asof:today;
  const name=typeof input.name==="string"?input.name.trim().slice(0,28):"";const message=typeof input.message==="string"?input.message.trim().slice(0,200):"";const theme=["rose","blue","purple"].includes(input.theme)?input.theme:"rose";
  try{lifeStats(input.dob,asof);birthdayProfile(input.dob)}catch{return reply({error:"Enter a valid birth date."},400)}
  const owner=services.cookie(req)||services.token();
  const ownerDigest=await services.digest(owner);
  const chunks=await sealPersonalization(env,ownerDigest,{dob:input.dob,asof,name,theme,message});
  const returnPage=url.origin+base+(services.test?.query||"");
  const form=new URLSearchParams({mode:"payment","line_items[0][quantity]":"1",success_url:returnPage+"#session_id={CHECKOUT_SESSION_ID}",cancel_url:returnPage+"#premium","metadata[qac_product]":tag,"metadata[qac_owner]":ownerDigest});
  if(services.test){
   form.set("customer_email",services.test.recipient);
   form.set("managed_payments[enabled]","false");
   form.set("allowed_payment_method_types[0]","card");
   form.set("line_items[0][price_data][currency]",currency);
   form.set("line_items[0][price_data][unit_amount]",String(amount));
   form.set("line_items[0][price_data][product_data][name]","QuickAgeCalc – Magical Birthday Card (TEST)");
  }else form.set("line_items[0][price]",env.STRIPE_BIRTHDAY_PRICE_ID);
  chunks.forEach((value,i)=>form.set(`metadata[qac_card_${i}]`,value));
  const s=await services.stripe("checkout/sessions",form);
  if(s.livemode!==live||!validId(s.id,live)||s.currency!==currency||s.amount_total!==amount||!s.url||new URL(s.url).origin!=="https://checkout.stripe.com")return reply({error:"Invalid checkout session."},502);
  return Response.json({url:s.url},{headers:{"Cache-Control":"no-store","Set-Cookie":"qac_order="+owner+"; Path=/api/numerology/; Secure; HttpOnly; SameSite=Lax; Max-Age=2592000"}});
 }
 if(action!=="order")return reply({error:"Not found."},404);
 if(!services.ready||(live&&!priceConfigured(env)))return reply({error:"Order service unavailable."},503);
 const id=input.session_id;if(!validId(id,live))return reply({error:"Order not found."},403);
 const owner=services.cookie(req),linkOK=typeof input.access==="string"&&/^[a-f0-9]{64}$/.test(input.access)&&input.access===await services.signature(id);
 if(!owner&&!linkOK)return reply({error:"Order not found."},403);
 const order=await validated(id,env,services);
 if(!order||(!linkOK&&order.session.metadata.qac_owner!==await services.digest(owner)))return reply({error:"Order not found or payment not verified."},403);
 const purchase=linkOK||!live?null:await purchaseEvent(id,amount,[{id:"birthday2027",name:"2027 Birthday Destiny Card",amount}]);
 if(services.test&&!linkOK){
  const sent=await deliverBirthday(id,env,services);
  return reply({reading:order.reading,purchase,testEmailSent:sent});
 }
 return reply({reading:order.reading,purchase})
}

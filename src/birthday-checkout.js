import {birthdayProfile,birthdayReading} from "./birthday-reading.js";
import {lifeStats,dateOnly} from "../born-pages/birthday-in-numbers/magical-card/life-stats.js";
import {purchaseEvent} from "./purchase-event.js";
const tag="BIRTHDAY_DESTINY_2027_V1",amount=299,currency="usd",base="/birthday-in-numbers/magical-card/";
const reply=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"}});
const validId=id=>typeof id==="string"&&/^cs_live_[a-zA-Z0-9]+$/.test(id);
const priceConfigured=env=>/^price_[a-zA-Z0-9]+$/.test(env.STRIPE_BIRTHDAY_PRICE_ID||"");
export function matchesBirthdayPayment(s,items,price){return s?.livemode===true&&s.mode==="payment"&&s.status==="complete"&&s.payment_status==="paid"&&s.currency===currency&&s.amount_total===amount&&s.amount_subtotal===amount&&s.metadata?.qac_product===tag&&items?.has_more===false&&items?.data?.length===1&&items.data[0].quantity===1&&items.data[0].price?.id===price}
async function validated(id,env,services){
 if(!validId(id)||!priceConfigured(env))return null;
 const path="checkout/sessions/"+encodeURIComponent(id),session=await services.stripe(path);
 if(!matchesBirthdayPayment(session,await services.stripe(path+"/line_items"),env.STRIPE_BIRTHDAY_PRICE_ID))return null;
 try{const numbers=JSON.parse(session.metadata.qac_numbers);const reading=birthdayReading(numbers);const m=session.metadata;if(m.qac_dob&&m.qac_asof){reading.stats=lifeStats(m.qac_dob,m.qac_asof);reading.name=m.qac_name||"Birthday Star";reading.theme=["rose","blue","purple"].includes(m.qac_theme)?m.qac_theme:"rose";reading.message=m.qac_message||"May your day be filled with love, joy, magic, and beautiful new beginnings."}return {session,reading}}catch{return null}
}
export async function deliverBirthday(id,env,services){
 const order=await validated(id,env,services);if(!order)return false;
 const email=order.session.customer_details?.email;if(!email)throw Error("Missing customer email");
 const link="https://quickagecalc.com"+base+"#"+new URLSearchParams({session_id:id,access:await services.signature(id)});
 const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"birthday-destiny/"+id},body:JSON.stringify({from:"QuickAgeCalc <reports@quickagecalc.com>",to:[email],subject:"Your 2027 Destiny Card is ready!",text:"Your complete personalized birthday card is ready. Open your private card to view, print or save it: "+link+"\nKeep this link private. Numerology and tarot are for entertainment and reflection."})});
 if(!r.ok)throw Error("Email delivery failed");return true
}
export async function handleBirthday(req,env,services){
 const url=new URL(req.url),action=url.pathname.split("/").at(-1);
 const enabled=services.ready&&priceConfigured(env)&&env.CHECKOUT_BIRTHDAY_LIVE_ENABLED==="true"&&url.hostname==="quickagecalc.com";
 if(req.method==="GET"&&action==="status")return reply({enabled,amount,currency});
 if(req.method!=="POST"||req.headers.get("Origin")!==url.origin||!req.headers.get("Content-Type")?.startsWith("application/json"))return reply({error:"Invalid request."},403);
 const raw=await req.text();if(raw.length>1024)return reply({error:"Invalid request."},400);
 let input;try{input=JSON.parse(raw);if(!input||typeof input!=="object")throw Error()}catch{return reply({error:"Invalid request."},400)}
 if(action==="checkout"){
  if(!enabled)return reply({error:"Birthday checkout is not available yet."},503);
  if(input.amount!==amount)return reply({error:"Price changed. Reload the page."},409);
  const today=new Date().toISOString().slice(0,10);const asof=dateOnly(input.asof)&&Math.abs(+dateOnly(input.asof)- +dateOnly(today))<=86400000?input.asof:today;
  const name=typeof input.name==="string"?input.name.trim().slice(0,28):"";const message=typeof input.message==="string"?input.message.trim().slice(0,200):"";const theme=["rose","blue","purple"].includes(input.theme)?input.theme:"rose";
  let numbers;try{lifeStats(input.dob,asof);numbers=birthdayProfile(input.dob)}catch{return reply({error:"Enter a valid birth date."},400)}
  const owner=services.cookie(req)||services.token();
  const form=new URLSearchParams({mode:"payment","line_items[0][price]":env.STRIPE_BIRTHDAY_PRICE_ID,"line_items[0][quantity]":"1",success_url:url.origin+base+"#session_id={CHECKOUT_SESSION_ID}",cancel_url:url.origin+base+"#premium","metadata[qac_product]":tag,"metadata[qac_owner]":await services.digest(owner),"metadata[qac_numbers]":JSON.stringify(numbers),"metadata[qac_dob]":input.dob,"metadata[qac_asof]":asof,"metadata[qac_name]":name,"metadata[qac_message]":message,"metadata[qac_theme]":theme});
  const s=await services.stripe("checkout/sessions",form);
  if(s.livemode!==true||s.currency!==currency||s.amount_total!==amount||!s.url||new URL(s.url).origin!=="https://checkout.stripe.com")return reply({error:"Invalid checkout session."},502);
  return Response.json({url:s.url},{headers:{"Cache-Control":"no-store","Set-Cookie":"qac_order="+owner+"; Path=/api/numerology/; Secure; HttpOnly; SameSite=Lax; Max-Age=2592000"}});
 }
 if(action!=="order")return reply({error:"Not found."},404);
 if(!services.ready||!priceConfigured(env))return reply({error:"Order service unavailable."},503);
 const id=input.session_id;if(!validId(id))return reply({error:"Order not found."},403);
 const owner=services.cookie(req),linkOK=typeof input.access==="string"&&/^[a-f0-9]{64}$/.test(input.access)&&input.access===await services.signature(id);
 if(!owner&&!linkOK)return reply({error:"Order not found."},403);
 const order=await validated(id,env,services);
 if(!order||(!linkOK&&order.session.metadata.qac_owner!==await services.digest(owner)))return reply({error:"Order not found or payment not verified."},403);
 const purchase=linkOK?null:await purchaseEvent(id,amount,[{id:"birthday2027",name:"2027 Birthday Destiny Card",amount}]);
 return reply({reading:order.reading,purchase})
}

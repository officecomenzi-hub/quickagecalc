import {quoteCart, cartPriceIds, launchEnds} from "./cart-pricing.js";
import {profile, fromNumbers} from "./numerology-engine.js";
import {report,wallpaper} from "./report-generator.js";
import {purchaseEvent} from "./purchase-event.js";
import {loveProfile,matrixProfile,nameProfile,premiumReport} from "./premium-reports.js";

const labels={annual:"2027 Destiny Code",love:"Love Compatibility Report",matrix:"Destiny Matrix Report",name:"Name Numerology Report"};
const catalog={
 STRIPE_ANNUAL_LAUNCH_PRICE_ID:"price_1UhYdoQuRZe2c5xENjCatoZo",
 STRIPE_ANNUAL_STANDARD_PRICE_ID:"price_1UhYeRQuRZe2c5xEBXcpCvhW",
 STRIPE_LOVE_PRICE_ID:"price_1UhYedQuRZe2c5xEYLvqRWa8",
 STRIPE_MATRIX_PRICE_ID:"price_1UhYeuQuRZe2c5xE6T3SmqwM",
 STRIPE_NAME_PRICE_ID:"price_1UhYfaQuRZe2c5xEEzYFzKRg",
 STRIPE_BUNDLE_PRICE_ID:"price_1UhYfjQuRZe2c5xE8Z56lUij",
};
const cartTag="NUMEROLOGY_CART_V1";
const reply=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
const validId=id=>typeof id==="string"&&/^cs_live_[a-zA-Z0-9]+$/.test(id);
export function deriveCart(products,input){
 const data={};
 for(const id of products){
  if(id==="annual"){const p=profile(input.annualDob);data.annual=[p.life,p.year,p.birthday]}
  if(id==="love")data.love=loveProfile(input.loveDobA,input.loveDobB);
  if(id==="matrix")data.matrix=matrixProfile(input.matrixDob);
  if(id==="name")data.name=nameProfile(input.name);
 }
 return data;
}

export function matchesCartPayment(session,items,quote){
 const expected=cartPriceIds(quote,catalog);
 const lines=items?.data;
 return session.livemode===true&&session.mode==="payment"&&session.status==="complete"&&
  session.payment_status==="paid"&&session.currency==="usd"&&session.amount_total===quote.total&&
  session.amount_subtotal===quote.total&&!items?.has_more&&lines?.length===expected.length&&
  expected.every(item=>lines.filter(line=>line.quantity===1&&line.price?.id===item.price).length===1);
}
async function validated(id,stripe){
 if(!validId(id))return null;
 const path="checkout/sessions/"+encodeURIComponent(id);
 const session=await stripe(path);
 if(session.metadata?.qac_product!==cartTag||!["launch","standard"].includes(session.metadata?.period))return null;
 const data=JSON.parse(session.metadata.reports);
 const quote=quoteCart(Object.keys(data),session.metadata.period==="launch"?launchEnds-1:launchEnds);
 if(!matchesCartPayment(session,await stripe(path+"/line_items"),quote))return null;
 return {session,quote,data};
}
function linkFor(id,access){
 return "https://quickagecalc.com/numerology-calculator/order.html#"+new URLSearchParams({session_id:id,access});
}

export async function deliverCart(id,env,services){
 const order=await validated(id,services.stripe);
 if(!order)return false;
 const email=order.session.customer_details?.email;
 if(!email)throw Error("Missing order email");
 const link=linkFor(id,await services.signature(id));
 const names=order.quote.products.map(p=>labels[p]);
 const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{
  Authorization:"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"numerology-cart/"+id,
 },body:JSON.stringify({from:"QuickAgeCalc <reports@quickagecalc.com>",to:[email],
  subject:"Your QuickAgeCalc reports are ready",
  text:"Your reports: "+names.join(", ")+". Open your private download page: "+link,
  html:'<div style="background:#241632;color:#f6ebdf;padding:28px;font:16px Arial"><h1>Your reports are ready</h1><ul>'+names.map(n=>"<li>"+n+"</li>").join("")+'</ul><p><a style="color:#f2d69f" href="'+link.replace(/&/g,"&amp;")+'">Open my private downloads</a></p><p>Keep this link private. Numerology is for entertainment and self-reflection.</p></div>',
 })});
 if(!response.ok)throw Error("Order email failed");
 return true;
}

export async function handleCart(request,env,services){
 const url=new URL(request.url);
 const action=url.pathname.split("/").at(-1);
 const enabled=services.ready&&env.CHECKOUT_CART_LIVE_ENABLED==="true"&&url.hostname==="quickagecalc.com";
 if(request.method==="GET"&&action==="status")return reply({enabled,launch:Date.now()<launchEnds});
 if(request.method!=="POST"||request.headers.get("Origin")!==url.origin||
  !request.headers.get("Content-Type")?.startsWith("application/json"))return reply({error:"Invalid request."},403);
 const raw=await request.text();
 if(raw.length>4096)return reply({error:"Invalid request."},400);
 let input;
 try{input=JSON.parse(raw);if(!input||typeof input!=="object")throw Error()}catch{return reply({error:"Invalid request."},400)}
 if(action==="checkout"){
  if(!enabled)return reply({error:"Collection checkout is unavailable."},503);
  let quote,data;
  try{quote=quoteCart(input.products);data=deriveCart(quote.products,input.personalization||{})}
  catch{return reply({error:"Check the selected reports and personalization fields."},400)}
  if(input.total!==quote.total)return reply({error:"The price changed. Reload the page before continuing."},409);
  const owner=services.cookie(request)||services.token();
  const prices=cartPriceIds(quote,catalog);
  const form=new URLSearchParams({
   mode:"payment","managed_payments[enabled]":"true",
   success_url:url.origin+"/numerology-calculator/order.html#session_id={CHECKOUT_SESSION_ID}",
   cancel_url:url.origin+"/numerology-calculator/#collection",
   "metadata[qac_product]":cartTag,"metadata[qac_owner]":await services.digest(owner),
   "metadata[period]":quote.launch?"launch":"standard","metadata[reports]":JSON.stringify(data),
  });
  prices.forEach((item,i)=>{form.set("line_items["+i+"][price]",item.price);form.set("line_items["+i+"][quantity]","1")});
  const session=await services.stripe("checkout/sessions",form);
  if(!session.livemode||new URL(session.url).origin!=="https://checkout.stripe.com")throw Error("Invalid checkout");
  return Response.json({url:session.url},{headers:{"Cache-Control":"no-store","Set-Cookie":"qac_order="+owner+"; Path=/api/numerology/; Secure; HttpOnly; SameSite=Lax; Max-Age=2592000"}});
 }
 if(!["order","file"].includes(action))return reply({error:"Not found."},404);
 if(!services.ready)return reply({error:"Order service unavailable."},503);
 const id=input.session_id;
 if(!validId(id))return reply({error:"Order not found."},403);
 const owner=services.cookie(request);
 const fromEmail=typeof input.access==="string"&&/^[a-f0-9]{64}$/.test(input.access)&&input.access===await services.signature(id);
 if(!owner&&!fromEmail)return reply({error:"Order not found."},403);
 const order=await validated(id,services.stripe);
 if(!order||(!fromEmail&&order.session.metadata.qac_owner!==await services.digest(owner)))return reply({error:"Order not found."},403);
 if(action==="order"){
  const {quote}=order;
  const items=quote.bundle
   ? [{id:"bundle",name:"Complete Numerology Bundle",amount:quote.total}]
   : quote.items.map(({id,amount})=>({id,name:labels[id],amount}));
  const purchase=fromEmail?null:await purchaseEvent(id,quote.total,items);
  return reply({products:quote.products.map(id=>({id,label:labels[id]})),total:quote.total,currency:"USD",fromEmail,purchase});
 }
 const product=input.product;
 if(!order.quote.products.includes(product)||!(input.format==="pdf"||product==="annual"&&input.format==="svg"))return reply({error:"File not included in this order."},404);
 const svg=input.format==="svg";
 const data=order.data[product];
 const bytes=product==="annual"?(svg?wallpaper(fromNumbers(...data)):report(fromNumbers(...data))):premiumReport(product,data);
 return new Response(bytes,{headers:{"Cache-Control":"no-store","Content-Type":svg?"image/svg+xml":"application/pdf","Content-Disposition":"attachment; filename="+product+"."+input.format,"Content-Security-Policy":"default-src 'none'; sandbox","X-Content-Type-Options":"nosniff"}});
}

import assert from "node:assert/strict";
import {mkdirSync,writeFileSync} from "node:fs";
import {deliverCart,handleCart} from "../src/cart-checkout.js";
import {productIds,quoteCart,cartPriceIds} from "../src/cart-pricing.js";

const env={CHECKOUT_CART_LIVE_ENABLED:"true",RESEND_API_KEY:"fake"};
const origin="https://quickagecalc.com";
const access="a".repeat(64);
const input={annualDob:"1978-02-13",loveDobA:"1990-01-15",loveDobB:"1991-04-22",matrixDob:"1990-01-15",name:"Sample Reader"};
const sessionId="cs_live_fixture";
const mockFetch=globalThis.fetch;
let sent=0, order, lines;
const realNow=Date.now;
Date.now=()=>Date.parse('2027-01-01T05:00:00Z');
let expectedPeriod='current';
globalThis.fetch=async (url,options)=>{
 assert.equal(url,"https://api.resend.com/emails");
 const mail=JSON.parse(options.body);
 assert.match(mail.html,/Open my private downloads/);
 assert.equal(mail.subject,"Your QuickAgeCalc reports are ready");
 assert.equal(options.headers["Idempotency-Key"],"numerology-cart/"+sessionId);
 sent++;
 return new Response(null,{status:200});
};
const services={
 ready:true,cookie:()=>null,token:()=>"owner",digest:async()=>"digest",signature:async()=>access,
 stripe:async(path,body)=>{
  if(body){
   assert.equal(path,"checkout/sessions");
   const metadata=Object.fromEntries([...body].filter(([key])=>key.startsWith("metadata[")).map(([key,value])=>[key.slice(9,-1),value]));
   assert.ok(!JSON.stringify(metadata).includes(input.annualDob));
   assert.ok(!JSON.stringify(metadata).includes(input.name));
   lines=[...body].filter(([key])=>key.endsWith("][price]")).map(([,id])=>({quantity:1,price:{id}}));
   assert.equal(metadata.period,expectedPeriod);
   const quote=quoteCart(Object.keys(JSON.parse(metadata.reports)),metadata.period);
   order={id:sessionId,livemode:true,mode:"payment",status:"complete",payment_status:"paid",currency:"usd",amount_subtotal:quote.total,amount_total:quote.total,metadata,customer_details:{email:"fixture@example.com"}};
   return {id:sessionId,livemode:true,currency:"usd",amount_total:quote.total,url:"https://checkout.stripe.com/fixture"};
  }
  return path.endsWith("/line_items")?{data:lines,has_more:false}:order;
 },
};
const request=(action,body)=>new Request(origin+"/api/numerology/cart/"+action,{
 method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify(body),
});
try{
 mkdirSync("cart-visual-samples",{recursive:true});
 for(let mask=1;mask<16;mask++){
  const products=productIds.filter((_,index)=>mask&(1<<index));
  const quote=quoteCart(products);
  assert.equal((await handleCart(request("checkout",{products,personalization:input,total:quote.total+1}),env,services)).status,409);
  assert.equal((await handleCart(request("checkout",{products,personalization:input,total:quote.total}),env,services)).status,200);
  assert.equal(lines.length,quote.bundle?1:products.length);
  assert.equal(await deliverCart(sessionId,env,services),true);
  assert.equal((await handleCart(request("order",{session_id:sessionId}),env,services)).status,403);
  const credentials={session_id:sessionId,access};
  const verified=await handleCart(request("order",credentials),env,services);
  assert.equal(verified.status,200);
  const fromEmail=await verified.json();
  assert.deepEqual(fromEmail.products.map(x=>x.id),products);
  assert.equal(fromEmail.purchase,null);
  const browser={...services,cookie:()=>"owner"};
  const fromCheckout=await (await handleCart(request("order",{session_id:sessionId}),env,browser)).json();
  assert.match(fromCheckout.purchase.transaction_id,/^[a-f0-9]{64}$/);
  assert.equal(fromCheckout.purchase.value,quote.total/100);
  assert.equal(fromCheckout.purchase.currency,"USD");
  assert.deepEqual(fromCheckout.purchase.items.map(item=>item.item_id),quote.bundle?["bundle"]:products);
  assert.equal(Math.round(fromCheckout.purchase.items.reduce((total,item)=>total+item.price,0)*100),quote.total);
  for(const product of products){
   const file=await handleCart(request("file",{...credentials,product,format:"pdf"}),env,services);
   assert.equal(file.headers.get("content-type"),"application/pdf");
   const bytes=new Uint8Array(await file.arrayBuffer());
   assert.match(new TextDecoder().decode(bytes),/^%PDF-/);
   if(mask===15)writeFileSync("cart-visual-samples/"+product+".pdf",bytes);
  }
  if(products.includes("annual")){
   const file=await handleCart(request("file",{...credentials,product:"annual",format:"svg"}),env,services);
   assert.match(await file.text(),/<svg/);
  }
  if(products.length<4)assert.equal((await handleCart(request("file",{...credentials,product:productIds.find(id=>!products.includes(id)),format:"pdf"}),env,services)).status,404);
  order.payment_status="unpaid";
  assert.equal(await deliverCart(sessionId,env,services),false);
  order.payment_status="paid";
  lines[0].price.id="price_wrong";
  assert.equal(await deliverCart(sessionId,env,services),false);
 }
 assert.equal(sent,15);
 const status=await handleCart(new Request(origin+"/api/numerology/cart/status"),env,services);
 assert.deepEqual(await status.json(),{enabled:true,prices:{annual:1990,love:999,matrix:1499,name:499},bundlePrice:3890});
 for(const period of ["launch","standard"]){
  const quote=quoteCart(productIds,period);
  order.metadata.period=period;
  order.amount_total=order.amount_subtotal=quote.total;
  lines=cartPriceIds(quote).map(line=>({quantity:1,price:{id:line.price}}));
  const historical=await handleCart(request("order",{session_id:sessionId,access}),env,services);
  assert.equal(historical.status,200);
  assert.equal((await historical.json()).total,quote.total);
 }
 assert.equal((await handleCart(request("checkout",{products:["annual"],total:799,personalization:input}),{...env,CHECKOUT_CART_LIVE_ENABLED:"false"},services)).status,503);
 // Promo checkout, then verify delivery after expiration.
 Date.now=()=>Date.parse('2027-01-01T04:30:00Z'); expectedPeriod='newyear';
 const promo=quoteCart(['annual'],'newyear');
 assert.equal(promo.total,199);
 assert.equal((await handleCart(request("checkout",{products:["annual"],total:199,personalization:input}),env,services)).status,200);
 assert.equal(lines[0].price.id,'price_1Uso4zQuRZe2c5xEwcuPGzjb');
 Date.now=()=>Date.parse('2027-01-01T05:00:00Z');
 assert.equal((await handleCart(request("checkout",{products:["annual"],total:199,personalization:input}),env,services)).status,409);
 assert.equal(await deliverCart(sessionId,env,services),true);
}finally{globalThis.fetch=mockFetch;Date.now=realNow}
console.log("15 checkout, verification, private delivery and download combinations passed");

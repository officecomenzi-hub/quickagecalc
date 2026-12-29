import assert from "node:assert/strict";
import {createHmac} from "node:crypto";
import {readFileSync} from "node:fs";
import {DatabaseSync} from "node:sqlite";
import test from "node:test";
import {handleRequest} from "../gumroad-worker.mjs";

test("signed sale → private link → personalization → bundle download and refund", async () => {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../gumroad-migrations/0001_orders.sql",import.meta.url),"utf8"));
  const ORDERS = {prepare(sql) {return {bind(...args) {
    return {first:()=>db.prepare(sql).get(...args),run:()=>db.prepare(sql).run(...args)};
  }};}};
  const origin = "https://qac-gumroad-test.example";
  const now = 1780000000000;
  const env = {
    ORDERS,GUMROAD_ORDER_ORIGIN:origin,GUMROAD_API_TOKEN:"mock-api-key",
    RESEND_API_KEY:"mock-resend-key",GUMROAD_PING_SECRET:"mock-signature-key-for-local-test-only",
    GUMROAD_LINK_SECRET:"different-order-link-key-for-local-test-only",
  };
  const id = "accepted-sample==";
  let refunded = false;
  let emailRequests = 0;
  let emailsSent = 0;
  let link;
  let failNext = true;
  async function fetcher(url, options) {
    if (url === "https://api.resend.com/emails") {
      emailRequests++;
      assert.equal(options.headers["Idempotency-Key"],"gumroad-order/" + id);
      if (failNext) { failNext = false; return new Response(null,{status:503}); }
      emailsSent++;
      const email = JSON.parse(options.body);
      assert.deepEqual(email.to,["buyer@example.test"]);
      link = new URL(email.text.split("\n").at(-1));
      return Response.json({id:"mock-email"});
    }
    assert.equal(url,"https://api.gumroad.com/v2/sales/accepted-sample%3D%3D");
    return Response.json({success:true,sale:{
      id,product_id:"FvoXFZERJ5dmIpGFJX4w1w==",price:2499,email:"buyer@example.test",refunded,
    }});
  }
  const timestamp = now / 1000;
  function ping(testFlag,signCorrectly=true) {
    const body = new URLSearchParams({sale_id:id,test:String(testFlag)});
    const signature = createHmac("sha256",signCorrectly?env.GUMROAD_PING_SECRET:"wrong")
      .update(timestamp+"."+body.toString()).digest("hex");
    return handleRequest(new Request(origin+"/api/ping",{method:"POST",body,headers:{
      "X-Gumroad-Signature":"t="+timestamp+",v1="+signature,
    }}),env,fetcher,now);
  }
  assert.equal((await ping(false,false)).status,403);
  assert.equal((await ping(true)).status,200);
  assert.equal(emailRequests,0);
  assert.equal((await ping(false)).status,502);
  assert.equal((await ping(false)).status,200);
  assert.equal((await ping(false)).status,200);
  assert.equal(emailRequests,2);
  assert.equal(emailsSent,1);
  assert.equal(link.origin,origin);
  assert.equal(link.pathname,"/order");
  assert.equal(link.search,"");
  const orderPage = await handleRequest(new Request(link),env,fetcher,now);
  assert.equal(orderPage.status,200);
  assert.match(await orderPage.text(),/Your QuickAgeCalc order/);
  const credentials = Object.fromEntries(new URLSearchParams(link.hash.slice(1)));
  function order(path,fields={}) {
    return handleRequest(new Request(origin+"/api/"+path,{
      method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},
      body:JSON.stringify({...credentials,...fields}),
    }),env,fetcher,now);
  }
  assert.equal((await order("order",{access:"0".repeat(64)})).status,403);
  assert.equal((await order("file",{product:"annual",format:"pdf"})).status,409);
  const personalization = {annualDob:"1978-02-13",loveDobA:"1978-02-13",
    loveDobB:"1980-03-14",matrixDob:"1978-02-13",name:"Jane Example"};
  assert.equal((await order("personalize",{personalization:{}})).status,400);
  const response = await (await order("personalize",{personalization})).json();
  assert.deepEqual(response,{personalized:true,products:["annual","love","matrix","name"]});
  const getStored = () => db.prepare("SELECT reports FROM gumroad_orders").get().reports;
  const stored = getStored();
  assert.doesNotMatch(stored,/Jane Example|1978-02-13/);
  assert.equal((await order("personalize",{personalization:{...personalization,name:"Different"}})).status,200);
  assert.equal(getStored(),stored);
  for (const product of response.products) {
    const result = await order("file",{product,format:"pdf"});
    assert.equal(result.status,200);
    assert.equal((await result.text()).slice(0,4),"%PDF");
  }
  assert.match(await (await order("file",{product:"annual",format:"svg"})).text(),/^<svg/);
  refunded = true;
  assert.equal((await order("file",{product:"annual",format:"pdf"})).status,403);
});

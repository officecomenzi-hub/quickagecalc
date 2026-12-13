import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,mkdir} from "node:fs/promises";
import {resolve,extname} from "node:path";
import {chromium} from "playwright";
import {birthdayProfile,birthdayReading} from "../src/birthday-reading.js";
import {lifeStats} from "../born-pages/birthday-in-numbers/magical-card/life-stats.js";

const cardPath="/birthday-in-numbers/magical-card/";
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".webp":"image/webp"};
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,"http://localhost");
 if(url.pathname==="/api/numerology/birthday/status"){res.setHeader("Content-Type","application/json");res.end(JSON.stringify({enabled:false,amount:299,currency:"usd"}));return}
 if(url.pathname==="/api/numerology/birthday/order"){res.writeHead(403,{"Content-Type":"application/json"});res.end(JSON.stringify({error:"Order not found."}));return}
 try{
 const rel=url.pathname.startsWith("/birthday-in-numbers/")?"/born-pages"+url.pathname:url.pathname;
 const path=resolve("."+ (rel.endsWith("/")?rel+"index.html":rel));
 if(!path.startsWith(process.cwd()+"/"))throw Error("bad path");
 const body=await readFile(path);res.writeHead(200,{"Content-Type":types[extname(path)]||"application/octet-stream"});res.end(body);
 }catch{res.writeHead(404);res.end()}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const origin="http://127.0.0.1:"+server.address().port;
const browser=await chromium.launch({headless:true});
await mkdir("birthday-visual-samples",{recursive:true});
try{
 for(const [label,width,height] of [["desktop",1440,1000],["mobile",390,844],["small-mobile",320,700]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.route("https://**/*",route=>route.abort());
  await page.clock.setFixedTime(new Date("2026-12-12T12:00:00Z"));
  const response=await page.goto(origin+cardPath);assert.equal(response.status(),200);
  const hero=await page.locator(".gift-photo").boundingBox();
  assert.ok(hero && hero.y < height && hero.y + hero.height > 0,
    "The original gift should appear in the opening viewport");
  await page.locator("#birth").fill("1978-02-13");
  assert.equal(await page.locator("#asof").count(),0);
  await page.locator("#generate").click();
  await page.waitForFunction(()=>document.querySelector("#days").textContent==="17,834");
  await page.locator(".gift-effects .magic-burst").first().waitFor({state:"attached"});
  await page.waitForTimeout(2050);
  assert.equal(await page.locator("#seconds").innerText(),"1,540,857,600");
  assert.equal(await page.locator("#chinese").innerText(),"Earth Horse");
  assert.equal(await page.locator("#countdown").innerText(),"63");
  assert.equal(await page.locator("#buy").isDisabled(),true);
  assert.equal(await page.locator(".magic-confetti").count(),44);
  assert.equal(await page.locator(".magic-particle").count(),42);
  const state=await page.evaluate(()=>{
   const image=document.querySelector(".gift-photo");
   const butterfly=document.querySelector(".gift-butterfly");
   return {viewport:innerWidth,scroll:document.documentElement.scrollWidth,
    image:image.naturalWidth,animation:getComputedStyle(butterfly).animationName};
  });
  assert.ok(state.scroll<=state.viewport+1,JSON.stringify(state));
  assert.equal(state.image,540);
  assert.notEqual(state.animation,"none");
  await page.screenshot({path:"birthday-visual-samples/"+label+".png",fullPage:true,animations:"allow"});
  await page.locator("#wish").click();assert.equal(await page.locator("#wish").innerText(),"Wish made! May your new year be beautiful.");
  await page.locator("#replay").click();assert.equal(await page.locator("#wish").innerText(),"Make a wish");
  await page.clock.setFixedTime(new Date("2026-09-17T12:00:00Z"));await page.locator("#birth").fill("2019-09-16");
  assert.equal(await page.locator("#days").innerText(),"2,558");
  assert.equal(await page.locator("#seconds").innerText(),"221,011,200");
  await page.locator("#cardTheme").selectOption("blue");assert.equal(await page.locator("#card").getAttribute("data-theme"),"blue");assert.equal(await page.locator("#cardLang").count(),0);assert.equal((await page.locator("#greeting").textContent()).trim(),"Happy Birthday!");assert.deepEqual(errors,[]);
  await page.locator("#sampleReading").click();assert.equal(await page.locator("#paidReading").isVisible(),true);assert.match(await page.locator("#paidReading").innerText(),/Illustrative sample/);assert.equal(await page.locator(".birthday-stat").count(),18);assert.match(await page.locator("#paidReading").innerText(),/17\/8 energy/);assert.match(await page.locator("#paidReading").innerText(),/Happy Birthday, Alex!/);await page.locator("#paidReading").getByRole("button",{name:"Close sample"}).click();await page.close();
 }
 // Delay either response explicitly so the assertion proves both possible orders.
 for (const first of ["order","status"]) {
  const page=await browser.newPage();
  await page.route("https://**/*",route=>route.abort());
  const second=first==="order"?"status":"order";
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  await page.route("**/api/numerology/birthday/*",async route=>{
   const action=new URL(route.request().url()).pathname.split("/").at(-1);
   if(action===second)await gate;
   if(action==="status")await route.fulfill({json:{enabled:false,amount:299,currency:"usd"}});
   else await route.fulfill({status:403,json:{error:"Order not found."}});
  });
  const ready=first==="order"?["#orderNote","Order not found."]:["#payNote","Premium checkout is not enabled yet."];
  await page.goto(origin+cardPath+"#session_id=cs_live_TEST&access=private_test");
  try{await page.waitForFunction(([selector,value])=>document.querySelector(selector)?.textContent===value,ready)}
  finally{release()}
  await page.waitForFunction(()=>document.querySelector("#orderNote").textContent==="Order not found."&&document.querySelector("#payNote").textContent==="Premium checkout is not enabled yet.");
  assert.equal(await page.locator("#qac-share-panel").count(),0);
  await page.close();
 }
 // Private recovery uses the real renderer and a locally generated reading, not a payment.
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
 await page.route("https://**/*",route=>route.abort());
 const dob="1978-02-13";
 const reading={
  ...birthdayReading(birthdayProfile(dob)),
  stats:lifeStats(dob,"2026-12-13"),
  name:"Alex",
  theme:"blue",
  message:"May your next trip around the Sun be your most beautiful one yet.",
 };
 await page.route("**/api/numerology/birthday/order",async route=>{
  assert.equal(route.request().postDataJSON().access,"example_only");
  await route.fulfill({json:{reading,purchase:null}});
 });
 await page.addInitScript(() => { window.print = () => {}; });
 await page.goto(origin+cardPath+"#session_id=cs_live_FIXTURE&access=example_only");
 await page.getByText("Your personal reading",{exact:true}).waitFor();
 assert.equal(await page.locator("#paidReading .birthday-stat").count(),18);
 assert.equal(await page.locator("#paidReading").getByRole("button",{name:"Print / save your Destiny Card"}).isVisible(),true);
 assert.equal(await page.locator("#sampleReading").isVisible(),false);
 assert.equal(await page.locator("#qac-share-panel").count(),0);
 assert.equal(await page.locator('script[src$="purchase-analytics.js"]').count(),0);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.locator("#paidReading").screenshot({path:"birthday-visual-samples/paid-card-mobile.png",animations:"disabled",timeout:10000});
 const downloadReady=page.waitForEvent("download");
 await page.getByRole("button",{name:"Download A4 image (PNG)"}).click();
 const download=await downloadReady;
 assert.equal(download.suggestedFilename(),"QuickAgeCalc-Birthday-Card-A4.png");
 const exportPath="birthday-visual-samples/paid-card-a4.png";
 await download.saveAs(exportPath);
 const png=await readFile(exportPath);
 assert.equal(png.readUInt32BE(16),2480);
 assert.equal(png.readUInt32BE(20),3508);
 assert.equal(png.toString("ascii",37,41),"pHYs");
 assert.equal(png.readUInt32BE(41),11811);
 assert.equal(png.readUInt32BE(45),11811);
 const colors=await page.evaluate(async()=>{
  const {makeBirthdayA4,birthdayArt}=await import("./birthday-a4.js?v=palette-2");
  const pixel=async theme=>{
   const blob=await makeBirthdayA4({theme,name:"Alex",tarot:{}},{theme:"rose",statsFields:[],sections:[]});
   const image=await createImageBitmap(blob);const canvas=document.createElement("canvas");canvas.width=canvas.height=1;
   const ctx=canvas.getContext("2d");ctx.drawImage(image,Math.round(75*2480/1000),Math.round(110*3508/1414),1,1,0,0,1,1);return Array.from(ctx.getImageData(0,0,1,1).data).slice(0,3);
  };
  return {blue:await pixel("blue"),rose:await pixel("rose"),purple:await pixel("purple"),blueArt:birthdayArt("blue")};
 });
 assert.deepEqual(colors.blue,[224,237,249]);
 assert.deepEqual(colors.rose,[241,228,244]);
 assert.deepEqual(colors.purple,[230,220,245]);
 assert.ok(colors.blueArt.endsWith("art-blue.webp"));
 await page.getByRole("button",{name:"Print / save your Destiny Card"}).click();
 await page.locator("body.birthday-a4-printing").waitFor();
 const pdf=await page.pdf({path:"birthday-visual-samples/paid-card-a4.pdf",preferCSSPageSize:true,printBackground:true});
 assert.equal((pdf.toString("latin1").match(/\/Type \/Page\b/g)||[]).length,1);
 await page.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
 assert.equal(await page.locator(".birthday-a4-sheet").count(),0);
 await page.close();
 console.log("Birthday Chromium layout, calculations, animation, replay and private link checks passed.");
}finally{await browser.close();await new Promise(r=>server.close(r))}

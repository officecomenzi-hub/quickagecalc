import assert from 'node:assert/strict';
import {profile,fromNumbers} from '../src/numerology-engine.js';
import {report,wallpaper} from '../src/report-generator.js';
import worker from '../worker.js';
const p=profile('1978-02-13');
assert.equal(p.life,4);assert.equal(p.year,8);assert.equal(p.birthday,4);
assert.deepEqual(p.months.map(m=>m.number),[9,1,2,3,4,5,6,7,8,9,1,2]);
assert.deepEqual(p.months.map(m=>m.days.length),[31,28,31,30,31,30,31,31,30,31,30,31]);
assert.deepEqual(fromNumbers(4,8,4),p);
for(const d of ['2025-02-29','2026-04-31','0000-01-01','2099-01-01','invalid'])assert.throws(()=>profile(d));
assert.doesNotThrow(()=>profile('2000-02-29'));
assert.throws(()=>fromNumbers(0,8,4));
const pdf=new TextDecoder().decode(report(p));assert.ok(pdf.startsWith('%PDF-1.4'));assert.match(pdf,/\/Count 33\b/);assert.ok(!pdf.includes('1978-02-13'));assert.ok(pdf.includes('HOW TO USE YOUR PERSONAL DAYS'));assert.ok(pdf.includes('DAILY DESTINY MAP'));assert.ok(pdf.includes('Resolve a manageable misunderstanding'));assert.ok(pdf.includes('Express your needs directly'));assert.ok(!pdf.includes('How could you apply this theme'));const x=Number(pdf.match(/startxref\n(\d+)/)[1]);assert.equal(pdf.slice(x,x+4),'xref');
const sample = new TextDecoder().decode(report(p, {sample:true}));
assert.match(sample,/\/Count 3\b/);
assert.match(sample,/January 2027/);
assert.match(sample,/January \| DAILY DESTINY MAP/);
assert.ok(!sample.includes('February 2027'));
assert.match(wallpaper(p),/width="1080" height="1920"/);assert.match(wallpaper(p),/I act with purpose and integrity/);
const base='https://quickagecalc.com/api/numerology/';
const realNow = Date.now;
Date.now = () => Date.parse('2027-01-01T04:59:59Z');
assert.equal((await worker.fetch(new Request(base+'status'),{})).status,200);
assert.equal((await (await worker.fetch(new Request(base+'status'),{})).json()).enabled,false);
const env={STRIPE_WEBHOOK_SECRET:'whsec_fake',RESEND_API_KEY:'fake',REPORT_LINK_SECRET:'x'.repeat(64),STRIPE_SECRET_KEY:'sk_test_fake',STRIPE_PRICE_ID:'price_1UglJUJkPCQ2VHCMn4Rce6Xj',CHECKOUT_TEST_ENABLED:'true'};
assert.equal((await worker.fetch(new Request(base+'webhook',{method:'POST',body:'{}'}),env)).status,400);
assert.equal((await worker.fetch(new Request(base+'checkout',{method:'POST',headers:{Origin:'https://invalid.example'},body:'{}'}),env)).status,403);
console.log('Numerology, document structure and basic security tests passed');

for(const year of [1,2,3,4,5,6,7,8,9,11,22,33]){const rendered=new TextDecoder().decode(report(fromNumbers(4,year,4)));assert.match(rendered,/\/Count 33\b/);assert.ok(rendered.includes('LOVE AND RELATIONSHIPS'));assert.ok(rendered.includes('CAREER AND PURPOSE'));assert.ok(rendered.includes('MONEY AND RESOURCES'));}

const live = {...env, CHECKOUT_LIVE_ENABLED:'true', STRIPE_LIVE_SECRET_KEY:'sk_live_fake', STRIPE_LIVE_WEBHOOK_SECRET:'whsec_live_fake'};
const fetchBeforeTest = globalThis.fetch;
const checkoutRequest = amount => new Request(base+'checkout',{
  method:'POST', headers:{Origin:'https://quickagecalc.com','Content-Type':'application/json'},
  body:JSON.stringify({dob:'1978-02-13',amount}),
});
try {
  const sessions = [];
  let ownerCookie;
  let ownerHash;
  globalThis.fetch = async (url, options) => {
    assert.equal(url,'https://api.stripe.com/v1/checkout/sessions');
    assert.equal(options.headers.Authorization,'Bearer sk_live_fake');
    sessions.push(options.body.get('line_items[0][price]'));
    ownerHash ??= options.body.get('metadata[qac_owner]');
    assert.match(options.body.get('success_url'), /success\.html#session_id=\{CHECKOUT_SESSION_ID\}$/);
    return Response.json({livemode:true,currency:'usd',amount_total:options.body.get('line_items[0][price]')==='price_1Uso4zQuRZe2c5xEwcuPGzjb'?199:1990,url:'https://checkout.stripe.com/example'});
  };
  assert.equal((await worker.fetch(checkoutRequest(1990),live)).status,409);
  const checkout = await worker.fetch(checkoutRequest(199),live);
  assert.equal(checkout.status,200);
  ownerCookie = checkout.headers.get('set-cookie').split(';')[0];
  Date.now = () => Date.parse('2027-01-01T05:00:00Z');
  assert.equal((await worker.fetch(checkoutRequest(799),live)).status,409);
  assert.equal((await worker.fetch(checkoutRequest(2900),live)).status,409);
  assert.equal((await worker.fetch(checkoutRequest(1990),live)).status,200);
  assert.equal((await worker.fetch(checkoutRequest(199),live)).status,409);
  assert.deepEqual(sessions,['price_1Uso4zQuRZe2c5xEwcuPGzjb','price_1UizRqQuRZe2c5xE6OTWFjak']);
  assert.equal((await worker.fetch(checkoutRequest(1990),{...live,STRIPE_LIVE_SECRET_KEY:''})).status,503);

  const orderSession = 'cs_live_fixture';
  const emailRequest = (session_id, cookie = ownerCookie) => new Request(base+'deliver',{
    method:'POST', headers:{Origin:'https://quickagecalc.com',Cookie:cookie},
    body:JSON.stringify({session_id}),
  });
  let paid = true;
  let emailOK = true;
  globalThis.fetch = async (url) => {
    const test = url.includes('cs_test_');
    const legacy = url.includes('cs_live_legacy');
    const promo = url.includes('cs_live_promo');
    const priceId = test ? env.STRIPE_PRICE_ID
      : legacy ? 'price_1UhYdoQuRZe2c5xENjCatoZo' : promo ? 'price_1Uso4zQuRZe2c5xEwcuPGzjb' : 'price_1UizRqQuRZe2c5xE6OTWFjak';
    if (url.endsWith('/line_items')) return Response.json({data:[{price:{id:priceId},quantity:1}]});
    if (url.includes('/checkout/sessions/')) return Response.json({
      id: test ? 'cs_test_fixture' : orderSession,
      livemode: !test, mode:'payment', status:'complete', payment_status:paid?'paid':'unpaid',
      currency:'usd', amount_total:test||legacy?799:promo?199:1990, metadata:{qac_product:'DESTINY2027',qac_owner:ownerHash,qac_numbers:'4,8,4'},
      customer_details:{email:'test@example.com'},
    });
    assert.equal(url,'https://api.resend.com/emails');
    return new Response(null,{status:emailOK?200:502});
  };
  const tracked = await (await worker.fetch(emailRequest(orderSession),live)).json();
  assert.equal(tracked.sent,true);
  assert.match(tracked.purchase.transaction_id,/^[a-f0-9]{64}$/);
  assert.equal(tracked.purchase.value,19.90);
  assert.equal(tracked.purchase.currency,'USD');
  assert.deepEqual(tracked.purchase.items,[{item_id:'annual',item_name:'2027 Destiny Code',price:19.90,quantity:1}]);
  assert.equal((await (await worker.fetch(emailRequest('cs_live_legacy'),live)).json()).purchase.value,7.99);
  assert.equal((await (await worker.fetch(emailRequest('cs_live_promo'),live)).json()).purchase.value,1.99);
  assert.ok(!JSON.stringify(tracked.purchase).includes(orderSession));
  assert.ok(!JSON.stringify(tracked.purchase).includes('@'));
  const downloaded = await worker.fetch(new Request(base+'download',{
    method:'POST', headers:{Origin:'https://quickagecalc.com',Cookie:ownerCookie},
    body:JSON.stringify({session_id:orderSession,format:'pdf'}),
  }),live);
  assert.equal(downloaded.headers.get('Content-Type'),'application/pdf');
  assert.match(await downloaded.text(),/\/Count 33\b/);
  const event = JSON.stringify({livemode:true,type:'checkout.session.completed',data:{object:{
    id:orderSession,metadata:{qac_product:'DESTINY2027'},
  }}});
  const time = Math.floor(Date.now()/1000);
  const encoder = new TextEncoder();
  const signingKey = await crypto.subtle.importKey('raw',encoder.encode(live.STRIPE_LIVE_WEBHOOK_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC',signingKey,encoder.encode(time+'.'+event)));
  const hex = Array.from(signature, byte=>byte.toString(16).padStart(2,'0')).join('');
  const delivered = await worker.fetch(new Request(base+'webhook',{
    method:'POST',headers:{'Stripe-Signature':'t='+time+',v1='+hex},body:event,
  }),live);
  assert.deepEqual(await delivered.json(),{received:true});
  emailOK = false;
  const delayedEmail = await worker.fetch(emailRequest(orderSession),live);
  assert.equal(delayedEmail.status,502);
  assert.deepEqual((await delayedEmail.json()).purchase,tracked.purchase);
  assert.equal((await worker.fetch(emailRequest(orderSession,''),live)).status,403);
  paid = false;
  assert.equal((await worker.fetch(emailRequest(orderSession),live)).status,403);
  paid = true;
  emailOK = true;
  assert.deepEqual(await (await worker.fetch(emailRequest('cs_test_fixture'),env)).json(),{sent:true,purchase:null});
} finally {
  Date.now = realNow;
  globalThis.fetch = fetchBeforeTest;
}


import {lifeStats,chinese,dateOnly} from '../born-pages/birthday-in-numbers/magical-card/life-stats.js';
import {birthdayProfile,birthdayReading} from '../src/birthday-reading.js';
import {matchesBirthdayPayment,handleBirthday} from '../src/birthday-checkout.js';
const birthdayStats=lifeStats('1978-02-13','2026-12-12');
assert.equal(birthdayStats.days,'17,834');
assert.equal(birthdayStats.seconds,'1,540,857,600');
assert.equal(birthdayStats.age,'48 years, 9 months, 29 days');
assert.equal(birthdayStats.chinese,'Earth Horse');
assert.equal(birthdayStats.countdown,'63');
assert.equal(lifeStats('2000-02-29','2025-02-28').birthdays,'25');
assert.equal(lifeStats('2000-02-29','2025-02-28').countdown,'0');
assert.equal(chinese(dateOnly('2024-02-09')),'Water Rabbit');
assert.equal(chinese(dateOnly('2024-02-10')),'Wood Dragon');
assert.throws(()=>lifeStats('2025-02-29','2026-12-12'));
assert.throws(()=>lifeStats('2026-12-12','2026-12-11'));
const birthdayNumbers=birthdayProfile('1978-02-13');
assert.deepEqual(birthdayNumbers,[4,8,4,17]);
const birthdayMini=birthdayReading(birthdayNumbers);
assert.equal(birthdayMini.tarot.name,'The Star');
assert.equal(birthdayMini.power.month,'September');
assert.equal(birthdayMini.mindful.month,'October');
assert.ok(birthdayMini.love&&birthdayMini.money&&birthdayMini.career);
assert.ok(!JSON.stringify(birthdayMini).includes('1978-02-13'));
for(let n=0;n<22;n++)for(const year of [1,2,3,4,5,6,7,8,9,11,22,33])assert.ok(birthdayReading([4,year,4,n]).tarot.name);
const birthdayPrice='price_birthdaytest',birthdaySession={livemode:true,mode:'payment',status:'complete',payment_status:'paid',currency:'usd',amount_total:299,amount_subtotal:299,metadata:{qac_product:'BIRTHDAY_DESTINY_2027_V1'}},birthdayItems={has_more:false,data:[{quantity:1,price:{id:birthdayPrice}}]};
assert.ok(matchesBirthdayPayment(birthdaySession,birthdayItems,birthdayPrice));
assert.ok(!matchesBirthdayPayment({...birthdaySession,payment_status:'unpaid'},birthdayItems,birthdayPrice));
assert.ok(!matchesBirthdayPayment({...birthdaySession,amount_total:199},birthdayItems,birthdayPrice));
assert.ok(!matchesBirthdayPayment(birthdaySession,birthdayItems,'price_other'));
const birthdayApi='https://quickagecalc.com/api/numerology/birthday/';
assert.equal((await (await worker.fetch(new Request(birthdayApi+'status'),{})).json()).enabled,false);
assert.equal((await worker.fetch(new Request(birthdayApi+'checkout',{method:'POST',headers:{Origin:'https://quickagecalc.com','Content-Type':'application/json'},body:'{}'}),{})).status,503);
assert.equal((await worker.fetch(new Request(birthdayApi+'order',{method:'POST',headers:{Origin:'https://evil.example','Content-Type':'application/json'},body:'{}'}),{})).status,403);
console.log('Birthday card calculations, tarot and payment verification tests passed');

await import('./birthday-fulfillment.mjs');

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
  globalThis.fetch = async (url, options) => {
    assert.equal(url,'https://api.stripe.com/v1/checkout/sessions');
    assert.equal(options.headers.Authorization,'Bearer sk_live_fake');
    sessions.push(options.body.get('line_items[0][price]'));
    return Response.json({livemode:true,url:'https://checkout.stripe.com/example'});
  };
  assert.equal((await worker.fetch(checkoutRequest(799),live)).status,200);
  Date.now = () => Date.parse('2027-01-01T05:00:00Z');
  assert.equal((await worker.fetch(checkoutRequest(799),live)).status,409);
  assert.equal((await worker.fetch(checkoutRequest(2900),live)).status,200);
  assert.deepEqual(sessions,['price_1UhYdoQuRZe2c5xENjCatoZo','price_1UhYeRQuRZe2c5xEBXcpCvhW']);
  assert.equal((await worker.fetch(checkoutRequest(2900),{...live,STRIPE_LIVE_SECRET_KEY:''})).status,503);
} finally {
  Date.now = realNow;
  globalThis.fetch = fetchBeforeTest;
}

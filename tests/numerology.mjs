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
assert.equal((await worker.fetch(new Request(base+'status'),{})).status,200);
assert.equal((await (await worker.fetch(new Request(base+'status'),{})).json()).enabled,false);
const env={STRIPE_WEBHOOK_SECRET:'whsec_fake',RESEND_API_KEY:'fake',REPORT_LINK_SECRET:'x'.repeat(64),STRIPE_SECRET_KEY:'sk_test_fake',STRIPE_PRICE_ID:'price_1UglJUJkPCQ2VHCMn4Rce6Xj',CHECKOUT_TEST_ENABLED:'true'};
assert.equal((await worker.fetch(new Request(base+'webhook',{method:'POST',body:'{}'}),env)).status,400);
assert.equal((await worker.fetch(new Request(base+'checkout',{method:'POST',headers:{Origin:'https://invalid.example'},body:'{}'}),env)).status,403);
console.log('Numerology, document structure and basic security tests passed');

for(const year of [1,2,3,4,5,6,7,8,9,11,22,33]){const rendered=new TextDecoder().decode(report(fromNumbers(4,year,4)));assert.match(rendered,/\/Count 33\b/);assert.ok(rendered.includes('LOVE AND RELATIONSHIPS'));assert.ok(rendered.includes('CAREER AND PURPOSE'));assert.ok(rendered.includes('MONEY AND RESOURCES'));}

import assert from "node:assert/strict";
import {premiumReport,loveProfile,nameProfile,matrixProfile} from "../src/premium-reports.js";
function check(type,p,count){const d=new TextDecoder().decode(premiumReport(type,p));assert.ok(d.startsWith("%PDF-1.4"));assert.match(d,new RegExp("/Count "+count+"\\b"));const x=Number(d.match(/startxref\n(\d+)/)[1]);assert.equal(d.slice(x,x+4),"xref");assert.ok(!d.includes("1978-02-13"));}
assert.deepEqual(loveProfile("1978-02-13","2000-01-01"),{a:4,b:4});
assert.deepEqual(nameProfile("ABC"),{expression:6,soul:1,personality:5});
assert.deepEqual(matrixProfile("1978-02-13"),[13,2,7,22,8]);

const nums=[1,2,3,4,5,6,7,8,9,11,22,33];
for(const a of nums)for(const b of nums)check("love",{a,b},12);
for(const expression of nums)for(const soul of [...nums,null])for(const personality of [...nums,null])check("name",{expression,soul,personality},10);
for(let n=1;n<=22;n++)check("matrix",[n,n,n,n,n],13);
assert.throws(()=>premiumReport("love",{a:0,b:4}));
assert.throws(()=>nameProfile("123"));
assert.throws(()=>matrixProfile("2026-02-30"));
console.log("Premium PDF structure and profile tests passed");

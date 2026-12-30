import assert from 'node:assert/strict';
import {personalYear, LANGS, THEMES, COLORS, MANTRAS, TEXT, getMantra,reduce,cleanName} from '../make-a-wish/content.mjs';
assert.equal(personalYear(14,7).number,5);
assert.deepEqual(personalYear(8,3),{year:22,number:4,display:'22/4'});
assert.deepEqual(personalYear(9,9),{year:11,number:2,display:'11/2'});
assert.throws(()=>personalYear(31,2));
assert.throws(()=>personalYear(0,1));
assert.throws(()=>personalYear(5,13));
assert.doesNotThrow(()=>personalYear(29,2));
assert.equal(COLORS.length,3);
for(const l of LANGS){assert.equal(MANTRAS[l].length,4);for(const theme of THEMES){for(let n=1;n<10;n++){assert.ok(getMantra(l,theme,n).length>20)}}assert.deepEqual(Object.keys(TEXT[l]),Object.keys(TEXT.en))}
let days=0;for(let m=1;m<=12;m++){for(let d=1;d<=new Date(Date.UTC(2024,m,0)).getUTCDate();d++){
 const a=personalYear(d,m);assert.equal(a.year,reduce(reduce(m)+reduce(d)+11));assert.ok(a.number>0&&a.number<=9);days++;
}}
assert.equal(days,366);console.log('Passed: 366 birthdays, master numbers, invalid dates, 180 localized mantras.');

assert.equal(cleanName('  Roxana  '),'Roxana');
assert.equal(cleanName('  María   José '),'María José');
assert.equal(cleanName('A\u202eB'),'AB');
assert.equal(cleanName('  '),'');
assert.equal(cleanName('A'.repeat(64)).length,32);
assert.equal(cleanName('Élodie'),'Élodie');
for(const l of LANGS){for(const key of ['name','namePlaceholder','namePrivacy','namedMantra'])assert.ok(TEXT[l][key]);}
assert.equal(personalYear(17,6).number,7);
assert.equal(personalYear(17,7).number,8);
console.log('Passed: optional names, localized labels, June/July 17 distinction.');

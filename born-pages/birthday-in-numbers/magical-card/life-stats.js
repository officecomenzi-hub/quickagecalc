export const DAY=86400000;
export function dateOnly(s){
 if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s)||s.startsWith("0000"))return null;
 const d=new Date(s+"T00:00:00Z");
 return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s?d:null;
}
export function localToday(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")}
export function formatDate(d){return new Intl.DateTimeFormat("en-US",{timeZone:"UTC",month:"long",day:"numeric",year:"numeric"}).format(d)}
function at(y,m,d){const t=new Date(0);t.setUTCFullYear(y,m,d);return t}
function shift(b,n){const y=b.getUTCFullYear(),m=b.getUTCMonth()+n;const start=at(y,m,1),last=at(start.getUTCFullYear(),start.getUTCMonth()+1,0).getUTCDate();return at(start.getUTCFullYear(),start.getUTCMonth(),Math.min(b.getUTCDate(),last))}
const animals=["Rat","Ox","Tiger","Rabbit","Dragon","Snake","Horse","Goat","Monkey","Rooster","Dog","Pig"];
const elements=["Wood","Fire","Earth","Metal","Water"];
export function chinese(d){try{const p=new Intl.DateTimeFormat("en-US-u-ca-chinese",{year:"numeric",timeZone:"UTC"}).formatToParts(d);const y=Number(p.find(x=>x.type==="relatedYear")?.value);if(!Number.isInteger(y))return "Unavailable";const mod=(a,b)=>((a%b)+b)%b;return elements[Math.floor(mod(y-4,10)/2)]+" "+animals[mod(y-4,12)]}catch{return "Unavailable"}}
function zodiac(m,d){const c=[20,19,21,20,21,21,23,23,23,23,22,22],s=["Capricorn","Aquarius","Pisces","Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn"];return d<c[m-1]?s[m-1]:s[m]}
function generation(y){return y<=1927?"Greatest Generation":y<=1945?"Silent Generation":y<=1964?"Baby Boomer":y<=1980?"Gen X":y<=1996?"Millennial":y<=2012?"Gen Z":y<=2024?"Gen Alpha":"Gen Beta"}
export function lifeStats(birth,asof){
 const b=dateOnly(birth),a=dateOnly(asof);if(!b||!a||a<b)throw Error("Choose a valid birth date and a celebration date on or after it.");
 const days=Math.round((a-b)/DAY);let months=(a.getUTCFullYear()-b.getUTCFullYear())*12+a.getUTCMonth()-b.getUTCMonth();
 if(shift(b,months)>a)months--;
 const rem=Math.round((a-shift(b,months))/DAY),years=Math.floor(months/12),m=months%12;
 let next=shift(b,years*12);if(next<a)next=shift(b,(years+1)*12);
 let leaps=0;for(let y=b.getUTCFullYear();y<=a.getUTCFullYear();y++){const d=at(y,1,29);if(d.getUTCMonth()===1&&d>=b&&d<a)leaps++}
 const fmt=n=>n.toLocaleString("en-US"),unit=(n,u)=>fmt(n)+" "+u+(n===1?"":"s"),bm=b.getUTCMonth();
 return {born:formatDate(b),asof:formatDate(a),days:fmt(days),age:[unit(years,"year"),unit(m,"month"),unit(rem,"day")].join(", "),months:unit(months,"month")+" + "+unit(rem,"day"),weeks:unit(Math.floor(days/7),"week")+" + "+unit(days%7,"day"),hours:fmt(days*24),minutes:fmt(days*1440),seconds:fmt(days*86400),heartbeats:fmt(days*1440*70),birthdays:fmt(years),weekday:new Intl.DateTimeFormat("en-US",{timeZone:"UTC",weekday:"long"}).format(b),generation:generation(b.getUTCFullYear()),zodiac:zodiac(bm+1,b.getUTCDate()),chinese:chinese(b),stone:["Garnet","Amethyst","Aquamarine","Diamond","Emerald","Pearl","Ruby","Peridot","Sapphire","Opal","Topaz","Turquoise"][bm],flower:["Carnation","Violet","Daffodil","Daisy","Lily of the valley","Rose","Larkspur","Gladiolus","Aster","Marigold","Chrysanthemum","Narcissus"][bm],leaps:fmt(leaps),next:formatDate(next),countdown:fmt(Math.round((next-a)/DAY))};
}

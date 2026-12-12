import {lifeStats,localToday} from "./life-stats.js";
const $=id=>document.getElementById(id), card=$("card"),scene=$("magicScene"),buy=$("buy");
const api="/api/numerology/birthday/";
let current=null,enabled=false,sound=false,ac,timer,busy=false;
const colors=["#ffe29a","#fff4d2","#b77df5","#e4b7ff","#f1a7d6"];
const set=(id,v)=>{$(id).textContent=v};
function particle(cls,i){const e=document.createElement("i");e.className=cls;e.style.setProperty("--x",(Math.random()*100)+"%");e.style.setProperty("--y",(Math.random()*100)+"%");e.style.setProperty("--c",colors[i%colors.length]);e.style.setProperty("--s",(11+Math.random()*22)+"px");e.style.setProperty("--t",(5+Math.random()*7)+"s");e.style.setProperty("--d",(-Math.random()*8)+"s");return e}
for(let i=0;i<42;i++){const e=particle("magic-particle",i);e.textContent=i%3===0?"♥":"✦";scene.append(e)}
for(let i=0;i<44;i++)scene.append(particle("magic-confetti",i));
function burst(wish=false){if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;const symbols=["♥","✦","✧","★","◆","✶","●"];const origin=card.querySelector(".magic-gift").getBoundingClientRect(), bounds=card.getBoundingClientRect();for(let i=0;i<(wish?100:78);i++){const e=particle("magic-burst",i);e.textContent=symbols[i%symbols.length];e.style.setProperty("--x",(origin.left+origin.width/2-bounds.left)+"px");e.style.setProperty("--y",(origin.top+origin.height*.43-bounds.top)+"px");e.style.setProperty("--d",Math.random()*.38+"s");const a=Math.random()*Math.PI*2,r=35+Math.random()*Math.min(origin.width*.9,370);e.style.setProperty("--dx",Math.cos(a)*r+"px");e.style.setProperty("--dy",Math.sin(a)*r+"px");e.style.setProperty("--rot",(Math.random()*700-350)+"deg");scene.append(e);setTimeout(()=>e.remove(),2700)}}
function chime(){if(!sound)return;try{ac??=new (window.AudioContext||window.webkitAudioContext)();ac.resume().catch(()=>{});let t=ac.currentTime;[659,784,988,1175,1319,1568].forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),s=t+i*.075;o.type="sine";o.frequency.value=f;g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(.045,s+.035);g.gain.exponentialRampToValueAtTime(.0001,s+1);o.connect(g).connect(ac.destination);o.start(s);o.stop(s+1.05)})}catch{}}
function play(){clearTimeout(timer);card.classList.remove("play","wish");void card.offsetWidth;card.classList.add("play");$("wish").disabled=true;set("wish","Make a wish");timer=setTimeout(()=>{$("wish").disabled=false},3000);setTimeout(()=>{if(card.classList.contains("play")&&!card.classList.contains("wish")){burst();chime()}},1250)}
function availability(){buy.disabled=!enabled||!current||busy;set("buy",busy?"Opening secure checkout…":enabled?"Unlock my 2027 Destiny Card — $2.99":"Checkout not available yet")}
function generate(replay=true){try{const stats=lifeStats($("birth").value,$("asof").value);current=$("birth").value;for(const [id,v] of Object.entries(stats)){if($(id))set(id,v)}set("cardName",$("name").value.trim()||"Birthday Star");set("cardDate","Celebrating "+stats.asof);set("bornTitle","Born on "+stats.born+"? Here’s your life in numbers!");set("cardMessage",$("message").value.trim()||"May your next trip around the Sun be your most beautiful one yet.");set("note","Generation ranges vary. Birthstones, flowers and zodiac use conventional associations. Chinese zodiac uses the lunar calendar when supported.");if(replay)play()}catch(e){current=null;set("note",e.message)}availability()}
$("asof").value=localToday();$("birth").max=localToday();
$("generate").onclick=()=>generate();$("replay").onclick=play;
for(const id of ["birth","asof","name","message"])$(id).addEventListener("input",()=>generate(false));
$("wish").onclick=()=>{card.classList.add("wish");set("wish","Wish made!");$("wish").disabled=true;burst(true);chime()};
$("sound").onclick=()=>{sound=!sound;$("sound").setAttribute("aria-pressed",String(sound));set("sound",sound?"Mute sound":"Enable sound");if(sound)chime();else if(ac)ac.suspend().catch(()=>{})};
async function request(action,data){const r=await fetch(api+action,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),cache:"no-store"});const result=await r.json();if(!r.ok)throw Error(result.error||"Please try again.");return result}
fetch(api+"status",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(r=>{enabled=r?.enabled===true&&r.amount===299&&r.currency==="usd";set("payNote",enabled?"One-time payment · Secure Stripe checkout":"Premium checkout is not enabled yet.");availability()}).catch(()=>set("payNote","Premium checkout is not enabled yet."));
buy.onclick=async()=>{if(!enabled||!current||busy)return;busy=true;availability();try{const r=await request("checkout",{dob:current,amount:299});if(new URL(r.url).origin!=="https://checkout.stripe.com")throw Error("Invalid checkout link.");location.assign(r.url)}catch(e){set("payNote",e.message);busy=false;availability()}};
const NS="http://www.w3.org/2000/svg";
function tarotArt(t){const s=document.createElementNS(NS,"svg");s.setAttribute("viewBox","0 0 160 245");s.setAttribute("class","tarot-art");s.setAttribute("role","img");s.setAttribute("aria-label",t.name+" — symbolic original illustration");const add=(tag,attrs,txt)=>{const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(txt)el.textContent=txt;s.append(el)};add("rect",{x:2,y:2,width:156,height:241,rx:11,fill:"#25103c",stroke:"#e9be68","stroke-width":3});add("rect",{x:10,y:10,width:140,height:225,rx:6,fill:"none",stroke:"#a77c49"});for(let i=0;i<18;i++)add("circle",{cx:17+i*47%126,cy:40+i*31%130,r:i%3===0?1.8:1,fill:"#ffe4a3"});add("circle",{cx:80,cy:111,r:45,fill:"none",stroke:"#bd8c55"});add("text",{x:80,y:31,fill:"#ffe4a3","text-anchor":"middle","font-size":15},t.roman);add("text",{x:80,y:134,fill:"#ffe4a3","text-anchor":"middle","font-size":64},t.symbol);add("text",{x:80,y:209,fill:"#ffe4a3","text-anchor":"middle","font-size":12},t.name.toUpperCase());return s}
function reading(data){const root=$("paidReading");root.replaceChildren();root.hidden=false;const add=(tag,txt)=>{const e=document.createElement(tag);e.textContent=txt;root.append(e);return e};add("h2","Your personal 2027 Destiny Card");add("h3","Life Path "+data.life+" · "+data.lifeTitle);add("p",data.lifeText);add("h3","Personal Year "+data.year+" · "+data.yearTitle);add("p",data.yearText);for(const [label,key] of [["Money & Prosperity","money"],["Love & Relationships","love"],["Career & Success","career"]]){add("h3",label);add("p",data[key])}root.append(tarotArt(data.tarot));add("h3",data.tarot.roman+" — "+data.tarot.name);add("p",data.tarot.text);add("h3","Power month — "+data.power.month);add("p",data.power.text);add("h3","Mindful month — "+data.mindful.month);add("p",data.mindful.text);add("h3","Your 2027 affirmation");add("p",data.affirmation);add("p",data.disclaimer);const p=add("button","Print / save your Destiny Card");p.type="button";p.className="btn primary";p.onclick=()=>window.print();root.scrollIntoView({block:"start"});}
function loadPurchaseAnalytics(purchase) {
  const script = document.createElement("script");
  script.src = "/numerology-calculator/purchase-analytics.js";
  if (purchase) script.onload = () => window.qacPurchaseAnalytics?.track(purchase);
  document.head.append(script);
}

async function recover() {
  const params = new URLSearchParams(location.hash.slice(1));
  const session_id = params.get("session_id");
  const access = params.get("access");
  if (!session_id) {
    loadPurchaseAnalytics();
    return;
  }

  set("payNote", "Verifying your order…");
  try {
    const result = await request("order", { session_id, access });
    reading(result.reading);
    set("payNote", "Your paid card is ready. Keep your private recovery email.");

    // An email recovery is never a new purchase, and its private URL stays analytics-free.
    if (!access && result.purchase) {
      history.replaceState(history.state, "", location.pathname);
      loadPurchaseAnalytics(result.purchase);
    }
  } catch (error) {
    set("payNote", error.message);
  }
}

generate();
recover();

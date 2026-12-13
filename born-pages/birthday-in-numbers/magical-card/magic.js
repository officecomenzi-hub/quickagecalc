import {lifeStats,localToday} from "./life-stats.js";
const $=id=>document.getElementById(id), card=$("card"),scene=$("magicScene"),buy=$("buy");
const testCheckout=new URLSearchParams(location.search).get("checkout")==="qa";
const api=testCheckout?"/api/numerology/birthday-test/":"/api/numerology/birthday/";
let current=null,enabled=false,sound=false,ac,timer,burstTimer,busy=false;
const colors=["#ffe29a","#fff4d2","#b77df5","#e4b7ff","#f1a7d6"];
const set=(id,v)=>{$(id).textContent=v};
function particle(cls,i){const e=document.createElement("i");e.className=cls;e.style.setProperty("--x",(Math.random()*100)+"%");e.style.setProperty("--y",(Math.random()*100)+"%");e.style.setProperty("--c",colors[i%colors.length]);e.style.setProperty("--s",(11+Math.random()*22)+"px");e.style.setProperty("--t",(5+Math.random()*7)+"s");e.style.setProperty("--d",(-Math.random()*8)+"s");return e}
for(let i=0;i<42;i++){const e=particle("magic-particle",i);e.textContent=i%3===0?"♥":"✦";scene.append(e)}
for(let i=0;i<44;i++)scene.append(particle("magic-confetti",i));
function burst(wish=false){if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;const symbols=["♥","✦","✧","★","◆","✶","●"];const origin=card.querySelector(".magic-gift").getBoundingClientRect(), bounds=card.getBoundingClientRect();for(let i=0;i<(wish?100:78);i++){const e=particle("magic-burst",i);e.textContent=symbols[i%symbols.length];e.style.setProperty("--x",(origin.left+origin.width/2-bounds.left)+"px");e.style.setProperty("--y",(origin.top+origin.height*.43-bounds.top)+"px");e.style.setProperty("--d",Math.random()*.38+"s");const a=Math.random()*Math.PI*2,r=35+Math.random()*Math.min(origin.width*.9,370);e.style.setProperty("--dx",Math.cos(a)*r+"px");e.style.setProperty("--dy",Math.sin(a)*r+"px");e.style.setProperty("--rot",(Math.random()*700-350)+"deg");scene.append(e);setTimeout(()=>e.remove(),2700)}}
function chime(){if(!sound)return;try{ac??=new (window.AudioContext||window.webkitAudioContext)();ac.resume().catch(()=>{});let t=ac.currentTime;[659,784,988,1175,1319,1568].forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),s=t+i*.075;o.type="sine";o.frequency.value=f;g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(.045,s+.035);g.gain.exponentialRampToValueAtTime(.0001,s+1);o.connect(g).connect(ac.destination);o.start(s);o.stop(s+1.05)})}catch{}}
function play(){clearTimeout(timer);clearTimeout(burstTimer);scene.querySelectorAll('.magic-burst').forEach(e=>e.remove());card.classList.remove("play","wish");void card.offsetWidth;card.classList.add("play");$("wish").disabled=true;set("wish","Make a wish");timer=setTimeout(()=>{$("wish").disabled=false},3000);burstTimer=setTimeout(()=>{if(card.classList.contains("play")&&!card.classList.contains("wish")){burst();chime()}},1250)}
function availability(){buy.disabled=!enabled||!current||busy;set("buy",busy?"Opening secure checkout…":enabled?"Unlock my 2027 Destiny Card — $2.99":"Checkout not available yet")}
function generate(replay=true){try{const stats=lifeStats($("birth").value,localToday());current=$("birth").value;for(const [id,v] of Object.entries(stats)){if($(id))set(id,v)}set("cardName",$("name").value.trim()||"Birthday Star");set("cardDate","Born on "+stats.born);set("bornTitle","Born on "+stats.born+"? Here’s your life in numbers!");set("cardMessage",$("message").value.trim()||"May your next trip around the Sun be your most beautiful one yet.");set("note","Generation ranges vary. Birthstones, flowers and zodiac use conventional associations. Chinese zodiac uses the lunar calendar when supported.");if(replay)play()}catch(e){current=null;set("note",e.message)}availability()}
$("birth").max=localToday();
$("generate").onclick=()=>generate();$("replay").onclick=play;
for(const id of ["birth","name","message"])$(id).addEventListener("input",()=>generate(false));
$("wish").onclick=()=>{card.classList.add("wish");set("wish","Wish made! May your new year be beautiful.");$("wish").disabled=true;burst(true);chime()};
$("sound").onclick=()=>{sound=!sound;$("sound").setAttribute("aria-pressed",String(sound));set("sound",sound?"Mute sound":"Enable sound");if(sound)chime();else if(ac)ac.suspend().catch(()=>{})};
const testToken=testCheckout?new URLSearchParams(location.hash.slice(1)).get("qa"):null;
const testHeaders=/^[a-f0-9]{64}$/.test(testToken||"")?{"X-QuickAgeCalc-Birthday-Test":testToken}:{};
async function request(action,data){const r=await fetch(api+action,{method:"POST",headers:{"Content-Type":"application/json",...testHeaders},body:JSON.stringify(data),cache:"no-store"});const result=await r.json();if(!r.ok)throw Error(result.error||"Please try again.");return result}
fetch(api+"status",{headers:testHeaders,cache:"no-store"}).then(r=>r.ok?r.json():null).then(r=>{enabled=r?.enabled===true&&r.amount===299&&r.currency==="usd";set("payNote",enabled?(r.test?"Stripe test mode · No real payment":"One-time payment · Secure Stripe checkout"):"Premium checkout is not enabled yet.");availability()}).catch(()=>set("payNote","Premium checkout is not enabled yet."));
buy.onclick=async()=>{if(!enabled||!current||busy)return;busy=true;availability();try{const r=await request("checkout",{dob:current,asof:localToday(),name:$("name").value.trim().slice(0,28),message:$("message").value.trim().slice(0,200),theme:$("cardTheme").value,amount:299});if(new URL(r.url).origin!=="https://checkout.stripe.com")throw Error("Invalid checkout link.");location.assign(r.url)}catch(e){set("payNote",e.message);busy=false;availability()}};
const NS="http://www.w3.org/2000/svg";
function tarotArt(t){const s=document.createElementNS(NS,"svg");s.setAttribute("viewBox","0 0 160 245");s.setAttribute("class","tarot-art");s.setAttribute("role","img");s.setAttribute("aria-label",t.name+" — symbolic original illustration");const add=(tag,attrs,txt)=>{const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(txt)el.textContent=txt;s.append(el)};add("rect",{x:2,y:2,width:156,height:241,rx:11,fill:"#25103c",stroke:"#e9be68","stroke-width":3});add("rect",{x:10,y:10,width:140,height:225,rx:6,fill:"none",stroke:"#a77c49"});for(let i=0;i<18;i++)add("circle",{cx:17+i*47%126,cy:40+i*31%130,r:i%3===0?1.8:1,fill:"#ffe4a3"});add("circle",{cx:80,cy:111,r:45,fill:"none",stroke:"#bd8c55"});add("text",{x:80,y:31,fill:"#ffe4a3","text-anchor":"middle","font-size":15},t.roman);add("text",{x:80,y:134,fill:"#ffe4a3","text-anchor":"middle","font-size":64},t.symbol);add("text",{x:80,y:209,fill:"#ffe4a3","text-anchor":"middle","font-size":12},t.name.toUpperCase());return s}
function reading(data,sample=false){const root=$("paidReading");root.replaceChildren();root.hidden=false;root.dataset.theme=data.theme||$("cardTheme").value;const add=(parent,tag,txt,cls)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;parent.append(e);return e};add(root,"div",sample?"Illustrative sample · February 13, 1978":"Your personal reading","sample-label");add(root,"h2","Happy Birthday, "+(data.name||"Birthday Star")+"!","birthday-heading");if(data.stats){add(root,"h3","Your Life in Numbers");const stats=add(root,"div","","birthday-stats");for(const [key,label] of [["age","Exact age"],["months","Calendar months"],["weeks","Weeks lived"],["days","Days lived"],["hours","Hours lived"],["minutes","Minutes lived"],["seconds","Seconds lived"],["heartbeats","Estimated heartbeats"],["birthdays","Birthdays celebrated"],["weekday","Born on"],["generation","Generation"],["zodiac","Zodiac"],["chinese","Chinese zodiac"],["stone","Birthstone"],["flower","Birth flower"],["leaps","Leap days lived"],["next","Next birthday"],["countdown","Days until next birthday"]]){const tile=add(stats,"div","","birthday-stat");add(tile,"strong",data.stats[key]);add(tile,"span",label)}add(root,"p","Calculated as of "+data.stats.asof+". Date-only totals assume 24 hours per day; heartbeats estimated at 70/min. February 29 anniversaries use February 28 in common years.","note")}add(root,"h2","Your 2027 Birthday Destiny Card");const grid=add(root,"div","","destiny-grid");for(const [label,num,title,body] of [["Life Path",data.life,data.lifeTitle,data.lifeText],["Personal Year 2027",data.year,data.yearTitle,data.yearText]]){const tile=add(grid,"div","","destiny-tile");add(tile,"div",label);add(tile,"strong",String(num));add(tile,"h3",title);add(tile,"p",body)}const section=(label,body,cls="")=>{const box=add(root,"section","","destiny-section "+cls);add(box,"h3",label);add(box,"p",body);return box};for(const [label,key] of [["Money & Prosperity","money"],["Love & Relationships","love"],["Career & Success","career"]])section(label,data[key]);const arcana=["0","I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII","XIII","XIV","XV","XVI","XVII","XVIII","XIX","XX","XXI"].indexOf(data.tarot.roman);const energy=arcana>9?arcana+"/"+(1+(arcana-1)%9):String(arcana);const tarot=section("Tarot Card of 2027 · "+data.tarot.roman+" — "+data.tarot.name+(arcana>=0?" ("+energy+" energy)":""),data.tarot.text,"destiny-tarot");tarot.prepend(tarotArt(data.tarot));section("Power month — "+data.power.month,data.power.text);section("Mindful month — "+data.mindful.month,data.mindful.text);section("Your 2027 affirmation",data.affirmation,"destiny-affirmation");add(root,"p",data.disclaimer,"note");add(root,"p",data.message||"May your day be filled with love, joy, magic, and beautiful new beginnings.","birthday-footer");if(!sample){const p=add(root,"button","Print / save your Destiny Card","btn primary");p.type="button";p.onclick=()=>window.print();$("sampleReading").hidden=true}else{const close=add(root,"button","Close sample","btn secondary");close.type="button";close.onclick=()=>{root.hidden=true;root.replaceChildren();$("sampleReading").focus()}}root.scrollIntoView({block:"start"});}
$("sampleReading").onclick=()=>reading({name:"Alex",theme:$("cardTheme").value,stats:lifeStats("1978-02-13","2026-12-13"),life:4,lifeTitle:"The Builder",lifeText:"Build lasting foundations with patience, dedication and flexibility.",year:8,yearTitle:"Achievement",yearText:"Reflect on goals, responsibility and what meaningful achievement looks like.",money:"Review your budget and define practical financial priorities.",love:"Practice honesty, mutual respect and balanced commitments.",career:"Set achievable goals and recognize steady progress.",tarot:{roman:"XVII",name:"The Star",symbol:"★",text:"Hope, renewal and inspiration. Reconnect with your dreams through small steps."},power:{month:"September",text:"A symbolic focus on organization and responsible use of resources."},mindful:{month:"October",text:"Reflect, complete unfinished tasks and release unhelpful habits."},affirmation:"I honor my worth and build my future one thoughtful step at a time.",disclaimer:"Illustrative sample only. Your purchased card is personalized. Numerology and tarot are symbolic tools for entertainment and reflection, not predictions."},true);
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
    if(!testCheckout)loadPurchaseAnalytics();
    return;
  }

  set("orderNote", "Verifying your order…");
  try {
    const result = await request("order", { session_id, access });
    reading(result.reading);
    set("orderNote", result.testEmailSent ? "Your test card is ready. Check your test inbox for the private recovery email." : "Your paid card is ready. Keep your private recovery email.");

    // An email recovery is never a new purchase, and its private URL stays analytics-free.
    if (!access && result.purchase) {
      history.replaceState(history.state, "", location.pathname);
      loadPurchaseAnalytics(result.purchase);
    }
  } catch (error) {
    set("orderNote", error.message);
  }
}

function preferences(){card.dataset.theme=$("cardTheme").value;generate(false)}
$("cardTheme").onchange=preferences;
preferences();
$("wish").disabled=true;
recover();

(()=>{const root=document.getElementById('qac-cart');if(!root)return;const products=[["annual","2027 Destiny Code",1990,"/numerology-calculator/"],["love","Love Compatibility Report",999,"/love-compatibility-calculator/"],["matrix","Destiny Matrix Report",1499,"/destiny-matrix-calculator/"],["name","Name Numerology Report",499,"/name-numerology-calculator/"]];let bundlePrice=3890;const prices=products.map(p=>p[2]);const money=n=>'$'+(n/100).toFixed(2);let selected=new Set([Math.max(0,products.findIndex(p=>p[3]===location.pathname))]);const rows=products.map((p,i)=>{const label=document.createElement('label');label.style.cssText='display:flex;align-items:center;gap:12px;padding:12px;border:1px solid #735b42;border-radius:12px';const input=document.createElement('input');input.type='checkbox';input.style.width='auto';input.checked=selected.has(i);input.addEventListener('change',()=>{input.checked?selected.add(i):selected.delete(i);render()});const a=document.createElement('a');a.href=p[3];a.textContent=p[1];const price=document.createElement('strong');price.style.marginLeft='auto';price.textContent=money(prices[i]);label.append(input,a,price);root.append(label);return input});const all=document.createElement('button');all.type='button';all.textContent='Select all four reports';all.onclick=()=>{selected=new Set([0,1,2,3]);rows.forEach(x=>x.checked=true);render()};const summary=document.createElement('p');summary.setAttribute('role','status');const button=document.createElement('button');button.disabled=true;button.textContent='Combined checkout coming soon';const form=document.createElement('form');
const fields=[
 ['annual','annualDob','Your birth date for 2027 Destiny Code','date'],
 ['love','loveDobA','First birth date for Love Compatibility','date'],
 ['love','loveDobB','Second birth date for Love Compatibility','date'],
 ['matrix','matrixDob','Birth date for Destiny Matrix','date'],
 ['name','name','Full birth name for Name Numerology','text'],
].map(([id,key,title,type])=>{
 const label=document.createElement('label');
 label.style.display='block';
 label.textContent=title;
 const input=document.createElement('input');
 input.type=type;
 input.name=key;
 input.required=true;
 if(type==='text')input.maxLength=160;
 label.append(input);
 form.append(label);
 return {id,label,input};
});
let enabled=false, busy=false;
let currentTotal=0;
const errorText=document.createElement('p');
errorText.setAttribute('role','alert');
button.type='submit';
form.append(button,errorText);
root.append(all,summary,form);
form.hidden=true;
fetch('/api/numerology/cart/status',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(state=>{
 if(!state)return;
 enabled=state.enabled;
 bundlePrice=state.bundlePrice;
 products.forEach(([id],index)=>{
  prices[index]=state.prices[id];
  rows[index].parentElement.querySelector('strong').textContent=money(prices[index]);
 });
 render();
}).catch(()=>{});
form.addEventListener('submit',async event=>{
 event.preventDefault();
 if(!enabled||busy||!selected.size)return;
 busy=true;
 button.disabled=true;
 errorText.textContent='';
 try{
  const personalization=Object.fromEntries(new FormData(form));
  const response=await fetch('/api/numerology/cart/checkout',{
   method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({products:[...selected].map(i=>products[i][0]),personalization,total:currentTotal}),
  });
  const result=await response.json();
  if(!response.ok||!result.url||new URL(result.url).origin!=='https://checkout.stripe.com')throw Error(result.error||'Checkout could not start.');
  location.assign(result.url);
 }catch(error){errorText.textContent=error.message;busy=false;render()}
});function render(){const sub=[...selected].reduce((s,i)=>s+prices[i],0),total=selected.size===products.length?bundlePrice:sub;currentTotal=total;
 const ids=[...selected].map(i=>products[i][0]);
 form.hidden=!enabled||!ids.length;
 button.disabled=!enabled||busy||!ids.length;
 button.textContent='Continue to Stripe — '+money(total);
 for(const field of fields){
  field.label.hidden=!ids.includes(field.id);
  field.label.style.display=field.label.hidden?'none':'block';
  field.input.disabled=field.label.hidden;
 }
 summary.textContent=selected.size+' selected · Total '+money(total)+(total<sub?' · Bundle savings '+money(sub-total):'')}render()})();
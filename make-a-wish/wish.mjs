import {TEXT, THEMES, COLORS, LANGS, getMantra, personalYear, cleanName} from './content.mjs?v=20261230';
const $=id=>document.getElementById(id);
const form=$('wish-form'),canvas=$('wallpaper'),ctx=canvas.getContext('2d');
const day=$('day'),month=$('month'),lang=$('language'),download=$('download'),share=$('share');
const firstName=$('first-name');
const status=$('status'),previewDescription=$('preview-description');
const assets = new Map(), accents={emerald:'#F5D385',rose:'#FFD0B6',sapphire:'#EBD091'};
let selection=null,renderVersion=0,blob=null,fileName='',imageUrl='';
const preferred=(navigator.languages||[navigator.language]).map(s=>s?.toLowerCase().split('-')[0]).find(s=>LANGS.includes(s));
lang.value=preferred||'en';
const tr=()=>TEXT[lang.value];
const option=(text,value)=>new Option(text,String(value));
function fillDates(){
 const m=month.value,d=day.value,l=lang.value;
 month.replaceChildren(option(tr().month,''));
 for(let i=1;i<=12;i++)month.add(option(new Intl.DateTimeFormat(l,{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2024,i-1,15))),i));
 month.value=m;
 const max=m?new Date(Date.UTC(2024,Number(m),0)).getUTCDate():31;
 day.replaceChildren(option(tr().day,''));
 for(let i=1;i<=max;i++)day.add(option(i,i));
 day.value=Number(d)<=max?d:'';
}
function translate(){
 const t=tr();document.documentElement.lang=lang.value;
 document.querySelectorAll('[data-i18n]').forEach(el=>{el.textContent=t[el.dataset.i18n]});
 document.querySelectorAll('[data-i18n-placeholder]').forEach(el=>{el.placeholder=t[el.dataset.i18nPlaceholder]});
 document.querySelectorAll('[data-theme]').forEach(el=>{el.textContent=t.theme[THEMES.indexOf(el.dataset.theme)]});
 document.querySelectorAll('[data-color]').forEach(el=>{el.textContent=t.colors[COLORS.indexOf(el.dataset.color)]});
 fillDates();
}
function loadBackground(color){
 if(!assets.has(color)){
  const promise=new Promise((resolve,reject)=>{
   const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('background'));img.src='./'+color+'.jpg';
  });
  assets.set(color,promise);promise.catch(()=>assets.delete(color));
 }
 return assets.get(color);
}
function fitLine(str,size,max,bold=false,y,color='#FFF5E3'){
 const weight=bold?'700':'400';
 do{ctx.font=weight+' '+size+'px Georgia, serif';size--}while(ctx.measureText(str).width>max&&size>24);
 ctx.fillStyle=color;ctx.fillText(str,540,y,max);
}
function wrap(str,max){
 let line='',lines=[];
 for(const word of str.split(/\s+/)){
  const next=line?line+' '+word:word;
  if(line&&ctx.measureText(next).width>max){lines.push(line);line=word}else line=next;
 }
 if(line)lines.push(line);return lines;
}
function draw(bg,color,t,theme,number,display,mantra,name){
 const accent=accents[color],sapphire=color==='sapphire';
 ctx.clearRect(0,0,1080,1920);ctx.drawImage(bg,0,0,1080,1920);
 ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.shadowColor='#080514';ctx.shadowBlur=6;ctx.shadowOffsetY=3;
 const offset=sapphire?55:0;
 fitLine(t.year,51,760,true,216+offset,accent);
 fitLine(display,display.includes('/')?143:208,650,true,370+offset,accent);
 fitLine(t.theme[THEMES.indexOf(theme)].toLocaleUpperCase(),54,770,true,560+offset,accent);
 ctx.shadowBlur=4;ctx.shadowOffsetY=2;
 if(name){
  fitLine(name,48,730,true,623+offset,accent);
  fitLine(t.namedMantra,32,770,false,673+offset,accent);
 }else fitLine(t.mantra,29,770,false,628+offset,accent);
 let size=55,lines,lineHeight;
 do{ctx.font='400 '+size+'px Georgia, serif';lines=wrap(mantra,760);lineHeight=size*1.35;if(lines.length*lineHeight<=(name?405:470) && lines.every(l=>ctx.measureText(l).width<=760))break;size--}while(size>34);
 const center=(name?930:900)+offset,top=center-(lines.length-1)*lineHeight/2;
 ctx.fillStyle='#FFF6E7';lines.forEach((line,i)=>ctx.fillText(line,540,top+i*lineHeight));
 fitLine('QuickAgeCalc',45,700,true,1220+offset,accent);
 fitLine(t.brand,30,730,false,1282+offset,accent);
 ctx.shadowBlur=0;ctx.shadowOffsetY=0;
 canvas.setAttribute('aria-label',(name?name+' · '+t.namedMantra+' · ':'')+t.year+' '+display+' · '+t.theme[THEMES.indexOf(theme)]+' · '+mantra);
}
function clearDownload(){
 blob=null;download.disabled=true;share.disabled=true;share.hidden=true;
 if(imageUrl){URL.revokeObjectURL(imageUrl);imageUrl=''}
}
async function render(){
 const version=++renderVersion,t=tr(),theme=form.elements.theme.value,color=form.elements.color.value;
 clearDownload();
 const actual=selection,calculated=actual||{year:1,number:1,display:'1'};
 const name=actual?cleanName(firstName.value):'';
 const mantra=getMantra(lang.value,theme,calculated.number);
 $('result-copy').hidden=!actual;previewDescription.textContent=actual?t.ready:t.sample;
 if(actual){$('personal-number').textContent=t.year+' '+calculated.display;$('mantra-text').textContent=mantra;$('master-note').hidden=calculated.year===calculated.number}
 status.textContent=actual?t.loading:'';
 try{
  const bg=await loadBackground(color);
  if(version!==renderVersion)return;
  draw(bg,color,t,theme,calculated.number,calculated.display,mantra,name);
  if(!actual)return;
  const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(version!==renderVersion)return;
  if(!png)throw Error('PNG');
  blob=png;fileName='QuickAgeCalc-2027-'+calculated.number+'-'+theme+'-'+lang.value+'-'+color+'.png';
  imageUrl=URL.createObjectURL(blob);download.disabled=false;
  try{const file=new File([blob],fileName,{type:'image/png'});if(navigator.canShare?.({files:[file]})&&navigator.share){share.hidden=false;share.disabled=false}}catch{}
  status.textContent=t.ready;
 }catch{if(version===renderVersion){clearDownload();status.textContent=t.error;previewDescription.textContent=t.error}}
}
form.addEventListener('submit',e=>{
 e.preventDefault();
 try{selection=personalYear(Number(day.value),Number(month.value));render();if(window.matchMedia('(max-width:740px)').matches)$('preview').scrollIntoView({block:'start',behavior:'auto'})}
 catch{selection=null;clearDownload();status.textContent=tr().invalid}
});
firstName.addEventListener('input',()=>{if(selection)render()});
lang.addEventListener('change',()=>{translate();render()});
month.addEventListener('change',()=>{fillDates();selection=null;render()});
day.addEventListener('change',()=>{selection=null;render()});
form.addEventListener('change',e=>{if(['theme','color'].includes(e.target.name))render()});
download.addEventListener('click',()=>{
 if(!imageUrl||!blob)return;
 const a=document.createElement('a');a.href=imageUrl;a.download=fileName;document.body.appendChild(a);a.click();a.remove();
});
share.addEventListener('click',async()=>{
 if(!blob)return;
 try{await navigator.share({files:[new File([blob],fileName,{type:'image/png'})],title:tr().title})}
 catch(error){if(error.name!=='AbortError')status.textContent=tr().saveHelp}
});
translate();render();

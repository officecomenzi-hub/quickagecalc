const statusText=document.getElementById("order-status");
const files=document.getElementById("order-files");
const fragment=new URLSearchParams(location.hash.slice(1));
const session_id=fragment.get("session_id");
const access=fragment.get("access");
history.replaceState(null,"",location.pathname);

async function call(action,data={}){
 const response=await fetch("/api/numerology/cart/"+action,{
  method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",
  body:JSON.stringify({session_id,access,...data}),
 });
 if(!response.ok)throw Error("Your order could not be verified. Open the private link from your order email.");
 return response;
}
async function download(product,format){
 const response=await call("file",{product,format});
 let blob=await response.blob();
 if(format==="svg"){
  const source=URL.createObjectURL(blob);
  try{
   const img=new Image();
   img.src=source;
   await img.decode();
   const canvas=document.createElement("canvas");
   canvas.width=img.naturalWidth;
   canvas.height=img.naturalHeight;
   canvas.getContext("2d").drawImage(img,0,0);
   blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
   if(!blob)throw Error("Could not prepare the wallpaper.");
  }finally{URL.revokeObjectURL(source)}
 }
 const url=URL.createObjectURL(blob);
 const link=document.createElement("a");
 link.href=url;
 link.download="quickagecalc-"+product+"."+(format==="svg"?"png":"pdf");
 link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function downloadButton(product,format,label){
 const button=document.createElement("button");
 button.textContent=label;
 button.onclick=async()=>{
  button.disabled=true;
  try{await download(product,format);statusText.textContent="Your download has started."}
  catch(error){statusText.textContent=error.message}
  finally{button.disabled=false}
 };
 files.append(button);
}

call("order").then(r=>r.json()).then(order=>{
 statusText.textContent="Payment verified. Your files are ready.";
 for(const product of order.products){
  downloadButton(product.id,"pdf","Download "+product.label+" (PDF)");
  if(product.id==="annual")downloadButton(product.id,"svg","Download phone wallpaper (PNG)");
 }
 // Store deduplication locally. Keep session IDs and personal inputs out of the analytics payload.
 if(!order.fromEmail){
  try{
   const marker="qac_converted:"+session_id;
   if(!sessionStorage.getItem(marker)){
    sessionStorage.setItem(marker,"1");
    window.dataLayer=window.dataLayer||[];
    window.dataLayer.push({event:"qac_purchase_verified",value:order.total/100,currency:"USD"});
   }
  }catch{}
 }
}).catch(error=>{statusText.textContent=error.message});

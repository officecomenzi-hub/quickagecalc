// Shared server-side catalog. Amounts in USD cents. Never trust client prices.
export const launchEnds=Date.parse("2027-01-01T05:00:00Z");
export const productIds=Object.freeze(["annual","love","matrix","name"]);
export function quoteCart(selection,now=Date.now()){
 if(!Array.isArray(selection)||selection.length<1||selection.length>4||new Set(selection).size!==selection.length||selection.some(id=>!productIds.includes(id))||!Number.isFinite(now))throw Error("Invalid selection");
 const launch=now<launchEnds;
 const prices={annual:launch?799:2900,love:999,matrix:1499,name:499};
 const products=productIds.filter(id=>selection.includes(id));
 const subtotal=products.reduce((sum,id)=>sum+prices[id],0);
 const bundle=launch&&products.length===4;
 return {products,currency:"usd",launch,subtotal,total:bundle?2499:subtotal,discount:bundle?subtotal-2499:0,bundle,items:products.map(id=>({id,amount:prices[id]}))};
}
export function cartPriceIds(quote,env){
 const keys={annual:quote.launch?"STRIPE_ANNUAL_LAUNCH_PRICE_ID":"STRIPE_ANNUAL_STANDARD_PRICE_ID",love:"STRIPE_LOVE_PRICE_ID",matrix:"STRIPE_MATRIX_PRICE_ID",name:"STRIPE_NAME_PRICE_ID"};
 const selected=quote.bundle?[["bundle","STRIPE_BUNDLE_PRICE_ID"]]:quote.products.map(id=>[id,keys[id]]);
 const prices=selected.map(([id,key])=>({id,price:env[key],quantity:1}));
 if(prices.some(item=>typeof item.price!=="string"||!/^price_[A-Za-z0-9]+$/.test(item.price))||new Set(prices.map(item=>item.price)).size!==prices.length)throw Error("Catalog configuration incomplete");
 return prices;
}

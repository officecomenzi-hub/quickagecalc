function initializeOrderPage() {
  const fields = {
    annual:[["annualDob","Your birth date","date"]],
    love:[["loveDobA","First birth date","date"],["loveDobB","Second birth date","date"]],
    matrix:[["matrixDob","Birth date for Destiny Matrix","date"]],
    name:[["name","Full name for numerology","text"]],
  };
  const labels = {
    annual:"2027 Destiny Code",love:"Love Compatibility Report",
    matrix:"Destiny Matrix Report",name:"Name Numerology Report",
  };
  const form = document.querySelector("form");
  const status = document.querySelector("[role=status]");
  const content = document.querySelector("#reports");
  const hash = new URLSearchParams(location.hash.slice(1));
  const order = {sale:hash.get("sale"),access:hash.get("access")};

  async function api(path,extra={}) {
    const response = await fetch("/api/" + path,{
      method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...order,...extra}),
    });
    if (!response.ok) throw Error((await response.json()).error);
    return response;
  }

  function showDownloads(products) {
    form.hidden = true;
    form.replaceChildren();
    status.textContent = "Your reports are ready.";
    for (const product of products) {
      for (const format of product === "annual" ? ["pdf","svg"] : ["pdf"]) {
        const button = document.createElement("button");
        button.textContent = format === "svg" ? "Download phone wallpaper" : "Download " + labels[product];
        button.addEventListener("click",async () => {
          button.disabled = true;
          try {
            const file = await (await api("file",{product,format})).blob();
            const link = document.createElement("a");
            link.href = URL.createObjectURL(file);
            link.download = "quickagecalc-" + product + "." + format;
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href),1000);
          } catch (error) {status.textContent = error.message;}
          finally {button.disabled = false;}
        });
        content.append(button);
      }
    }
  }

  async function load() {
    try {
      const current = await (await api("order")).json();
      if (current.personalized) return showDownloads(current.products);
      status.textContent = "Enter the details for your reports. Check them before saving.";
      for (const product of current.products) {
        for (const [name,text,type] of fields[product]) {
          const label = document.createElement("label");
          label.textContent = text;
          const input = document.createElement("input");
          Object.assign(input,{name,type,required:true,autocomplete:"off"});
          if (type === "text") input.maxLength = 160;
          label.append(input);
          form.append(label);
        }
      }
      const submit = document.createElement("button");
      submit.textContent = "Save and open downloads";
      form.append(submit);
      form.hidden = false;
      form.addEventListener("submit",async event => {
        event.preventDefault();
        submit.disabled = true;
        try {
          const result = await (await api("personalize",{personalization:Object.fromEntries(new FormData(form))})).json();
          showDownloads(result.products);
        } catch (error) {status.textContent = error.message;submit.disabled = false;}
      });
    } catch (error) {status.textContent = error.message;}
  }
  load();
}

export function orderPage(headers) {
  const nonce = crypto.randomUUID();
  return new Response(`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Your QuickAgeCalc order</title>
<style nonce="${nonce}">
body{font:1rem/1.5 system-ui,sans-serif;background:#160f22;color:#f8ecd8;margin:0;padding:1.5rem}
main{width:min(100%,36rem);margin:3rem auto}h1{font-family:Georgia,serif;color:#f3d695}
label{display:block;margin:1rem 0}input,button{box-sizing:border-box;font:inherit;padding:.65rem;border-radius:.4rem}
input{display:block;width:100%;margin-top:.25rem}button{display:block;margin:.75rem 0;background:#f3d695;color:#160f22;border:0;cursor:pointer}
</style>
<main><h1>Your QuickAgeCalc order</h1><p role="status">Opening your order…</p>
<form hidden></form><div id="reports"></div></main>
<script nonce="${nonce}">const __name = (fn) => fn; (${initializeOrderPage.toString()})();</script></html>`,{headers:{
    ...headers,"Content-Type":"text/html; charset=utf-8",
    "Content-Security-Policy":`default-src 'none'; connect-src 'self'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'`,
  }});
}

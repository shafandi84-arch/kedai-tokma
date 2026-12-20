"use strict";
const $=id=>document.getElementById(id),status=s=>{$("status").textContent=s};
const configured=window.TOKMA_API_URL||"";
let key="",menu={},stockMenu={},draftId=null,draftSignature="",busy=false;
function node(tag,text){const x=document.createElement(tag);if(text!==undefined)x.textContent=text;return x;}
async function call(path,body){
 if(!configured)throw new Error("Sambungan servis belum disediakan.");
 const response=await fetch(configured+"/api/admin/"+path,{cache:"no-store",headers:{Authorization:"Bearer "+key,...(body?{"Content-Type":"application/json"}:{})},...(body?{method:"POST",body:JSON.stringify(body)}:{})});
 if(!response.ok){let x;try{x=await response.json()}catch{}throw new Error(x?.error||"Servis tergendala.");}
 return path.endsWith(".csv")?response.blob():response.json();
}
async function action(fn){if(busy)return;busy=true;const buttons=[...document.querySelectorAll("button")];buttons.forEach(x=>x.disabled=true);try{await fn();}catch(e){status(e.message);}finally{busy=false;buttons.forEach(x=>x.disabled=false);}}
function itemRow(){
 const row=node("div");row.className="row";
 const select=node("select");select.setAttribute("aria-label","Menu");for(const [id,name] of Object.entries(menu)){const o=node("option",name);o.value=id;select.append(o);}
 const n=node("input");Object.assign(n,{type:"number",min:1,max:9999,step:1,value:1,required:true});n.setAttribute("aria-label","Kuantiti");
 const remove=node("button","Buang");remove.type="button";remove.onclick=()=>{if($("items").children.length>1)row.remove();};
 row.append(select,n,remove);$("items").append(row);
}
async function loadPending(){
 const {pending}=await call("pending");
 waiting=pending;if(ready)paint();
 const el=$("pending"); el.replaceChildren();$("pendingCount").textContent="("+pending.length+")";
 if(!pending.length)el.append(node("li","Tiada tempahan menunggu."));
 for(const o of pending){
  const li=node("li");
  li.append(node("b",o.date+" · "+o.time),node("p",o.items.map(x=>x.qty+" × "+x.name).join(", ")),node("p",[o.customer.name,o.customer.house,o.customer.road].filter(Boolean).join(" · ")),node("small","Rujukan: "+o.id));
  const row=node("div");row.className="row";
  for(const [path,label] of [["approve","Sahkan"],["reject","Tolak"]]){
   const b=node("button",label);b.type="button";
   b.onclick=()=>action(async()=>{if(!window.confirm((path==="approve"?capacityWarning(o):"")+label+" tempahan ini? Butiran pelanggan tidak disimpan selepas keputusan."))return;await call(path,{id:o.id});await load();status(path==="approve"?"Tempahan disahkan. Kalendar dan CSV dikemas kini.":"Tempahan ditolak.");});
   row.append(b);
  }
  li.append(row);el.append(li);
 }
}
$("refreshPending").onclick=()=>action(loadPending);
async function load(){
 await loadPending();
 const data=await call("state");stockMenu=data.menu;menu=data.bookingMenu||stockMenu;
 const stock=$("stock");stock.replaceChildren();
 for(const [id,name] of Object.entries(stockMenu)){
  const f=node("form");f.className="row";const l=node("label",name);const n=node("input");const k="stock-"+id;
  l.htmlFor=k;Object.assign(n,{id:k,type:"number",min:0,max:9999,step:1,required:true,value:data.stock[id]??""});
  n.placeholder="Belum set";
  f.append(l,n,node("button","Simpan"));f.onsubmit=e=>{e.preventDefault();action(async()=>{await call("stock",{item:id,qty:n.valueAsNumber});status("Stok disimpan: "+name+" ("+n.value+").");});};stock.append(f);
 }
 const orders=$("orders");orders.replaceChildren();
 for(const o of data.orders){
  const li=node("li",o.date+" · "+o.time+" · "+o.items.map(x=>x.qty+" × "+x.name).join(", ")+" · "+(o.status==="confirmed"?"Disahkan":"Dibatalkan")+" ");
  if(o.status==="confirmed"){const b=node("button","Batal");b.type="button";b.onclick=()=>{if(!window.confirm("Batalkan tempahan ini?"))return;action(async()=>{await call("cancel",{id:o.id});await load();status("Tempahan dibatalkan.");});};li.append(b);}orders.append(li);
 }
 if(!data.orders.length)orders.append(node("li","Belum ada tempahan.")); await loadKpi();
}
$("login").onsubmit=e=>{e.preventDefault();action(async()=>{key=$("key").value.trim();try{await load();}catch(e){key="";throw e;}$("key").value="";$("login").hidden=true;$("panel").hidden=false;if(!$("items").children.length)itemRow();status("Dah masuk.");});};
$("logout").onclick=()=>{resetKpi();key="";menu={};stockMenu={};draftId=null;draftSignature="";$("confirm").reset();for(const id of ["items","orders","stock","pending"])$(id).replaceChildren();$("panel").hidden=true;$("login").hidden=false;status("Dah keluar.");};
$("add").onclick=()=>{if($("items").children.length<9)itemRow();};
$("confirm").onsubmit=e=>{e.preventDefault();action(async()=>{
 const items=[...$("items").children].map(row=>({id:row.querySelector("select").value,qty:row.querySelector("input").valueAsNumber}));
 if(new Set(items.map(x=>x.id)).size!==items.length){status("Gabungkan kuantiti untuk menu yang sama.");return;}
 const order={date:$("date").value,time:$("time").value,items};const sig=JSON.stringify(order);const warn=capacityWarning({...order,items:items.map(x=>({...x,name:menu[x.id]}))});if(warn&&!window.confirm(warn+"Teruskan?"))return;
 if(sig!==draftSignature||!draftId){draftId=crypto.randomUUID();draftSignature=sig;}
 await call("confirm",{id:draftId,...order});draftId=null;draftSignature="";
 $("confirm").reset();$("items").replaceChildren();itemRow();status("Order disahkan. Kalendar dan CSV dikemas kini.");
 try{await load();}catch{status("Order dah disimpan. Muat semula halaman untuk lihat senarai.");}
 });};
$("download").onclick=()=>action(async()=>{const b=await call("orders.csv");const url=URL.createObjectURL(b);const a=node("a");a.href=url;a.download="Kedai_TokMa_Orders.csv";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);status("CSV terkini dimuat turun.");});



const MENU={
 "nasi-lemak":"Nasi Lemak Biasa",bihun:"Bihun Goreng Tokma",mee:"Mee Goreng Tokma",
 karipap:"Karipap Pusing Kentang (5 biji)",donat:"Donat Kampung Gula (5 biji)",
 "sardin-roll":"Sardin Roll Tokma","pulut-inti":"Kuih Pulut Inti (2 biji)",
 kaswi:"Kuih Kaswi Bunga Rose (3 biji)","donat-sambal":"Donat Sambal (4 biji)"
};
const maxQty=9999;
function send(x,status=200,headers={}){return new Response(JSON.stringify(x),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff",...headers}});}
const own=(obj,k)=>Object.hasOwn(obj,k);
function validDate(s){if(typeof s!=="string"||!/^20\d\d-\d\d-\d\d$/.test(s))return false;const d=new Date(s+"T00:00:00Z");return !isNaN(+d)&&d.toISOString().slice(0,10)===s;}
function validTime(s){return typeof s==="string"&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s);}
const qty=(n,lo)=>Number.isInteger(n)&&n>=lo&&n<=maxQty;
const uuid=(x)=>typeof x==="string"&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(x);
function cleanItems(items){
 if(!Array.isArray(items)||!items.length||items.length>9)return null;
 const keys=new Set();
 for(const l of items){if(!l||!own(MENU,l.id)||keys.has(l.id)||!qty(l.qty,1))return null;keys.add(l.id);}
 return items.map(l=>({id:l.id,name:MENU[l.id],qty:l.qty}));
}
async function admin(req,env){
 const token=req.headers.get("authorization")||"";
 if(!/^[a-f0-9]{64}$/i.test(env.ADMIN_TOKEN||"")||!/^Bearer [a-f0-9]{64}$/i.test(token))return false;
 const e=new TextEncoder();
 const [a,b]=await Promise.all([crypto.subtle.digest("SHA-256",e.encode(token.slice(7))),crypto.subtle.digest("SHA-256",e.encode(env.ADMIN_TOKEN))]);
 const aa=new Uint8Array(a),bb=new Uint8Array(b);let diff=0;for(let i=0;i<aa.length;i++)diff|=aa[i]^bb[i];return diff===0;
}
function csv(rows){
 const cell=x=>{let s=String(x??"");if(/^[\s]*[=+@-]|^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
 const out=[["order_id","confirmed_at_utc","date_myt","time_myt","menu","quantity","status"]];
 for(const r of rows)for(const l of JSON.parse(r.items))out.push([r.id,r.created_at,r.date,r.time,l.name,l.qty,r.status]);
 return "\ufeff"+out.map(x=>x.map(cell).join(",")).join("\r\n")+"\r\n";
}
export default {async fetch(req,env){
 const url=new URL(req.url),p=url.pathname,method=req.method,origin=req.headers.get("Origin");
 const allowed=(env.ALLOWED_ORIGINS||"").split(",").map(x=>x.trim()).filter(Boolean);
 if(origin&&!allowed.includes(origin)&&origin!==url.origin)return send({error:"Origin tidak dibenarkan."},403);
 const cors=origin?{"Access-Control-Allow-Origin":origin,"Vary":"Origin"}:{};
 const reply=(x,s=200)=>send(x,s,cors);
 if(method==="OPTIONS")return new Response(null,{status:204,headers:{...cors,"Access-Control-Allow-Headers":"authorization, content-type","Access-Control-Allow-Methods":"GET,POST,OPTIONS"}});
 const db=env.DB;
 try{
  if(p==="/api/public"&&method==="GET"){
   const now=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kuala_Lumpur",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
   const month=url.searchParams.get("month")||now.slice(0,7);
   if(!validDate(month+"-01"))return reply({error:"Bulan tidak sah."},400);
   const [s,o]=await db.batch([db.prepare("SELECT item_id,qty FROM stock"),db.prepare("SELECT date,time,items FROM orders WHERE status='confirmed' AND date LIKE ? ORDER BY date,time").bind(month+"-%")]);
   return reply({stock:Object.fromEntries(s.results.map(x=>[x.item_id,x.qty])),bookings:o.results.map(x=>({date:x.date,time:x.time,menu:JSON.parse(x.items).map(l=>l.name)}))});
  }
  if(!p.startsWith("/api/admin/"))return reply({error:"Tidak dijumpai."},404);
  if(!await admin(req,env))return reply({error:"Kod admin salah atau belum disediakan."},401);
  if(p==="/api/admin/state"&&method==="GET"){
   const [s,o]=await db.batch([db.prepare("SELECT item_id,qty FROM stock"),db.prepare("SELECT id,date,time,items,status FROM orders ORDER BY created_at DESC LIMIT 100")]);
   return reply({menu:MENU,stock:Object.fromEntries(s.results.map(x=>[x.item_id,x.qty])),orders:o.results.map(x=>({...x,items:JSON.parse(x.items)}))});
  }
  if(p==="/api/admin/orders.csv"&&method==="GET"){
   const r=await db.prepare("SELECT id,date,time,items,status,created_at FROM orders ORDER BY created_at,id").all();
   return new Response(csv(r.results),{headers:{...cors,"Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="Kedai_TokMa_Orders.csv"',"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
  }
  if(method!=="POST")return reply({error:"Tidak dijumpai."},404);
  const raw=await req.text();if(raw.length>8192)return reply({error:"Data terlalu besar."},413);
  let b;try{b=JSON.parse(raw)}catch{return reply({error:"Data tidak sah."},400);}
  if(!b||typeof b!=="object")return reply({error:"Data tidak sah."},400);
  if(p==="/api/admin/stock"){
   if(!own(MENU,b.item)||!qty(b.qty,0))return reply({error:"Masukkan baki stok yang sah."},400);
   await db.prepare("INSERT INTO stock(item_id,qty) VALUES(?,?) ON CONFLICT(item_id) DO UPDATE SET qty=excluded.qty").bind(b.item,b.qty).run();
   return reply({ok:true});
  }
  if(p==="/api/admin/confirm"){
   const items=cleanItems(b.items);
   if(!uuid(b.id)||!validDate(b.date)||!validTime(b.time)||!items)return reply({error:"Semak tarikh, masa dan item order."},400);
   const detail=JSON.stringify(items);
   await db.prepare("INSERT INTO orders(id,date,time,items,status,created_at) VALUES(?,?,?,?,'confirmed',?) ON CONFLICT(id) DO NOTHING").bind(b.id,b.date,b.time,detail,new Date().toISOString()).run();
   const row=await db.prepare("SELECT id,date,time,items,status FROM orders WHERE id=?").bind(b.id).first();
   if(!row||row.date!==b.date||row.time!==b.time||row.items!==detail||row.status!=="confirmed")return reply({error:"ID ini sudah digunakan."},409);
   return reply({ok:true,id:b.id});
  }
  if(p==="/api/admin/cancel"){
   if(!uuid(b.id))return reply({error:"ID order tidak sah."},400);
   const r=await db.prepare("UPDATE orders SET status='cancelled' WHERE id=?").bind(b.id).run();
   return r.meta.changes?reply({ok:true}):reply({error:"Order tidak dijumpai."},404);
  }
  return reply({error:"Tidak dijumpai."},404);
 }catch{return reply({error:"Servis tergendala. Cuba lagi."},503);}
}};

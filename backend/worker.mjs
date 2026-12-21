const MENU={
 "nasi-lemak":"Nasi Lemak Biasa",bihun:"Bihun Goreng Tokma",mee:"Mee Goreng Tokma",
 karipap:"Karipap Pusing Kentang (5 biji)",donat:"Donat Kampung Gula (5 biji)",
 "sardin-roll":"Sardin Roll Tokma","pulut-inti":"Kuih Pulut Inti (2 biji)",
 kaswi:"Kuih Kaswi Bunga Rose (3 biji)","donat-sambal":"Donat Sambal (4 biji)"
};
const BOOK_MENU={...MENU,"roti-jala-kari-ayam":"Roti Jala + Kari Ayam (pax)"};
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
 for(const l of items){if(!l||!own(BOOK_MENU,l.id)||keys.has(l.id)||!qty(l.qty,1))return null;keys.add(l.id);}
 return items.map(l=>({id:l.id,name:BOOK_MENU[l.id],qty:l.qty}));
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
const defaults={"nasi-lemak":350,bihun:350,mee:350,karipap:500,donat:500,"sardin-roll":250,"pulut-inti":300,kaswi:300,"donat-sambal":500};
const initPrices=db=>db.prepare("CREATE TABLE IF NOT EXISTS menu_prices(item_id TEXT PRIMARY KEY,sen INTEGER NOT NULL CHECK(sen BETWEEN 1 AND 999999))").run();
async function prices(db){
 const query=()=>db.prepare("SELECT item_id,sen FROM menu_prices").all();
 let rows;
 try{rows=await query()}catch(e){if(!/no such table/i.test(String(e)))throw e;await initPrices(db);rows=await query()}
 return {...defaults,...Object.fromEntries(rows.results.map(r=>[r.item_id,r.sen]))};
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
   return reply({prices:await prices(db),stock:Object.fromEntries(s.results.map(x=>[x.item_id,x.qty])),bookings:o.results.map(x=>({date:x.date,time:x.time,menu:JSON.parse(x.items).map(l=>l.name)}))});
  }
  if(p==="/api/request"&&method==="POST"){
   if(!origin||!allowed.includes(origin)||!/^application\/json(?:;|$)/i.test(req.headers.get("content-type")||""))return reply({error:"Permintaan tidak dibenarkan."},403);
   const reader=req.body?.getReader(), chunks=[];let size=0;
   if(!reader)return reply({error:"Tempahan kosong."},400);
   for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>8192){await reader.cancel();return reply({error:"Data terlalu besar."},413);}chunks.push(value);}
   const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
   let b;try{b=JSON.parse(new TextDecoder().decode(bytes));}catch{return reply({error:"Data tidak sah."},400);}
   const items=cleanItems(b?.items);
   if(!uuid(b?.id)||!validDate(b?.date)||!validTime(b?.time)||!items)return reply({error:"Semak tarikh, masa dan menu."},400);
   const customer={};
   for(const [k,m] of Object.entries({name:100,house:40,road:80})){
    const v=b.customer?.[k]??"";
    if(typeof v!=="string"||v.length>m||/[\x00-\x1f\x7f]/.test(v))return reply({error:"Butiran pelanggan tidak sah."},400);
    customer[k]=v.trim();
   }
   if(!customer.name)return reply({error:"Isi nama untuk tempahan panel."},400);
   const detail=JSON.stringify(items), contact=JSON.stringify(customer), now=new Date(), iso=now.toISOString();
   const h=new Date(+now-3600000).toISOString();
   await db.prepare("INSERT INTO pending_requests(id,date,time,items,customer,created_at) SELECT ?,?,?,?,?,? WHERE (SELECT count(*) FROM pending_requests WHERE status='pending')<200 AND (SELECT count(*) FROM pending_requests WHERE created_at>=?)<50 ON CONFLICT(id) DO NOTHING").bind(b.id,b.date,b.time,detail,contact,iso,h).run();
   const row=await db.prepare("SELECT id,date,time,items,customer,status FROM pending_requests WHERE id=?").bind(b.id).first();
   if(!row)return reply({error:"Panel sedang sibuk. Cuba kemudian atau guna WhatsApp."},429);
   if(row.date!==b.date||row.time!==b.time||row.items!==detail||(row.status==="pending"&&row.customer!==contact))return reply({error:"Rujukan ini sudah digunakan."},409);
   return reply({id:row.id,received:true});
  }
  if(!p.startsWith("/api/admin/"))return reply({error:"Tidak dijumpai."},404);
  if(!await admin(req,env))return reply({error:"Kod admin salah atau belum disediakan."},401);
  if(p==="/api/admin/state"&&method==="GET"){
   const [s,o]=await db.batch([db.prepare("SELECT item_id,qty FROM stock"),db.prepare("SELECT id,date,time,items,status FROM orders ORDER BY created_at DESC LIMIT 100")]);
   return reply({prices:await prices(db),menu:MENU,bookingMenu:BOOK_MENU,stock:Object.fromEntries(s.results.map(x=>[x.item_id,x.qty])),orders:o.results.map(x=>({...x,items:JSON.parse(x.items)}))});
  }
  if(p==="/api/admin/pending"&&method==="GET"){
   const {results}=await db.prepare("SELECT id,date,time,items,customer,created_at FROM pending_requests WHERE status='pending' ORDER BY created_at,id LIMIT 200").all();
   return reply({pending:results.map(r=>({...r,items:JSON.parse(r.items),customer:JSON.parse(r.customer)}))});
  }
  if(p==="/api/admin/orders.csv"&&method==="GET"){
   const r=await db.prepare("SELECT id,date,time,items,status,created_at FROM orders ORDER BY created_at,id").all();
   return new Response(csv(r.results),{headers:{...cors,"Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="Kedai_TokMa_Orders.csv"',"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
  }
  if(method!=="POST")return reply({error:"Tidak dijumpai."},404);
  const raw=await req.text();if(raw.length>8192)return reply({error:"Data terlalu besar."},413);
  let b;try{b=JSON.parse(raw)}catch{return reply({error:"Data tidak sah."},400);}
  if(!b||typeof b!=="object")return reply({error:"Data tidak sah."},400);
  if(p==="/api/admin/approve"){
   if(!uuid(b.id))return reply({error:"Rujukan tidak sah."},400);
   await db.batch([
    db.prepare("INSERT INTO orders(id,date,time,items,status,created_at) SELECT id,date,time,items,'confirmed',? FROM pending_requests WHERE id=? AND status='pending' ON CONFLICT(id) DO NOTHING").bind(new Date().toISOString(),b.id),
    db.prepare("UPDATE pending_requests SET status='approved',customer='{}' WHERE id=? AND status='pending' AND EXISTS (SELECT 1 FROM orders o WHERE o.id=pending_requests.id AND o.date=pending_requests.date AND o.time=pending_requests.time AND o.items=pending_requests.items AND o.status='confirmed')").bind(b.id)
   ]);
   const row=await db.prepare("SELECT status FROM pending_requests WHERE id=?").bind(b.id).first();
   return row?.status==="approved"?reply({ok:true}):reply({error:"Tempahan bukan dalam senarai menunggu."},409);
  }
  if(p==="/api/admin/reject"){
   if(!uuid(b.id))return reply({error:"Rujukan tidak sah."},400);
   const r=await db.prepare("UPDATE pending_requests SET status='rejected',customer='{}' WHERE id=? AND status='pending'").bind(b.id).run();
   return r.meta.changes?reply({ok:true}):reply({error:"Tempahan bukan dalam senarai menunggu."},409);
  }
  if(p==="/api/admin/price"){
   if(typeof b.item!=="string"||!own(MENU,b.item)||!Number.isInteger(b.sen)||b.sen<1||b.sen>999999)return reply({error:"Harga tidak sah."},400);
   await initPrices(db);
   await db.prepare("INSERT INTO menu_prices(item_id,sen) VALUES(?,?) ON CONFLICT(item_id) DO UPDATE SET sen=excluded.sen").bind(b.item,b.sen).run();
   return reply({item:b.item,sen:b.sen});
  }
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


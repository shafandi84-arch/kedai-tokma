const dishes=[
 [
  "nasi-lemak",
  "./img/nasi-lemak-bungkus.png",
  "Nasi Lemak Biasa",
  "RM 3.50",
  "3.50"
 ],
 [
  "bihun",
  "./img/bihun-bungkus.png",
  "Bihun Goreng Tokma",
  "RM 3.50",
  "3.50"
 ],
 [
  "mee",
  "./img/mee-bungkus.png",
  "Mee Goreng Tokma",
  "RM 3.50",
  "3.50"
 ],
 [
  "karipap",
  "./img/karipap.png",
  "Karipap Pusing Kentang (5 biji)",
  "RM 5.00 / 5 biji",
  "5.00"
 ],
 [
  "donat",
  "./img/donat.png",
  "Donat Kampung Gula (5 biji)",
  "RM 5.00 / 5 biji",
  "5.00"
 ],
 [
  "sardin-roll",
  "./img/sardin-roll.png",
  "Sardin Roll Tokma (Top Selling)",
  "RM 2.50 / biji",
  "2.50"
 ],
 [
  "pulut-inti",
  "./img/pulut-inti.png",
  "Kuih Pulut Inti (2 biji)",
  "RM 3.00 / 2 biji",
  "3.00"
 ],
 [
  "kaswi",
  "./img/kaswi.png",
  "Kuih Kaswi Bunga Rose (3 biji)",
  "RM 3.00 / 3 biji",
  "3.00"
 ],
 [
  "donat-sambal",
  "./img/donat-sambal.png",
  "Donat Sambal (4 biji)",
  "RM 5.00 / 4 biji",
  "5.00"
 ],
 [
  "roti-jala-kari-ayam",
  "",
  "Roti Jala + Kari Ayam (pax)",
  "Harga atas permintaan",
  0
 ]
];
const el=s=>document.querySelector(s), dialog=el('dialog'),form=el('form'),api=window.TOKMA_API_URL;
const today=()=>new Date(Date.now()+28800000).toISOString().slice(0,10);
const qty=dishes.map(()=>0),month=el('#month'),notice=el('#notice');
month.value=today().slice(0,7);
let inventory={},version=0,sig='',id='',received=false;
function redraw(){
 let sum=0,count=0,quote=false,lines=[];
 dishes.forEach(([key,,title,,price],i)=>{
  const row=el('#rows').children[i],n=qty[i],stock=inventory[key];
  row.querySelector('output').textContent=n;
  row.querySelector('button').disabled=!n;
  row.lastChild.disabled=n>=9999||(!n&&qty.filter(Boolean).length>=9);
  row.querySelector('i').textContent=!price?'Tempahan awal':stock===0?'Habis hari ini · tempah awal':Number.isInteger(stock)?'Baki '+stock+' hari ini':'Semak stok';
  if(n){sum+=n*price;count+=n;quote||=!price;lines.push(n+' × '+title)}
 });
 el('.bar').hidden=!count;
 el('#total').textContent=count+' unit · RM'+sum.toFixed(2)+(quote?' + sebut harga':'');
 el('#summary').textContent=lines.join('\n')+'\nAnggaran '+el('#total').textContent;
}
dishes.forEach(([,img,title,label],i)=>{
 const row=document.createElement('div');row.className='line';
 row.innerHTML=(img?'<img alt="" loading="lazy" src="'+(window.tokmaTextures?.[img]||img)+'">':'')+'<div class="name"><b>'+title+'</b><span>'+label+' · <i></i></span></div><button aria-label="Kurang '+title+'">−</button><output></output><button aria-label="Tambah '+title+'">+</button>';
 row.querySelectorAll('button').forEach((b,k)=>b.onclick=()=>{qty[i]+=k?1:-1;redraw()});
 el('#rows').append(row);
});
async function sync(){
 const v=++version;
 try{
  const r=await fetch(api+'/api/public?month='+month.value,{cache:'no-store',signal:AbortSignal.timeout(9000)});
  if(!r.ok)throw Error();
  const data=await r.json();if(v!==version)return;
  inventory=data.stock;el('#calendar').replaceChildren();
  for(const b of data.bookings){const p=document.createElement('p');p.textContent=b.date+' · '+b.time+' · '+b.menu.join(', ');el('#calendar').append(p)}
  if(!data.bookings.length)el('#calendar').textContent='Belum ada tempahan disahkan.';
  el('#sync').textContent='Maksimum 9 jenis menu setiap pesanan.';
 }catch{if(v!==version)return;inventory={};el('#sync').textContent='Semak stok melalui WhatsApp.';el('#calendar').textContent='Kalendar tidak tersedia.'}
 redraw();
}
month.onchange=sync;redraw();sync();setInterval(()=>{if(!document.hidden)sync()},60000);
el('#review').onclick=()=>{form.elements.date.min=today();dialog.showModal()};
el('.close').onclick=()=>dialog.close();
function order(){
 const {date,time,...customer}=Object.fromEntries(new FormData(form));
 const items=qty.flatMap((n,i)=>n?[{id:dishes[i][0],qty:n}]:[]);
 const data={date,time,customer,items},next=JSON.stringify(data);
 if(next!==sig){sig=next;id=crypto.randomUUID();received=false}
 return {...data,id};
}
let busy=false;
form.onsubmit=async e=>{
 e.preventDefault();if(busy)return;
 const o=order();
 if(received){notice.textContent='Sudah diterima · '+o.id;return}
 if(Date.parse(o.date+'T'+o.time+'+08:00')<=Date.now()){notice.textContent='Pilih masa akan datang.';return}
 if(o.date===today()&&o.items.some(x=>inventory[x.id]<x.qty||x.id==='roti-jala-kari-ayam')){notice.textContent='Semak baki hari ini atau pilih tarikh lain.';return}
 busy=true;el('#send').disabled=true;notice.textContent='Sedang hantar…';
 try{
  const r=await fetch(api+'/api/request',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o),signal:AbortSignal.timeout(15000)});
  const data=await r.json();if(!r.ok||!data.received)throw Error(data.error||'Panel tidak tersedia.');
  received=true;notice.textContent='Menunggu semakan. Sambung ke WhatsApp dengan rujukan '+o.id;
 }catch(err){notice.textContent=err.message+' Cuba lagi atau guna WhatsApp.'}
 finally{busy=false;el('#send').disabled=false}
};
el('#wa').onclick=()=>{
 if(!form.reportValidity()||busy)return;
 const o=order();
 const msg=['Salam TokMa, boleh semak tempahan ini?',...Object.values(o.customer),o.date+' '+o.time,el('#summary').textContent,(received?'Rujukan panel ':'Rujukan ')+o.id].filter(Boolean).join('\n');
 window.open('https://wa.me/60132027884?text='+encodeURIComponent(msg),'_blank','noopener');
};

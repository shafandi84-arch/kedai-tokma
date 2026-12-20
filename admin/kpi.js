'use strict';
let records=[],waiting=[],ready=false,report=[],month='';
const today=()=>new Date(Date.now()+28800000).toISOString().slice(0,10);
const rm=v=>'RM '+(v/100).toFixed(2);
const stored=(id,alt)=>JSON.parse(localStorage.getItem('tokma3:'+id)||'null')??alt;
const planFor=m=>stored(m,{goal:0,extra:0,limit:null});
const cents=e=>Math.round(e.valueAsNumber*100);
const rice=o=>o.items.reduce((n,i)=>n+(/nasi lemak/i.test(i.name)?Number(i.qty):0),0);
function save(id,data){
 try{localStorage.setItem('tokma3:'+id,JSON.stringify(data));return true}
 catch{alert('Gagal menyimpan. Semak ruang dan kebenaran storan pelayar.');return false}
}
function clearReport(){
 ready=false;records=[];waiting=[];report=[];month=today().slice(0,7);
 $('period').value=month;$('plan').reset();$('missing').checked=false;
 for(const id of ['money','popular','capacity','detail'])$(id).replaceChildren()
}
clearReport();
function parseOrders(csv){
 const lines=csv.trim().split(/\r?\n/),orders=new Map();
 if(lines.shift().replaceAll('"','')!=='order_id,confirmed_at_utc,date_myt,time_myt,menu,quantity,status')throw Error('Format CSV berubah.');
 for(const l of lines){
  const row=Array.from(l.matchAll(/"((?:[^"]|"")*)"/g),m=>m[1].replaceAll('""','"'));
  const [id,,date,time,name,n,state]=row;
  if(row.length!==7||!id||!Number.isInteger(+n)||+n<1||!['confirmed','cancelled'].includes(state))throw Error('Rekod CSV tidak lengkap.');
  if(!orders.has(id))orders.set(id,{id,date,time,state,items:[]});
  orders.get(id).items.push({name,qty:+n})
 }
 return [...orders.values()].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
}
async function reloadReport(){
 ready=false;
 try{
  records=parseOrders(await (await call('orders.csv')).text());
  ready=true;renderMonth()
 }catch(e){
  ready=false;report=[];
  for(const k of ['popular','capacity','detail'])$(k).replaceChildren();
  $('money').textContent='KPI tidak tersedia. Semak CSV, sambungan dan storan pelayar. '+e.message
 }
}
function warning(o){
 if(!rice(o))return '';
 try{
  if(!ready)return 'Kapasiti belum disemak. ';
  const limit=planFor(o.date.slice(0,7)).limit;
  if(limit==null)return 'Had nasi lemak belum ditetapkan. ';
  const n=records.filter(x=>x.state==='confirmed'&&x.date===o.date).reduce((v,x)=>v+rice(x),rice(o));
  return n>limit?'Amaran '+o.date+' — '+n+' bungkus jika diterima, had '+limit+'. ':''
 }catch{return 'Kapasiti tidak tersedia. '}
}
function bar(parent,label,value,ratio,alert=false){
 const line=node('div');line.className='spread'+(alert?' alert':'');line.append(node('span',label),node('b',value));
 const track=node('div'),fill=node('i');track.className='track';fill.style.width=Math.min(100,ratio*100)+'%';if(alert)fill.style.background='#ba4f2a';track.append(fill);parent.append(line,track)
}
function kitchen(){
 const cap=$('capacity'),daily=new Map(),limit=planFor(month).limit;cap.replaceChildren();
 function add(o,k){
  const n=rice(o);if(!n||!o.date.startsWith(month))return;
  const v=daily.get(o.date)||[0,0];v[k]+=n;daily.set(o.date,v)
 }
 records.filter(o=>o.state==='confirmed').forEach(o=>add(o,0));waiting.forEach(o=>add(o,1));
 cap.append(node('p',limit==null?'Had belum ditetapkan':'Had harian · '+limit+' bungkus'));
 if(!daily.size)cap.append(node('p','Tiada tempahan nasi lemak.'));
 for(const [day,[yes,hold]] of [...daily].sort()){
  const n=yes+hold,over=limit!=null&&n>limit;
  bar(cap,day.slice(8)+'/'+day.slice(5,7),yes+' sah + '+hold+' menunggu'+(over?' · Lebih '+(n-limit):''),n/Math.max(1,limit??n),over)
 }
}
function renderMonth(){
 if(!ready)return;
 const plan=planFor(month);
 $('goal').value=plan.goal/100;$('extra').value=plan.extra/100;$('limit').value=plan.limit??'';
 $('detail').replaceChildren();
 for(const o of records.filter(o=>o.date.startsWith(month)&&o.state==='confirmed')){
  const entry=stored(o.id,null),f=node('form'),row=node('div'),result=node('b');row.className='row';f.className='entry';
  f.append(node('b',o.date+' · '+o.time),node('div',o.items.map(i=>i.qty+' × '+i.name).join(', ')),node('small','Rujukan '+o.id));
  for(const [key,label] of [['paid','Diterima RM'],['cost','Kos RM']]){
   const l=node('label',label),n=node('input');Object.assign(n,{type:'number',min:0,max:99999999,step:'.01',required:true,name:key,value:entry?entry[key]/100:''});l.append(n);row.append(l)
  }
  function mark(v){result.textContent=v?'Baki '+rm(v.paid-v.cost):'Belum lengkap';f.dataset.done=v?'1':'0';f.hidden=$('missing').checked&&!!v}
  mark(entry);row.append(node('button','Simpan'));f.append(row,result);$('detail').append(f);
  f.oninput=()=>result.textContent='Belum disimpan';
  f.onsubmit=e=>{e.preventDefault();const v={paid:cents(f.elements.paid),cost:cents(f.elements.cost)};if(save(o.id,v)){mark(v);summary()}}
 }
 if(!$('detail').children.length)$('detail').textContent='Tiada tempahan disahkan bulan ini.';
 summary()
}
function summary(){
 const p=planFor(month),byMenu=new Map(),money=$('money'),popular=$('popular');
 let count=0,done=0,paid=0,cost=0,cancelled=0,units=0;
 report=[['Bulan',month],['Sasaran RM',p.goal/100],['Had nasi lemak',p.limit??''],['Tarikh','Masa','ID','Menu','Unit','Diterima RM','Kos RM','Baki RM','Status']];
 for(const o of records.filter(x=>x.date.startsWith(month))){
  if(o.state==='cancelled'){cancelled++;continue}
  count++;let n=0;
  for(const i of o.items){byMenu.set(i.name,(byMenu.get(i.name)||0)+i.qty);n+=i.qty}
  units+=n;const v=stored(o.id,null);
  if(v){done++;paid+=v.paid;cost+=v.cost}
  report.push([o.date,o.time,o.id,o.items.map(i=>i.qty+' x '+i.name).join(' | '),n,...(v?[v.paid/100,v.cost/100,(v.paid-v.cost)/100,'Lengkap']:['','','','Belum lengkap'])])
 }
 const net=paid-cost-p.extra;
 report.push(['Kos lain RM',p.extra/100],['Baki direkod RM',net/100],['Batal',cancelled]);
 const hero=node('div'),stats=node('div');hero.id='hero';stats.id='stats';
 hero.append(node('div','Baki tunai direkod · '+done+'/'+count+' rekod lengkap'),node('strong',rm(net)));
 if(p.goal){const progress=node('progress');progress.max=p.goal;progress.value=Math.max(net,0);hero.append(progress,node('div','Sasaran '+rm(p.goal)+' · '+(net>=p.goal?'Tercapai':'Lagi '+rm(p.goal-net))))}
 else hero.append(node('div','Tetapkan sasaran modal di bawah.'));
 for(const [label,value] of [['Diterima',rm(paid)],['Kos tempahan',rm(cost)],['Kos lain',rm(p.extra)],['Disahkan',count],['Unit jualan',units],['Dibatalkan',cancelled]]){
  const cell=node('div');cell.append(node('span',label),node('b',value));stats.append(cell)
 }
 hero.append(stats);money.replaceChildren(hero);
 if(count>done)money.append(node('p',(count-done)+' tempahan belum masuk kiraan tunai. Lengkapkan bayaran dan kos.'));
 popular.replaceChildren();if(!units)popular.textContent='Belum ada jualan disahkan.';
 const sorted=[...byMenu].sort((a,b)=>b[1]-a[1]);
 for(const [name,n] of sorted)bar(popular,name,n,n/sorted[0][1]);
 kitchen()
}
$('missing').onchange=()=>{for(const f of $('detail').children)f.hidden=$('missing').checked&&f.dataset.done==='1'};
$('period').onchange=()=>{month=$('period').value||month;$('period').value=month;renderMonth()};
$('plan').onsubmit=e=>{e.preventDefault();if(!ready)return;const plan={goal:cents($('goal')),extra:cents($('extra')),limit:$('limit').value===''?null:$('limit').valueAsNumber};if(save(month,plan)){summary();status('Pelan disimpan untuk '+month)}};
$('refresh').onclick=()=>action(async()=>{await load();status('Dikemas kini · '+new Date().toLocaleTimeString('ms-MY',{timeZone:'Asia/Kuala_Lumpur'}))});
$('export').onclick=()=>{
 if(!ready)return;
 const quote=v=>'"'+(typeof v==='string'&&/^\s*[=+@-]/.test(v)?"'":'')+String(v).replaceAll('"','""')+'"';
 const csv=report.map(row=>row.map(quote).join(',')).join('\r\n');
 const a=node('a');a.download='TokMa-KPI-'+month+'.csv';a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2500)
};

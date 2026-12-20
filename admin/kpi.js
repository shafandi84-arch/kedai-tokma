'use strict';
let records=[],waiting=[],ready=false,report=[];
const myMonth=()=>new Date(Date.now()+28800000).toISOString().slice(0,7);
$('period').value=myMonth();
const rm=n=>'RM '+(n/100).toFixed(2);
const read=(k,init)=>JSON.parse(localStorage.getItem('tokma3:'+k)||'null')??init;
function save(k,value){
 try{localStorage.setItem('tokma3:'+k,JSON.stringify(value));paint()}
 catch{alert('Semak storan pelayar. Gagal menyimpan.')}
}
function resetKpi(){
 records=[];waiting=[];ready=false;report=[];
 for(const id of ['money','capacity','detail'])$(id).replaceChildren();
 $('plan').reset();$('period').value=myMonth();
}
function parseOrders(csv){
 const all=new Map();
 for(const line of csv.trim().split(/\r?\n/).slice(1)){
  const row=Array.from(line.matchAll(/"((?:[^"]|"")*)"/g),m=>m[1].replaceAll('""','"'));
  const [id,,date,time,name,q,state]=row;
  if(row.length!==7||!Number.isInteger(+q)||!['confirmed','cancelled'].includes(state))throw Error('Format CSV tidak dikenali');
  if(!all.has(id))all.set(id,{id,date,time,state,items:[]});
  all.get(id).items.push({name,qty:+q});
 }
 return [...all.values()].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
}
async function loadKpi(){
 ready=false;
 try{
  records=parseOrders(await (await call('orders.csv')).text());
  ready=true;paint()
 }catch{
  ready=false;
  $('money').textContent='KPI tidak tersedia. Semak sambungan, CSV dan storan pelayar.';
  $('detail').replaceChildren();$('capacity').replaceChildren()
 }
}
function paint(){
 if(!ready)return;
 const month=$('period').value||myMonth(),plan=read(month,{goal:0,extra:0,limit:0});
 $('goal').value=plan.goal/100||'';$('extra').value=plan.extra/100;$('limit').value=plan.limit;
 const daily=new Map(),list=$('detail'),cap=$('capacity'),money=$('money');
 list.replaceChildren();cap.replaceChildren();money.replaceChildren();
 let count=0,cancelled=0,complete=0,paid=0,cost=0,units=0;
 report=[['Tarikh','Masa','Rujukan','Status','Unit','Diterima RM','Kos RM','Baki RM']];
 function kitchen(o,pending){
  const n=o.items.reduce((s,x)=>s+(/nasi lemak/i.test(x.name)?x.qty:0),0);
  if(!n)return;
  const row=daily.get(o.date)||[0,0];row[+pending]+=n;daily.set(o.date,row)
 }
 for(const o of records.filter(x=>x.date.startsWith(month))){
  if(o.state==='cancelled'){cancelled++;continue}
  kitchen(o,false);count++;
  const n=o.items.reduce((s,x)=>s+x.qty,0);units+=n;
  const fin=read(o.id,null);
  if(fin){complete++;paid+=fin.paid;cost+=fin.cost}
  report.push([o.date,o.time,o.id,fin?'Lengkap':'Belum lengkap',n,...(fin?[fin.paid/100,fin.cost/100,(fin.paid-fin.cost)/100]:['','',''])]);
  const f=node('form'),row=node('div');row.className='row';
  f.append(node('b',o.date+' · '+o.time+' · '+o.items.map(x=>x.qty+' × '+x.name).join(', ')),node('br'),node('small',o.id));
  for(const [k,label] of [['paid','Diterima RM '],['cost','Kos RM ']]){
   const l=node('label',label),input=node('input');
   Object.assign(input,{name:k,type:'number',min:0,step:'.01',required:true,value:fin?fin[k]/100:''});l.append(input);row.append(l)
  }
  row.append(node('button','Simpan'),node('b',fin?rm(fin.paid-fin.cost):'Belum lengkap'));f.append(row);list.append(f);
  f.onsubmit=e=>{e.preventDefault();save(o.id,{paid:Math.round(f.elements.paid.value*100),cost:Math.round(f.elements.cost.value*100)})}
 }
 waiting.filter(o=>o.date.startsWith(month)).forEach(o=>kitchen(o,true));
 for(const [date,[yes,hold]] of [...daily].sort()){
  const line=node('div'),bar=node('progress');bar.max=Math.max(1,plan.limit);bar.value=yes;
  const excess=yes+hold-plan.limit;
  line.append(bar,document.createTextNode(date+' · '+yes+' disahkan + '+hold+' menunggu'+(excess>0?' · Lebih '+excess+' daripada had':'')));
  if(excess>0)line.className='warn';cap.append(line)
 }
 if(!daily.size)cap.textContent='Tiada nasi lemak direkod untuk bulan ini.';
 const net=paid-cost-plan.extra;
 money.append(node('span',month+'  /  '+complete+' daripada '+count+' rekod lengkap'),node('strong',rm(net)),node('div','Diterima '+rm(paid)+' · Kos tempahan '+rm(cost)+' · Kos lain '+rm(plan.extra)),node('p',units+' unit · '+cancelled+' batal · '+(count-complete)+' belum lengkap'));
 if(plan.goal){const bar=node('progress');bar.max=plan.goal;bar.value=Math.max(0,net);money.append(bar,node('div','Sasaran '+rm(plan.goal)+' · '+(net>=plan.goal?'Tercapai':'Lagi '+rm(plan.goal-net))))}
 else money.append(node('div','Tetapkan sasaran bulan ini. Had nasi lemak bermula pada 0 sehingga ditetapkan.'));
 if(!count)list.textContent='Tiada tempahan disahkan untuk bulan ini.';
 report.push(['Kos lain','','','','','',plan.extra/100,''],['Baki direkod','','','','',paid/100,(cost+plan.extra)/100,net/100]);
}
$('plan').onsubmit=e=>{e.preventDefault();if(ready)save($('period').value||myMonth(),{goal:Math.round($('goal').value*100),extra:Math.round($('extra').value*100),limit:+$('limit').value})};
$('period').onchange=paint;
$('reload').onclick=()=>action(load);
$('ledger').onclick=()=>{
 if(!ready)return;
 const a=node('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+report.map(x=>x.join(',')).join('\r\n')],{type:'text/csv'}));a.download='TokMa-'+$('period').value+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
};
function capacityWarning(o){
 const n=x=>x.items.reduce((s,l)=>s+(/nasi lemak/i.test(l.name)?Number(l.qty):0),0);
 if(!n(o))return '';
 if(!ready)return 'Kapasiti tidak dapat disemak. ';
 const used=records.filter(x=>x.state==='confirmed'&&x.date===o.date).reduce((s,x)=>s+n(x),0);
 const limit=read(o.date.slice(0,7),{limit:0}).limit;
 return used+n(o)>limit?'Amaran '+o.date+' — '+(used+n(o))+' nasi lemak jika diterima, had '+limit+'. ':'';
}

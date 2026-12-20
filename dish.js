import * as T from 'https://unpkg.com/three@0.160.0/build/three.module.js';
const canvas=document.querySelector('.art canvas'),renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
const scene=new T.Scene(),camera=new T.OrthographicCamera(-4,4,3.4,-3.4,.1,60);
camera.position.set(0,10,6);camera.lookAt(0,.35,0);
const dish=new T.Group();scene.add(dish);
let seed=128;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const sphere=new T.SphereGeometry(1,32,20);
function mesh(geo,color,x=0,y=0,z=0,roughness=.55){
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness,side:T.DoubleSide}));
 m.position.set(x,y,z);dish.add(m);return m;
}
function oval(c,x,y,z,w,h,d){const m=mesh(sphere,c,x,y,z);m.scale.set(w,h,d);return m}
function ring(r,y,t,c){mesh(new T.TorusGeometry(r,t,10,160),c,0,y).rotation.x=Math.PI/2}
mesh(new T.LatheGeometry([[0,-.23],[2.22,-.23],[2.5,-.19],[2.95,-.02],[3.18,.18],[3.23,.25],[3.21,.3],[3.15,.32],[3.09,.3],[2.76,.11],[2.38,.02],[0,.02]].map(p=>new T.Vector2(...p)),160),0xf6e1b3,0,0,0,.28);
ring(3.18,.32,.035,0xa86422);ring(3.03,.28,.02,0x126659);ring(2.97,.247,.012,0x126659);
function batch(n,fn,geo=new T.SphereGeometry(1,8,6)){
 const group=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.54}),n),p=new T.Object3D();
 for(let i=0;i<n;i++){
  const [c,x,y,z,w,h,d,a=0,b=0,e=0]=fn(i);p.position.set(x,y,z);p.scale.set(w,h,d);p.rotation.set(a,b,e);p.updateMatrix();group.setMatrixAt(i,p.matrix);group.setColorAt(i,new T.Color(c))
 }
 dish.add(group)
}
batch(72,i=>{const a=i*Math.PI/36;return [0x14715c,2.87*Math.cos(a),.198,2.87*Math.sin(a),.075,.017,.025,0,-a-.43]});
oval(0x345821,0,.125,0,2.76,.085,2.63);
batch(112,i=>{let z=(Math.floor(i/2)-28)*.087,s=i%2?1:-1,w=1.28*Math.sqrt(1-z*z/6.8);return [i%3?0x527832:0x709444,s*w,.213,z,w,.008,.012,0,s*.12]});
oval(0x95a646,0,.214,0,.033,.017,2.59);
oval(0xe9d7ad,-.27,.22,-.28,1.45,1.21,1.4);
batch(3900,()=>{let u=rand(),a=rand()*6.28,r=Math.sqrt(1-u*u)*(1+rand()*.045);return [[0xfff7db,0xefe4c7,0xfffdf3,0xf6eedb][Math.floor(rand()*4)],-.27+1.44*r*Math.cos(a),.246+1.21*u,-.28+1.39*r*Math.sin(a),.076,.036,.033,rand()*3,a,rand()*3]});
oval(0x851e09,.78,.34,1.39,1.06,.26,.69);
batch(680,()=>{const a=rand()*6.28,r=Math.sqrt(rand());return [[0x8c1d09,0xa22507,0xc13c0c,0x711801,0xb22907][Math.floor(rand()*5)],.78+r*Math.cos(a),.35+.24*Math.sqrt(1-r*r),1.39+.65*r*Math.sin(a),.08,.04+rand()*.06,.09,0,a]});
batch(42,()=>[0xffb443,.35+rand()*.91,.676,1.15+rand()*.44,.03,.012,.019,0,rand()*3]);
for(let i=0;i<3;i++){
 const x=-1.98+i*.26,z=.35+i*.56,y=.34+.11*i;
 oval(0x174d1b,x,y,z,.605,.107,.55);oval(0x9cc64b,x,y+.045,z,.56,.1,.505);oval(0xd0e58b,x,y+.102,z,.48,.06,.438);
 batch(21,j=>{let a=j*2.094+Math.floor(j/3)*.22;return [0xf7f5bc,x+.26*Math.cos(a),y+.16,z+.234*Math.sin(a),.078,.012,.023,0,-a]})
}
oval(0xfff5da,1.77,.55,-.34,.71,.43,.94).rotation.y=-.38;
oval(0xffa216,1.76,.916,-.29,.47,.163,.49);
batch(58,()=>{let a=rand()*6.28,r=Math.sqrt(rand());return [rand()<.5?0x9f471f:0xbc5f2a,-.48+.86*r*Math.cos(a),.36+rand()*.26,-1.99+.47*r*Math.sin(a),.16,.096,.1,0,rand()*3]});
batch(43,()=>{let a=rand()*6.28,r=Math.sqrt(rand());return [rand()<.5?0xc58b48:0x84431b,-1.93+.39*r*Math.cos(a),.37+rand()*.35,-.95+.68*r*Math.sin(a),.31,.039,.043,rand(),rand()*2,.23]},new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-1,0,0),new T.Vector3(0,1,0),new T.Vector3(1,0,1)]),8,1,5));
scene.add(new T.HemisphereLight(0xfff9ec,0x997255,1.65));
const sun=new T.DirectionalLight(0xfff3d9,2.3);sun.position.set(-5,8,3);scene.add(sun);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.012;
dish.children.forEach(m=>{m.castShadow=true;m.receiveShadow=true});
function render(){renderer.render(scene,camera);canvas.previousElementSibling.hidden=true}
new ResizeObserver(()=>{renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);render()}).observe(canvas);
canvas.style.filter='drop-shadow(0 24px 18px #051e1999)';
let last;
canvas.onpointerdown=e=>{last=e.clientX;canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){dish.rotation.y+=(e.clientX-last)*.008;last=e.clientX;render()}};
canvas.addEventListener('webglcontextlost',()=>canvas.previousElementSibling.hidden=false);

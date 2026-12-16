import * as T from './three.mjs';
const el=id=>document.getElementById(id);
const DEF=[
['ndr','NDR','Network detection & response','Watches network traffic where sensors have visibility. It flags unusual patterns, such as one internal service suddenly talking to many others.','A watchtower can see movement along the roads it overlooks. It spots activity; it doesn’t replace the gates.',[-8,12.8,-5],'NDR'],
['siem','SIEM','Security information & event management','Collects logs from multiple systems and correlates events so analysts can investigate what happened.','The command keep brings gate logs, guard reports, and watchtower sightings together.',[2.1,13.6,-6.4],'SIEM'],
['edr','EDR','Endpoint detection & response','Monitors activity on devices and can help investigate or isolate an affected endpoint.','Guards inside individual buildings see things a watchtower can’t, such as what goes on behind a closed door.',[5.5,5.9,0.3],'EDR'],
['honey','Honeypot','Decoy system','A decoy service has no legitimate business use. Interactions with it can generate a valuable alert.','A conspicuous treasure chest in an unused courtyard gives guards a reason to look closer when it’s disturbed.',[-4.4,3.6,0.2],'Honeypot'],
['internal','Internal firewall','Internal segmentation','Enforces traffic rules between internal zones, limiting which services can communicate across those boundaries.','A second gate controls movement into the inner ward, even after someone enters the outer grounds.',[0,4.8,3.2],'Inner gate'],
['dmz','DMZ','Demilitarized zone','A separate network segment can host public-facing services without giving outside traffic direct access to the internal network.','The outer courtyard serves visitors without letting them into the keep.',[-5.5,2.9,6.8],'DMZ'],
['firewall','Perimeter firewall','Boundary traffic policy','Allows or denies traffic crossing the network edge according to configured rules.','The main gate checks which traffic is allowed through.',[0,4.7,10],'Main gate'],
['ips','IPS','Intrusion prevention system','An inline IPS inspects traffic and can block matches to known malicious patterns or configured policies.','A checkpoint on the approach looks for prohibited activity, beyond simply checking who is on the guest list.',[4,1.6,12.9],'IPS']
];
let selected='ndr',playing=false,t0=0,scene,camera,renderer,root,markerButtons=[],highlights={},traffic,routeLine,rings=[],pointerDown=false;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function select(key){
 const d=DEF.find(d=>d[0]===key);if(!d)return;selected=key;
 ['tag','title','definition','metaphor'].forEach((id,i)=>el(id).textContent=d[[2,1,3,4][i]]);
 document.querySelectorAll('[data-defense]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.defense===key)));
 Object.entries(highlights).forEach(([k,g])=>g.visible=k===key);
}
function button(d,isPin){const b=document.createElement('button');b.type='button';b.textContent=d[isPin?6:1];b.dataset.defense=d[0];if(isPin)b.className='pin';b.setAttribute('aria-label',d[1]);b.onclick=()=>select(d[0]);return b;}
DEF.forEach(d=>{el('layers').append(button(d,false));let b=button(d,true);el('markers').append(b);markerButtons.push(b);});
el('play').onclick=()=>{if(!renderer)return;playing=!playing;t0=performance.now();el('play').textContent=playing?'■ Stop traffic trace':'▶ Trace network traffic';if(playing){select('ndr');el('trace-note').textContent='Simulated flow: checkpoint → public service → monitored internal connection.';}else el('trace-note').textContent='See what the NDR watchtower can observe.';};
select('ndr');
let theta=.60, tilt=.64, zoom=1;
function reset(){theta=.60;tilt=.64;zoom=1;updateCamera();}
function scale(n){zoom=Math.min(1.8,Math.max(.68,zoom*n));updateCamera();}
el('reset').onclick=reset;el('zoomin').onclick=()=>scale(1.14);el('zoomout').onclick=()=>scale(1/1.14);
function updateCamera(){
 if(!camera)return;const aspect=el('stage').clientWidth/Math.max(1,el('stage').clientHeight);
 const v=(aspect<1?Math.max(36,33/aspect):Math.max(31,37/aspect))/zoom;
 camera.left=-v*aspect/2;camera.right=v*aspect/2;camera.top=v/2;camera.bottom=-v/2;
 camera.position.set(46*Math.sin(theta)*Math.cos(tilt),5+46*Math.sin(tilt),.6+46*Math.cos(theta)*Math.cos(tilt));camera.lookAt(0,5,.6);camera.updateProjectionMatrix();camera.updateMatrixWorld();
}
function build(){
 scene=new T.Scene();camera=new T.OrthographicCamera(-20,20,20,-20,.1,150);
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'default'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;el('render').append(renderer.domElement);
 const sun=new T.DirectionalLight(0xffedc4,2.25);sun.position.set(-16,34,15);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-22,right:22,top:23,bottom:-23,near:1,far:75});sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.09;scene.add(sun,new T.HemisphereLight(0xb4fff0,0x26332a,2.2));
 const rim=new T.DirectionalLight(0x62c7ec,.85);rim.position.set(9,10,-18);scene.add(rim);root=new T.Group();scene.add(root);
 const mat=(color,roughness=.82)=>new T.MeshStandardMaterial({color,roughness});
 const stone=mat(0x738881), pale=mat(0x92a69b), dark=mat(0x455e5a), base=mat(0x284945), soil=mat(0x42635a), trim=mat(0xadb5a2), roof=mat(0x1d3d43), copper=mat(0x96754d), road=mat(0x52706b), wood=mat(0x493f32), shadow=mat(0x101c22);
 const gold=new T.MeshStandardMaterial({color:0xf5c26d,emissive:0xf59b31,emissiveIntensity:.55,roughness:.45});
 const teal=new T.MeshStandardMaterial({color:0x67e9c2,emissive:0x3ce9ae,emissiveIntensity:.85});
 const halo=new T.MeshBasicMaterial({color:0xf9c673,side:T.DoubleSide,transparent:true,opacity:.78,depthWrite:false});
 function mesh(geo,m,x,y,z,cast=true){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;root.add(o);return o;}
 function box(x,y,z,w,h,d,m,cast=true){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z,cast);}
 function cyl(x,y,z,r1,r2,h,m,n=12){return mesh(new T.CylinderGeometry(r1,r2,h,n),m,x,y,z);}
 function line(points,color,opacity=1){const g=new T.BufferGeometry().setFromPoints(points.map(p=>new T.Vector3(...p)));const o=new T.Line(g,new T.LineBasicMaterial({color,transparent:opacity<1,opacity}));root.add(o);return o;}
 function slab(y,r,h,m){const s=new T.Shape();[[-r+2,-11], [r-2,-11],[r,-9],[r,10.7],[r-2.6,13],[-r+2.6,13],[-r,10.7],[-r,-9]].forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));s.closePath();const g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSize:.28,bevelThickness:.22,bevelSegments:1,steps:1});const o=mesh(g,m,0,y,0);o.rotation.x=-Math.PI/2;}
 slab(-1.9,11.7,.52,shadow);slab(-1.27,12,.95,base);slab(-.25,11.8,.32,soil);
 const plane=mesh(new T.PlaneGeometry(68,68),new T.ShadowMaterial({opacity:.21}),0,-2.02,0,false);plane.rotation.x=-Math.PI/2;
 const grid=new T.GridHelper(60,30,0x4e928b,0x335d5c);grid.position.y=-2;grid.material.transparent=true;grid.material.opacity=.19;scene.add(grid);
 let seed=994;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
 function wall(x,z,len,h,side=false,thick=.7,floor=.2){
  box(x,floor+h/2,z,side?thick:len,h,side?len:thick,stone);box(x,floor+h,z,side?thick+.2:len,h*.11,side?len:thick+.2,pale);
  const n=Math.max(1,Math.floor(len/.95));for(let i=0;i<n;i++){const p=(i+.5)*len/n-len/2;box(x+(side?0:p),floor+h+.27,z+(side?p:0),side?thick+.05:.47,.48,side?.47:thick+.05,trim);}
  for(let i=0;i<Math.floor(len*2);i++){const p=(random()-.5)*(len-.35),y=floor+.3+random()*(h-.45),s=random()>.5?1:-1;box(x+(side?s*thick*.5:p),y,z+(side?p:s*thick*.5),side?.035:.31,.075,side?.31:.035,random()>.5?pale:dark,false);}
 }
 function flag(x,y,z,m=teal){cyl(x,y+.52,z,.026,.026,1.04,trim,5);const f=box(x+.25,y+.88,z,.54,.25,.032,m,false);f.rotation.y=-.17;}
 function tower(x,z,h,r=1.18,cap=true,floor=.2,useGold=false){
  cyl(x,floor+.18,z,r*1.18,r*1.23,.36,dark);cyl(x,floor+h/2,z,r,r*1.07,h,stone);
  for(const q of [.24,.64,.89])cyl(x,floor+h*q,z,r*1.04,r*1.06,.105,pale);
  const y=floor+h;cyl(x,y,z,r*1.2,r,.34,pale);
  for(let j=0;j<8;j++){const a=j*Math.PI/4;const cx=x+Math.cos(a)*r*1.04,cz=z+Math.sin(a)*r*1.04;box(cx,y+.27,cz,.32,.42,.32,trim);}
  for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){const b=box(x+Math.sin(a)*r*.98,y-.65,z+Math.cos(a)*r*.98,.17,.52,.07,useGold?gold:shadow,false);b.rotation.y=a;}
  if(cap){cyl(x,y+1.03,z,.045,r*1.22,1.7,roof);cyl(x,y+.24,z,r*1.2,r*1.2,.09,copper);flag(x,y+1.85,z,useGold?gold:teal);}
 }
 function gable(x,y,z,w,h,d,m){const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,h);s.closePath();return mesh(new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}),m,x,y,z-d/2);}
 function house(x,z,w,h,d,f=.26){box(x,f+h/2,z,w,h,d,pale);box(x,f+.17,z,w+.16,.34,d+.12,dark);gable(x,f+h,z,w+.4,w*.39,d+.35,roof);for(let a=-1;a<=1;a++){box(x+a*w*.29,f+h*.62,z+d/2+.02,.19,.45,.035,gold,false);box(x+w/2+.01,f+h*.64,z+a*d*.28,.04,.38,.16,shadow,false);}box(x,f+.53,z+d/2+.03,.49,1.02,.065,wood);}
 function gate(z,h,f=.22){
  const top=f+h;wall(-2.57,z,2.4,h,false,.8,f);wall(2.57,z,2.4,h,false,.8,f);
  const s=new T.Shape();s.moveTo(-1.37,top-1.45);s.quadraticCurveTo(0,top+.72,1.37,top-1.45);s.lineTo(1.37,top);s.lineTo(-1.37,top);s.closePath();
  mesh(new T.ExtrudeGeometry(s,{depth:.83,bevelEnabled:false}),pale,0,0,z-.41);
  for(let j=0;j<7;j++){const x=(j-3)*.32, y=top-.52- Math.abs(j-3)*.105;box(x,y-.37,z+.36,.065,.74,.09,copper);}
  box(0,top-.88,z+.37,2.22,.076,.08,copper);
  for(const x of [-1.47,1.47]){box(x,f+.84,z+.47,.20,1.62,.12,trim);box(x*.84,f+1.34,z+.52,.12,.23,.12,gold);}
 }
 // Outer curtain walls and the split front gate.
 wall(-9.8,0,20,2.35,true);wall(9.8,0,20,2.35,true);wall(0,-9.8,19.6,2.65);
 wall(-6.73,9.8,6.15,2.55);wall(6.73,9.8,6.15,2.55);gate(9.8,3.37);
 for(const x of [-9.8,9.8])for(const z of [-9.8,9.8])tower(x,z,3.9,1.06,true);
 tower(-2.85,9.85,4.15,.91,true);tower(2.85,9.85,4.15,.91,true);
 // Inner ward partitions and keep on a stepped stone terrace.
 box(0,.47,-3.2,17.7,.64,12.9,dark);box(0,.83,-3.2,17.5,.16,12.65,soil);
 wall(-6.2,3.2,5.1,1.7,false,.68,.91);wall(6.2,3.2,5.1,1.7,false,.68,.91);gate(3.2,2.72,.91);
 tower(-8.65,3.2,3.5,.83,true,.91);tower(8.65,3.2,3.5,.83,true,.91);
 for(let j=0;j<4;j++)box(0,.18+.16*j,4.6-j*.28,2.32,.25+.16*j,.32,road);
 for(let j=0;j<13;j++)box(0,.26,9.82+j*.24,2.33,.16,.18,j%2?wood:dark);
 box(0,.31,7.04,2.38,.16,4.95,road);box(-3.2,.33,6.85,5.5,.15,1.34,road);
 box(.3,.99,.64,9,.14,1.25,road);box(0,1.01,-1.22,1.81,.17,8,road);
 house(-5.47,6.94,3.5,1.45,2.03,.3);house(5.85,.42,3.24,2.26,2.05,.93);house(-5.8,-3.6,2.7,2.34,2.93,.92);house(6.6,-5.3,2.42,2.5,2.62,.92);
 tower(-7.45,-6.1,9.15,1.15,true,.92,true);
 cyl(-7.45,9.47,-6.1,1.43,1.43,.12,gold);
 box(2,1.16,-6.4,6.4,.46,5.3,pale);box(2,4.29,-6.4,5.67,5.87,4.65,stone);
 box(2,7.12,-6.4,5.95,.32,4.92,trim);gable(2,7.36,-6.4,5.95,2.35,4.96,roof);
 flag(2,9.73,-6.45,gold);
 for(const x of [-.68,4.68])for(const z of [-8.48,-4.32])tower(x,z,6.96,.67,true,.91);
 for(const x of [.55,2,3.45])for(const y of [3.91,5.45,6.61])box(x,y,-4.05,.24,.59,.05,gold,false);
 box(2,2.1,-3.99,.81,1.61,.12,wood);
 // Decoy chest, public market, checkpoint canopy and trees.
 box(-3.95,1.08,.1,2.18,.18,2.08,road);box(-3.95,1.28,.1,1.57,.23,1.27,dark);box(-3.95,1.61,.1,.95,.46,.63,wood);box(-3.95,1.89,.1,1,.13,.69,gold);box(-3.95,1.64,.444,.16,.16,.035,gold);
 for(const x of [3.2,4.65])for(const z of [11.1,12.55])box(x,.93,z,.12,1.61,.12,wood);
 gable(3.92,1.67,11.82,1.88,.6,1.78,roof);box(3.91,.49,12,.93,.44,.56,dark);box(3.91,.75,12,.91,.07,.44,teal);
 for(const [x,z] of [[-8,7.3],[7.4,7.5],[-6.8,10.7],[8.3,11.2],[-8,.8],[7.5,-2.7],[-5,-8.4],[7.4,-8.2],[-9.3,11.1]]){
  let f=z<3&&z>-9?.93:.21, h=.85+random()*.8;cyl(x,f+.32,z,.08,.14,.64,wood,6);cyl(x,f+h*.62,z,.03,.40,h*.91,base,8);cyl(x,f+h*.92,z,.01,.31,h*.67,road,7);
 }
 for(let i=0;i<36;i++){const a=random()*Math.PI*2,r=11.2+random()*1.7,x=Math.cos(a)*r,z=Math.sin(a)*r*.98;const o=mesh(new T.DodecahedronGeometry(.20+random()*.55,0),i%3?dark:stone,x,-.17,z);o.scale.set(1,1.23,.8);o.rotation.set(a,0,a*.2);}
 // Fiber-like trace, representing only monitored coverage.
 const path=[[0,.47,13],[0,.48,9.7],[0,.48,6.8],[-4.8,.48,6.8],[0,.48,6.8],[0,1.16,3.2],[0,1.16,.64],[5.3,1.16,.64],[0,1.16,.64],[0,1.16,-2.8],[2,1.16,-2.8],[2,1.65,-4.04]];
 const vectors=path.map(p=>new T.Vector3(...p));
 const route=new T.CurvePath();for(let i=1;i<vectors.length;i++)route.add(new T.LineCurve3(vectors[i-1],vectors[i]));
 routeLine=line(path,0xf8bc65,.56);
 line([[-7.45,9.52,-6.1],[-7.45,1.1,-6.1],[-7.45,1.1,-1.65],[0,1.1,-1.65]],0x73e9c0,.55);
 for(const [x,y,z] of vectors.slice(1,-1).map(v=>v.toArray())){mesh(new T.SphereGeometry(.055,7,5),teal,x,y+.03,z,false);}
 const groundMarkers=[[-7.45,9.64,-6.1],[2,1.45,-3.67],[5.85,1.16,.42],[-3.95,1.43,.1],[0,1.18,3.4],[-5.47,.51,6.94],[0,.51,9.9],[3.92,.66,11.82]];
 DEF.forEach((d,i)=>{const [a,b,c]=groundMarkers[i];const ring=mesh(new T.RingGeometry(.61,.69,44),halo,a,b,c,false);ring.rotation.x=-Math.PI/2;highlights[d[0]]=ring;rings.push(ring);});
 traffic=new T.Group();root.add(traffic);
 const packetM=new T.MeshBasicMaterial({color:0xffd87e});const glowM=new T.MeshBasicMaterial({color:0xffcf70,transparent:true,opacity:.17,depthWrite:false,blending:T.AdditiveBlending});
 const packets=Array.from({length:4},()=>{const g=new T.Group();g.add(new T.Mesh(new T.SphereGeometry(.16,10,7),packetM),new T.Mesh(new T.SphereGeometry(.36,9,6),glowM));traffic.add(g);return g;});
 const resize=()=>{const s=el('stage');renderer.setSize(s.clientWidth,s.clientHeight,false);updateCamera();};new ResizeObserver(resize).observe(el('stage'));resize();
 const cv=renderer.domElement;let pts=new Map();
 cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});pointerDown=true;});
 cv.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;const old=pts.get(e.pointerId),dx=e.clientX-old.x,dy=e.clientY-old.y;
  if(pts.size===1){theta-=dx*.011;tilt=Math.max(.27,Math.min(1.31,tilt+dy*.009));updateCamera();}
  else {const other=[...pts.entries()].find(([id])=>id!==e.pointerId)[1];const a=Math.hypot(old.x-other.x,old.y-other.y);const b=Math.hypot(e.clientX-other.x,e.clientY-other.y);if(a>4&&b>4)scale(b/a);}
  pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
 });
 for(const name of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(name,e=>{pts.delete(e.pointerId);pointerDown=pts.size>0;});
 cv.addEventListener('wheel',e=>{e.preventDefault();scale(Math.exp(Math.max(-1,Math.min(1,-e.deltaY*.003))));},{passive:false});
 const vp=new T.Vector3(), stage=el('stage');let last=0;
 renderer.setAnimationLoop(now=>{
  if(now-last<26&&!pointerDown)return;last=now;
  const w=stage.clientWidth,h=stage.clientHeight;
  const pin=DEF.map((d,i)=>{vp.set(...d[5]).project(camera);return {x:(vp.x*.5+.5)*w,y:(.5-vp.y*.5)*h,i};});
  for(let t=0;t<6;t++)for(let j=0;j<pin.length;j++)for(let k=j+1;k<pin.length;k++){
   const a=pin[j],b=pin[k],dx=b.x-a.x,dy=b.y-a.y;if(Math.abs(dx)<76&&Math.abs(dy)<29){const n=(29-Math.abs(dy))*.27*(dy>=0?1:-1);a.y-=n;b.y+=n;}
  }
  for(const {x,y,i} of pin){const b=markerButtons[i];b.style.visibility=x>20&&x<w-20&&y>43&&y<h-41?'visible':'hidden';b.style.left=x+'px';b.style.top=y+'px';}
  traffic.visible=playing;routeLine.material.opacity=playing?1:.49;
  if(playing)packets.forEach((p,i)=>{const u=reduce?(i+1)/5:((now-t0)/9500+i*.13)%1;p.position.copy(route.getPoint(u));p.position.y+=.22;});
  const m=reduce?1:1+.12*Math.sin(now*.003);for(const r of rings)r.scale.setScalar(m);
  renderer.render(scene,camera);
 });
 select(selected);
}
try{build();}catch(e){console.error(e);el('fallback').hidden=false;el('markers').hidden=true;['play','reset','zoomin','zoomout'].forEach(id=>el(id).disabled=true);}

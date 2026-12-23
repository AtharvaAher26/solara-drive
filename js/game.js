import * as THREE from 'three';

// SOLARA DRIVE — original endless scenic driving. All geometry/textures procedural.
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const params=new URLSearchParams(location.search);
function rng(seed){let a=seed>>>0||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};

// ---------- settings / customization ----------
const BODIES=[['coupe','Apex Coupe'],['roadster','Sol Roadster'],['hatch','Trail Hatch'],['gt','Vanta GT'],['pickup','Ridge Pickup']];
const COLORS=['#e63329','#ff7a1a','#ffcf3f','#19b36b','#1287d6','#2743c7','#7b2ff7','#ff4fa3','#f2f2f2','#15181d','#8a5a2b','#0e7c86'];
const LIVERIES=[['none','Clean'],['stripes','Twin stripes'],['side','Side slash'],['rally','Rally band']];
const FINISHES=[['gloss','Gloss'],['matte','Matte'],['metallic','Metallic'],['pearl','Pearl']];
const WHEELS=[['sport','Sport 5-spoke'],['mesh','Mesh'],['rally','Rally white'],['dark','Stealth']];
const TIMES=[['day','☀ Day'],['golden','🌇 Golden'],['night','🌙 Night']];
const WEATHERS=[['clear','Clear'],['rain','🌧 Rain'],['fog','🌫 Fog'],['snow','❄ Snow']];
const QUALITY=[['low','Low'],['medium','Medium'],['high','High']];
let cfg={body:'coupe',color:'#e63329',livery:'stripes',finish:'gloss',wheels:'sport',time:'golden',weather:'clear',quality:'high'};
try{Object.assign(cfg,JSON.parse(localStorage.getItem('solara-drive')||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem('solara-drive',JSON.stringify(cfg))}catch(e){}};

// ---------- renderer / scene ----------
const renderer=new THREE.WebGLRenderer({canvas:$('game'),antialias:true,preserveDrawingBuffer:true});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(62,1,0.1,1600);
const hemi=new THREE.HemisphereLight(0xbfd9ff,0x4a5a3a,0.9);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffffff,2.4);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-70;sun.shadow.camera.right=70;sun.shadow.camera.top=70;sun.shadow.camera.bottom=-70;sun.shadow.camera.far=400;
scene.add(sun,sun.target);
const skyGeo=new THREE.SphereGeometry(1400,24,12);
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{top:{value:new THREE.Color(0x3a7bd5)},mid:{value:new THREE.Color(0xbfe3ff)},bot:{value:new THREE.Color(0xffe9c4)}},
vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:'uniform vec3 top,mid,bot;varying vec3 vP;void main(){float h=normalize(vP).y;vec3 c=h>0.12?mix(mid,top,smoothstep(0.04,0.48,h)):mix(bot,mid,smoothstep(-0.08,0.12,h));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n}'});
const sky=new THREE.Mesh(skyGeo,skyMat);scene.add(sky);
// sun disc + clouds + stars
const sunDisc=new THREE.Mesh(new THREE.CircleGeometry(55,32),new THREE.MeshBasicMaterial({color:0xfff2b0,fog:false,transparent:true,opacity:.95}));
scene.add(sunDisc);
const glowTexC=document.createElement('canvas');glowTexC.width=glowTexC.height=256;
{const gg=glowTexC.getContext('2d');const gr=gg.createRadialGradient(128,128,4,128,128,128);
 gr.addColorStop(0,'rgba(255,240,200,.95)');gr.addColorStop(.35,'rgba(255,200,120,.38)');gr.addColorStop(1,'rgba(255,180,90,0)');
 gg.fillStyle=gr;gg.fillRect(0,0,256,256)}
const sunGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(glowTexC),transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));
sunGlow.scale.set(620,620,1);scene.add(sunGlow);
const cloudMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.38,fog:false});
const clouds=new THREE.Group();
{const r=rng(42);for(let i=0;i<42;i++){const c=new THREE.Group();const n=3+(r()*4|0);
 for(let j=0;j<n;j++){const m=new THREE.Mesh(new THREE.IcosahedronGeometry(9+r()*16,0),cloudMat);m.position.set(j*13-n*6,r()*5,r()*10-5);m.scale.y=.3;c.add(m)}
 c.position.set(r()*1600-800,150+r()*130,r()*1600-800);clouds.add(c)}}
scene.add(clouds);
const starGeo=new THREE.BufferGeometry();{const p=[];const r=rng(7);for(let i=0;i<900;i++){const a=r()*Math.PI*2,e=Math.acos(r()*.95);p.push(Math.cos(a)*Math.sin(e)*1300,Math.cos(e)*1300,Math.sin(a)*Math.sin(e)*1300)}starGeo.setAttribute('position',new THREE.Float32BufferAttribute(p,3))}
const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xffffff,size:2.2,sizeAttenuation:false,transparent:true,opacity:0,fog:false}));
scene.add(stars);

// ---------- road math ----------
const centerX=s=>Math.sin(s*0.0016)*85+Math.sin(s*0.00043+1.7)*150+Math.sin(s*0.0042)*14;
const roadY=s=>Math.sin(s*0.0011+0.6)*13+Math.sin(s*0.0037)*3.2;
function frame(s){const e=2;const x0=centerX(s-e),x1=centerX(s+e),y0=roadY(s-e),y1=roadY(s+e);
 const tan=new THREE.Vector3(x1-x0,y1-y0,-2*e).normalize();
 const nor=new THREE.Vector3(-tan.z,0,tan.x).normalize(); // right-ish
 return{pos:new THREE.Vector3(centerX(s),roadY(s),-s),tan,nor,yaw:Math.atan2(tan.x,-tan.z)}}
const BIOMES=[
 {id:'forest',name:'🌲 Pinehaven Forest',ground:0x477d36,far:0x2e5c30,tree:1.5,house:0},
 {id:'town',name:'🏘 Solmere Town',ground:0x5d8a45,far:0x4a7340,tree:.35,house:1},
 {id:'lake',name:'🏞 Lake Miren',ground:0x4c8a4a,far:0x3a6e52,tree:.8,house:.15,water:1},
 {id:'mountain',name:'⛰ Kestrel Pass',ground:0x6d7a5e,far:0x8b93a0,tree:.55,house:0,mount:1},
 {id:'coast',name:'🌊 Azure Coast',ground:0xd9c28a,far:0xcbb47e,tree:.25,house:.25,water:1,coast:1},
 {id:'bridge',name:'🌉 Skyreach Bridge',ground:0x477d36,far:0x2e5c30,tree:.15,house:0,water:1,bridge:1}];
const biomeAt=s=>BIOMES[Math.floor(Math.max(0,s)/900)%BIOMES.length];

// canvas textures
function canvasTex(w,h,fn,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;t.colorSpace=THREE.SRGBColorSpace;return t}
const asphaltTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#33373d';g.fillRect(0,0,w,h);
 const r=rng(9);for(let i=0;i<1500;i++){const v=95+r()*70|0;g.fillStyle=`rgba(${v},${v+4},${v+9},${.10+r()*.16})`;g.fillRect(r()*w,r()*h,1.6,1.6)}
 g.fillStyle='#f4f4f0';g.fillRect(10,0,7,h);g.fillRect(w-17,0,7,h);
 g.fillStyle='#ffd23f';g.fillRect(w/2-4,14,8,105);},1,1);
const grassTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#ffffff';g.fillRect(0,0,w,h);const r=rng(21);
 for(let i=0;i<5200;i++){const v=205+r()*50|0;g.fillStyle=`rgba(${v*.88|0},${v},${v*.8|0},.28)`;g.fillRect(r()*w,r()*h,2,3+r()*5)}
 for(let i=0;i<260;i++){g.fillStyle='rgba(120,105,70,.20)';g.beginPath();g.arc(r()*w,r()*h,3+r()*11,0,7);g.fill()}},64,1);
function textSprite(text,sub,bg='#123c2a'){const c=document.createElement('canvas');c.width=1024;c.height=256;const g=c.getContext('2d');
 g.fillStyle=bg;g.beginPath();g.roundRect(6,6,1012,244,34);g.fill();g.strokeStyle='#fff';g.lineWidth=8;g.stroke();
 g.fillStyle='#fff';g.textAlign='center';g.font='900 92px system-ui';g.fillText(text,512,118);
 g.font='600 54px system-ui';g.fillStyle='#ffcf3f';g.fillText(sub,512,200);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
 const m=new THREE.Mesh(new THREE.PlaneGeometry(15,3.75),new THREE.MeshBasicMaterial({map:t,transparent:true,side:THREE.DoubleSide}));return m}

// shared materials / geometries
const M={
 asphalt:new THREE.MeshStandardMaterial({map:asphaltTex,roughness:.92}),
 gravel:new THREE.MeshStandardMaterial({color:0x9a8d78,roughness:1}),
 rail:new THREE.MeshStandardMaterial({color:0xb9c2cc,metalness:.75,roughness:.35}),
 trunk:new THREE.MeshStandardMaterial({color:0x5b3d26,roughness:1}),
 pine:new THREE.MeshStandardMaterial({color:0x1d5230,roughness:.95,flatShading:true}),
 leaf:new THREE.MeshStandardMaterial({color:0x357a34,roughness:.95,flatShading:true}),
 rock:new THREE.MeshStandardMaterial({color:0x646e7a,roughness:1,flatShading:true}),
 snow:new THREE.MeshStandardMaterial({color:0xf4f8ff,roughness:.85,flatShading:true}),
 water:new THREE.MeshStandardMaterial({color:0x0f5d8a,roughness:.06,metalness:.45,transparent:true,opacity:.97,envMapIntensity:1.4}),
 sand:new THREE.MeshStandardMaterial({color:0xe4cf9a,roughness:1}),
 concrete:new THREE.MeshStandardMaterial({color:0xa8adb3,roughness:.9}),
 lamp:new THREE.MeshStandardMaterial({color:0x2c3138,metalness:.6,roughness:.5}),
 lampHead:new THREE.MeshStandardMaterial({color:0xfff3c4,emissive:0xffdf8a,emissiveIntensity:0}),
 glass:new THREE.MeshStandardMaterial({color:0x10161f,metalness:.9,roughness:.12}),
 tire:new THREE.MeshStandardMaterial({color:0x14161a,roughness:.95}),
 chrome:new THREE.MeshStandardMaterial({color:0xd7dde5,metalness:.95,roughness:.22}),
};
const G={trunk:new THREE.CylinderGeometry(.22,.34,2.4,6),pine:new THREE.ConeGeometry(1.9,6.4,8),
 leaf:new THREE.IcosahedronGeometry(2.1,0),rock:new THREE.IcosahedronGeometry(1.4,0),
 post:new THREE.BoxGeometry(.16,.85,.16),lampPole:new THREE.CylinderGeometry(.09,.12,6.4,6),
 lampHead:new THREE.BoxGeometry(1.5,.16,.4),box:new THREE.BoxGeometry(1,1,1)};

function ribbon(s0,len,halfW,yOff,mat,seg=10,uvScale=1,profile=null){
 const pos=[],uv=[],idx=[],col=[];
 for(let i=0;i<=seg;i++){const s=s0+len*i/seg,f=frame(s);
  const offs=profile?profile.offs:[-halfW,halfW];
  offs.forEach((o,j)=>{const p=f.pos.clone().addScaledVector(f.nor,o);
   let y=f.pos.y+yOff;
   if(profile)y+=profile.y(o,s,j);
   pos.push(p.x,y,p.z);uv.push((o+halfW)/(2*halfW),s/10*uvScale);
   if(profile&&profile.color){const c=profile.color(o,s,j);col.push(c.r,c.g,c.b)}});
  if(i<seg){const n=offs.length;for(let j=0;j<n-1;j++){const a=i*n+j,b=a+n;idx.push(a,a+1,b,b,a+1,b+1)}}}
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 if(col.length)g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 g.setIndex(idx);g.computeVertexNormals();
 const m=new THREE.Mesh(g,mat);m.receiveShadow=true;return m}

// ---------- chunks ----------
const CHUNK=50;let chunkCount=30;const chunks=[];
const dummy=new THREE.Object3D();
function disposeGroup(g){g.traverse(o=>{if(o.geometry&&!Object.values(G).includes(o.geometry))o.geometry.dispose();
 if(o.material&&o.material.map&&o.material.map.isCanvasTexture&&o.material!==M.asphalt){o.material.map.dispose();o.material.dispose()}})}
function buildChunk(idx){
 const g=new THREE.Group(),s0=idx*CHUNK,mid=s0+CHUNK/2,bio=biomeAt(mid),r=rng(idx*7919+13);
 const q=cfg.quality==='low'?.45:cfg.quality==='medium'?.75:1;
 // ground with profile
 if(!bio.bridge){
  const offs=[-320,-190,-110,-55,-22,-8,8,22,55,110,190,320];
  const groundMat=new THREE.MeshStandardMaterial({map:grassTex,vertexColors:true,roughness:1,flatShading:true});
  const ground=ribbon(s0,CHUNK,320,-.35,groundMat,10,1,{offs,
   y:(o,s)=>{const d=Math.abs(o);let y=0;
     if(d>10)y+=Math.sin(s*.004+o*.05)*Math.min(26,(d-10)*.16)*(bio.mount?2.1:1);
     if(d>40)y+=hash(idx*31+o)*Math.min(38,(d-40)*.22)*(bio.mount?2.4:.5);
     if(bio.water&&o>24)y-=(o-24)*.32;           // falls to water on right
     if(bio.coast&&o>14)y=-(o-14)*.22-1.2;
     return y},
   color:(o,s)=>{const d=Math.abs(o);let c=new THREE.Color(bio.ground);
     if(d>55)c.lerp(new THREE.Color(bio.far),clamp((d-55)/160,0,1));
     if(bio.coast&&o>10)c=new THREE.Color(0xe4cf9a);
     if(bio.mount&&d>90)c.lerp(new THREE.Color(0xe8eef5),clamp((d-90)/170,0,1));
     c.offsetHSL(0,0,(hash(s*.37+o)-.5)*.05);return c}});
  g.add(ground);
 }else{
  // bridge deck sides + pillars + water far below
  const f=frame(mid);
  const water=new THREE.Mesh(new THREE.PlaneGeometry(700,CHUNK+4),M.water);
  water.rotation.x=-Math.PI/2;water.rotation.z=-f.yaw;
  water.position.set(f.pos.x,f.pos.y-26,f.pos.z);g.add(water);
  for(const side of[-1,1]){const wall=new THREE.Mesh(new THREE.BoxGeometry(.5,1.15,CHUNK),M.concrete);
   const p=f.pos.clone().addScaledVector(f.nor,side*6.1);wall.position.set(p.x,f.pos.y+.55,p.z);wall.rotation.y=f.yaw;wall.castShadow=true;g.add(wall)}
  if(idx%2===0)for(const side of[-4.6,4.6]){const pil=new THREE.Mesh(new THREE.CylinderGeometry(1.5,2,30,10),M.concrete);
   const p=f.pos.clone().addScaledVector(f.nor,side);pil.position.set(p.x,f.pos.y-15,p.z);g.add(pil)}
 }
 if(bio.water&&!bio.bridge){const f=frame(mid);
  const water=new THREE.Mesh(new THREE.PlaneGeometry(340,CHUNK+4),M.water);
  water.rotation.x=-Math.PI/2;water.rotation.z=-f.yaw;
  const p=f.pos.clone().addScaledVector(f.nor,190);water.position.set(p.x,f.pos.y-4.5,p.z);g.add(water)}
 // road + shoulders
 g.add(ribbon(s0,CHUNK,7.4,-.06,M.gravel));
 const road=ribbon(s0,CHUNK,5.6,0,M.asphalt,10,1.7);g.add(road);
 // guardrails on curves / bridge handled above
 if(!bio.bridge&&bio.id!=='town'){
  for(const side of[-1,1]){
   const posts=new THREE.InstancedMesh(G.post,M.rail,11);
   for(let i=0;i<11;i++){const s=s0+i*5,f=frame(s),p=f.pos.clone().addScaledVector(f.nor,side*6.6);
    dummy.position.set(p.x,f.pos.y+.42,p.z);dummy.rotation.set(0,f.yaw,0);dummy.scale.set(1,1,1);dummy.updateMatrix();posts.setMatrixAt(i,dummy.matrix)}
   g.add(posts);
   const rail=ribbon(s0,CHUNK,.09,.78,M.rail,10,1,{offs:[side*6.6-.09,side*6.6+.09],y:()=>0});
   rail.material=M.rail;g.add(rail);
  }
 }
 // trees (instanced)
 const treeN=bio.bridge?0:Math.round((bio.tree*46+4)*q);
 if(treeN>0){
  const trunks=new THREE.InstancedMesh(G.trunk,M.trunk,treeN);
  const pines=new THREE.InstancedMesh(G.pine,M.pine,treeN);
  const leafs=new THREE.InstancedMesh(G.leaf,M.leaf,treeN);
  const pines2=new THREE.InstancedMesh(G.pine,M.pine,treeN);
  let pi=0,li=0;
  for(let i=0;i<treeN;i++){const s=s0+r()*CHUNK,f=frame(s);
   let side=r()<.5?-1:1;let off=side*(11.5+r()*85);
   if(bio.water&&off>16)off=-off; if(bio.bridge)off=side*(60+r()*120);
   const p=f.pos.clone().addScaledVector(f.nor,off);
   const gy=f.pos.y-.3+(Math.abs(off)>10?Math.sin(s*.004+off*.05)*Math.min(26,(Math.abs(off)-10)*.16)*(bio.mount?2.1:1):0);
   const sc=.65+r()*1.05;
   dummy.rotation.set(0,r()*6.28,0);dummy.scale.set(sc,sc,sc);
   dummy.position.set(p.x,gy+1.1*sc,p.z);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
   if(r()<.68){dummy.position.y=gy+(2.2+3.1)*sc;dummy.updateMatrix();pines.setMatrixAt(pi,dummy.matrix);
     dummy.scale.set(sc*.62,sc*.72,sc*.62);dummy.position.y=gy+(2.2+5.6)*sc;dummy.updateMatrix();pines2.setMatrixAt(pi,dummy.matrix);pi++;
     dummy.scale.set(0,0,0);dummy.updateMatrix();leafs.setMatrixAt(li++,dummy.matrix)}
   else{dummy.position.y=gy+4.4*sc;dummy.updateMatrix();leafs.setMatrixAt(li++,dummy.matrix);
     dummy.scale.set(0,0,0);dummy.updateMatrix();pines.setMatrixAt(pi,dummy.matrix);pines2.setMatrixAt(pi,dummy.matrix);pi++}
  }
  trunks.count=pines.count=pines2.count=leafs.count=treeN;
  pines.castShadow=leafs.castShadow=cfg.quality!=='low';
  g.add(trunks,pines,pines2,leafs);
 }
 // rocks
 const rockN=bio.bridge?0:Math.round((bio.mount?16:5)*q);
 if(rockN){const rocks=new THREE.InstancedMesh(G.rock,M.rock,rockN);
  for(let i=0;i<rockN;i++){const s=s0+r()*CHUNK,f=frame(s);let off=(r()<.5?-1:1)*(9+r()*70);
   if(bio.water&&off>16)off=-off;const p=f.pos.clone().addScaledVector(f.nor,off);const sc=.6+r()*2.6;
   dummy.position.set(p.x,f.pos.y+sc*.4,p.z);dummy.rotation.set(r()*3,r()*3,r()*3);dummy.scale.set(sc,sc*.75,sc);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix)}
  rocks.castShadow=cfg.quality!=='low';g.add(rocks)}
 // houses (town / coast)
 const houseN=Math.round(bio.house*(5+r()*4)*q);
 const wallCols=[0xf3e5cf,0xe8b4a0,0xbcd3e8,0xf6d98b,0xd9e6c9,0xf0f0ea,0xe6c9d8];
 for(let i=0;i<houseN;i++){const s=s0+4+r()*(CHUNK-8),f=frame(s);let side=r()<.5?-1:1;
  if(bio.coast)side=-1;const off=side*(14+r()*16);const p=f.pos.clone().addScaledVector(f.nor,off);
  const w=6+r()*5,d=6+r()*5,h=3.6+r()*4.5,house=new THREE.Group();
  const walls=new THREE.Mesh(G.box,new THREE.MeshStandardMaterial({color:wallCols[(r()*wallCols.length)|0],roughness:.9}));
  walls.scale.set(w,h,d);walls.position.y=h/2;walls.castShadow=walls.receiveShadow=true;house.add(walls);
  const roof=new THREE.Mesh(new THREE.ConeGeometry(Math.max(w,d)*.78,2.2+r()*1.4,4),
   new THREE.MeshStandardMaterial({color:[0x9c4433,0x5b4636,0x37474f,0x7a4a2b][(r()*4)|0],roughness:.95,flatShading:true}));
  roof.rotation.y=Math.PI/4;roof.position.y=h+1.2;roof.castShadow=true;house.add(roof);
  const winMat=new THREE.MeshStandardMaterial({color:0x2a3644,emissive:0xffc46b,emissiveIntensity:TIMES_CFG[cfg.time].win,roughness:.3});
  house.userData.winMat=winMat;
  for(let k=0;k<4;k++){const win=new THREE.Mesh(new THREE.PlaneGeometry(.95,1.15),winMat);
   win.position.set(-w/2+1.2+k*(w-2.4)/3,h*.55,-side*(d/2+.03));win.rotation.y=side>0?Math.PI:0;house.add(win)}
  const door=new THREE.Mesh(new THREE.PlaneGeometry(1,2.1),new THREE.MeshStandardMaterial({color:0x4a3423,roughness:.9}));
  door.position.set(0,1.05,-side*(d/2+.04));door.rotation.y=side>0?Math.PI:0;house.add(door);
  const chim=new THREE.Mesh(G.box,M.concrete);chim.scale.set(.55,1.3,.55);chim.position.set(w*.28,h+1.5,0);house.add(chim);
  house.position.set(p.x,f.pos.y-.25,p.z);house.rotation.y=f.yaw+(side>0?Math.PI:0)+(r()-.5)*.25;
  g.add(house);windowMats.push(winMat)}
 // street lamps in town / bridge
 if(bio.id==='town'||bio.bridge){
  const poles=new THREE.InstancedMesh(G.lampPole,M.lamp,4),heads=new THREE.InstancedMesh(G.lampHead,M.lampHead,4);
  for(let i=0;i<4;i++){const s=s0+6+i*13,f=frame(s),side=i%2?1:-1,p=f.pos.clone().addScaledVector(f.nor,side*6.9);
   dummy.position.set(p.x,f.pos.y+3.2,p.z);dummy.rotation.set(0,f.yaw,0);dummy.scale.set(1,1,1);dummy.updateMatrix();poles.setMatrixAt(i,dummy.matrix);
   const hp=p.clone().addScaledVector(f.nor,-side*.7);dummy.position.set(hp.x,f.pos.y+6.35,hp.z);dummy.updateMatrix();heads.setMatrixAt(i,dummy.matrix)}
  g.add(poles,heads);
 }
 // distant mountains
 if(bio.mount||bio.id==='lake'||bio.id==='coast'){for(const side of[-1,1]){if(r()<.35)continue;
  const s=s0+r()*CHUNK,f=frame(s),off=side*(300+r()*180),p=f.pos.clone().addScaledVector(f.nor,off);
  const h=70+r()*95,mtn=new THREE.Mesh(new THREE.ConeGeometry(90+r()*70,h,7),M.rock);
  mtn.position.set(p.x,f.pos.y+h/2-14,p.z);mtn.rotation.y=r()*3;g.add(mtn);
  const cap=new THREE.Mesh(new THREE.ConeGeometry(26,h*.26,7),M.snow);
  cap.position.set(p.x,f.pos.y+h-h*.13-14,p.z);cap.rotation.y=mtn.rotation.y;g.add(cap)}}
 // biome entrance sign
 if(Math.floor(s0/900)!==Math.floor((s0-1)/900)&&s0>0){
  const f=frame(s0+16),p=f.pos.clone().addScaledVector(f.nor,10.5);
  const sign=textSprite(bio.name.replace(/^\S+\s/,''),'SOLARA ROUTE');
  sign.position.set(p.x,f.pos.y+4.6,p.z);sign.rotation.y=f.yaw+Math.PI;g.add(sign);
  for(const dx of[-4,4]){const post=new THREE.Mesh(G.lampPole,M.lamp);
   const pp=p.clone().addScaledVector(f.nor,dx*.4);post.position.set(pp.x,f.pos.y+2.6,pp.z);g.add(post)}
 }
 // checkpoint arch every 1000 m
 const cp=Math.round(s0/1000)*1000;
 if(cp>s0&&cp<=s0+CHUNK&&cp>0){
  const f=frame(cp);
  for(const side of[-1,1]){const pil=new THREE.Mesh(new THREE.BoxGeometry(.7,8.6,.7),M.concrete);
   const p=f.pos.clone().addScaledVector(f.nor,side*7.2);pil.position.set(p.x,f.pos.y+4.3,p.z);pil.rotation.y=f.yaw;pil.castShadow=true;g.add(pil)}
  const banner=textSprite('CHECKPOINT',(cp/1000).toFixed(0)+' km · SOLARA DRIVE','#7a4a00');
  banner.scale.set(1.15,1.15,1);banner.position.set(f.pos.x,f.pos.y+8.2,f.pos.z);banner.rotation.y=f.yaw+Math.PI;g.add(banner);
 }
 return g;
}
let windowMats=[];
function refreshChunks(centerS,force=false){
 const base=Math.floor((centerS-120)/CHUNK);
 while(chunks.length<chunkCount){const c={idx:null,group:null};chunks.push(c)}
 while(chunks.length>chunkCount){const c=chunks.pop();if(c.group){scene.remove(c.group);disposeGroup(c.group)}}
 for(let i=0;i<chunkCount;i++){const want=base+i,c=chunks[i];
  if(force||c.idx!==want){if(c.group){scene.remove(c.group);disposeGroup(c.group)}
   windowMats=windowMats.slice(-400);
   c.group=buildChunk(want);c.idx=want;scene.add(c.group)}}
}

// ---------- car builder (original bodies, PBR paint) ----------
function paintMaterial(){const f=cfg.finish;
 return new THREE.MeshPhysicalMaterial({color:new THREE.Color(cfg.color),
  metalness:f==='metallic'?.85:f==='pearl'?.35:.15,
  roughness:f==='matte'?.82:f==='gloss'?.16:f==='metallic'?.3:.22,
  clearcoat:f==='matte'?0:1,clearcoatRoughness:.08,
  iridescence:f==='pearl'?.65:0,envMapIntensity:1.25})}
function roundedBox(w,h,d,r,mat){ // beveled look via scaled sphere-box hybrid: use Box + bevel illusion edges
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d,2,2,4),mat);
 const p=m.geometry.attributes.position;
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const fx=Math.abs(x)/(w/2),fy=Math.abs(y)/(h/2);
  if(fx>.9&&fy>.9){p.setX(i,x*(1-r*.18));p.setY(i,y*(1-r*.18))}}
 m.geometry.computeVertexNormals();m.castShadow=true;m.receiveShadow=true;return m}
function makeWheel(style){
 const g=new THREE.Group();
 const tire=new THREE.Mesh(new THREE.CylinderGeometry(.37,.37,.3,28),M.tire);
 tire.rotation.z=Math.PI/2;tire.castShadow=true;g.add(tire);
 const rimMat=style==='rally'?new THREE.MeshStandardMaterial({color:0xf2f2f2,metalness:.4,roughness:.35})
  :style==='dark'?new THREE.MeshStandardMaterial({color:0x1c1f24,metalness:.8,roughness:.35}):M.chrome;
 const rim=new THREE.Mesh(new THREE.CylinderGeometry(.235,.235,.32,24),rimMat);
 rim.rotation.z=Math.PI/2;g.add(rim);
 const spokes=style==='mesh'?10:5;
 for(let i=0;i<spokes;i++){const sp=new THREE.Mesh(new THREE.BoxGeometry(.34,.055,.09),rimMat);
  const a=i/spokes*Math.PI*2;sp.position.set(0,Math.cos(a)*.13,Math.sin(a)*.13);sp.rotation.x=-a;g.add(sp)}
 const hub=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.35,12),M.chrome);hub.rotation.z=Math.PI/2;g.add(hub);
 // brake disc hint
 const disc=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.31,20),new THREE.MeshStandardMaterial({color:0x9aa2ab,metalness:.9,roughness:.4}));
 disc.rotation.z=Math.PI/2;g.add(disc);
 return g}
function buildCar(bodyType,paint,wheelStyle,livery,simple=false){
 const car=new THREE.Group();const P=paint;
 const add=(mesh,x,y,z,rx=0,ry=0,rz=0)=>{mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,rz);car.add(mesh);return mesh};
 const dark=new THREE.MeshStandardMaterial({color:0x15181d,roughness:.6,metalness:.3});
 // dimensions per body: length along z, nose -z
 const spec={coupe:{L:4.55,W:1.92,cabinZ:.18,cabinL:2.0,cabinH:.52,hood:.62},
  roadster:{L:4.3,W:1.9,cabinZ:.42,cabinL:1.55,cabinH:.3,hood:.55,open:true},
  hatch:{L:4.15,W:1.86,cabinZ:-.05,cabinL:2.45,cabinH:.66,hood:.72},
  gt:{L:4.75,W:2.02,cabinZ:.3,cabinL:1.95,cabinH:.5,hood:.6,wing:true},
  pickup:{L:5.0,W:2.0,cabinZ:-.75,cabinL:1.7,cabinH:.78,hood:.85,bed:true}}[bodyType]||{};
 const L=spec.L,W=spec.W;
 // lower body + sculpted upper
 add(roundedBox(W,.52,L,.5,P),0,.52,0);
 add(roundedBox(W*.96,.34,L*.82,.6,P),0,.82,.12);
 // nose taper wedge
 const nose=add(roundedBox(W*.9,.3,1.0,.7,P),0,.62,-L/2+.28);nose.rotation.x=.1;
 // fender flares
 for(const sx of[-1,1])for(const zz of[-L/2+.95,L/2-.95]){
  const fl=add(new THREE.Mesh(new THREE.TorusGeometry(.46,.11,10,20,Math.PI),P),sx*(W/2-.02),.42,zz);
  fl.rotation.y=Math.PI/2;fl.castShadow=true}
 // cabin / glasshouse
 if(spec.open){
  add(roundedBox(W*.78,.16,spec.cabinL,.5,dark),0,.98,spec.cabinZ);
  const shield=add(new THREE.Mesh(new THREE.PlaneGeometry(W*.72,.62),M.glass),0,1.18,spec.cabinZ-spec.cabinL/2);
  shield.rotation.x=-.5;
  for(const sx of[-.42,.42]){const seat=add(roundedBox(.52,.55,.5,.4,new THREE.MeshStandardMaterial({color:0x6b3a26,roughness:.85})),sx,1.02,spec.cabinZ+.25);seat.rotation.x=-.18}
 }else{
  const cabin=add(roundedBox(W*.8,spec.cabinH,spec.cabinL,.8,M.glass),0,.98+spec.cabinH/2-.12,spec.cabinZ);
  cabin.scale.x=.94;
  add(roundedBox(W*.74,.09,spec.cabinL*.72,.6,P),0,1.02+spec.cabinH,spec.cabinZ+.08); // roof
  for(const sx of[-1,1])add(roundedBox(.07,spec.cabinH*.95,.09,.3,P),sx*W*.39,1.05+spec.cabinH/2,spec.cabinZ-spec.cabinL/2+.18); // A pillars
 }
 if(spec.bed){add(roundedBox(W*.9,.42,1.9,.3,dark),0,.92,L/2-1.05);
  add(roundedBox(W*.94,.14,1.95,.3,P),0,1.16,L/2-1.05)}
 if(spec.wing){for(const sx of[-.62,.62])add(new THREE.Mesh(new THREE.BoxGeometry(.09,.42,.3),dark),sx,1.12,L/2-.32);
  const wing=add(roundedBox(W*.98,.07,.46,.4,dark),0,1.36,L/2-.3);wing.rotation.x=.12}
 // details: grille, splitter, diffuser, exhausts, mirrors, handles
 add(roundedBox(W*.62,.2,.08,.4,dark),0,.52,-L/2-.02);
 add(roundedBox(W*.98,.09,.5,.3,dark),0,.2,-L/2+.18);
 add(roundedBox(W*.92,.16,.4,.3,dark),0,.3,L/2-.08);
 for(const sx of[-1,1]){
  const ex=add(new THREE.Mesh(new THREE.CylinderGeometry(.055,.06,.22,12),M.chrome),sx*W*.32,.34,L/2+.05);ex.rotation.x=Math.PI/2;
  add(roundedBox(.22,.12,.07,.4,P),sx*(W/2+.1),1.06,spec.cabinZ-spec.cabinL/2+.25); // mirror
  add(new THREE.Mesh(new THREE.BoxGeometry(.26,.035,.03),M.chrome),sx*(W/2+.015),.88,.25); // handle
  // headlights: LED strip + lens
  const hl=add(roundedBox(.52,.13,.07,.4,new THREE.MeshStandardMaterial({color:0xdff2ff,emissive:0xbfe4ff,emissiveIntensity:simple?1.2:2.2,roughness:.15})),sx*W*.3,.72,-L/2-.03);
  hl.rotation.y=sx*-.12;
  const tl=add(roundedBox(.56,.1,.06,.4,new THREE.MeshStandardMaterial({color:0x550000,emissive:0xff1a1a,emissiveIntensity:1.6})),sx*W*.29,.78,L/2+.02);
 }
 add(new THREE.Mesh(new THREE.BoxGeometry(W*.5,.045,.04),new THREE.MeshStandardMaterial({color:0x330000,emissive:0xff2222,emissiveIntensity:1.2})),0,.86,L/2+.02); // full-width tail bar
 // livery
 if(livery==='stripes'&&!simple){const lm=new THREE.MeshStandardMaterial({color:0xf5f5f5,roughness:.35,metalness:.2});
  for(const sx of[-.17,.17]){add(new THREE.Mesh(new THREE.BoxGeometry(.21,.025,L*.96),lm),sx,1.005,0);
   if(!spec.open)add(new THREE.Mesh(new THREE.BoxGeometry(.21,.025,spec.cabinL*.7),lm),sx,1.075+spec.cabinH,spec.cabinZ+.08)}}
 if(livery==='side'&&!simple){const lm=new THREE.MeshStandardMaterial({color:0x111318,roughness:.4});
  for(const sx of[-1,1]){const s=add(new THREE.Mesh(new THREE.BoxGeometry(.03,.3,L*.8),lm),sx*(W/2+.012),.58,.1);s.rotation.x=0}}
 if(livery==='rally'&&!simple){const lm=new THREE.MeshStandardMaterial({color:0xffcf3f,roughness:.4});
  add(new THREE.Mesh(new THREE.BoxGeometry(W*.99,.3,.03),lm),0,.6,-L/2+.55);
  for(const sx of[-1,1])add(new THREE.Mesh(new THREE.BoxGeometry(.03,.34,L*.7),lm),sx*(W/2+.012),.62,0)}
 // wheels
 const wheels=[];
 for(const [sx,zz,front] of[[-1,-L/2+.95,1],[1,-L/2+.95,1],[-1,L/2-.95,0],[1,L/2-.95,0]]){
  const w=makeWheel(wheelStyle);w.position.set(sx*(W/2-.14),.37,zz);car.add(w);wheels.push({g:w,front:!!front})}
 car.userData={wheels,L,W};
 // headlight beams (player only, toggled at night)
 if(!simple){const beam=new THREE.SpotLight(0xffe9bb,0,90,.46,.55,1.2);
  beam.position.set(0,.8,-L/2);car.add(beam);beam.target.position.set(0,0,-46);car.add(beam.target);
  car.userData.beam=beam;
  const glow=new THREE.PointLight(0xffdf9a,0,16);glow.position.set(0,1,-2);car.add(glow);car.userData.glow=glow}
 return car}
let playerCar=null;
function rebuildPlayer(){if(playerCar)scene.remove(playerCar);
 playerCar=buildCar(cfg.body,paintMaterial(),cfg.wheels,cfg.livery);scene.add(playerCar);applyTime()}

// ---------- traffic ----------
const traffic=[];
{const cols=[0xc0c6ce,0x3a4a5c,0x8c2f2f,0x2f5c8c,0xe8e4da,0x22262c,0x5c7a4a,0xd98a2b];
 const bodies=['coupe','hatch','pickup','gt','roadster'];
 for(let i=0;i<15;i++){const paint=new THREE.MeshPhysicalMaterial({color:cols[i%cols.length],metalness:.4,roughness:.32,clearcoat:.8});
  const car=buildCar(bodies[i%bodies.length],paint,'sport','none',true);scene.add(car);
  traffic.push({car,s:180+i*95+hash(i*3)*60,lat:i%3===0?-2.85:2.85,speed:13+hash(i*7)*9,oncoming:i%3===0,spin:0})}}
// ---------- environment: time / weather ----------
const TIMES_CFG={
 day:{sky:[0x2a63b8,0x8fc7f2,0xe8f4ff],fog:0xc4dff2,fogD:.0013,sun:0xfff4e0,sunI:2.9,hemi:.95,sunPos:[180,260,-140],exp:1.02,stars:0,lamps:0,win:0,beam:0},
 golden:{sky:[0x274b8f,0xd98a7a,0xffe0ae],fog:0xe6b48c,fogD:.0015,sun:0xffbe78,sunI:2.6,hemi:.7,sunPos:[-260,72,-190],exp:1.1,stars:0,lamps:.7,win:.9,beam:60},
 night:{sky:[0x050914,0x0d1b33,0x1a2b47],fog:0x0d1626,fogD:.0032,sun:0x9db8e8,sunI:.55,hemi:.3,sunPos:[-120,220,80],exp:.95,stars:1,lamps:2.4,win:1.6,beam:260}};
function applyTime(){const t=TIMES_CFG[cfg.time];
 skyMat.uniforms.top.value.set(t.sky[0]);skyMat.uniforms.mid.value.set(t.sky[1]);skyMat.uniforms.bot.value.set(t.sky[2]);
 scene.fog=new THREE.FogExp2(t.fog,cfg.weather==='fog'?.011:cfg.weather==='rain'?.0042:cfg.weather==='snow'?.005:t.fogD);
 sun.color.set(t.sun);sun.intensity=cfg.weather==='rain'||cfg.weather==='snow'?t.sunI*.45:t.sunI;
 hemi.intensity=t.hemi;scene.environmentIntensity=cfg.time==='night'?.16:cfg.time==='golden'?.65:.85;renderer.toneMappingExposure=t.exp;stars.material.opacity=t.stars;
 M.lampHead.emissiveIntensity=t.lamps;windowMats.forEach(m=>m.emissiveIntensity=t.win);
 cloudMat.opacity=cfg.weather==='clear'?.38:.85;cloudMat.color.set(cfg.time==='night'?0x2a3648:cfg.time==='golden'?0xffd9bd:0xffffff);
 if(playerCar&&playerCar.userData.beam){playerCar.userData.beam.intensity=t.beam;playerCar.userData.glow.intensity=t.beam?14:0}
 sunDisc.material.color.set(cfg.time==='night'?0xe8eef7:0xfff2b0);
 sunDisc.material.opacity=cfg.weather==='clear'?.95:.25;
 M.asphalt.roughness=cfg.weather==='rain'?.38:.92;M.asphalt.metalness=cfg.weather==='rain'?.25:0;
 rain.visible=cfg.weather==='rain';snow.visible=cfg.weather==='snow';
}
// environment reflections for PBR paint: gradient env via PMREM from a tiny scene
{const envScene=new THREE.Scene();
 const grad=new THREE.Mesh(new THREE.SphereGeometry(50,16,12),new THREE.ShaderMaterial({side:THREE.BackSide,
  vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 vP;void main(){float h=normalize(vP).y;vec3 c=mix(vec3(.16,.2,.14),vec3(.55,.75,1.),smoothstep(-.2,.7,h));c+=pow(max(0.,dot(normalize(vP),normalize(vec3(-.5,.35,-.8)))),24.)*vec3(1.4,1.,.7);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n}'}));
 envScene.add(grad);
 const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(envScene,.04).texture}
// rain / snow particles around camera
function makeParticles(n,size,color,op){const g=new THREE.BufferGeometry();const p=new Float32Array(n*3);const r=rng(n);
 for(let i=0;i<n;i++){p[i*3]=r()*90-45;p[i*3+1]=r()*45;p[i*3+2]=r()*90-45}
 g.setAttribute('position',new THREE.BufferAttribute(p,3));
 const pts=new THREE.Points(g,new THREE.PointsMaterial({color,size,transparent:true,opacity:op,depthWrite:false}));
 pts.visible=false;scene.add(pts);return pts}
const rain=makeParticles(2600,.14,0xaecfe8,.65);
const snow=makeParticles(1800,.22,0xffffff,.9);
// drift smoke
const smoke=makeParticles(300,.55,0xdddddd,.0);smoke.visible=true;
const smokeData=[];for(let i=0;i<300;i++)smokeData.push({life:0,x:0,y:-50,z:0,vx:0,vy:0,vz:0});
let smokeIdx=0;
// grass tufts near road (instanced crossed cones) — rebuilt with chunks via quality only

// grass tufts pool
const GRASS_N=1600;
const grass=new THREE.InstancedMesh(new THREE.ConeGeometry(.2,.55,5),
 new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,flatShading:true}),GRASS_N);
grass.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(grass);
let grassBase=-999;
function updateGrass(centerS){const base=Math.floor(centerS/50);
 if(base===grassBase)return;grassBase=base;const r=rng(base*31+5);let n=0;
 const col=new THREE.Color();
 for(let i=0;i<GRASS_N;i++){const s=centerS-60+r()*620,f=frame(s),bio=biomeAt(s);
  let off=(r()<.5?-1:1)*(6.2+r()*26);if(bio.water&&off>9)off=-off;if(bio.bridge){dummy.scale.set(0,0,0);dummy.position.set(0,-80,0);dummy.updateMatrix();grass.setMatrixAt(n,dummy.matrix);grass.setColorAt(n,col);n++;continue}
  const p=f.pos.clone().addScaledVector(f.nor,off);const sc=.7+r()*1.5;
  dummy.position.set(p.x,f.pos.y+.3*sc,p.z);dummy.rotation.set((r()-.5)*.3,r()*6.3,(r()-.5)*.3);
  dummy.scale.set(sc,sc,sc);dummy.updateMatrix();grass.setMatrixAt(n,dummy.matrix);
  col.setHSL(.29+r()*.06,.5,.2+r()*.14);grass.setColorAt(n,col);n++}
 grass.count=cfg.quality==='low'?500:cfg.quality==='medium'?1000:GRASS_N;
 grass.instanceMatrix.needsUpdate=true;if(grass.instanceColor)grass.instanceColor.needsUpdate=true}

// ---------- state / input ----------
const state={s:0,lat:2.4,speed:0,steer:0,latVel:0,drift:0,playing:false,photo:false,cam:0,shake:0,checkpoint:1000,dist:0};
const keys={};
addEventListener('keydown',e=>{keys[e.code]=true;
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
 if(e.code==='Escape'&&state.playing)showMenu(true);
 if(e.code==='KeyC'&&state.playing)state.cam=(state.cam+1)%3;
 if(e.code==='KeyP'&&state.playing)togglePhoto();
 if(e.code==='KeyT'){cfg.time=TIMES[(TIMES.findIndex(t=>t[0]===cfg.time)+1)%3][0];applyTime();syncUI();save();toast(TIMES.find(t=>t[0]===cfg.time)[1])}
 if(e.code==='KeyR'){cfg.weather=WEATHERS[(WEATHERS.findIndex(t=>t[0]===cfg.weather)+1)%4][0];applyTime();syncUI();save();toast('Weather: '+cfg.weather)}
 if(e.code==='KeyM')toggleAudio();
});
addEventListener('keyup',e=>keys[e.code]=false);
const touch={gas:0,brake:0,left:0,right:0,drift:0};
if('ontouchstart' in window)document.body.classList.add('touch');
document.querySelectorAll('#touch button').forEach(b=>{const k=b.dataset.k;
 const on=e=>{e.preventDefault();touch[k]=1;b.classList.add('on')},off=e=>{e.preventDefault();touch[k]=0;b.classList.remove('on')};
 b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointerleave',off);b.addEventListener('pointercancel',off)});
// photo orbit
let photoYaw=.7,photoPitch=.32,photoDist=11,dragging=false,lastPX=0,lastPY=0;
addEventListener('pointerdown',e=>{if(state.photo){dragging=true;lastPX=e.clientX;lastPY=e.clientY}});
addEventListener('pointerup',()=>dragging=false);
addEventListener('pointermove',e=>{if(state.photo&&dragging){photoYaw-=(e.clientX-lastPX)*.006;photoPitch=clamp(photoPitch+(e.clientY-lastPY)*.005,-.1,1.25);lastPX=e.clientX;lastPY=e.clientY}});
addEventListener('wheel',e=>{if(state.photo)photoDist=clamp(photoDist+e.deltaY*.02,5,30)},{passive:true});
function togglePhoto(){state.photo=!state.photo;
 $('photoBar').classList.toggle('hidden',!state.photo);
 $('hud').classList.toggle('hidden',state.photo||!state.playing)}
$('exitPhoto').onclick=togglePhoto;
$('snapBtn').onclick=()=>{renderer.render(scene,camera);
 const a=document.createElement('a');a.download='solara-drive-photo.png';a.href=renderer.domElement.toDataURL('image/png');a.click()};
// engine audio (procedural)
let audio=null;
function toggleAudio(){if(audio){audio.ctx.close();audio=null;toast('Engine sound off');return}
 const ctx=new (window.AudioContext||window.webkitAudioContext)();
 const osc=ctx.createOscillator();osc.type='sawtooth';
 const osc2=ctx.createOscillator();osc2.type='square';
 const filt=ctx.createBiquadFilter();filt.type='lowpass';filt.frequency.value=900;
 const gain=ctx.createGain();gain.gain.value=.045;
 osc.connect(filt);osc2.connect(filt);filt.connect(gain);gain.connect(ctx.destination);osc.start();osc2.start();
 audio={ctx,osc,osc2,gain};toast('Engine sound on')}
// toast
let toastTimer=0;
function toast(msg,ms=2400){const t=$('toast');t.textContent=msg;t.style.opacity=1;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.style.opacity=0,ms)}

// ---------- UI wiring ----------
function chipRow(el,items,key,cb){el.innerHTML='';items.forEach(([v,label])=>{
 const b=document.createElement('button');b.className='chip'+(cfg[key]===v?' sel':'');b.textContent=label;
 b.onclick=()=>{cfg[key]=v;save();syncUI();cb&&cb()};el.appendChild(b)})}
function syncUI(){
 chipRow($('bodyRow'),BODIES,'body',rebuildPlayer);
 chipRow($('liveryRow'),LIVERIES,'livery',rebuildPlayer);
 chipRow($('finishRow'),FINISHES,'finish',rebuildPlayer);
 chipRow($('wheelRow'),WHEELS,'wheels',rebuildPlayer);
 chipRow($('timeRow'),TIMES,'time',applyTime);
 chipRow($('weatherRow'),WEATHERS,'weather',applyTime);
 chipRow($('qualityRow'),QUALITY,'quality',applyQuality);
 const cr=$('colorRow');cr.innerHTML='';
 COLORS.forEach(c=>{const b=document.createElement('button');b.className='swatch'+(cfg.color===c?' sel':'');
  b.style.background=c;b.onclick=()=>{cfg.color=c;$('paintPick').value=c;save();syncUI();rebuildPlayer()};cr.appendChild(b)});
 $('paintPick').value=cfg.color;
}
$('paintPick').addEventListener('input',e=>{cfg.color=e.target.value;save();rebuildPlayer()});
function applyQuality(){const q=cfg.quality;
 renderer.setPixelRatio(Math.min(devicePixelRatio,q==='low'?1:q==='medium'?1.5:2));
 renderer.shadowMap.enabled=q!=='low';
 sun.castShadow=q!=='low';
 chunkCount=q==='low'?20:q==='medium'?26:32;
 grassBase=-999;refreshChunks(state.s,true);resize()}
function showMenu(pause){state.playing=false;$('menu').style.display='flex';$('hud').classList.add('hidden');
 $('startBtn').innerHTML=pause?'▶ &nbsp;RESUME DRIVE':'▶ &nbsp;START ENGINE'}
$('startBtn').onclick=()=>{state.playing=true;$('menu').style.display='none';$('hud').classList.remove('hidden');
 if(!audio&&params.get('demo')!=='1')toggleAudio();
 toast(biomeAt(state.s).name+' — drive free',2600)};
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
addEventListener('resize',resize);
// speedo ticks
{const g=$('ticks');let html='';
 for(let v=0;v<=240;v+=20){const a=(-210+v/240*240)*Math.PI/180;
  const x1=100+Math.sin(a)*74,y1=100-Math.cos(a)*74,x2=100+Math.sin(a)*84,y2=100-Math.cos(a)*84;
  const tx=100+Math.sin(a)*60,ty=100-Math.cos(a)*60;
  html+=`<line class="tick" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/><text class="ticktext" x="${tx}" y="${ty+4}">${v}</text>`}
 g.innerHTML=html}

// ---------- minimap ----------
const mm=$('minimap').getContext('2d');
function drawMinimap(){const W=170,H=170;mm.clearRect(0,0,W,H);
 mm.fillStyle='rgba(20,40,30,.35)';mm.fillRect(0,0,W,H);
 const pts=[];for(let d=-40;d<=420;d+=14){const s=state.s+d;pts.push({x:centerX(s)-centerX(state.s),d})}
 const scale=.32,cx=W/2,cy=H-26;
 mm.lineJoin='round';
 for(const [w,col] of[[11,'#20262e'],[8,'#4a525c'],[1.6,'#ffd23f']]){
  mm.strokeStyle=col;mm.lineWidth=w;mm.beginPath();
  pts.forEach((p,i)=>{const x=cx+p.x*scale,y=cy-p.d*scale;i?mm.lineTo(x,y):mm.moveTo(x,y)});mm.stroke()}
 // checkpoint
 const cd=state.checkpoint-state.s;
 if(cd<420){const x=cx+(centerX(state.checkpoint)-centerX(state.s))*scale,y=cy-cd*scale;
  mm.fillStyle='#ffcf3f';mm.beginPath();mm.arc(x,y,6,0,7);mm.fill();
  mm.fillStyle='#111';mm.font='900 9px system-ui';mm.textAlign='center';mm.fillText('✓',x,y+3)}
 traffic.forEach(t=>{const d=t.s-state.s;if(d>-30&&d<420){
  const x=cx+(centerX(t.s)-centerX(state.s)+t.lat)*scale,y=cy-d*scale;
  mm.fillStyle=t.oncoming?'#ff5a4e':'#7fd0ff';mm.beginPath();mm.arc(x,y,3.4,0,7);mm.fill()}});
 // player arrow
 mm.save();mm.translate(cx+state.lat*scale,cy);mm.fillStyle='#fff';
 mm.beginPath();mm.moveTo(0,-9);mm.lineTo(6,7);mm.lineTo(0,3);mm.lineTo(-6,7);mm.closePath();mm.fill();mm.restore();
 mm.fillStyle='rgba(255,255,255,.85)';mm.font='700 10px system-ui';mm.textAlign='left';mm.fillText('N ↑',8,16);
}

// ---------- main loop ----------
const clock=new THREE.Clock();let wheelSpin=0,camPos=new THREE.Vector3(0,4,12),fovCur=62,frameNo=0;
const demo=params.get('demo')==='1';
if(params.get('s'))state.s=parseFloat(params.get('s'))||0;
if(params.get('time')&&TIMES_CFG[params.get('time')])cfg.time=params.get('time');
if(params.get('weather'))cfg.weather=params.get('weather');
if(params.get('body'))cfg.body=params.get('body');
if(params.get('quality'))cfg.quality=params.get('quality');
if(params.get('color'))cfg.color=params.get('color');
rebuildPlayer();syncUI();applyQuality();applyTime();resize();
refreshChunks(state.s,true);updateGrass(state.s);
state.checkpoint=Math.ceil((state.s+1)/1000)*1000;
{const f0=frame(state.s);camPos.copy(f0.pos).addScaledVector(f0.tan,-11);camPos.y=f0.pos.y+3.8}
if(demo||params.get('autostart')==='1'){state.playing=true;$('menu').style.display='none';$('hud').classList.remove('hidden');
 if(demo)state.speed=30}
function step(){
 requestAnimationFrame(step);
 const dt=Math.min(clock.getDelta(),.05);frameNo++;
 const gas=(keys.KeyW||keys.ArrowUp||touch.gas||demo)?1:0;
 const brake=(keys.KeyS||keys.ArrowDown||touch.brake)?1:0;
 const left=(keys.KeyA||keys.ArrowLeft||touch.left)?1:0;
 const right=(keys.KeyD||keys.ArrowRight||touch.right)?1:0;
 const hand=(keys.Space||touch.drift)?1:0;
 if(state.playing&&!state.photo){
  const maxSpd=64,offroad=Math.abs(state.lat)>5.4;
  if(gas)state.speed+= (state.speed<0?26:15*(1-state.speed/maxSpd))*dt*(offroad?.55:1);
  else state.speed-=state.speed*.35*dt+ (state.speed>0?1.2*dt:0);
  if(brake){if(state.speed>1)state.speed-=30*dt;else state.speed=Math.max(state.speed-11*dt,-11)}
  if(hand)state.speed-=state.speed*.55*dt;
  if(offroad&&state.speed>13)state.speed-=16*dt;
  if(cfg.weather==='rain')state.speed-=state.speed*.04*dt;
  state.speed=clamp(state.speed,-11,maxSpd);
  const steerIn=(right-left)+(demo?Math.sin(performance.now()*.0004)*.35:0);
  state.steer=lerp(state.steer,steerIn,1-Math.pow(.0001,dt));
  const grip=hand?.32:cfg.weather==='rain'?.72:1;
  const latTarget=state.steer*clamp(Math.abs(state.speed)*.34,0,15)*grip*Math.sign(state.speed||1);
  state.latVel=lerp(state.latVel,latTarget,1-Math.pow(hand?.02:.0005,dt));
  state.lat+=state.latVel*dt;
  const bio=biomeAt(state.s);
  const latLim=bio.bridge?5.6:11.5;
  if(Math.abs(state.lat)>latLim){state.lat=Math.sign(state.lat)*latLim;state.latVel*=-.25;
   if(Math.abs(state.speed)>8){state.shake=Math.max(state.shake,.35);state.speed*=.94}}
  state.drift=lerp(state.drift,hand&&Math.abs(state.speed)>9?state.steer:0,1-Math.pow(.001,dt));
  state.s+=state.speed*dt;state.dist=Math.max(state.dist,state.s);
  if(state.s>=state.checkpoint){toast('🏁 CHECKPOINT '+(state.checkpoint/1000)+' km — '+biomeAt(state.s).name,3200);state.checkpoint+=1000}
 }
 // place player
 const f=frame(state.s),pPos=f.pos.clone().addScaledVector(f.nor,state.lat);
 const bob=Math.abs(state.lat)>5.4&&Math.abs(state.speed)>4?Math.sin(performance.now()*.045)*.045:0;
 playerCar.position.set(pPos.x,f.pos.y+bob,pPos.z);
 playerCar.rotation.set(0,f.yaw+state.drift*.62+state.steer*.05,0);
 playerCar.rotateX(clamp(-(gas?.012:0)+(brake?.016:0),-.02,.02));
 playerCar.rotateZ(clamp(-state.latVel*.006,-.07,.07));
 wheelSpin+=state.speed*dt/.37;
 playerCar.userData.wheels.forEach(w=>{w.g.rotation.x=wheelSpin;
  if(w.front)w.g.rotation.y=state.steer*.42});
 // drift smoke
 if(Math.abs(state.drift)>.35&&Math.abs(state.speed)>10){
  for(let k=0;k<3;k++){const d=smokeData[smokeIdx++%300];
   d.life=1;d.x=pPos.x+(Math.random()-.5)*1.6;d.y=f.pos.y+.35;d.z=pPos.z+(Math.random()-.5)*1.6;
   d.vx=(Math.random()-.5)*2;d.vy=1+Math.random();d.vz=(Math.random()-.5)*2}}
 {const pos=smoke.geometry.attributes.position;let any=false;
  smokeData.forEach((d,i)=>{if(d.life>0){any=true;d.life-=dt*.8;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;
    pos.setXYZ(i,d.x,d.y,d.z)}else pos.setXYZ(i,0,-60,0)});
  smoke.material.opacity=any?.34:0;pos.needsUpdate=true}
 // traffic
 traffic.forEach(t=>{
  if(state.playing&&!state.photo)t.s+=t.oncoming?-t.speed*dt:t.speed*dt;
  if(t.s<state.s-90||t.s>state.s+1150){t.s=state.s+420+Math.random()*640;
   t.oncoming=Math.random()<.3;t.lat=t.oncoming?-2.85:2.85;t.speed=12+Math.random()*10}
  const tf=frame(t.s),tp=tf.pos.clone().addScaledVector(tf.nor,t.lat);
  t.car.position.set(tp.x,tf.pos.y,tp.z);
  t.car.rotation.y=tf.yaw+(t.oncoming?Math.PI:0);
  t.spin+=t.speed*dt/.37;t.car.userData.wheels.forEach(w=>w.g.rotation.x=t.spin);
  // collision
  if(state.playing&&Math.abs(t.s-state.s)<4.4&&Math.abs(t.lat-state.lat)<1.85){
   state.speed*=.42;state.shake=.8;state.latVel+=(state.lat<t.lat?-6:6);
   t.s+=t.oncoming?-14:14;toast('💥 Contact! Ease off',1400)}
 });
 refreshChunks(state.s);updateGrass(state.s);
 // sun / sky follow
 const tCfg=TIMES_CFG[cfg.time];
 sun.position.set(pPos.x+tCfg.sunPos[0],f.pos.y+tCfg.sunPos[1],pPos.z+tCfg.sunPos[2]);
 sun.target.position.copy(pPos);
 sky.position.copy(pPos);stars.position.copy(pPos);
 sunDisc.position.set(pPos.x+tCfg.sunPos[0]*4.4,f.pos.y+tCfg.sunPos[1]*4.4,pPos.z+tCfg.sunPos[2]*4.4);
 sunDisc.lookAt(camera.position);sunGlow.position.copy(sunDisc.position);sunGlow.material.opacity=cfg.time==='night'?.18:cfg.weather==='clear'?.9:.3;
 clouds.position.set(pPos.x+Math.sin(performance.now()*.00001)*30,0,pPos.z-((state.s*.12)%400));
 // weather particles follow
 for(const [pts,fall,driftX] of[[rain,42,6],[snow,4.5,1.6]]){
  if(!pts.visible)continue;pts.position.set(pPos.x,f.pos.y,pPos.z);
  const pos=pts.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){let y=pos.getY(i)-fall*dt;let x=pos.getX(i)+driftX*dt;
   if(y<0)y=45;if(x>45)x=-45;pos.setY(i,y);pos.setX(i,x)}
  pos.needsUpdate=true}
 // camera
 state.shake=Math.max(0,state.shake-dt*1.6);
 const shakeV=state.shake*.14;
 if(state.photo){
  const target=pPos.clone().add(new THREE.Vector3(0,1,0));
  camera.position.set(target.x+Math.sin(photoYaw)*Math.cos(photoPitch)*photoDist,
   target.y+Math.sin(photoPitch)*photoDist,target.z+Math.cos(photoYaw)*Math.cos(photoPitch)*photoDist);
  camera.lookAt(target);
 }else if(!state.playing){ // menu orbit showcase
  const a=performance.now()*.00022;
  camera.position.set(pPos.x+Math.sin(a)*10.5,f.pos.y+3.1,pPos.z+Math.cos(a)*10.5);
  camera.lookAt(pPos.x,f.pos.y+1,pPos.z);
 }else if(state.cam===1){ // hood
  const hp=pPos.clone().addScaledVector(f.tan,1.2);
  camera.position.set(hp.x,f.pos.y+1.28,hp.z);
  const look=pPos.clone().addScaledVector(f.tan,42);look.y=f.pos.y+1.1;camera.lookAt(look);
 }else if(state.cam===2){ // top
  camera.position.set(pPos.x,f.pos.y+58,pPos.z+16);camera.lookAt(pPos.x,f.pos.y,pPos.z-18);
 }else{ // chase
  const back=10.5+Math.abs(state.speed)*.055,height=3.6+Math.abs(state.speed)*.012;
  const desired=pPos.clone().addScaledVector(f.tan,-back).addScaledVector(f.nor,-state.latVel*.14);
  desired.y=f.pos.y+height;
  camPos.lerp(desired,1-Math.pow(.000001,dt));
  camera.position.copy(camPos);
  camera.position.x+=(Math.random()-.5)*shakeV;camera.position.y+=(Math.random()-.5)*shakeV;
  const look=pPos.clone().addScaledVector(f.tan,17);look.y=f.pos.y+1.35;camera.lookAt(look);
 }
 const targetFov=state.cam===0&&state.playing?62+clamp(Math.abs(state.speed)/64,0,1)*13:62;
 fovCur=lerp(fovCur,targetFov,1-Math.pow(.001,dt));
 if(Math.abs(camera.fov-fovCur)>.05){camera.fov=fovCur;camera.updateProjectionMatrix()}
 // HUD
 if(state.playing&&frameNo%3===0){
  const kmh=Math.round(Math.abs(state.speed)*3.6);
  $('speedNum').textContent=kmh;
  $('needle').style.transform=`rotate(${-210+clamp(kmh,0,240)/240*240}deg)`;
  $('gear').textContent=state.speed<-0.5?'R':state.speed<0.5?'N':String(clamp(1+Math.floor(kmh/42),1,6));
  $('distPill').textContent=(state.dist/1000).toFixed(2)+' km';
  $('checkPill').textContent='Checkpoint '+Math.max(0,(state.checkpoint-state.s)/1000).toFixed(1)+' km';
  $('biomePill').textContent=biomeAt(state.s).name;
  $('driftTag').style.opacity=Math.abs(state.drift)>.35&&Math.abs(state.speed)>10?1:0;
  drawMinimap();
 }
 if(audio){const rpm=55+Math.abs(state.speed)*3.4+(gas?26:0);
  audio.osc.frequency.value=rpm;audio.osc2.frequency.value=rpm*.5+2;
  audio.gain.gain.value=state.playing?.04+Math.abs(state.speed)*.0005:.02}
 renderer.render(scene,camera);
}
step();
window.__solara={state,cfg,scene,camera,renderer};

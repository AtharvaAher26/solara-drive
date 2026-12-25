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
const QUALITY=[['low','Low'],['medium','Medium'],['high','High'],['ultra','Ultra']];
let cfg={sens:1,vol:.7,shakeOn:true,fpsOn:false,reduceMotion:false,contrast:false,bigText:false,body:'coupe',color:'#a80f24',livery:'none',finish:'gloss',wheels:'sport',time:'day',weather:'clear',quality:'high'};
try{Object.assign(cfg,JSON.parse(localStorage.getItem('solara-drive-v2')||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem('solara-drive-v2',JSON.stringify(cfg))}catch(e){}};

// ---------- renderer / scene ----------
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas:$('game'),antialias:true,preserveDrawingBuffer:true})}
catch(e){document.getElementById('loadMsg').textContent='WebGL is not available in this browser, so SOLARA DRIVE cannot start. Try Chrome/Edge/Firefox with hardware acceleration on.';
 document.getElementById('loadFill').style.width='100%';throw e}
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(62,1,0.1,1600);
const hemi=new THREE.HemisphereLight(0xbfd9ff,0x4a5a3a,0.9);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffffff,2.4);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-70;sun.shadow.camera.right=70;sun.shadow.camera.top=70;sun.shadow.camera.bottom=-70;sun.shadow.camera.far=400;
scene.add(sun,sun.target);
sun.shadow.bias=-0.0003;sun.shadow.normalBias=0.25;
// cascaded shadows: tight near cascade (sharp detail around the car) +
// wide far cascade (the main sun). Intensities split so overlap is not double-lit.
const cascade=new THREE.DirectionalLight(0xffffff,0);
cascade.castShadow=true;cascade.shadow.mapSize.set(2048,2048);
cascade.shadow.camera.left=-30;cascade.shadow.camera.right=30;
cascade.shadow.camera.top=30;cascade.shadow.camera.bottom=-30;
cascade.shadow.camera.near=20;cascade.shadow.camera.far=340;
cascade.shadow.bias=-0.00025;cascade.shadow.normalBias=0.06;
scene.add(cascade,cascade.target);
const skyGeo=new THREE.SphereGeometry(1400,24,12);
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{top:{value:new THREE.Color(0x3a7bd5)},mid:{value:new THREE.Color(0xbfe3ff)},bot:{value:new THREE.Color(0xffe9c4)}},
vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:'uniform vec3 top,mid,bot;varying vec3 vP;void main(){float h=normalize(vP).y;vec3 c=h>0.12?mix(mid,top,smoothstep(0.04,0.48,h)):mix(bot,mid,smoothstep(-0.08,0.12,h));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n}'});
const sky=new THREE.Mesh(skyGeo,skyMat);scene.add(sky);
// sun disc + clouds + stars
const sunDisc=new THREE.Mesh(new THREE.CircleGeometry(38,40),new THREE.MeshBasicMaterial({color:0xfff2b0,fog:false,transparent:true,opacity:.95}));
scene.add(sunDisc);
const glowTexC=document.createElement('canvas');glowTexC.width=glowTexC.height=256;
{const gg=glowTexC.getContext('2d');const gr=gg.createRadialGradient(128,128,4,128,128,128);
 gr.addColorStop(0,'rgba(255,240,200,.95)');gr.addColorStop(.35,'rgba(255,200,120,.38)');gr.addColorStop(1,'rgba(255,180,90,0)');
 gg.fillStyle=gr;gg.fillRect(0,0,256,256)}
const sunGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(glowTexC),transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));
sunGlow.scale.set(620,620,1);scene.add(sunGlow);
const cloudTexC=document.createElement('canvas');cloudTexC.width=cloudTexC.height=256;
{const g=cloudTexC.getContext('2d');const r=rng(5);
 for(let i=0;i<46;i++){const x=45+r()*166,y=95+r()*65,rad=22+r()*48;
  const gr=g.createRadialGradient(x,y,2,x,y,rad);
  gr.addColorStop(0,'rgba(255,255,255,.34)');gr.addColorStop(.65,'rgba(255,255,255,.16)');gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr;g.beginPath();g.arc(x,y,rad,0,7);g.fill()}}
const cloudTex=new THREE.CanvasTexture(cloudTexC);
const cloudMat=new THREE.SpriteMaterial({map:cloudTex,transparent:true,opacity:.85,depthWrite:false,fog:false});
const clouds=new THREE.Group();
{const r=rng(42);for(let i=0;i<40;i++){const c=new THREE.Sprite(cloudMat.clone());
 c.material.opacity=.2+r()*.3;c.material.rotation=(r()-.5)*.12;
 c.scale.set(170+r()*300,34+r()*60,1);
 c.position.set(r()*2200-1100,175+r()*170,r()*2200-1100);clouds.add(c)}}
scene.add(clouds);
const starGeo=new THREE.BufferGeometry();{const p=[];const r=rng(7);for(let i=0;i<900;i++){const a=r()*Math.PI*2,e=Math.acos(r()*.95);p.push(Math.cos(a)*Math.sin(e)*1300,Math.cos(e)*1300,Math.sin(a)*Math.sin(e)*1300)}starGeo.setAttribute('position',new THREE.Float32BufferAttribute(p,3))}
const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xffffff,size:2.2,sizeAttenuation:false,transparent:true,opacity:0,fog:false}));
scene.add(stars);

// ---------- road math ----------
// Layered bends: visible S-curves from the start, then varied sweepers/hairpin-ish sections.
const centerX=s=>Math.sin(s*0.0042)*52+Math.sin(s*0.0095)*16
 +Math.sin(s*0.0013)*70+Math.sin(s*0.00043+1.7)*110;
const roadY=s=>Math.sin(s*0.0011+0.6)*12+Math.sin(s*0.0037+1.2)*3.4
 +Math.sin(s*0.0075+0.3)*1.35+Math.sin(s*0.016)*0.35;
function frame(s){const e=2;const x0=centerX(s-e),x1=centerX(s+e),y0=roadY(s-e),y1=roadY(s+e);
 const tan=new THREE.Vector3(x1-x0,y1-y0,-2*e).normalize();
 const nor=new THREE.Vector3(-tan.z,0,tan.x).normalize(); // right-ish
 return{pos:new THREE.Vector3(centerX(s),roadY(s),-s),tan,nor,yaw:Math.atan2(tan.x,-tan.z)}}
const BIOMES=[
 {id:'forest',name:'🌲 Pinehaven Forest',ground:0x477d36,far:0x2e5c30,tree:1.5,house:0},
 {id:'town',name:'🏘 Solmere Town',ground:0x5d8a45,far:0x4a7340,tree:.35,house:1},
 {id:'lake',name:'🏞 Lake Miren',ground:0x4c8a4a,far:0x3a6e52,tree:.8,house:.15,water:1},
 {id:'mountain',name:'⛰ Kestrel Pass',ground:0x5c6b52,far:0x707a84,tree:.55,house:0,mount:1},
 {id:'coast',name:'🌊 Azure Coast',ground:0xd9c28a,far:0xcbb47e,tree:.25,house:.25,water:1,coast:1},
 {id:'bridge',name:'🌉 Skyreach Bridge',ground:0x477d36,far:0x2e5c30,tree:.15,house:0,water:1,bridge:1}];
const biomeAt=s=>BIOMES[Math.floor(Math.max(0,s)/900)%BIOMES.length];

// canvas textures
function canvasTex(w,h,fn,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;t.colorSpace=THREE.SRGBColorSpace;return t}
const asphaltTex=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#2e3237';g.fillRect(0,0,w,h);
 const r=rng(9);
 for(let i=0;i<90;i++){g.fillStyle=`rgba(${38+r()*30|0},${42+r()*30|0},${48+r()*30|0},.35)`;
  g.beginPath();g.ellipse(r()*w,r()*h,25+r()*90,12+r()*45,r()*3,0,7);g.fill()} // patches / wear
 for(let i=0;i<9000;i++){const v=70+r()*105|0;g.fillStyle=`rgba(${v},${v+4},${v+10},${.12+r()*.25})`;g.fillRect(r()*w,r()*h,1.7,1.7)}
 g.strokeStyle='rgba(18,20,23,.55)';for(let i=0;i<14;i++){g.lineWidth=1+r()*1.6;g.beginPath();let x=r()*w,y=r()*h;g.moveTo(x,y);
  for(let k=0;k<6;k++){x+=(r()-.5)*70;y+=r()*42;g.lineTo(x,y)}g.stroke()} // cracks
 g.fillStyle='rgba(20,22,25,.35)';g.fillRect(w*.2,0,w*.13,h);g.fillRect(w*.67,0,w*.13,h); // tyre polish bands
 const worn=(x,ww,col)=>{g.fillStyle=col;g.fillRect(x,0,ww,h);
  for(let i=0;i<500;i++){g.fillStyle='rgba(46,50,55,.5)';g.fillRect(x+r()*ww,r()*h,2.4,3+r()*8)}};
 worn(18,11,'#eef0ea');worn(w-29,11,'#eef0ea');
 g.fillStyle='#f5c542';g.fillRect(w/2-6,26,12,190);
 for(let i=0;i<260;i++){g.fillStyle='rgba(46,50,55,.55)';g.fillRect(w/2-6+r()*12,26+r()*190,2.4,4)}
},1,1);
const grassTex=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#e8f0e2';g.fillRect(0,0,w,h);const r=rng(21);
 for(let i=0;i<130;i++){g.fillStyle=`rgba(${120+r()*70|0},${145+r()*60|0},70,.22)`;
  g.beginPath();g.ellipse(r()*w,r()*h,18+r()*70,10+r()*40,r()*3,0,7);g.fill()}
 for(let i=0;i<15000;i++){const v=175+r()*80|0;g.strokeStyle=`rgba(${v*.72|0},${v},${v*.62|0},.4)`;
  const x=r()*w,y=r()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+(r()-.5)*4,y-3-r()*7);g.stroke()}
 for(let i=0;i<420;i++){g.fillStyle='rgba(125,108,72,.18)';g.beginPath();g.arc(r()*w,r()*h,2+r()*10,0,7);g.fill()}},48,1);
const barkTex=canvasTex(128,256,(g,w,h)=>{g.fillStyle='#5a4030';g.fillRect(0,0,w,h);const r=rng(31);
 for(let i=0;i<90;i++){g.strokeStyle=`rgba(${30+r()*55|0},${20+r()*38|0},14,${.5+r()*.5})`;g.lineWidth=2+r()*5;
  g.beginPath();let x=r()*w;g.moveTo(x,0);for(let y=0;y<=h;y+=32){x+=(r()-.5)*12;g.lineTo(x,y)}g.stroke()}
 for(let i=0;i<500;i++){g.fillStyle=`rgba(150,115,80,${r()*.35})`;g.fillRect(r()*w,r()*h,2,5+r()*12)}},2,2);
const foliageTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#2c5c2e';g.fillRect(0,0,w,h);const r=rng(77);
 for(let i=0;i<2600;i++){const gr=70+r()*115|0;g.fillStyle=`rgba(${gr*.45|0},${gr},${gr*.42|0},${.55+r()*.45})`;
  g.save();g.translate(r()*w,r()*h);g.rotate(r()*6.3);g.beginPath();g.ellipse(0,0,3+r()*7,1.6+r()*3,0,0,7);g.fill();g.restore()}
 for(let i=0;i<260;i++){g.fillStyle=`rgba(190,225,130,${r()*.4})`;g.beginPath();g.arc(r()*w,r()*h,1.5+r()*3,0,7);g.fill()}},3,3);
const pineTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#1d4527';g.fillRect(0,0,w,h);const r=rng(78);
 for(let i=0;i<4200;i++){const gr=55+r()*90|0;g.strokeStyle=`rgba(${gr*.4|0},${gr},${gr*.45|0},.75)`;g.lineWidth=1.4;
  const x=r()*w,y=r()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+(r()-.5)*16,y+7+r()*13);g.stroke()}},3,3);
const rockTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#767d86';g.fillRect(0,0,w,h);const r=rng(41);
 for(let i=0;i<70;i++){g.fillStyle=`rgba(${70+r()*70|0},${76+r()*70|0},${84+r()*70|0},.4)`;
  g.beginPath();g.ellipse(r()*w,r()*h,14+r()*55,8+r()*30,r()*3,0,7);g.fill()}
 g.strokeStyle='rgba(40,45,52,.5)';for(let i=0;i<36;i++){g.lineWidth=1+r()*2;g.beginPath();let x=r()*w,y=r()*h;g.moveTo(x,y);
  for(let k=0;k<5;k++){x+=(r()-.5)*60;y+=r()*46;g.lineTo(x,y)}g.stroke()}
 for(let i=0;i<3000;i++){const v=90+r()*90|0;g.fillStyle=`rgba(${v},${v+3},${v+8},.3)`;g.fillRect(r()*w,r()*h,2,2)}},4,4);
const roofTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#ffffff';g.fillRect(0,0,w,h);const r=rng(51);
 for(let y=0;y<h;y+=26){for(let x=-20;x<w;x+=34){const v=205+r()*45|0;
   g.fillStyle=`rgb(${v},${v*.96|0},${v*.92|0})`;g.fillRect(x+((y/26)%2)*17,y,32,24);
   g.strokeStyle='rgba(60,40,35,.45)';g.strokeRect(x+((y/26)%2)*17,y,32,24)}
  g.fillStyle='rgba(0,0,0,.28)';g.fillRect(0,y+22,w,4)}},3,3);
const wallTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#f4efe6';g.fillRect(0,0,w,h);const r=rng(61);
 for(let i=0;i<6000;i++){const v=215+r()*40|0;g.fillStyle=`rgba(${v},${v-6},${v-18},.35)`;g.fillRect(r()*w,r()*h,2.4,2.4)}
 for(let i=0;i<26;i++){g.fillStyle='rgba(160,145,125,.16)';g.beginPath();g.ellipse(r()*w,r()*h,10+r()*42,6+r()*22,0,0,7);g.fill()}},2,1);
const gravelTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#9a8d76';g.fillRect(0,0,w,h);const r=rng(71);
 for(let i=0;i<5200;i++){const v=105+r()*95|0;g.fillStyle=`rgb(${v+18},${v+4},${v-22})`;
  g.beginPath();g.arc(r()*w,r()*h,1+r()*3.4,0,7);g.fill()}},10,1);
const bladeTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');const r=rng(91);
 g.clearRect(0,0,128,128);
 for(let i=0;i<64;i++){const x=8+r()*112,hh=48+r()*76,bend=(r()-.5)*44,gr=80+r()*110|0;
  g.strokeStyle=`rgba(${gr*.5|0},${gr},${gr*.45|0},.96)`;g.lineWidth=2.6+r()*2.6;g.lineCap='round';
  g.beginPath();g.moveTo(x,128);g.quadraticCurveTo(x+bend*.3,128-hh*.6,x+bend,128-hh);g.stroke()}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
const blobTexC=document.createElement('canvas');blobTexC.width=blobTexC.height=128;
{const g=blobTexC.getContext('2d');const gr=g.createRadialGradient(64,64,4,64,64,64);
 gr.addColorStop(0,'rgba(0,0,0,.5)');gr.addColorStop(.7,'rgba(0,0,0,.26)');gr.addColorStop(1,'rgba(0,0,0,0)');
 g.fillStyle=gr;g.fillRect(0,0,128,128)}
const blobTex=new THREE.CanvasTexture(blobTexC);
function textSprite(text,sub,bg='#123c2a'){const c=document.createElement('canvas');c.width=1024;c.height=256;const g=c.getContext('2d');
 g.fillStyle=bg;g.beginPath();g.roundRect(6,6,1012,244,34);g.fill();g.strokeStyle='#fff';g.lineWidth=8;g.stroke();
 g.fillStyle='#fff';g.textAlign='center';g.font='900 92px system-ui';g.fillText(text,512,118);
 g.font='600 54px system-ui';g.fillStyle='#ffcf3f';g.fillText(sub,512,200);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
 const m=new THREE.Mesh(new THREE.PlaneGeometry(15,3.75),new THREE.MeshBasicMaterial({map:t,transparent:true,side:THREE.DoubleSide}));return m}

// ---------- graphics FX textures (all procedural, original) ----------
// metallic-flake normal + roughness for clearcoat paint
const flakeTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;
 const g=c.getContext('2d'),r=rng(1234);g.fillStyle='rgb(128,128,255)';g.fillRect(0,0,256,256);
 for(let i=0;i<5200;i++){const a=r()*6.28,m=40+r()*95;
  g.fillStyle=`rgb(${128+Math.cos(a)*m|0},${128+Math.sin(a)*m|0},${215+r()*40|0})`;
  g.fillRect(r()*256,r()*256,1.6,1.6)}
 for(let i=0;i<420;i++){g.fillStyle='rgba(255,255,255,.95)';g.fillRect(r()*256,r()*256,1.3,1.3)}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);return t})();
const flakeRoughTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;
 const g=c.getContext('2d'),r=rng(4321);g.fillStyle='#8c8c8c';g.fillRect(0,0,256,256);
 for(let i=0;i<6000;i++){const v=60+r()*150|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(r()*256,r()*256,1.8,1.8)}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);return t})();
// aggregate height map for parallax occlusion (road / rock / gravel)
const heightTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;
 const g=c.getContext('2d'),r=rng(777);g.fillStyle='#404040';g.fillRect(0,0,256,256);
 for(let i=0;i<2600;i++){const v=70+r()*185|0,x=r()*256,y=r()*256,rad=1.5+r()*5;
  const gr=g.createRadialGradient(x,y,0,x,y,rad);
  gr.addColorStop(0,`rgb(${v},${v},${v})`);gr.addColorStop(1,'rgba(64,64,64,0)');
  g.fillStyle=gr;g.beginPath();g.arc(x,y,rad,0,7);g.fill()}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})();
const treadTex=(()=>{const c=document.createElement('canvas');c.width=128;c.height=64;
 const g=c.getContext('2d');g.fillStyle='#808080';g.fillRect(0,0,128,64);
 g.fillStyle='#2a2a2a';for(let x=0;x<128;x+=16){g.save();g.translate(x,32);g.rotate(.5);g.fillRect(-3,-34,6,68);g.restore()}
 g.fillRect(0,6,128,4);g.fillRect(0,54,128,4);
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(14,1);return t})();
const grilleTex=canvasTex(256,128,(g,w,h)=>{g.fillStyle='#0c0e11';g.fillRect(0,0,w,h);
 for(let y=8;y<h;y+=16)for(let x=8;x<w;x+=16){g.strokeStyle='rgba(190,200,212,.85)';g.lineWidth=2.4;
  g.beginPath();g.moveTo(x,y-6);g.lineTo(x+6,y);g.lineTo(x,y+6);g.lineTo(x-6,y);g.closePath();g.stroke()}},3,1);
const plateTex=(()=>{const c=document.createElement('canvas');c.width=256;c.height=72;
 const g=c.getContext('2d');g.fillStyle='#f2f4f6';g.fillRect(0,0,256,72);
 g.strokeStyle='#2743c7';g.lineWidth=6;g.strokeRect(4,4,248,64);
 g.fillStyle='#16233f';g.font='900 40px system-ui';g.textAlign='center';g.fillText('SOLARA·26',128,50);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
const smokeTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;
 const g=c.getContext('2d'),r=rng(99);
 for(let i=0;i<34;i++){const x=34+r()*60,y=34+r()*60,rad=13+r()*26;
  const gr=g.createRadialGradient(x,y,1,x,y,rad);
  gr.addColorStop(0,'rgba(255,255,255,.16)');gr.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=gr;g.beginPath();g.arc(x,y,rad,0,7);g.fill()}
 return new THREE.CanvasTexture(c)})();
// shared FX uniforms (values driven by quality / time of day in the loop)
const fxUniforms={uSunDirFx:{value:new THREE.Vector3(0.4,0.7,-0.4).normalize()},
 uSunColorFx:{value:new THREE.Color(0xfff4e0)},uTranslucency:{value:0},
 uTimeFx:{value:0},uRipple:{value:0}};
const pomMats=[],paintMats=[];
const VERT_FX=`#include <common>
varying vec3 vWorldPosFx;varying vec3 vNormalWFx;`;
const BEGIN_FX=`#include <begin_vertex>
 vec4 wpFx=vec4(transformed,1.);vec3 nFx=objectNormal;
 #ifdef USE_INSTANCING
  wpFx=instanceMatrix*wpFx;nFx=mat3(instanceMatrix)*nFx;
 #endif
 wpFx=modelMatrix*wpFx;vWorldPosFx=wpFx.xyz;
 vNormalWFx=normalize(mat3(modelMatrix)*nFx);`;
function injectVertexFx(shader){
 shader.vertexShader=shader.vertexShader.replace('#include <common>',VERT_FX)
  .replace('#include <begin_vertex>',BEGIN_FX)}
// parallax occlusion mapping (steep parallax + interpolation) on a mapped material
function injectPom(mat,scale,repeat){
 mat.userData.pomScale=scale;mat.userData.pomU={value:0};pomMats.push(mat);
 mat.onBeforeCompile=shader=>{
  shader.uniforms.uHeightMap={value:heightTex};
  shader.uniforms.uPomScale=mat.userData.pomU;
  shader.uniforms.uHeightRepeat={value:new THREE.Vector2(repeat,repeat)};
  injectVertexFx(shader);
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>',`#include <common>
    varying vec3 vWorldPosFx;varying vec3 vNormalWFx;
    uniform sampler2D uHeightMap;uniform float uPomScale;uniform vec2 uHeightRepeat;`)
   .replace('#include <map_fragment>',`
    vec2 pomUv=vMapUv;
    if(uPomScale>0.001){
     vec3 Vfx=normalize(cameraPosition-vWorldPosFx);
     vec3 q0=dFdx(vWorldPosFx),q1=dFdy(vWorldPosFx);
     vec2 st0=dFdx(vMapUv),st1=dFdy(vMapUv);
     vec3 Nfx=normalize(vNormalWFx);
     vec3 Tfx=cross(Nfx,q1)*st0.x+cross(q0,Nfx)*st1.x;
     vec3 Bfx=cross(Nfx,q1)*st0.y+cross(q0,Nfx)*st1.y;
     float detFx=max(dot(Tfx,Tfx),dot(Bfx,Bfx));
     if(detFx>1e-8){float invD=inversesqrt(detFx);Tfx*=invD;Bfx*=invD;
      vec3 viewTS=vec3(dot(Tfx,Vfx),dot(Bfx,Vfx),dot(Nfx,Vfx));
      if(viewTS.z>0.08){
       vec2 pFx=viewTS.xy/max(viewTS.z,.35)*uPomScale*smoothstep(.08,.4,viewTS.z);
       float layers=10.;float layerDepth=1./layers;float curDepth=0.;
       vec2 deltaUv=pFx/layers;vec2 curUv=vMapUv;
       float curH=1.-texture2D(uHeightMap,curUv*uHeightRepeat).r;
       for(int i=0;i<10;i++){if(curDepth>=curH)break;
        curUv-=deltaUv;curH=1.-texture2D(uHeightMap,curUv*uHeightRepeat).r;curDepth+=layerDepth;}
       vec2 prevUv=curUv+deltaUv;
       float afterD=curH-curDepth;
       float beforeD=(1.-texture2D(uHeightMap,prevUv*uHeightRepeat).r)-curDepth+layerDepth;
       float wFx=afterD/max(afterD-beforeD,1e-5);
       pomUv=prevUv*wFx+curUv*(1.-wFx);}}}
    diffuseColor*=texture2D(map,pomUv);`)};
 mat.customProgramCacheKey=()=>'solara-pom'}
// leaf translucency: backlit glow through foliage + wrap light
function injectTranslucency(mat){
 mat.onBeforeCompile=shader=>{
  shader.uniforms.uSunDirFx=fxUniforms.uSunDirFx;
  shader.uniforms.uSunColorFx=fxUniforms.uSunColorFx;
  shader.uniforms.uTranslucency=fxUniforms.uTranslucency;
  injectVertexFx(shader);
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>',`#include <common>
    varying vec3 vWorldPosFx;varying vec3 vNormalWFx;
    uniform vec3 uSunDirFx;uniform vec3 uSunColorFx;uniform float uTranslucency;`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    if(uTranslucency>0.001){
     vec3 viewDirFx=normalize(vWorldPosFx-cameraPosition);
     float backFx=pow(max(dot(viewDirFx,uSunDirFx),0.),3.);
     float wrapFx=clamp((dot(normalize(vNormalWFx),-uSunDirFx)+.7)/1.7,0.,1.);
     totalEmissiveRadiance+=diffuseColor.rgb*uSunColorFx*uTranslucency*(backFx*.9+wrapFx*.16);}`)};
 mat.customProgramCacheKey=()=>'solara-trans'}
// animated ripple normals for water
function injectRipple(mat){
 mat.onBeforeCompile=shader=>{
  shader.uniforms.uTimeFx=fxUniforms.uTimeFx;
  shader.uniforms.uRipple=fxUniforms.uRipple;
  injectVertexFx(shader);
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <common>',`#include <common>
    varying vec3 vWorldPosFx;varying vec3 vNormalWFx;
    uniform float uTimeFx;uniform float uRipple;`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    if(uRipple>0.001){
     vec2 rp=vWorldPosFx.xz*.55+vec2(uTimeFx*.35,uTimeFx*.9);
     vec2 grad=vec2(cos(rp.x*2.1+uTimeFx*1.7),cos(rp.y*1.7-uTimeFx*1.3))*.45
      +vec2(cos((rp.x+rp.y)*3.7-uTimeFx*2.3),cos((rp.x-rp.y)*3.1+uTimeFx*1.9))*.28
      +vec2(cos(rp.x*9.+uTimeFx*3.1),cos(rp.y*8.-uTimeFx*2.7))*.12;
     vec3 rippleN=normalize(vec3(grad.x,0.,grad.y));
     normal=normalize(normal+(viewMatrix*vec4(rippleN,0.)).xyz*uRipple*.1);}`)};
 mat.customProgramCacheKey=()=>'solara-ripple'}

// shared materials / geometries
const M={
 asphalt:new THREE.MeshStandardMaterial({map:asphaltTex,roughness:.94,bumpMap:asphaltTex,bumpScale:.25}),
 gravel:new THREE.MeshStandardMaterial({map:gravelTex,roughness:1}),
 rail:new THREE.MeshStandardMaterial({color:0xc7cfd8,metalness:.82,roughness:.32}),
 railPost:new THREE.MeshStandardMaterial({color:0x6d757e,metalness:.6,roughness:.55}),
 trunk:new THREE.MeshStandardMaterial({map:barkTex,roughness:1,bumpMap:barkTex,bumpScale:1.4}),
 pine:new THREE.MeshStandardMaterial({map:pineTex,roughness:.96,bumpMap:pineTex,bumpScale:1.15,flatShading:true}),
 leaf:new THREE.MeshStandardMaterial({map:foliageTex,roughness:.96,bumpMap:foliageTex,bumpScale:1.1,flatShading:true}),
 rock:new THREE.MeshStandardMaterial({map:rockTex,roughness:1,bumpMap:rockTex,bumpScale:1.6,flatShading:true}),
 mtn:new THREE.MeshStandardMaterial({map:rockTex,roughness:1,vertexColors:true,bumpMap:rockTex,bumpScale:2}),
 snow:new THREE.MeshStandardMaterial({color:0xf4f8ff,roughness:.8}),
 water:new THREE.MeshStandardMaterial({color:0x146b9c,roughness:.28,metalness:.2,transparent:true,opacity:.96,envMapIntensity:.6}),
 concrete:new THREE.MeshStandardMaterial({color:0xa9aeb4,roughness:.92,bumpMap:rockTex,bumpScale:.5}),
 lamp:new THREE.MeshStandardMaterial({color:0x2c3138,metalness:.6,roughness:.5}),
 lampHead:new THREE.MeshStandardMaterial({color:0xfff3c4,emissive:0xffdf8a,emissiveIntensity:0}),
 glass:new THREE.MeshPhysicalMaterial({color:0x18242f,metalness:.35,roughness:.06,transparent:true,opacity:.7,clearcoat:1,envMapIntensity:1.8}),
 tire:new THREE.MeshStandardMaterial({color:0x15171b,roughness:.96,bumpMap:asphaltTex,bumpScale:.4}),
 chrome:new THREE.MeshStandardMaterial({color:0xd7dde5,metalness:.95,roughness:.2}),
 blob:new THREE.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false}),
};
M.grille=new THREE.MeshStandardMaterial({map:grilleTex,metalness:.55,roughness:.45,bumpMap:grilleTex,bumpScale:.7});
M.tire.bumpMap=treadTex;M.tire.bumpScale=1.1;
injectPom(M.asphalt,.005,2);injectPom(M.rock,.035,2);injectPom(M.gravel,.02,4);
injectTranslucency(M.leaf);injectTranslucency(M.pine);
injectRipple(M.water);
function displaced(geo,amt,seed){const p=geo.attributes.position,r=rng(seed),v=new THREE.Vector3();
 const cache={};
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);
  const k=v.x.toFixed(2)+','+v.y.toFixed(2)+','+v.z.toFixed(2);
  if(!(k in cache))cache[k]=1+(hash(seed+v.x*3.1+v.y*5.7+v.z*7.3)-.5)*amt;
  v.multiplyScalar(cache[k]);p.setXYZ(i,v.x,v.y,v.z)}
 geo.computeVertexNormals();return geo}
function blobShadow(r,op=1){const m=new THREE.Mesh(new THREE.PlaneGeometry(r*2,r*2),
 new THREE.MeshBasicMaterial({map:blobTex,transparent:true,opacity:op,depthWrite:false}));
 m.rotation.x=-Math.PI/2;m.position.y=.04;m.renderOrder=1;return m}
const G={trunk:new THREE.CylinderGeometry(.16,.36,3.4,9),
 branch:new THREE.CylinderGeometry(.05,.13,2.1,6),
 pine:displaced(new THREE.ConeGeometry(1.75,3.4,17,5),.72,101),
 leaf:displaced(new THREE.IcosahedronGeometry(1.55,2),.62,202),
 rock:displaced(new THREE.DodecahedronGeometry(1.35,0),.5,303),
 post:new THREE.BoxGeometry(.17,.78,.14),lampPole:new THREE.CylinderGeometry(.08,.13,6.4,8),
 lampHead:new THREE.BoxGeometry(1.5,.16,.4),box:new THREE.BoxGeometry(1,1,1),
 hedge:displaced(new THREE.IcosahedronGeometry(1,1),.3,404)};
// ridge-like mountain variants with rock->snow vertex colours
function mountainGeo(seed){const geo=new THREE.ConeGeometry(1,1,42,9,true);
 const p=geo.attributes.position,col=[],v=new THREE.Vector3();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);
  const ang=Math.atan2(v.z,v.x),h=v.y+.5;
  const ridge=1+Math.sin(ang*5+seed)*.16+Math.sin(ang*11+seed*2)*.1+Math.sin(ang*23+h*9)*.05;
  const rr=Math.hypot(v.x,v.z)*ridge*(1+ (hash(seed+i*.37)-.5)*.08);
  p.setX(i,Math.cos(ang)*rr);p.setZ(i,Math.sin(ang)*rr);
  p.setY(i,v.y+(hash(seed*3+i*.71)-.5)*.035);
  const snowLine=.62+Math.sin(ang*7+seed)*.09;
  let c=h>snowLine?new THREE.Color(0xeef4fb):new THREE.Color().setHSL(.58,.08,.34+h*.2);
  if(h>snowLine-.07&&h<=snowLine)c.lerp(new THREE.Color(0xeef4fb),.45);
  col.push(c.r,c.g,c.b)}
 geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 geo.computeVertexNormals();return geo}
const MTN_GEOS=[mountainGeo(3),mountainGeo(17),mountainGeo(29)];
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
 const q=cfg.quality==='low'?.45:cfg.quality==='medium'?.75:cfg.quality==='ultra'?1.25:1;
 // ground with profile
 if(!bio.bridge){
  const offs=[-340,-240,-170,-115,-75,-45,-26,-14,-8,8,14,26,45,75,115,170,240,340];
  const groundMat=new THREE.MeshStandardMaterial({map:grassTex,vertexColors:true,roughness:1,bumpMap:grassTex,bumpScale:.5});
  const ground=ribbon(s0,CHUNK,340,-.35,groundMat,14,1,{offs,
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
   for(const [ry,rw] of[[.8,.3],[.48,.24]]){
    const beam=ribbon(s0,CHUNK,.1,ry,M.rail,12,1,{offs:[side*6.6-rw/2,side*6.6+rw/2],y:()=>0});
    g.add(beam)}
  }
 }
 // trees (instanced, layered foliage)
 const treeN=bio.bridge?0:Math.round((bio.tree*40+4)*q);
 if(treeN>0){
  const trunks=new THREE.InstancedMesh(G.trunk,M.trunk,treeN);
  const branches=new THREE.InstancedMesh(G.branch,M.trunk,treeN*3);
  const pines=new THREE.InstancedMesh(G.pine,M.pine,treeN*4);
  const leafs=new THREE.InstancedMesh(G.leaf,M.leaf,treeN*6);
  const blobs=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),M.blob,treeN);
  let bi=0,pi=0,li=0;const tcol=new THREE.Color();
  const zero=(mesh,i)=>{dummy.position.set(0,-90,0);dummy.rotation.set(0,0,0);dummy.scale.set(0,0,0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)};
  for(let i=0;i<treeN;i++){const s=s0+r()*CHUNK,f=frame(s);
   let side=r()<.5?-1:1;let off=side*(11+r()*80);
   if(bio.water&&off>16)off=-off;
   const p=f.pos.clone().addScaledVector(f.nor,off);
   const gy=f.pos.y-.35+(Math.abs(off)>10?Math.sin(s*.004+off*.05)*Math.min(26,(Math.abs(off)-10)*.16)*(bio.mount?2.1:1):0);
   const sc=.8+r()*1.15,rot=r()*6.28,isPine=r()<(bio.id==='forest'||bio.mount?.82:.45);
   dummy.rotation.set((r()-.5)*.06,rot,(r()-.5)*.06);dummy.scale.set(sc,sc*(1.05+r()*.35),sc);
   dummy.position.set(p.x,gy+1.6*sc,p.z);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
   // blob contact shadow
   dummy.rotation.set(-Math.PI/2,0,0);dummy.scale.set(6.4*sc,6.4*sc,1);
   dummy.position.set(p.x+sc,gy+.06,p.z);dummy.updateMatrix();blobs.setMatrixAt(i,dummy.matrix);
   // branches
   for(let k=0;k<3;k++){const a=rot+k*2.1+r();
    dummy.rotation.set(Math.cos(a)*.85,a,Math.sin(a)*.85);dummy.scale.set(sc,sc,sc);
    dummy.position.set(p.x+Math.sin(a)*.8*sc,gy+(2.7+k*.45)*sc,p.z+Math.cos(a)*.8*sc);
    dummy.updateMatrix();branches.setMatrixAt(bi++,dummy.matrix)}
   if(isPine){
    const lean=(r()-.5)*.22,leanZ=(r()-.5)*.22;
    for(let k=0;k<4;k++){const t=k/3,layerSc=sc*(1.2-t*.6)*(.82+r()*.42);
     dummy.rotation.set(lean+(r()-.5)*.18,rot+k*.7+r()*.8,leanZ+(r()-.5)*.18);
     dummy.scale.set(layerSc*(.78+r()*.5),sc*(.9-t*.14)*(.82+r()*.45),layerSc*(.78+r()*.5));
     dummy.position.set(p.x+(r()-.5)*1.15*sc+lean*k*sc,gy+(3.0+k*(1.32+r()*.42))*sc,p.z+(r()-.5)*1.15*sc+leanZ*k*sc);dummy.updateMatrix();
     pines.setMatrixAt(pi,dummy.matrix);
     tcol.setHSL(.36+r()*.03,.42,.5+r()*.28);pines.setColorAt(pi,tcol);pi++}
    for(let k=0;k<6;k++)zero(leafs,li++);
   }else{
    for(let k=0;k<4;k++)zero(pines,pi++);
    const cy=gy+4.5*sc;
    for(let k=0;k<6;k++){const a=k/6*6.28+rot,rad=k===0?0:(1.05+r()*.75)*sc;
     const cs=sc*(k===0?1.5:.92+r()*.5);
     dummy.rotation.set(r()*.9,r()*6.3,r()*.9);dummy.scale.set(cs*(.72+r()*.65),cs*(.58+r()*.62),cs*(.72+r()*.65));
     dummy.position.set(p.x+Math.cos(a)*rad,cy+(k===0?.85:(r()-.25)*1.5)*sc,p.z+Math.sin(a)*rad);
     dummy.updateMatrix();leafs.setMatrixAt(li,dummy.matrix);
     tcol.setHSL(.27+r()*.07,.48,.52+r()*.34);leafs.setColorAt(li,tcol);li++}
   }
  }
  pines.castShadow=leafs.castShadow=trunks.castShadow=cfg.quality!=='low';
  blobs.renderOrder=1;
  g.add(trunks,branches,pines,leafs,blobs);
 }
 // rocks
 const rockN=bio.bridge?0:Math.round((bio.mount?16:5)*q);
 if(rockN){const rocks=new THREE.InstancedMesh(G.rock,M.rock,rockN);
  for(let i=0;i<rockN;i++){const s=s0+r()*CHUNK,f=frame(s);let off=(r()<.5?-1:1)*(9+r()*70);
   if(bio.water&&off>16)off=-off;const p=f.pos.clone().addScaledVector(f.nor,off);const sc=.6+r()*2.6;
   dummy.position.set(p.x,f.pos.y+sc*.4,p.z);dummy.rotation.set(r()*3,r()*3,r()*3);dummy.scale.set(sc,sc*.75,sc);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix)}
  rocks.castShadow=cfg.quality!=='low';g.add(rocks)}
 // houses (town / coast) — detailed
 const houseN=Math.round(bio.house*(5+r()*4)*q);
 const wallCols=[0xf3e5cf,0xe8b4a0,0xbcd3e8,0xf6d98b,0xd9e6c9,0xf0f0ea,0xe6c9d8,0xdcc7a8];
 const roofCols=[0x9c4433,0x6e4a35,0x46525c,0x7a4a2b,0x8a3b2e];
 function prismRoof(w,h,d,mat){ // pitched roof prism, ridge along z
  const hw=w/2,hd=d/2;
  const verts=[-hw,0,-hd, hw,0,-hd, 0,h,-hd,  -hw,0,hd, hw,0,hd, 0,h,hd];
  const idx=[0,2,1, 3,4,5, 0,3,5, 0,5,2, 1,2,5, 1,5,4, 0,1,4, 0,4,3];
  const uv=[0,0, 2,0, 1,1, 0,2, 2,2, 1,3];
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;return m}
 for(let i=0;i<houseN;i++){const s=s0+4+r()*(CHUNK-8),f=frame(s);let side=r()<.5?-1:1;
  if(bio.coast)side=-1;const off=side*(15+r()*17);const p=f.pos.clone().addScaledVector(f.nor,off);
  const w=6.5+r()*4.5,d=7+r()*4.5,h=3.4+r()*3.4,house=new THREE.Group();
  const wallMat=new THREE.MeshStandardMaterial({map:wallTex,color:wallCols[(r()*wallCols.length)|0],roughness:.92,bumpMap:wallTex,bumpScale:.35});
  const walls=new THREE.Mesh(G.box,wallMat);
  walls.scale.set(w,h,d);walls.position.y=h/2;walls.castShadow=walls.receiveShadow=true;house.add(walls);
  const found=new THREE.Mesh(G.box,M.concrete);found.scale.set(w+.35,.55,d+.35);found.position.y=.24;house.add(found);
  const roofMat=new THREE.MeshStandardMaterial({map:roofTex,color:roofCols[(r()*roofCols.length)|0],roughness:.95,bumpMap:roofTex,bumpScale:.9});
  const roofH=1.9+r()*1.5;
  const roof=prismRoof(w+1.1,roofH,d+1.1,roofMat);roof.position.y=h;house.add(roof);
  // gable triangles (wall colour) front/back
  for(const gz of[-1,1]){const tri=new THREE.Mesh(new THREE.BufferGeometry(),wallMat);
   tri.geometry.setAttribute('position',new THREE.Float32BufferAttribute([-w/2,0,0,w/2,0,0,0,roofH-.06,0],3));
   tri.geometry.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,2,0,1,1],2));
   tri.geometry.setIndex(gz>0?[0,1,2]:[0,2,1]);tri.geometry.computeVertexNormals();
   tri.position.set(0,h,gz*d/2);house.add(tri);
   const roundWin=new THREE.Mesh(new THREE.CircleGeometry(.34,20),
    new THREE.MeshStandardMaterial({color:0x2a3644,emissive:0xffc46b,emissiveIntensity:TIMES_CFG[cfg.time].win}));
   roundWin.position.set(0,h+roofH*.42,gz*(d/2+.04));if(gz<0)roundWin.rotation.y=Math.PI;
   house.add(roundWin);windowMats.push(roundWin.material)}
  const trimMat=new THREE.MeshStandardMaterial({color:0xf7f4ec,roughness:.8});
  const winMat=new THREE.MeshStandardMaterial({color:0x24313f,emissive:0xffc46b,emissiveIntensity:TIMES_CFG[cfg.time].win,roughness:.18,metalness:.4});
  windowMats.push(winMat);
  const addWindow=(x,y,z,ry)=>{const grp=new THREE.Group();
   const frameM=new THREE.Mesh(G.box,trimMat);frameM.scale.set(1.06,1.34,.09);grp.add(frameM);
   const glass=new THREE.Mesh(new THREE.PlaneGeometry(.88,1.16),winMat);glass.position.z=.055;grp.add(glass);
   const mullV=new THREE.Mesh(G.box,trimMat);mullV.scale.set(.055,1.16,.03);mullV.position.z=.07;grp.add(mullV);
   const mullH=new THREE.Mesh(G.box,trimMat);mullH.scale.set(.88,.055,.03);mullH.position.z=.07;grp.add(mullH);
   const sill=new THREE.Mesh(G.box,trimMat);sill.scale.set(1.24,.09,.2);sill.position.set(0,-.72,.05);grp.add(sill);
   for(const sx of[-1,1]){const shut=new THREE.Mesh(G.box,new THREE.MeshStandardMaterial({color:0x3f5a4a,roughness:.85}));
    shut.scale.set(.34,1.3,.05);shut.position.set(sx*.72,0,.02);grp.add(shut)}
   grp.position.set(x,y,z);grp.rotation.y=ry;house.add(grp)};
  const frontZ=-d/2;
  for(let k=0;k<3;k++)addWindow(-w/2+1.5+k*(w-3)/2,h*.6,frontZ-.05,Math.PI);
  if(h>4.6)for(let k=0;k<3;k++)addWindow(-w/2+1.5+k*(w-3)/2,h*.24+2.6,frontZ-.05,Math.PI);
  for(const sx of[-1,1])for(let k=0;k<2;k++)addWindow(sx*(w/2+.05),h*.58,-d/4+k*d/2,sx>0?Math.PI/2:-Math.PI/2);
  // door + porch
  const doorMat=new THREE.MeshStandardMaterial({color:[0x5a3620,0x274b5c,0x6e2a24][(r()*3)|0],roughness:.75});
  const door=new THREE.Mesh(G.box,doorMat);door.scale.set(1.05,2.2,.1);door.position.set(w*.22,1.1,frontZ-.06);house.add(door);
  const knob=new THREE.Mesh(new THREE.SphereGeometry(.055,10,8),M.chrome);knob.position.set(w*.22-.36,1.05,frontZ-.14);house.add(knob);
  const porchRoof=prismRoof(2.6,.55,1.7,roofMat);porchRoof.position.set(w*.22,2.55,frontZ-.75);house.add(porchRoof);
  for(const sx of[-1,1]){const col=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,2.5,8),trimMat);
   col.position.set(w*.22+sx*1.05,1.25,frontZ-1.35);col.castShadow=true;house.add(col)}
  const step=new THREE.Mesh(G.box,M.concrete);step.scale.set(1.7,.22,1.1);step.position.set(w*.22,.11,frontZ-.65);house.add(step);
  const chim=new THREE.Mesh(G.box,new THREE.MeshStandardMaterial({map:rockTex,color:0xa86a58,roughness:1}));
  chim.scale.set(.6,1.7,.6);chim.position.set(w*.27,h+roofH*.72,d*.18);chim.castShadow=true;house.add(chim);
  const chimCap=new THREE.Mesh(G.box,M.concrete);chimCap.scale.set(.78,.16,.78);chimCap.position.copy(chim.position);chimCap.position.y+=.9;house.add(chimCap);
  // hedges + fence + path
  for(let k=0;k<4;k++){const hedge=new THREE.Mesh(G.hedge,M.leaf);
   hedge.scale.set(1.15,.62,.8);hedge.position.set(-w/2+.8+k*(w-1.6)/3,.5,frontZ-1.15);hedge.castShadow=true;house.add(hedge)}
  const path=new THREE.Mesh(new THREE.PlaneGeometry(1.5,7),M.gravel);
  path.rotation.x=-Math.PI/2;path.position.set(w*.22,.05,frontZ-4.2);path.receiveShadow=true;house.add(path);
  const bs=blobShadow(Math.max(w,d)*.72,.85);bs.position.y=.03;house.add(bs);
  house.position.set(p.x,f.pos.y-.25,p.z);house.rotation.y=f.yaw+(side>0?Math.PI:0)+(r()-.5)*.18;
  g.add(house)}
 // street lamps in town / bridge
 if(bio.id==='town'||bio.bridge){
  const poles=new THREE.InstancedMesh(G.lampPole,M.lamp,4),heads=new THREE.InstancedMesh(G.lampHead,M.lampHead,4);
  for(let i=0;i<4;i++){const s=s0+6+i*13,f=frame(s),side=i%2?1:-1,p=f.pos.clone().addScaledVector(f.nor,side*6.9);
   dummy.position.set(p.x,f.pos.y+3.2,p.z);dummy.rotation.set(0,f.yaw,0);dummy.scale.set(1,1,1);dummy.updateMatrix();poles.setMatrixAt(i,dummy.matrix);
   const hp=p.clone().addScaledVector(f.nor,-side*.7);dummy.position.set(hp.x,f.pos.y+6.35,hp.z);dummy.updateMatrix();heads.setMatrixAt(i,dummy.matrix)}
  g.add(poles,heads);
 }
 // distant mountains (ridge geometry, snowline vertex colours)
 if(bio.mount||bio.id==='lake'||bio.id==='coast'||bio.id==='forest'){for(const side of[-1,1]){if(r()<.22)continue;
  const s=s0+r()*CHUNK,f=frame(s),off=side*(330+r()*230),p=f.pos.clone().addScaledVector(f.nor,off);
  const h=95+r()*120,rad=130+r()*110;
  const mtn=new THREE.Mesh(MTN_GEOS[(r()*3)|0],M.mtn);
  mtn.scale.set(rad,h,rad*(.75+r()*.5));
  mtn.position.set(p.x,f.pos.y+h/2-16,p.z);mtn.rotation.y=r()*3;g.add(mtn);
  // foothill
  const foot=new THREE.Mesh(MTN_GEOS[(r()*3)|0],M.mtn);
  foot.scale.set(rad*.62,h*.42,rad*.5);
  const fp=p.clone().addScaledVector(f.nor,-side*rad*.55);
  foot.position.set(fp.x,f.pos.y+h*.21-12,fp.z);foot.rotation.y=r()*3;g.add(foot)}}
 // biome entrance sign
 if(Math.floor(s0/900)!==Math.floor((s0-1)/900)&&s0>0){
  const f=frame(s0+16),p=f.pos.clone().addScaledVector(f.nor,10.5);
  const sign=textSprite(bio.name.replace(/^\S+\s/,''),'SOLARA ROUTE');
  sign.position.set(p.x,f.pos.y+4.6,p.z);sign.rotation.y=f.yaw;g.add(sign);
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
  banner.scale.set(1.15,1.15,1);banner.position.set(f.pos.x,f.pos.y+8.2,f.pos.z);banner.rotation.y=f.yaw;g.add(banner);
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
 const m=new THREE.MeshPhysicalMaterial({color:new THREE.Color(cfg.color),
  metalness:f==='metallic'?.85:f==='pearl'?.35:.18,
  roughness:f==='matte'?.9:f==='gloss'?.34:f==='metallic'?.52:.42,
  roughnessMap:f==='matte'?null:flakeRoughTex,
  normalMap:f==='matte'?null:flakeTex,
  normalScale:new THREE.Vector2(f==='metallic'?.5:.32,f==='metallic'?.5:.32),
  clearcoat:f==='matte'?0:.82,clearcoatRoughness:f==='pearl'?.08:.16,
  clearcoatNormalMap:f==='matte'?null:flakeTex,
  clearcoatNormalScale:new THREE.Vector2(.35,.35),
  iridescence:f==='pearl'?.65:0,envMapIntensity:.75});
 if(fx.envAssigned&&fx.cubeRT)m.envMap=fx.cubeRT.texture;
 paintMats.push(m);if(paintMats.length>48)paintMats.splice(0,paintMats.length-48);
 return m}
function roundedBox(w,h,d,r,mat){ // beveled look via scaled sphere-box hybrid: use Box + bevel illusion edges
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d,2,2,4),mat);
 const p=m.geometry.attributes.position;
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const fx=Math.abs(x)/(w/2),fy=Math.abs(y)/(h/2);
  if(fx>.9&&fy>.9){p.setX(i,x*(1-r*.18));p.setY(i,y*(1-r*.18))}}
 m.geometry.computeVertexNormals();m.castShadow=true;m.receiveShadow=true;return m}
function makeWheel(style){
 const steer=new THREE.Group(),g=new THREE.Group();steer.add(g);
 const tire=new THREE.Mesh(new THREE.TorusGeometry(.265,.115,16,36),M.tire);
 tire.rotation.y=Math.PI/2;tire.castShadow=true;g.add(tire);
 const sidewall=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.2,32),
  new THREE.MeshStandardMaterial({color:0x1a1d21,roughness:.92}));
 sidewall.rotation.z=Math.PI/2;g.add(sidewall);
 const rimMat=style==='rally'?new THREE.MeshStandardMaterial({color:0xf2f2f2,metalness:.35,roughness:.32})
  :style==='dark'?new THREE.MeshStandardMaterial({color:0x23262c,metalness:.85,roughness:.3})
  :new THREE.MeshStandardMaterial({color:0xc9d1da,metalness:.95,roughness:.18});
 for(const sx of[-1,1]){
  const disc=new THREE.Mesh(new THREE.CylinderGeometry(.185,.185,.035,28),
   new THREE.MeshStandardMaterial({color:0x8f979f,metalness:.9,roughness:.42}));
  disc.rotation.z=Math.PI/2;disc.position.x=sx*.055;g.add(disc);
  const cal=new THREE.Mesh(new THREE.BoxGeometry(.05,.13,.09),
   new THREE.MeshStandardMaterial({color:0xc8102e,roughness:.45}));
  cal.position.set(sx*.085,.09,.1);g.add(cal);
  const lip=new THREE.Mesh(new THREE.TorusGeometry(.235,.028,10,36),rimMat);
  lip.rotation.y=Math.PI/2;lip.position.x=sx*.105;g.add(lip);
  const spokes=style==='mesh'?10:5;
  for(let i=0;i<spokes;i++){const a=i/spokes*Math.PI*2;
   const sp=new THREE.Mesh(new THREE.BoxGeometry(.045,.2,.075),rimMat);
   sp.position.set(sx*.1,Math.cos(a)*.125,Math.sin(a)*.125);sp.rotation.x=-a+.28;sp.castShadow=true;g.add(sp)}
  const hub=new THREE.Mesh(new THREE.CylinderGeometry(.062,.062,.05,16),rimMat);
  hub.rotation.z=Math.PI/2;hub.position.x=sx*.11;g.add(hub);
 }
 return {steer,spin:g}}
function profileMesh(pts,width,mat,bevel=.14){
 const sh=new THREE.Shape();
 sh.moveTo(pts[0][0],pts[0][1]);
 for(let i=1;i<pts.length;i++){const [x,y]=pts[i],prev=pts[i-1];
  if(pts[i][2])sh.quadraticCurveTo(prev[0]+(x-prev[0])*.72,prev[1],x,y);
  else sh.lineTo(x,y)}
 sh.closePath();
 const geo=new THREE.ExtrudeGeometry(sh,{depth:width-bevel*2,bevelEnabled:true,
  bevelThickness:bevel,bevelSize:bevel*.82,bevelSegments:4,steps:1,curveSegments:14});
 geo.translate(0,0,-(width-bevel*2)/2);geo.rotateY(Math.PI/2);
 geo.computeVertexNormals();
 const m=new THREE.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;return m}
function buildCar(bodyType,paint,wheelStyle,livery,simple=false){
 const car=new THREE.Group();const P=paint;
 const add=(mesh,x,y,z,rx=0,ry=0,rz=0)=>{mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,rz);car.add(mesh);return mesh};
 const dark=new THREE.MeshStandardMaterial({color:0x14171c,roughness:.55,metalness:.35});
 const trim=new THREE.MeshStandardMaterial({color:0x22262d,roughness:.4,metalness:.5});
 const spec={coupe:{L:4.6,W:1.94,roof:1.34,cabinZ:.22,hoodY:.86},
  roadster:{L:4.35,W:1.92,roof:1.08,cabinZ:.48,hoodY:.8,open:true},
  hatch:{L:4.2,W:1.88,roof:1.48,cabinZ:-.02,hoodY:.92},
  gt:{L:4.8,W:2.04,roof:1.3,cabinZ:.34,hoodY:.84,wing:true},
  pickup:{L:5.05,W:2.02,roof:1.72,cabinZ:-.82,hoodY:1.02,bed:true}}[bodyType];
 const L=spec.L,W=spec.W,hl=L/2;
 // sculpted lower body from side profile (x: rear -hl -> front +hl, y height)
 const bodyPts=spec.bed?
  [[-hl+.06,.3],[-hl,.72,1],[-hl+.04,1.06,1],[.62,1.1],[1.15,spec.hoodY+.12,1],[hl-.32,spec.hoodY,1],[hl-.02,.72,1],[hl,.46,1],[hl-.28,.3,1]]:
  [[-hl+.12,.3],[-hl,.6,1],[-hl+.1,.84,1],[-hl+.85,.94,1],[.2,spec.hoodY+.08],[hl-.85,spec.hoodY-.04,1],[hl-.14,.64,1],[hl,.42,1],[hl-.32,.3,1]];
 add(profileMesh(bodyPts,W,P,.16),0,0,0);
 // shoulder crease + side skirt
 for(const sx of[-1,1]){
  const crease=add(new THREE.Mesh(new THREE.BoxGeometry(.025,.045,L*.72),trim),sx*(W/2+.005),.82,.05);
  crease.rotation.x=.0;
  add(roundedBox(.09,.17,L*.58,.3,dark),sx*(W/2-.03),.3,0);
  // door shut lines + handle
  for(const dz of[-.62,.78])add(new THREE.Mesh(new THREE.BoxGeometry(.018,.52,.025),dark),sx*(W/2+.008),.68,dz);
  add(new THREE.Mesh(new THREE.BoxGeometry(.03,.035,.3),M.chrome),sx*(W/2+.015),.9,.42);
  // wheel arch darkness + flare lip
  for(const zz of[-hl+.98,hl-.98]){
   const arch=add(new THREE.Mesh(new THREE.CircleGeometry(.475,28),
    new THREE.MeshBasicMaterial({color:0x07090c})),sx*(W/2+.012),.4,zz);
   arch.rotation.y=sx>0?Math.PI/2:-Math.PI/2;
   const flare=add(new THREE.Mesh(new THREE.TorusGeometry(.475,.05,10,26,Math.PI),P),sx*(W/2+.01),.4,zz);
   flare.rotation.y=Math.PI/2;flare.castShadow=true}
 }
 // glasshouse / cabin
 const cz=spec.cabinZ;
 if(spec.open){
  const tub=add(profileMesh([[-1.05,.86],[-.95,1.02,1],[.75,1.0],[1.0,.88,1]],W*.8,dark,.12),0,0,cz);
  const shield=add(new THREE.Mesh(new THREE.PlaneGeometry(W*.74,.58),M.glass),0,1.22,cz-.82);
  shield.rotation.x=-.52;
  const shieldFrame=add(new THREE.Mesh(new THREE.TorusGeometry(.62,.028,8,24,Math.PI),trim),0,1.13,cz-.8);
  shieldFrame.scale.set(1.18,.72,1);shieldFrame.rotation.x=-.2;
  for(const sx of[-.43,.43]){
   const seat=add(roundedBox(.54,.16,.55,.4,new THREE.MeshStandardMaterial({color:0x7a452c,roughness:.82})),sx,.98,cz+.28);
   const back=add(roundedBox(.54,.68,.15,.4,seat.material),sx,1.18,cz+.58);back.rotation.x=-.22;
   add(roundedBox(.3,.17,.1,.4,seat.material),sx,1.56,cz+.68)}
 }else{
  const cabPts=spec.bed?
   [[-1.02,.96],[-.98,spec.roof-.08,1],[-.55,spec.roof,1],[.42,spec.roof-.04,1],[.98,1.02,1],[1.04,.96,1]]:
   bodyType==='hatch'?
   [[-1.28,.94],[-1.22,spec.roof-.12,1],[-.7,spec.roof,1],[.45,spec.roof-.05,1],[1.12,.98,1],[1.2,.94,1]]:
   [[-1.34,.88],[-1.05,spec.roof-.16,1],[-.45,spec.roof,1],[.42,spec.roof-.05,1],[1.22,.92,1],[1.32,.88,1]];
  add(profileMesh(cabPts,W*.76,M.glass,.13),0,0,cz);
  // painted roof panel following cabin top
  const roofLen=spec.bed?1.15:bodyType==='hatch'?1.5:1.25;
  add(profileMesh([[-roofLen/2,spec.roof-.045],[-roofLen/2+.16,spec.roof+.045,1],[roofLen/2-.2,spec.roof+.04,1],[roofLen/2,spec.roof-.05,1]],W*.68,P,.07),0,0,cz-.08);
  // B-pillars + window chrome
  for(const sx of[-1,1]){
   add(new THREE.Mesh(new THREE.BoxGeometry(.035,spec.roof-.98,.07),dark),sx*W*.405,(spec.roof+.96)/2,cz+.28);
   add(new THREE.Mesh(new THREE.BoxGeometry(.03,.035,2.0),M.chrome),sx*W*.41,.97,cz+.02)}
  // interior hints visible through glass
  const dash=add(roundedBox(W*.66,.17,.42,.4,dark),0,1.04,cz-.78);
  const wheelT=add(new THREE.Mesh(new THREE.TorusGeometry(.19,.028,10,28),dark),-.43,1.14,cz-.5);
  wheelT.rotation.x=-.42;
  for(const sx of[-.43,.43]){
   add(roundedBox(.52,.15,.52,.4,new THREE.MeshStandardMaterial({color:0x3a3f47,roughness:.9})),sx,.9,cz+.32);
   const back=add(roundedBox(.52,.62,.14,.4,new THREE.MeshStandardMaterial({color:0x3a3f47,roughness:.9})),sx,1.16,cz+.6);
   back.rotation.x=-.2}
 }
 if(!spec.bed&&!spec.open){const lip=add(profileMesh([[-.3,0],[.24,.1,1],[.3,.16,1],[-.24,.07,1]],W*.88,P,.04),0,.9,hl-.28)}
 if(spec.bed){
  add(roundedBox(W*.86,.1,1.85,.25,dark),0,1.12,hl-1.02);
  for(const sx of[-1,1])add(roundedBox(.1,.34,1.9,.25,P),sx*(W/2-.07),1.18,hl-1.02);
  add(roundedBox(W*.9,.34,.1,.25,P),0,1.18,hl-.12);
 }
 if(spec.wing){for(const sx of[-.64,.64])add(new THREE.Mesh(new THREE.BoxGeometry(.08,.4,.3),dark),sx,1.14,hl-.36);
  const wing=add(profileMesh([[-.26,0],[.26,.07,1],[.3,.13,1],[-.22,.08,1]],W*.96,dark,.035),0,1.36,hl-.34)}
 // front/rear detail
 add(roundedBox(W*.58,.22,.09,.35,M.grille),0,.56,-hl-.015);                       // grille
 for(let i=0;i<5;i++)add(new THREE.Mesh(new THREE.BoxGeometry(W*.52,.022,.03),M.chrome),0,.47+i*.045,-hl-.07);
 add(roundedBox(W*.96,.1,.55,.3,dark),0,.21,-hl+.22);                          // splitter
 add(roundedBox(W*.9,.18,.42,.3,dark),0,.3,hl-.1);                             // diffuser
 for(let i=-2;i<=2;i++)add(new THREE.Mesh(new THREE.BoxGeometry(.045,.15,.3),trim),i*.24,.28,hl+.02);
 for(const sx of[-1,1]){
  for(const dx of[0,.17]){const ex=add(new THREE.Mesh(new THREE.CylinderGeometry(.048,.055,.2,14),M.chrome),sx*W*.3+dx*sx,.36,hl+.05);ex.rotation.x=Math.PI/2}
  const mirror=add(roundedBox(.24,.13,.1,.45,P),sx*(W/2+.12),1.08,cz-.82);
  add(new THREE.Mesh(new THREE.BoxGeometry(.16,.09,.02),M.glass),sx*(W/2+.12),1.08,cz-.76);
  add(new THREE.Mesh(new THREE.BoxGeometry(.14,.04,.05),dark),sx*(W/2+.02),1.02,cz-.82);
  // swept LED headlight
  const hlMesh=add(profileMesh([[-.34,0],[.3,.05,1],[.36,.14,1],[-.26,.13,1]],.54,
   new THREE.MeshStandardMaterial({color:0xdff2ff,emissive:0xcfe9ff,emissiveIntensity:simple?1.1:2.4,roughness:.12,metalness:.3}),.035),
   sx*W*.3,.74,-hl+.02);
  hlMesh.rotation.y=sx*-.16;
  for(let k=0;k<3;k++){const dot=add(new THREE.Mesh(new THREE.CircleGeometry(.035,12),
   new THREE.MeshBasicMaterial({color:0xeaf7ff})),sx*W*.3+(k-1)*.14,.8,-hl-.085);dot.rotation.y=Math.PI}
  const tl=add(roundedBox(.58,.1,.06,.4,new THREE.MeshStandardMaterial({color:0x550000,emissive:0xff1a1a,emissiveIntensity:1.7})),sx*W*.29,.84,hl+.015);
 }
 add(new THREE.Mesh(new THREE.BoxGeometry(W*.52,.04,.035),
  new THREE.MeshStandardMaterial({color:0x330000,emissive:0xff2222,emissiveIntensity:1.25})),0,.9,hl+.02);
 const plate=add(new THREE.Mesh(new THREE.PlaneGeometry(.52,.15),
  new THREE.MeshStandardMaterial({map:plateTex,roughness:.5})),0,.58,hl+.045);
 // livery
 if(livery==='stripes'&&!simple){const lm=new THREE.MeshStandardMaterial({color:0xf5f5f5,roughness:.32,metalness:.25});
  for(const sx of[-.18,.18])add(new THREE.Mesh(new THREE.BoxGeometry(.22,.022,L*.9),lm),sx,1.015,-.1)}
 if(livery==='side'&&!simple){const lm=new THREE.MeshStandardMaterial({color:0x111318,roughness:.4});
  for(const sx of[-1,1])add(new THREE.Mesh(new THREE.BoxGeometry(.025,.26,L*.72),lm),sx*(W/2+.012),.56,.08)}
 if(livery==='rally'&&!simple){const lm=new THREE.MeshStandardMaterial({color:0xffcf3f,roughness:.4});
  add(new THREE.Mesh(new THREE.BoxGeometry(W*.97,.26,.03),lm),0,.62,-hl+.5);
  for(const sx of[-1,1])add(new THREE.Mesh(new THREE.BoxGeometry(.025,.3,L*.66),lm),sx*(W/2+.012),.6,0)}
 // detail pass: panel gaps, fin, cap, indicators, projector lenses, badge, wipers.
 // (Detailed procedural placeholder — no photoscanned body is bundled; a CC0/CC-BY
 //  scan can replace this body later. See README credits.)
 if(!simple){
  for(const sx of[-1,1]){
   add(new THREE.Mesh(new THREE.BoxGeometry(.02,.015,L*.34),dark),sx*W*.31,spec.hoodY+.075,-hl+L*.24);
   add(new THREE.Mesh(new THREE.BoxGeometry(.025,.05,.16),
    new THREE.MeshStandardMaterial({color:0xff9a1a,emissive:0xcc6600,emissiveIntensity:.5})),
    sx*(W/2+.012),.78,-hl+1.28);
   for(const dx of[-.11,.11]){
    const lens=add(new THREE.Mesh(new THREE.SphereGeometry(.055,14,10),
     new THREE.MeshPhysicalMaterial({color:0xbfe0ff,metalness:.2,roughness:.05,clearcoat:1,envMapIntensity:2})),
     sx*W*.3+dx,.76,-hl-.045);lens.scale.z=.55}}
  if(!spec.open){
   add(profileMesh([[-.16,0],[.14,.02,1],[.02,.17,1],[-.1,.1,1]],.05,P,.015),0,spec.roof+.03,cz+.62);
   for(const sx of[-.34,.34]){
    const wiper=add(new THREE.Mesh(new THREE.BoxGeometry(.035,.02,.62),dark),sx,1.02,cz-.86);
    wiper.rotation.set(-.5,sx*.5,0)}}
  const cap=add(new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.02,20),trim),W/2+.01,.92,hl-.72);
  cap.rotation.z=Math.PI/2;
  const badge=add(new THREE.Mesh(new THREE.CylinderGeometry(.085,.085,.025,24),M.chrome),0,.72,-hl-.06);
  badge.rotation.x=Math.PI/2;
 }
 const wheels=[];
 for(const [sx,zz,front] of[[-1,-hl+.98,1],[1,-hl+.98,1],[-1,hl-.98,0],[1,hl-.98,0]]){
  const w=makeWheel(wheelStyle);w.steer.position.set(sx*(W/2-.16),.38,zz);car.add(w.steer);
  wheels.push({g:w.steer,spin:w.spin,front:!!front})}
 const contact=blobShadow(2.9,.9);contact.scale.set(.78,1.75,1);contact.position.y=.025;car.add(contact);
 car.userData={wheels,L,W};
 if(!simple){const beam=new THREE.SpotLight(0xffe9bb,0,95,.46,.55,1.2);
  beam.position.set(0,.82,-hl);car.add(beam);beam.target.position.set(0,0,-48);car.add(beam.target);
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
 for(let i=0;i<15;i++){const paint=new THREE.MeshPhysicalMaterial({color:cols[i%cols.length],metalness:.45,roughness:.5,
   roughnessMap:flakeRoughTex,normalMap:flakeTex,normalScale:new THREE.Vector2(.35,.35),
   clearcoat:.9,clearcoatRoughness:.1,clearcoatNormalMap:flakeTex,
   clearcoatNormalScale:new THREE.Vector2(.5,.5),envMapIntensity:1.05});
  paintMats.push(paint);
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
 clouds.children.forEach((c,i)=>{c.material.color.set(cfg.time==='night'?0x36445c:cfg.time==='golden'?0xffd9bd:0xffffff)});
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
const GRASS_N=1800;
const bladeGeo=(()=>{const g1=new THREE.PlaneGeometry(.95,.72);g1.translate(0,.34,0);
 const g2=g1.clone();g2.rotateY(Math.PI/2);
 const pos=[],uvA=[],idx=[];let base=0;
 for(const g of[g1,g2]){const p=g.attributes.position,u=g.attributes.uv;
  for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));uvA.push(u.getX(i),u.getY(i))}
  const ix=g.index.array;for(let i=0;i<ix.length;i++)idx.push(ix[i]+base);base+=p.count}
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uvA,2));g.setIndex(idx);g.computeVertexNormals();return g})();
const grass=new THREE.InstancedMesh(bladeGeo,
 new THREE.MeshStandardMaterial({map:bladeTex,alphaTest:.45,side:THREE.DoubleSide,roughness:1}),GRASS_N);
injectTranslucency(grass.material);
grass.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(grass);
let grassBase=-999;
function updateGrass(centerS){const base=Math.floor(centerS/40);
 if(base===grassBase)return;grassBase=base;const r=rng(base*31+5);let n=0;
 const col=new THREE.Color();
 for(let i=0;i<GRASS_N;i++){const s=centerS-55+r()*560,f=frame(s),bio=biomeAt(s);
  let off=(r()<.5?-1:1)*(6+r()*30);if(bio.water&&off>9)off=-off;
  if(bio.bridge){dummy.scale.set(0,0,0);dummy.position.set(0,-80,0);dummy.rotation.set(0,0,0);dummy.updateMatrix();grass.setMatrixAt(n,dummy.matrix);grass.setColorAt(n,col);n++;continue}
  const p=f.pos.clone().addScaledVector(f.nor,off);const sc=.42+r()*.7;
  dummy.position.set(p.x,f.pos.y-.04,p.z);dummy.rotation.set((r()-.5)*.14,r()*6.3,(r()-.5)*.14);
  dummy.scale.set(sc,sc*(.85+r()*.6),sc);dummy.updateMatrix();grass.setMatrixAt(n,dummy.matrix);
  col.setHSL(.27+r()*.07,.42,.62+r()*.3);grass.setColorAt(n,col);n++}
 grass.count=cfg.quality==='low'?700:cfg.quality==='medium'?1500:GRASS_N;
 grass.instanceMatrix.needsUpdate=true;if(grass.instanceColor)grass.instanceColor.needsUpdate=true}
// ---------- state / input ----------
const state={s:0,lat:2.4,speed:0,steer:0,steerVis:0,latVel:0,drift:0,heading:0,velAng:0,accel:0,pitch:0,roll:0,susp:0,suspV:0,playing:false,photo:false,cam:0,shake:0,checkpoint:1000,dist:0};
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
$('snapBtn').onclick=()=>{renderFrame(0);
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
 const sr=$('setRow');sr.innerHTML='';
 [['shakeOn','Camera shake'],['fpsOn','FPS counter'],['reduceMotion','Reduce motion'],['contrast','High contrast HUD'],['bigText','Large text']].forEach(([k,label])=>{
  const b=document.createElement('button');b.className='chip'+(cfg[k]?' sel':'');b.textContent=label;
  b.onclick=()=>{cfg[k]=!cfg[k];save();applySettings();syncUI()};sr.appendChild(b)});
 $('sensRange').value=cfg.sens*100;$('volRange').value=cfg.vol*100;
 const best=parseFloat(localStorage.getItem('solara-best')||'0');
 $('bestLine').textContent=best>0?'🏆 Best distance: '+(best/1000).toFixed(2)+' km':'';
}
function applySettings(){document.body.classList.toggle('contrast',cfg.contrast);
 document.body.classList.toggle('bigtext',cfg.bigText);
 $('fpsPill').classList.toggle('hidden',!cfg.fpsOn)}
$('paintPick').addEventListener('input',e=>{cfg.color=e.target.value;save();rebuildPlayer()});
$('sensRange').addEventListener('input',e=>{cfg.sens=e.target.value/100;save()});
$('volRange').addEventListener('input',e=>{cfg.vol=e.target.value/100;save()});
$('restartBtn').onclick=()=>{state.s=0;state.lat=2.4;state.speed=0;state.heading=0;state.velAng=0;state.dist=0;
 state.checkpoint=1000;refreshChunks(0,true);toast('Route restarted')};
$('helpBtn').onclick=()=>$('tutorial').classList.remove('hidden');
$('tutBtn').onclick=()=>{$('tutorial').classList.add('hidden');try{localStorage.setItem('solara-tutorial','1')}catch(e){}};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.playing)showMenu(true)});
function applyQuality(){const q=cfg.quality;
 if(params.get('shot')==='1'&&q==='low'){renderer.setPixelRatio(.55);renderer.shadowMap.enabled=false;sun.castShadow=false;cascade.castShadow=false;chunkCount=12;refreshChunks(state.s,true);resize();return}
 renderer.setPixelRatio(Math.min(devicePixelRatio,q==='low'?1:q==='medium'?1.5:q==='high'?1.75:2));
 renderer.shadowMap.enabled=q!=='low';
 sun.castShadow=q!=='low';
 chunkCount=q==='low'?18:q==='medium'?24:q==='high'?28:32;
 fxApply();grassBase=-999;refreshChunks(state.s,true);resize()}
function showMenu(pause){state.playing=false;$('menu').style.display='flex';$('hud').classList.add('hidden');
 $('startBtn').innerHTML=pause?'▶ &nbsp;RESUME DRIVE':'▶ &nbsp;START ENGINE'}
$('startBtn').onclick=()=>{state.playing=true;$('menu').style.display='none';$('hud').classList.remove('hidden');
 if(!audio&&params.get('demo')!=='1')toggleAudio();
 toast(biomeAt(state.s).name+' — drive free',2600);
 if(!localStorage.getItem('solara-tutorial'))$('tutorial').classList.remove('hidden')};
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
 if(fx.rt){const db=renderer.getDrawingBufferSize(new THREE.Vector2());
  fx.rt.setSize(Math.max(2,db.x*fx.rtScale|0),Math.max(2,db.y*fx.rtScale|0));
  fx.postMat.uniforms.uTexel.value.set(1/Math.max(2,db.x*fx.rtScale|0),1/Math.max(2,db.y*fx.rtScale|0));
  fx.postMat.uniforms.uAspect.value=db.x/Math.max(db.y,1)}}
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

// ---------- graphics FX runtime (High/Ultra only; Low/Medium untouched) ----------
const fx={time:0,rt:null,rtSamples:0,postScene:null,postCam:null,postMat:null,
 cubeRT:null,cubeCam:null,cubeTimer:0,envAssigned:false,smokePool:[],smokeGroup:null,smokeAcc:0,rtScale:1};
const fxLevel=()=>cfg.quality==='ultra'?2:cfg.quality==='high'?1:0;
{ // post-processing quad: heat haze + god rays + per-object-feel motion blur
 fx.postMat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,
  uniforms:{tDiffuse:{value:null},uTime:{value:0},uHaze:{value:0},uBlur:{value:0},
   uGod:{value:0},uSunPos:{value:new THREE.Vector2(.5,.7)},uSunVis:{value:0},
   uExposure:{value:1.02},uAspect:{value:1.6},uTexel:{value:new THREE.Vector2(1/960,1/540)}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`
   varying vec2 vUv;
   uniform sampler2D tDiffuse;uniform float uTime,uHaze,uBlur,uGod,uSunVis,uExposure,uAspect;
   uniform vec2 uSunPos;uniform vec2 uTexel;
   float hashFx(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float noiseFx(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hashFx(i),hashFx(i+vec2(1,0)),f.x),
               mix(hashFx(i+vec2(0,1)),hashFx(i+vec2(1,1)),f.x),f.y);}
   vec3 sampleScene(vec2 uv){return texture2D(tDiffuse,clamp(uv,.001,.999)).rgb;}
   void main(){
    vec2 uv=vUv;
    // heat haze: rising shimmer low in frame, strongest behind the car
    float hd=length((uv-vec2(.5,.2))*vec2(1.5,2.1));
    float hazeMask=smoothstep(.8,.12,hd);
    float n1=noiseFx(uv*vec2(42.,72.)+vec2(0.,-uTime*2.7));
    float n2=noiseFx(uv*vec2(80.,120.)+vec2(3.7,-uTime*4.3));
    uv+=vec2(n1-.5,(n2-.5)*.6)*uHaze*hazeMask*.009;
    // motion blur: radial, world streaks at frame edges, car centre stays sharp
    vec2 dir=uv-vec2(.5);
    float rad=length(dir*vec2(uAspect,1.));
    float blurAmt=uBlur*smoothstep(.1,.78,rad);
    vec3 col=vec3(0.);float tot=0.;
    for(int i=0;i<8;i++){float t=float(i)/7.-.5;float w=1.-abs(t)*.7;
     col+=sampleScene(uv-dir*blurAmt*t*.55)*w;tot+=w;}
    col/=tot;
    // FXAA-lite: blend 4 neighbours only where luma edge is strong
    vec3 cN=sampleScene(uv+vec2(0.,uTexel.y)),cS=sampleScene(uv-vec2(0.,uTexel.y));
    vec3 cE=sampleScene(uv+vec2(uTexel.x,0.)),cW=sampleScene(uv-vec2(uTexel.x,0.));
    float lC=dot(col,vec3(.299,.587,.114));
    float lMin=min(lC,min(min(dot(cN,vec3(.299,.587,.114)),dot(cS,vec3(.299,.587,.114))),
                         min(dot(cE,vec3(.299,.587,.114)),dot(cW,vec3(.299,.587,.114)))));
    float lMax=max(lC,max(max(dot(cN,vec3(.299,.587,.114)),dot(cS,vec3(.299,.587,.114))),
                         max(dot(cE,vec3(.299,.587,.114)),dot(cW,vec3(.299,.587,.114)))));
    float edgeFx=clamp((lMax-lMin)*2.2,0.,.65);
    col=mix(col,(cN+cS+cE+cW)*.25,edgeFx);
    // god rays: radial light shafts toward the sun, bright-pass only
    if(uGod>0.001&&uSunVis>0.001){
     vec2 delta=(uSunPos-uv)/16.;vec2 pp=uv;float decay=1.;vec3 rays=vec3(0.);
     for(int i=0;i<16;i++){pp+=delta;vec3 sc=sampleScene(pp);
      float lum=max(max(sc.r,sc.g),sc.b);
      float satFx=lum>0.001?(lum-min(min(sc.r,sc.g),sc.b))/lum:0.;
      rays+=sc*smoothstep(.55,1.7,lum)*(1.-smoothstep(.35,.75,satFx))*decay;decay*=.94;}
     col+=rays/16.*uGod*uSunVis*1.7;}
    // ACES filmic + sRGB (scene renders linear into the target)
    col*=uExposure;
    col=clamp((col*(2.51*col+.03))/(col*(2.43*col+.59)+.14),0.,1.);
    col=mix(12.92*col,1.055*pow(col,vec3(1./2.4))-.055,step(.0031308,col));
    gl_FragColor=vec4(col,1.);}`});
 fx.postScene=new THREE.Scene();
 fx.postCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
 fx.postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),fx.postMat));
 // volumetric smoke: soft billboard puffs that grow, rise and fade
 fx.smokeGroup=new THREE.Group();scene.add(fx.smokeGroup);
 for(let i=0;i<70;i++){
  const m=new THREE.SpriteMaterial({map:smokeTex,transparent:true,opacity:0,depthWrite:false,color:0xcfd4d8});
  const sp=new THREE.Sprite(m);sp.visible=false;fx.smokeGroup.add(sp);
  fx.smokePool.push({sp,life:0,maxLife:1,vel:new THREE.Vector3(),grow:1,baseOp:.3,rot:0})}
}
function spawnSmokePuff(x,y,z,o={}){
 const p=fx.smokePool.find(q=>q.life<=0);if(!p)return;
 p.maxLife=p.life=o.life||1.4;p.baseOp=o.opacity??.3;p.grow=o.grow||2.6;
 p.vel.set(o.vx||0,o.vy??1,o.vz||0);p.rot=(Math.random()-.5)*1.6;
 p.sp.material.color.set(o.color||0xcfd4d8);
 p.sp.material.rotation=Math.random()*6.28;
 const sc=o.scale||1;p.sp.scale.set(sc,sc,1);
 p.sp.position.set(x,y,z);p.sp.visible=true}
function fxApply(){
 const lvl=fxLevel();
 fxUniforms.uTranslucency.value=lvl===2?.7:lvl===1?.45:0;
 fxUniforms.uRipple.value=lvl?1:0;
 pomMats.forEach(m=>m.userData.pomU.value=lvl?m.userData.pomScale*(lvl===2?1.25:1):0);
 cascade.castShadow=lvl>0;
 const far=lvl?135:70;
 Object.assign(sun.shadow.camera,{left:-far,right:far,top:far,bottom:-far});
 sun.shadow.camera.updateProjectionMatrix();
 const cSize=lvl===2?2048:1536;
 if(cascade.shadow.mapSize.x!==cSize){cascade.shadow.mapSize.set(cSize,cSize);
  if(cascade.shadow.map){cascade.shadow.map.dispose();cascade.shadow.map=null}}
 smoke.visible=lvl===0; // points smoke on Low/Medium, sprite puffs on High/Ultra
 if(lvl>0){
  const samples=0;fx.rtScale=lvl===2?1:.85;
  if(!fx.rt||fx.rtSamples!==samples){
   if(fx.rt)fx.rt.dispose();
   const db=renderer.getDrawingBufferSize(new THREE.Vector2());
   fx.rt=new THREE.WebGLRenderTarget(Math.max(2,db.x*fx.rtScale|0),Math.max(2,db.y*fx.rtScale|0),
    {type:THREE.HalfFloatType,samples,colorSpace:THREE.LinearSRGBColorSpace});
   fx.rtSamples=samples;fx.postMat.uniforms.tDiffuse.value=fx.rt.texture;
   fx.postMat.uniforms.uTexel.value.set(1/fx.rt.width,1/fx.rt.height);
   fx.postMat.uniforms.uAspect.value=db.x/Math.max(db.y,1)}
 }else if(fx.rt){fx.rt.dispose();fx.rt=null;fx.rtSamples=0}
}
function updateCubeReflections(dt,lvl){
 fx.cubeTimer-=dt;if(fx.cubeTimer>0||!playerCar)return;
 fx.cubeTimer=lvl===2?.35:.6;
 if(!fx.cubeRT){
  fx.cubeRT=new THREE.WebGLCubeRenderTarget(lvl===2?192:128,
   {type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  fx.cubeCam=new THREE.CubeCamera(.5,520,fx.cubeRT);scene.add(fx.cubeCam)}
 fx.cubeCam.position.copy(playerCar.position).add(new THREE.Vector3(0,1.1,0));
 playerCar.visible=false;fx.smokeGroup.visible=false;
 fx.cubeCam.update(renderer,scene);
 playerCar.visible=true;fx.smokeGroup.visible=true;
 if(!fx.envAssigned){fx.envAssigned=true;
  [...paintMats,M.glass,M.water,M.chrome].forEach(m=>{
   m.envMap=fx.cubeRT.texture;m.needsUpdate=true})}
}
function updateFx(dt){
 fx.time+=dt;fxUniforms.uTimeFx.value=fx.time;
 for(const p of fx.smokePool){if(p.life<=0)continue;
  p.life-=dt;
  if(p.life<=0){p.sp.visible=false;p.sp.material.opacity=0;continue}
  const t=1-p.life/p.maxLife;
  p.vel.y+=.55*dt;p.vel.multiplyScalar(Math.max(0,1-.7*dt));
  p.sp.position.addScaledVector(p.vel,dt);
  const sc=p.sp.scale.x+p.grow*dt;p.sp.scale.set(sc,sc,1);
  p.sp.material.rotation+=p.rot*dt;
  p.sp.material.opacity=p.baseOp*Math.sin(Math.PI*Math.min(t*1.15,1))}
}
function renderFrame(dt){
 const lvl=fxLevel();
 if(lvl===0||!fx.rt){renderer.render(scene,camera);return}
 updateCubeReflections(dt,lvl);
 const v=sunDisc.position.clone().project(camera);
 fx.postMat.uniforms.uSunPos.value.set(v.x*.5+.5,v.y*.5+.5);
 const camDir=new THREE.Vector3();camera.getWorldDirection(camDir);
 const sunDir=sunDisc.position.clone().sub(camera.position).normalize();
 fx.postMat.uniforms.uSunVis.value=Math.pow(clamp(camDir.dot(sunDir),0,1),1.5);
 const speedF=state.playing&&!state.photo?clamp(Math.abs(state.speed)/66,0,1):0;
 const clear=cfg.weather==='clear'?1:cfg.weather==='fog'?.35:cfg.weather==='snow'?.3:.15;
 fx.postMat.uniforms.uGod.value=(cfg.time==='golden'?.95:cfg.time==='day'?.55:.05)*clear;
 fx.postMat.uniforms.uHaze.value=(cfg.weather==='rain'||cfg.weather==='snow')?0:
  (cfg.time==='day'?.85:cfg.time==='golden'?.45:0)*(.3+.7*speedF);
 fx.postMat.uniforms.uBlur.value=cfg.reduceMotion?0:Math.pow(speedF,1.6)*.95*(lvl===2?1.12:1);
 fx.postMat.uniforms.uTime.value=fx.time;
 fx.postMat.uniforms.uExposure.value=renderer.toneMappingExposure;
 renderer.setRenderTarget(fx.rt);renderer.render(scene,camera);
 renderer.setRenderTarget(null);renderer.render(fx.postScene,fx.postCam);
}

// ---------- main loop ----------
const clock=new THREE.Clock();let wheelSpin=0,camPos=new THREE.Vector3(0,4,12),fovCur=62,frameNo=0;
const demo=params.get('demo')==='1';
if(params.get('s'))state.s=parseFloat(params.get('s'))||0;
if(params.get('time')&&TIMES_CFG[params.get('time')])cfg.time=params.get('time');
if(params.get('weather'))cfg.weather=params.get('weather');
if(params.get('body'))cfg.body=params.get('body');
if(params.get('quality'))cfg.quality=params.get('quality');
if(params.get('shot')==='1'&&!params.get('quality')){cfg.quality='low'}
if(params.get('color'))cfg.color=params.get('color');
rebuildPlayer();syncUI();applySettings();applyQuality();applyTime();resize();$('loadFill').style.width='72%';
refreshChunks(state.s,true);updateGrass(state.s);
state.checkpoint=Math.ceil((state.s+1)/1000)*1000;
{const f0=frame(state.s);camPos.copy(f0.pos).addScaledVector(f0.tan,-11);camPos.y=f0.pos.y+3.8}
if(demo||params.get('autostart')==='1'){state.playing=true;$('menu').style.display='none';$('hud').classList.remove('hidden');
 if(demo)state.speed=30}
let fpsAcc=0,fpsN=0,fpsTimer=0,adaptCooldown=0,loadingDone=false;
function step(){
 if(params.get('shot')==='1'&&frameNo>(fxLevel()?1:4))return;
 requestAnimationFrame(step);
 const dt=Math.min(clock.getDelta(),.05);frameNo++;
 const gas=(keys.KeyW||keys.ArrowUp||touch.gas||demo)?1:0;
 const brake=(keys.KeyS||keys.ArrowDown||touch.brake)?1:0;
 const left=(keys.KeyA||keys.ArrowLeft||touch.left)?1:0;
 const right=(keys.KeyD||keys.ArrowRight||touch.right)?1:0;
 const hand=(keys.Space||touch.drift)?1:0;
 if(state.playing&&!state.photo){
  // ---- driving physics: engine/drag, speed-sensitive steering, heading vs velocity (drift) ----
  const bio=biomeAt(state.s);
  const offroad=Math.abs(state.lat)>5.45&&!bio.bridge;
  const wet=cfg.weather==='rain'?.68:cfg.weather==='snow'?.55:1;
  const maxSpd=66; // ~238 km/h
  const prevSpeed=state.speed;
  if(gas){
   if(state.speed<-0.4)state.speed+=34*dt;                       // brake out of reverse
   else{const engine=17.5*Math.max(0,1-state.speed/maxSpd)+2.2; // strong launch, tapers top-end
    state.speed+=engine*dt*(offroad?.5:1)}}
  if(brake){
   if(state.speed>0.6)state.speed-=36*dt*(0.75+0.25*wet);        // firm braking
   else state.speed=Math.max(state.speed-13*dt,-12.5)}           // reverse
  if(hand&&Math.abs(state.speed)>2)state.speed-=Math.sign(state.speed)*Math.min(Math.abs(state.speed),9.5*dt+Math.abs(state.speed)*.32*dt);
  // drag + rolling resistance + offroad bogging
  state.speed-=state.speed*Math.abs(state.speed)*0.00042*dt*60*.016*3.2;
  if(!gas&&!brake)state.speed-=Math.sign(state.speed)*Math.min(Math.abs(state.speed),(1.5+Math.abs(state.speed)*.14)*dt);
  if(offroad&&state.speed>11)state.speed-=(state.speed-11)*1.15*dt;
  if(cfg.weather==='rain')state.speed-=state.speed*.05*dt;
  state.speed=clamp(state.speed,-12.5,maxSpd);
  state.accel=lerp(state.accel,(state.speed-prevSpeed)/Math.max(dt,.001),.18);
  // steering: input smoothing, max angle shrinks with speed
  const steerIn=(right-left)*cfg.sens+(demo?Math.sin(performance.now()*.0004)*.3:0);
  const steerRate=steerIn===0?5.2:3.4;
  state.steer+=(clamp(steerIn,-1,1)-state.steer)*Math.min(1,steerRate*dt);
  const spdAbs=Math.abs(state.speed);
  const maxAngle=lerp(.58,.115,clamp(spdAbs/58,0,1));            // rad at wheels
  const steerAngle=state.steer*maxAngle;
  state.steerVis=lerp(state.steerVis,steerAngle,Math.min(1,14*dt));
  // yaw from bicycle model, minus road curvature so car tracks bends naturally
  const yawAhead=frame(state.s+6).yaw,yawBehind=frame(state.s-6).yaw;
  let dYaw=yawAhead-yawBehind;while(dYaw>Math.PI)dYaw-=2*Math.PI;while(dYaw<-Math.PI)dYaw+=2*Math.PI;
  const curvature=dYaw/12;
  const gripSteer=hand?.82:wet;
  const yawRate=(state.speed/2.75)*Math.tan(steerAngle)*gripSteer;
  state.heading+=(yawRate-curvature*state.speed*Math.cos(state.velAng))*dt;
  state.heading=clamp(state.heading,-1.15,1.15);
  // velocity direction chases heading at grip rate; handbrake/wet = slide
  const alignRate=(hand?1.15:5.6)*wet*(offroad?.62:1);
  let angDiff=state.heading-state.velAng;
  state.velAng+=angDiff*Math.min(1,alignRate*dt);
  state.drift=lerp(state.drift,clamp(angDiff,-1,1),Math.min(1,7*dt));
  const fwd=state.speed*Math.cos(state.velAng);
  state.latVel=state.speed*Math.sin(state.velAng);
  state.s+=fwd*dt;state.lat+=state.latVel*dt;state.dist=Math.max(state.dist,state.s);
  // guardrail / world edge: bounce + slide along, speed scrub
  const latLim=bio.bridge?5.55:11.6;
  if(Math.abs(state.lat)>latLim){const sideSign=Math.sign(state.lat);
   state.lat=sideSign*latLim;
   state.velAng*=-.32;state.heading*=.45;
   if(spdAbs>7){state.shake=Math.max(state.shake,.5);state.speed*=.86;
    toast(bio.bridge?'🛡 Rail scrape!':'🌿 Off the road!',1100)}}
  // suspension: spring over roughness, pitch from accel, roll from lateral G
  const rough=offroad?Math.min(1,spdAbs/22):spdAbs>40?.14:0;
  const bumpTarget=(Math.sin(state.s*2.7)+Math.sin(state.s*6.1)*.6)*.028*rough;
  state.suspV+=((bumpTarget-state.susp)*90-state.suspV*11)*dt;
  state.susp+=state.suspV*dt;
  const latG=state.speed*yawRate;
  state.roll=lerp(state.roll,clamp(latG*.0038,-.085,.085),Math.min(1,6*dt));
  state.pitch=lerp(state.pitch,clamp(-state.accel*.0032,-.045,.055),Math.min(1,5*dt));
  if(offroad&&spdAbs>6)state.shake=Math.max(state.shake,.12);
  if(state.s>=state.checkpoint){toast('🏁 CHECKPOINT '+(state.checkpoint/1000)+' km — '+biomeAt(state.s).name,3200);state.checkpoint+=1000}
 }
 // place player
 const f=frame(state.s),pPos=f.pos.clone().addScaledVector(f.nor,state.lat);
 playerCar.position.set(pPos.x,f.pos.y+state.susp,pPos.z);
 playerCar.rotation.set(0,f.yaw-state.heading,0);
 playerCar.rotateX(state.pitch);
 playerCar.rotateZ(state.roll);
 wheelSpin+=state.speed*dt/.37;
 playerCar.userData.wheels.forEach(w=>{w.spin.rotation.x=wheelSpin;
  if(w.front)w.g.rotation.y=state.steerVis});
 // drift smoke
 if(Math.abs(state.drift)>.16&&Math.abs(state.speed)>11){
  for(let k=0;k<3;k++){const d=smokeData[smokeIdx++%300];
   d.life=1;d.x=pPos.x+(Math.random()-.5)*1.6;d.y=f.pos.y+.35;d.z=pPos.z+(Math.random()-.5)*1.6;
   d.vx=(Math.random()-.5)*2;d.vy=1+Math.random();d.vz=(Math.random()-.5)*2}}
 {const pos=smoke.geometry.attributes.position;let any=false;
  smokeData.forEach((d,i)=>{if(d.life>0){any=true;d.life-=dt*.8;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;
    pos.setXYZ(i,d.x,d.y,d.z)}else pos.setXYZ(i,0,-60,0)});
  smoke.material.opacity=any?.34:0;pos.needsUpdate=true}
 // volumetric smoke puffs (High/Ultra): drift, exhaust, offroad dust
 if(fxLevel()>0&&state.playing&&!state.photo){
  const spd=Math.abs(state.speed),offroadFx=Math.abs(state.lat)>5.45&&!biomeAt(state.s).bridge;
  let rate=0,kind=null;
  if(Math.abs(state.drift)>.16&&spd>11){rate=34;kind='drift'}
  else if(offroadFx&&spd>8){rate=22;kind='dust'}
  else if(gas&&spd<26){rate=13;kind='exhaust'}
  if(kind){fx.smokeAcc+=dt*rate;
   while(fx.smokeAcc>=1){fx.smokeAcc-=1;
    const side=Math.random()<.5?-1:1;
    const back=kind==='exhaust'?2.35:1.65,lat=kind==='exhaust'?.55:.78;
    const px=pPos.x-f.tan.x*back+f.nor.x*side*lat+(Math.random()-.5)*.3;
    const pz=pPos.z-f.tan.z*back+f.nor.z*side*lat+(Math.random()-.5)*.3;
    spawnSmokePuff(px,f.pos.y+(kind==='exhaust'?.38:.4),pz,
     kind==='drift'?{scale:.9,grow:3.2,life:1.5,opacity:.34,vy:1.1,
       vx:-f.tan.x*2+(Math.random()-.5)*1.6,vz:-f.tan.z*2+(Math.random()-.5)*1.6}
     :kind==='dust'?{scale:.8,grow:2.8,life:1.3,opacity:.3,color:0xc9b083,vy:.9,
       vx:-f.tan.x*3,vz:-f.tan.z*3}
     :{scale:.28,grow:1.1,life:.9,opacity:.17,color:0x9aa2a8,vy:.55,
       vx:-f.tan.x*2.2,vz:-f.tan.z*2.2})}}}
 // traffic
 traffic.forEach(t=>{
  if(state.playing&&!state.photo)t.s+=t.oncoming?-t.speed*dt:t.speed*dt;
  if(t.s<state.s-90||t.s>state.s+1150){t.s=state.s+420+Math.random()*640;
   t.oncoming=Math.random()<.3;t.lat=t.oncoming?-2.85:2.85;t.speed=12+Math.random()*10}
  const tf=frame(t.s),tp=tf.pos.clone().addScaledVector(tf.nor,t.lat);
  t.car.position.set(tp.x,tf.pos.y,tp.z);
  t.car.rotation.y=tf.yaw+(t.oncoming?Math.PI:0);
  t.spin+=t.speed*dt/.37;t.car.userData.wheels.forEach(w=>w.spin.rotation.x=t.spin);
  // collision: closing speed decides hit, push out + heading kick
  if(state.playing&&Math.abs(t.s-state.s)<4.5&&Math.abs(t.lat-state.lat)<1.9){
   const closing=t.oncoming?state.speed+t.speed:state.speed-t.speed;
   const push=state.lat<t.lat?-1:1;
   state.lat+=push*.55;state.heading+=push*.16;state.velAng+=push*.1;
   if(closing>3){state.speed=Math.max(t.oncoming?2:t.speed*.92,state.speed-closing*.55);
    state.shake=Math.min(1,.35+closing*.025);toast('💥 Contact! Ease off',1400)}
   t.s+=t.oncoming?-10:12;t.speed=Math.min(26,t.speed+3)}
 });
 refreshChunks(state.s);updateGrass(state.s);
 // sun / sky follow
 const tCfg=TIMES_CFG[cfg.time];
 sun.position.set(pPos.x+tCfg.sunPos[0],f.pos.y+tCfg.sunPos[1],pPos.z+tCfg.sunPos[2]);
 sun.target.position.copy(pPos);
 sky.position.copy(pPos);stars.position.copy(pPos);
 sunDisc.position.set(pPos.x+tCfg.sunPos[0]*4.4,f.pos.y+tCfg.sunPos[1]*4.4,pPos.z+tCfg.sunPos[2]*4.4);
 sunDisc.lookAt(camera.position);sunGlow.position.copy(sunDisc.position);sunGlow.material.opacity=cfg.time==='night'?.18:cfg.weather==='clear'?.9:.3;
 {const lvl=fxLevel(),baseI=(cfg.weather==='rain'||cfg.weather==='snow'?.45:1)*tCfg.sunI;
  fxUniforms.uSunDirFx.value.set(tCfg.sunPos[0],tCfg.sunPos[1],tCfg.sunPos[2]).normalize();
  fxUniforms.uSunColorFx.value.set(tCfg.sun);
  if(lvl>0){sun.intensity=baseI*.52;cascade.intensity=baseI*.48;cascade.color.copy(sun.color);
   cascade.position.set(pPos.x+tCfg.sunPos[0]*.55,f.pos.y+tCfg.sunPos[1]*.55,pPos.z+tCfg.sunPos[2]*.55);
   cascade.target.position.copy(pPos)}
  else{sun.intensity=baseI;cascade.intensity=0}}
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
 const shakeV=(cfg.shakeOn&&!cfg.reduceMotion)?state.shake*.14:0;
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
  camPos.lerp(desired,1-Math.exp(-dt*(4.2+Math.abs(state.speed)*.045)));
  camera.position.copy(camPos);
  camera.position.x+=(Math.random()-.5)*shakeV;camera.position.y+=(Math.random()-.5)*shakeV;
  const look=pPos.clone().addScaledVector(f.tan,17).addScaledVector(f.nor,state.steer*3.2+state.latVel*.22);look.y=f.pos.y+1.35;camera.lookAt(look);
 }
 const targetFov=state.cam===0&&state.playing&&!cfg.reduceMotion?61+Math.pow(clamp(Math.abs(state.speed)/66,0,1),1.4)*16:62;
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
  if(state.dist>parseFloat(localStorage.getItem('solara-best')||'0'))
   try{localStorage.setItem('solara-best',String(state.dist))}catch(e){}
  $('driftTag').style.opacity=Math.abs(state.drift)>.16&&Math.abs(state.speed)>11?1:0;
  drawMinimap();
 }
 if(audio){const rpm=55+Math.abs(state.speed)*3.4+(gas?26:0);
  audio.osc.frequency.value=rpm;audio.osc2.frequency.value=rpm*.5+2;
  audio.gain.gain.value=(state.playing?.04+Math.abs(state.speed)*.0005:.02)*cfg.vol*1.6}
 updateFx(dt);renderFrame(dt);
 if(!loadingDone){loadingDone=true;$('loadFill').style.width='100%';
  setTimeout(()=>{const l=$('loading');l.classList.add('done');setTimeout(()=>l.style.display='none',550)},60)}
 if(dt>0){fpsAcc+=1/Math.max(dt,.001);fpsN++;fpsTimer+=dt;adaptCooldown-=dt;
  if(fpsTimer>=.6){const fps=fpsAcc/fpsN;fpsAcc=0;fpsN=0;fpsTimer=0;
   if(cfg.fpsOn)$('fpsPill').textContent=Math.round(fps)+' FPS';
   if(fps<26&&adaptCooldown<=0&&state.playing){ // adaptive: drop pixel ratio before quality preset
    const pr=renderer.getPixelRatio();
    if(pr>1){renderer.setPixelRatio(Math.max(1,pr-.35));resize();adaptCooldown=6;
     toast('Performance mode: resolution adjusted for smooth FPS',2200)}}}}
}
step();
window.__solara={state,cfg,scene,camera,renderer,fx,fxLevel,renderFrame};

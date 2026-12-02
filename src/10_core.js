import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

/* ───────────────────────── 기본 유틸 ───────────────────────── */
const $=id=>document.getElementById(id);
const PI=Math.PI,TAU=PI*2,DEG=PI/180;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const QS=new URLSearchParams(location.search);
let _seed=20251;const rnd=()=>{_seed=(_seed*16807)%2147483647;return(_seed-1)/2147483646;};
const rr=(a,b)=>a+(b-a)*rnd();
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const wrapPi=a=>{a=(a+PI)%TAU;if(a<0)a+=TAU;return a-PI;};

/* 게임 상태 */
const S={mode:'title',view:null,locks:[false,false,false,false,false],flags:{},inv:[],selected:null,
  hintsUsed:0,time:0,lastProgress:0,fast:false,started:false,ended:false,moves:0};
const CY=1.09;            // 큐브 중심 높이
const FACE=0.225;         // 큐브 중심에서 면판까지 거리

/* ───────────────────────── 렌더러 ───────────────────────── */
const canvas=$('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x030405);scene.fog=new THREE.FogExp2(0x06070a,0.03);
const camera=new THREE.PerspectiveCamera(62,1,0.02,40);camera.rotation.order='YXZ';
const pmrem=new THREE.PMREMGenerator(renderer);
const envTex=pmrem.fromScene(new RoomEnvironment(),0.035).texture;
scene.environment=envTex;
/* 물건 살펴보기 전용 장면 */
const iScene=new THREE.Scene();iScene.environment=envTex;
const iCam=new THREE.PerspectiveCamera(36,1,0.01,10);iCam.position.set(0,0,0.62);
{const k=new THREE.DirectionalLight(0xfff0d8,1.5);k.position.set(.6,1,.9);iScene.add(k);
 const r=new THREE.DirectionalLight(0x9db8ff,.8);r.position.set(-1,.3,-.8);iScene.add(r);
 iScene.add(new THREE.AmbientLight(0xffffff,.25));}
const iBack=new THREE.Mesh(new THREE.PlaneGeometry(8,8),new THREE.MeshBasicMaterial({color:0x020202,transparent:true,opacity:.9,depthWrite:false}));
iBack.position.z=-2;iScene.add(iBack);
const iHolder=new THREE.Group();iScene.add(iHolder);

const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4}));
composer.addPass(new RenderPass(scene,camera));
const inspectPass=new RenderPass(iScene,iCam);inspectPass.clear=false;inspectPass.clearDepth=true;inspectPass.enabled=false;composer.addPass(inspectPass);
const bloom=new UnrealBloomPass(new THREE.Vector2(256,256),0.3,0.7,0.96);composer.addPass(bloom);
composer.addPass(new OutputPass());
const gradePass=new ShaderPass({uniforms:{tDiffuse:{value:null},time:{value:0},white:{value:0}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:`uniform sampler2D tDiffuse;uniform float time;uniform float white;varying vec2 vUv;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time)*43758.5453);}
  void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 d=vUv-.5;float v=smoothstep(.82,.25,length(d*vec2(1.0,1.15)));
   c.rgb*=mix(.32,1.0,v);c.rgb+=(h(vUv*vec2(1920.,1080.))-.5)*.022;
   c.rgb=mix(c.rgb,c.rgb*vec3(1.04,1.0,.93),.6);c.rgb=mix(c.rgb,vec3(1.0,.98,.93),white);gl_FragColor=c;}`});
composer.addPass(gradePass);
function resize(){const w=Math.max(2,innerWidth),h=Math.max(2,innerHeight);renderer.setSize(w,h,false);composer.setSize(w,h);
  camera.aspect=w/h;if(typeof cam!=='undefined')setFov(cam.fovBase);else camera.updateProjectionMatrix();iCam.aspect=w/h;iCam.fov=w<h?52:36;iCam.updateProjectionMatrix();}
addEventListener('resize',resize);

/* ───────────────────────── 트윈 / 타이머 ───────────────────────── */
const E={lin:t=>t,io:t=>t*t*(3-2*t),out:t=>1-Math.pow(1-t,3),in:t=>t*t*t,
  back:t=>{const c=1.70158;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);},
  bounce:t=>{const n=7.5625,d=2.75;if(t<1/d)return n*t*t;if(t<2/d)return n*(t-=1.5/d)*t+.75;if(t<2.5/d)return n*(t-=2.25/d)*t+.9375;return n*(t-=2.625/d)*t+.984375;},
  elastic:t=>t===0||t===1?t:Math.pow(2,-10*t)*Math.sin((t*10-.75)*TAU/3)+1};
let tweens=[],timers=[];
function tween(dur,fn,ease=E.io,done){const t={t:0,dur:Math.max(dur,1e-4),fn,ease,done};tweens.push(t);return t;}
function after(sec,fn){timers.push({t:sec,fn});}
function updateTweens(dt){
  const tw=tweens;tweens=[];
  for(const t of tw){if(t.dead)continue;t.t+=dt;const k=Math.min(1,t.t/t.dur);t.fn(t.ease(k));if(k>=1){t.dead=true;t.done&&t.done();}else tweens.push(t);}
  const tm=timers;timers=[];
  for(const t of tm){t.t-=dt;if(t.t<=0)t.fn();else timers.push(t);}
}

/* ───────────────────────── 사운드 (WebAudio 합성) ───────────────────────── */
let AC=null,master=null,noiseBuf=null,muted=false;
function initAudio(){if(AC)return;try{AC=new (window.AudioContext||window.webkitAudioContext)();
  master=AC.createGain();master.gain.value=.7;const comp=AC.createDynamicsCompressor();master.connect(comp);comp.connect(AC.destination);
  noiseBuf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  startAmbient();}catch(e){AC=null;}}
function tone(f,dur,type='sine',vol=.2,o={}){if(!AC||S.fast)return;const t=AC.currentTime+(o.delay||0);
  const os=AC.createOscillator(),g=AC.createGain();os.type=type;os.frequency.setValueAtTime(f,t);
  if(o.slide)os.frequency.exponentialRampToValueAtTime(o.slide,t+dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+(o.att||.004));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  os.connect(g);g.connect(master);os.start(t);os.stop(t+dur+.05);}
function noise(dur,vol=.3,freq=2000,q=1,o={}){if(!AC||S.fast)return;const t=AC.currentTime+(o.delay||0);
  const s=AC.createBufferSource();s.buffer=noiseBuf;s.loop=true;const f=AC.createBiquadFilter();f.type=o.type||'bandpass';f.frequency.setValueAtTime(freq,t);
  if(o.slide)f.frequency.exponentialRampToValueAtTime(o.slide,t+dur);f.Q.value=q;const g=AC.createGain();
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+(o.att||.003));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(f);f.connect(g);g.connect(master);s.start(t,Math.random());s.stop(t+dur+.05);}
const SFX={
  click(){noise(.035,.35,3400,3);tone(2100,.03,'square',.03);},
  tick(){noise(.02,.16,4200,6);tone(900,.02,'square',.02);},
  tock(){noise(.03,.18,2100,5);tone(520,.03,'square',.025);},
  ratchet(){noise(.022,.22,2600,5);tone(1300,.02,'triangle',.04);},
  clunk(){tone(120,.22,'sine',.5,{slide:55});noise(.09,.45,500,1.2);},
  thud(){tone(80,.25,'sine',.45,{slide:40});noise(.12,.3,220,.8);},
  latch(){noise(.05,.5,1500,2);tone(300,.09,'triangle',.2,{slide:140});noise(.06,.35,900,2,{delay:.07});},
  slide(){noise(.28,.2,900,.9,{slide:1500,att:.05});},
  wood(){noise(.3,.22,420,1,{slide:260,att:.04});tone(140,.12,'sine',.12,{delay:.22});},
  pick(){tone(880,.09,'sine',.14);tone(1320,.14,'sine',.12,{delay:.06});noise(.04,.12,5000,2);},
  place(){noise(.05,.4,1800,2);tone(240,.1,'triangle',.22,{slide:160});},
  deny(){tone(170,.12,'sawtooth',.09,{slide:120});noise(.06,.22,700,2);},
  rattle(){for(let i=0;i<5;i++)noise(.03,.3,1500+Math.random()*1500,3,{delay:i*.055});},
  chime(d=0){[523.25,659.25,783.99].forEach((f,i)=>{tone(f*2,2.2,'sine',.09,{delay:d+i*.02,att:.005});tone(f*4.01,1.2,'sine',.03,{delay:d+i*.02});});},
  bell(d=0){tone(392,3.2,'sine',.22,{delay:d,att:.004});tone(392*2.76,2.2,'sine',.08,{delay:d});tone(392*5.4,1.1,'sine',.04,{delay:d});noise(.03,.2,3000,2,{delay:d});},
  solve(){[392,523.25,659.25,783.99,1046.5].forEach((f,i)=>{tone(f,1.6,'sine',.13,{delay:i*.11,att:.01});tone(f*2,1.0,'triangle',.035,{delay:i*.11});});
    tone(98,1.8,'sine',.3,{slide:70});noise(.5,.2,300,.7,{att:.1});},
  whirr(){noise(.6,.16,1200,2,{slide:2600,att:.2});for(let i=0;i<9;i++)noise(.02,.2,2800,5,{delay:i*.06});},
  ballHit(v){noise(.03,Math.min(.5,v*1.2),2600,3);tone(1900,.04,'sine',Math.min(.12,v*.3));},
  step(){noise(.09,.07,160,.9,{type:'lowpass'});},
  paper(){noise(.25,.12,5000,.7,{slide:2500,att:.05});},
  grand(){[130.8,196,261.6,329.6,392,523.25].forEach((f,i)=>{tone(f,4,'sine',.14,{delay:i*.18,att:.3});tone(f*2,3,'triangle',.03,{delay:i*.18,att:.3});});}
};
let rollGain=null;
function startAmbient(){
  // 낮은 방 공기 소리 + 구슬 굴러가는 소리 채널
  const s=AC.createBufferSource();s.buffer=noiseBuf;s.loop=true;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=180;
  const g=AC.createGain();g.gain.value=.05;s.connect(f);f.connect(g);g.connect(master);s.start();
  const o=AC.createOscillator(),og=AC.createGain();o.frequency.value=55;og.gain.value=.018;o.connect(og);og.connect(master);o.start();
  const r=AC.createBufferSource();r.buffer=noiseBuf;r.loop=true;const rf=AC.createBiquadFilter();rf.type='bandpass';rf.frequency.value=700;rf.Q.value=.8;
  rollGain=AC.createGain();rollGain.gain.value=0;r.connect(rf);rf.connect(rollGain);rollGain.connect(master);r.start();
}
// 전체 음량을 dur초에 걸쳐 to까지 부드럽게 바꾼다 (엔딩에서 소리를 서서히 끄는 데 쓴다)
function fadeMaster(to,dur){if(!AC||!master)return;const t=AC.currentTime;try{master.gain.cancelScheduledValues(t);master.gain.setValueAtTime(master.gain.value,t);master.gain.linearRampToValueAtTime(muted?0:to,t+dur);}catch(_){master.gain.value=muted?0:to;}
  if(rollGain&&to===0)rollGain.gain.value=0;}
function setMuted(m){muted=m;if(master)master.gain.value=m?0:.7;$('btnSound').textContent=m?'🔇':'🔊';}

/* ───────────────────────── 절차적 텍스처 ───────────────────────── */
function canvasTex(w,h,draw,{rep=null,srgb=true,aniso=8}={}){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=aniso;
  if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep[0],rep[1]);}return t;}
function drawWood(g,w,h,base,dark,light,n=260){
  g.fillStyle=`rgb(${base})`;g.fillRect(0,0,w,h);
  const gr=g.createLinearGradient(0,0,0,h);for(let i=0;i<=8;i++)gr.addColorStop(i/8,`rgba(${i%2?dark:light},${rr(.05,.22)})`);g.fillStyle=gr;g.fillRect(0,0,w,h);
  for(let i=0;i<n;i++){const y0=rnd()*h,f=rr(.004,.02),ph=rnd()*9,amp=rr(1,9),dr=rr(-.02,.02);
    g.strokeStyle=`rgba(${rnd()<.72?dark:light},${rr(.05,.3)})`;g.lineWidth=rr(.5,2.6);g.beginPath();
    for(let x=0;x<=w;x+=12){const y=y0+Math.sin(x*f+ph)*amp+x*dr;x?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();}
  for(let i=0;i<900;i++){g.fillStyle=`rgba(${dark},${rr(.1,.35)})`;g.fillRect(rnd()*w,rnd()*h,rr(3,14),1);}
}
const TEX={};
TEX.walnut=canvasTex(1024,512,(g,w,h)=>drawWood(g,w,h,'74,44,24','30,15,7','120,78,42'),{rep:[1,1]});
TEX.walnutB=canvasTex(512,256,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);for(let i=0;i<500;i++){g.strokeStyle=`rgba(${rnd()<.5?'0,0,0':'255,255,255'},${rr(.04,.2)})`;g.lineWidth=rr(.5,2);
  const y=rnd()*h;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(w*.3,y+rr(-6,6),w*.6,y+rr(-6,6),w,y+rr(-4,4));g.stroke();}},{rep:[1,1],srgb:false});
TEX.ebony=canvasTex(512,256,(g,w,h)=>drawWood(g,w,h,'30,20,14','8,5,3','58,38,24',160),{rep:[1,1]});
TEX.floor=canvasTex(1024,1024,(g,w,h)=>{const pw=128;for(let x=0;x<w;x+=pw){let y=-rnd()*400;while(y<h){const L=rr(300,560),b=[rr(58,84)|0,rr(34,48)|0,rr(18,26)|0];
    g.save();g.beginPath();g.rect(x,y,pw,L);g.clip();g.translate(x,y);g.rotate(0);
    g.fillStyle=`rgb(${b})`;g.fillRect(0,0,pw,L);
    for(let i=0;i<70;i++){g.strokeStyle=`rgba(${rnd()<.7?'20,10,4':'130,90,50'},${rr(.06,.28)})`;g.lineWidth=rr(.5,2);const xx=rnd()*pw;g.beginPath();g.moveTo(xx,0);
      g.bezierCurveTo(xx+rr(-5,5),L*.3,xx+rr(-5,5),L*.6,xx+rr(-4,4),L);g.stroke();}
    g.restore();g.fillStyle='rgba(0,0,0,.75)';g.fillRect(x,y+L-2,pw,3);y+=L;}
    g.fillStyle='rgba(0,0,0,.8)';g.fillRect(x,0,2.5,h);}
  const v=g.createRadialGradient(w/2,h/2,100,w/2,h/2,w*.75);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.25)');g.fillStyle=v;g.fillRect(0,0,w,h);},{rep:[3,3]});
TEX.wall=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#1d3a36';g.fillRect(0,0,w,h);
  for(let i=0;i<5000;i++){g.fillStyle=`rgba(${rnd()<.5?'0,0,0':'120,170,150'},${rr(.02,.08)})`;g.fillRect(rnd()*w,rnd()*h,1.5,rr(2,8));}
  const motif=(cx,cy,s)=>{g.save();g.translate(cx,cy);g.scale(s,s);g.strokeStyle='rgba(205,170,95,.34)';g.fillStyle='rgba(120,175,150,.16)';g.lineWidth=2.2;
    for(const m of [1,-1]){g.save();g.scale(m,1);g.beginPath();g.moveTo(0,-70);g.bezierCurveTo(46,-52,56,-8,0,26);g.bezierCurveTo(30,34,44,58,0,84);g.stroke();
      g.beginPath();g.moveTo(0,-40);g.bezierCurveTo(22,-30,26,-6,0,10);g.closePath();g.fill();g.stroke();
      g.beginPath();g.arc(34,44,7,0,TAU);g.stroke();g.restore();}
    g.beginPath();g.arc(0,-84,6,0,TAU);g.fill();g.stroke();g.beginPath();g.moveTo(0,-104);g.lineTo(9,-92);g.lineTo(0,-80);g.lineTo(-9,-92);g.closePath();g.stroke();g.restore();};
  for(let j=-1;j<3;j++)for(let i=-1;i<3;i++){motif(i*256+128,j*256+128,1);motif(i*256,j*256,.72);}
  g.strokeStyle='rgba(205,170,95,.12)';g.lineWidth=1;for(let x=0;x<w;x+=64){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}},{rep:[5,2.6]});
TEX.plaster=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#2a2622';g.fillRect(0,0,w,h);for(let i=0;i<3000;i++){g.fillStyle=`rgba(${rnd()<.5?'0,0,0':'255,240,220'},${rr(.02,.07)})`;g.beginPath();g.arc(rnd()*w,rnd()*h,rr(1,6),0,TAU);g.fill();}},{rep:[4,4]});
TEX.brushed=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#8c8c8c';g.fillRect(0,0,w,h);for(let i=0;i<4200;i++){const v=rnd()<.5?40:215;g.strokeStyle=`rgba(${v},${v},${v},${rr(.05,.25)})`;g.lineWidth=rr(.4,1.4);
  const y=rnd()*h,x=rnd()*w,L=rr(40,300);g.beginPath();g.moveTo(x,y);g.lineTo(x+L,y+rr(-1.5,1.5));g.stroke();}
  for(let i=0;i<120;i++){g.fillStyle=`rgba(255,255,255,${rr(.03,.1)})`;g.beginPath();g.arc(rnd()*w,rnd()*h,rr(4,30),0,TAU);g.fill();}},{rep:[1,1],srgb:false});
TEX.rug=canvasTex(1024,1024,(g,w,h)=>{const c=w/2;const ring=(r,col)=>{g.fillStyle=col;g.beginPath();g.arc(c,c,r,0,TAU);g.fill();};
  ring(510,'#3b0d10');ring(488,'#b08a4a');ring(478,'#541318');ring(430,'#1b2a3a');ring(420,'#b08a4a');ring(412,'#6a1a1e');
  for(let k=0;k<3;k++){const R=[452,300,170][k],n=[36,24,12][k];for(let i=0;i<n;i++){const a=i/n*TAU;g.save();g.translate(c+Math.cos(a)*R,c+Math.sin(a)*R);g.rotate(a);
    g.fillStyle=i%2?'#c9a25a':'#22384a';g.beginPath();g.moveTo(0,-16);g.lineTo(13,0);g.lineTo(0,16);g.lineTo(-13,0);g.closePath();g.fill();g.fillStyle='#3b0d10';g.beginPath();g.arc(0,0,4,0,TAU);g.fill();g.restore();}}
  g.strokeStyle='#b08a4a';g.lineWidth=5;for(const r of [360,240,110]){g.beginPath();g.arc(c,c,r,0,TAU);g.stroke();}
  for(let i=0;i<16;i++){const a=i/16*TAU;g.save();g.translate(c,c);g.rotate(a);g.strokeStyle='rgba(201,162,90,.8)';g.lineWidth=3;g.beginPath();g.moveTo(0,120);g.bezierCurveTo(40,170,-40,200,0,235);g.stroke();g.restore();}
  for(let i=0;i<26000;i++){g.fillStyle=`rgba(${rnd()<.5?'0,0,0':'255,220,180'},${rr(.03,.1)})`;g.fillRect(rnd()*w,rnd()*h,2,2);}});

/* ───────────────────────── 재질 ───────────────────────── */
const P=(o)=>new THREE.MeshPhysicalMaterial(o),St=(o)=>new THREE.MeshStandardMaterial(o);
const MAT={
  brass:St({color:0xc9a155,metalness:1,roughness:.62,roughnessMap:TEX.brushed,envMapIntensity:.95}),
  brassB:St({color:0xe6c172,metalness:1,roughness:.36,roughnessMap:TEX.brushed,envMapIntensity:1.1}),
  brassD:St({color:0x7d5f2e,metalness:1,roughness:.8,roughnessMap:TEX.brushed,envMapIntensity:.7}),
  copper:St({color:0xb5673e,metalness:1,roughness:.55,roughnessMap:TEX.brushed,envMapIntensity:.9}),
  steel:St({color:0xb4b8be,metalness:1,roughness:.5,roughnessMap:TEX.brushed,envMapIntensity:.75}),
  chrome:St({color:0xdfe3e8,metalness:1,roughness:.08,envMapIntensity:1.0}),
  iron:St({color:0x232528,metalness:.9,roughness:.85,roughnessMap:TEX.brushed,envMapIntensity:.6}),
  walnut:P({map:TEX.walnut,bumpMap:TEX.walnutB,bumpScale:.6,roughness:.5,clearcoat:.35,clearcoatRoughness:.35,envMapIntensity:.35}),
  ebony:P({map:TEX.ebony,roughness:.4,clearcoat:.5,clearcoatRoughness:.25,envMapIntensity:.4}),
  black:St({color:0x040404,roughness:1,metalness:0,envMapIntensity:0}),
  velvet:P({color:0x3a0a10,roughness:1,sheen:.8,sheenColor:new THREE.Color(0x8a2a3c),sheenRoughness:.6,envMapIntensity:.04,side:THREE.DoubleSide}),
  velvetIn:P({color:0x2c080c,roughness:1,sheen:.7,sheenColor:new THREE.Color(0x7a2434),sheenRoughness:.6,envMapIntensity:.02,side:THREE.BackSide}),
  glass:P({color:0xffffff,metalness:0,roughness:.03,transparent:true,opacity:.09,envMapIntensity:.42,depthWrite:false,side:THREE.DoubleSide}),
  paper:St({color:0xd9c9a2,roughness:.95,envMapIntensity:.05}),
  hit:new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),
};
const gemMat=(c)=>P({color:c,emissive:c,emissiveIntensity:1.6,roughness:.08,metalness:0,clearcoat:1,envMapIntensity:1.5,flatShading:true});

/* ───────────────────────── 지오메트리 헬퍼 ───────────────────────── */
function M(geo,mat,parent,x=0,y=0,z=0,sh=true){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=sh;m.receiveShadow=true;if(parent)parent.add(m);return m;}
function put(o,p,x=0,y=0,z=0){o.position.set(x,y,z);p.add(o);return o;}
function G(parent,x=0,y=0,z=0){const g=new THREE.Group();g.position.set(x,y,z);if(parent)parent.add(g);return g;}
const rbox=(w,h,d,r=.006,s=3)=>new RoundedBoxGeometry(w,h,d,s,Math.min(r,Math.min(w,h,d)*.49));
const cyl=(r1,r2,h,s=40)=>new THREE.CylinderGeometry(r1,r2,h,s);
const sph=(r,s=32)=>new THREE.SphereGeometry(r,s,Math.max(8,s>>1));
const tor=(R,r,s=14,t=56)=>new THREE.TorusGeometry(R,r,s,t);
const lathe=(pts,seg=56)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),seg);
const EXT=(shape,d,bev=.0012,cs=28)=>new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:bev>0,bevelThickness:bev,bevelSize:bev,bevelSegments:2,curveSegments:cs});
function rrectPath(p,x,y,w,h,r){p.moveTo(x+r,y);p.lineTo(x+w-r,y);p.absarc(x+w-r,y+r,r,-PI/2,0,false);p.lineTo(x+w,y+h-r);p.absarc(x+w-r,y+h-r,r,0,PI/2,false);
  p.lineTo(x+r,y+h);p.absarc(x+r,y+h-r,r,PI/2,PI,false);p.lineTo(x,y+r);p.absarc(x+r,y+r,r,PI,PI*1.5,false);return p;}
function rrectHole(x,y,w,h,r){const p=new THREE.Path();p.moveTo(x+r,y);p.absarc(x+r,y+r,r,PI*1.5,PI,true);p.lineTo(x,y+h-r);p.absarc(x+r,y+h-r,r,PI,PI/2,true);
  p.lineTo(x+w-r,y+h);p.absarc(x+w-r,y+h-r,r,PI/2,0,true);p.lineTo(x+w,y+r);p.absarc(x+w-r,y+r,r,0,-PI/2,true);p.closePath();return p;}
function gearGeo(r,N,th,hole=.005,lite=0){
  const m=2*r/N,r0=r-1.1*m,r1=r+.9*m,s=TAU/N,sh=new THREE.Shape();
  for(let i=0;i<N;i++){const a=i*s;[[r0,-.30],[r1,-.13],[r1,.13],[r0,.30]].forEach(([R,k],j)=>{const x=R*Math.cos(a+k*s),y=R*Math.sin(a+k*s);(i||j)?sh.lineTo(x,y):sh.moveTo(x,y);});}
  sh.closePath();const h=new THREE.Path();h.absarc(0,0,hole,0,TAU,true);sh.holes.push(h);
  for(let k=0;k<lite;k++){const a=(k+.5)/lite*TAU,R=r0*.6,q=r0*.2,p=new THREE.Path();p.absarc(R*Math.cos(a),R*Math.sin(a),q,0,TAU,true);sh.holes.push(p);}
  const g=EXT(sh,th,.0007,18);g.translate(0,0,-th/2);return g;}
function gearMesh(r,N,th,mat,lite=0){const g=new THREE.Group();M(gearGeo(r,N,th,.0045,lite),mat,g);
  const hub=M(tor(.009,.0028,10,28),MAT.brassB,g,0,0,th/2);hub.castShadow=false;const rim=M(tor(r-2.6*(2*r/N),.0016,8,48),mat,g,0,0,th/2);rim.castShadow=false;return g;}
function sectorGeo(rIn,rOut,gap,depth,bev=.001){const sh=new THREE.Shape();const a0=PI/2+gap/2,a1=PI/2-gap/2+TAU;
  sh.absarc(0,0,rOut,a0,a1,false);sh.absarc(0,0,rIn,a1,a0,true);sh.closePath();return EXT(sh,depth,bev,64);}
function screw(parent,x,y,z,r=.005,mat=MAT.brassB){const g=G(parent,x,y,z);const h=M(cyl(r,r,.003,18),mat,g);h.rotation.x=PI/2;h.castShadow=false;
  const s=M(rbox(r*1.7,r*.28,.0012,.0003,1),MAT.iron,g,0,0,.0012,false);g.rotation.z=rnd()*PI;return g;}
function label(text,w=256,h=64,font='28px serif',fg='#2b1c08',bg=null){return canvasTex(w,h,(g)=>{if(bg){g.fillStyle=bg;g.fillRect(0,0,w,h);}g.fillStyle=fg;g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillText(text,w/2,h/2);});}
function plaque(w,h,draw,pxPerM=2400,mat={}){ // 음각 황동 명판
  const tex=canvasTex(Math.round(w*pxPerM),Math.round(h*pxPerM),(g,W,H)=>{g.fillStyle='#c7a660';g.fillRect(0,0,W,H);
    for(let i=0;i<W*H/400;i++){g.strokeStyle=`rgba(${rnd()<.5?'90,60,20':'255,235,180'},${rr(.05,.16)})`;g.beginPath();const y=rnd()*H,x=rnd()*W;g.moveTo(x,y);g.lineTo(x+rr(10,90),y);g.stroke();}
    g.strokeStyle='#3a2508';g.fillStyle='#3a2508';g.lineWidth=Math.max(2,W/170);g.lineJoin='round';g.lineCap='round';
    g.strokeRect(W*.02,W*.02,W-W*.04,H-W*.04);draw(g,W,H);});
  const m=new THREE.Mesh(rbox(w,h,.004,.0015,2),[MAT.brass,MAT.brass,MAT.brass,MAT.brass,St({map:tex,metalness:.85,roughness:.5,envMapIntensity:.7,...mat}),MAT.brass]);
  m.castShadow=true;m.receiveShadow=true;return m;}

/* ───────────────────────── 상호작용 레지스트리 ───────────────────────── */
const IT={};const pickSet=new Set();let pickList=[];
function reg(id,obj,def){const it=Object.assign({id,obj},def);IT[id]=it;
  obj.traverse(o=>{if(o.isMesh){o.userData.it=it;pickSet.add(o);}});pickList=[...pickSet];return it;}
function hitProxy(parent,geo,x=0,y=0,z=0){const m=new THREE.Mesh(geo,MAT.hit);m.position.set(x,y,z);parent.add(m);return m;}
const visibleDeep=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};
const _inv=new THREE.Matrix4(),_o=V3(),_d=V3();
function rayLocal(ray,obj,z=0){ // obj 로컬 좌표계의 z=z 평면과 교점
  obj.updateWorldMatrix(true,false);_inv.copy(obj.matrixWorld).invert();_o.copy(ray.origin).applyMatrix4(_inv);_d.copy(ray.direction).transformDirection(_inv);
  if(Math.abs(_d.z)<1e-6)return null;const t=(z-_o.z)/_d.z;if(t<0)return null;return {x:_o.x+_d.x*t,y:_o.y+_d.y*t};}

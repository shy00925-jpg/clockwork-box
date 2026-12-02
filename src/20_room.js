/* ───────────────────────── 퍼즐 상수 ───────────────────────── */
const GEAR={gearS:{r:.035,N:14,name:'작은 톱니바퀴'},gearM:{r:.05,N:20,name:'중간 톱니바퀴'},gearL:{r:.07,N:28,name:'큰 톱니바퀴'}};
const GP=(()=>{const p=[[-.16,-.13]];const add=(d,a)=>{const q=p[p.length-1];p.push([q[0]+d*Math.cos(a*DEG),q[1]+d*Math.sin(a*DEG)]);};
  add(.09,60);add(.12,20);add(.105,50);add(.075,-10);return p;})();   // 구동축, 빈 축 3개, 출력축
const GFIX_R=.04,GFIX_N=16;
// 열쇠 도안은 게임을 켤 때마다 새로 정해진다 (날 네 개, 눈금 0~3, 서로 다른 값이 셋 이상)
const KEY_TARGET=(()=>{for(;;){const t=[0,0,0,0].map(()=>Math.floor(Math.random()*4));if(new Set(t).size>=3)return t;}})();
// 고리 연동표: k번 고리를 돌리면 [고리, 방향]들이 함께 돈다 (0 = 가장 안쪽 … 2 = 가장 바깥)
//   첫째→둘째(같은 쪽) · 둘째→셋째(같은 쪽) · 셋째→둘째(같은 쪽)·첫째(반대쪽)  — 서로 물려 있어 한 고리씩 차례로 맞출 수 없다
const RING_LINK=[[[0,1],[1,1]],[[1,1],[2,1]],[[2,1],[1,1],[0,-1]]],RING_N=RING_LINK.length,RING_STATES=8**RING_N;
const ringMove=(s,k,d)=>{const n=s.slice();for(const [r,sg] of RING_LINK[k])n[r]=(((n[r]+sg*d)%8)+8)%8;return n;};
const ringEnc=s=>s.reduce((a,v,i)=>a|v<<(3*i),0),ringDec=c=>Array.from({length:RING_N},(_,i)=>c>>(3*i)&7);
function solveRings(start){const prev=new Int32Array(RING_STATES).fill(-1),op=new Int8Array(RING_STATES),s0=ringEnc(start);prev[s0]=s0;let q=[s0];   // 너비 우선 탐색: 최단 회전 순서
  while(q.length){const nq=[];for(const c of q){if(c===0){const p=[];let x=c;while(x!==s0){p.unshift([op[x]>>1,op[x]&1?-1:1]);x=prev[x];}return p;}
    const s=ringDec(c);for(let k=0;k<RING_N;k++)for(const d of [1,-1]){const n=ringEnc(ringMove(s,k,d));if(prev[n]<0){prev[n]=c;op[n]=k<<1|(d<0?1:0);nq.push(n);}}}q=nq;}return null;}
function ringReach(){const seen=new Uint8Array(RING_STATES);seen[0]=1;let q=[0],n=1;while(q.length){const nq=[];for(const c of q){const s=ringDec(c);for(let k=0;k<RING_N;k++)for(const d of [1,-1]){const m=ringEnc(ringMove(s,k,d));if(!seen[m]){seen[m]=1;n++;nq.push(m);}}}q=nq;}return n;}
const RING_INIT=(()=>{for(let i=0;i<300;i++){const s=Array.from({length:RING_N},()=>1+Math.floor(Math.random()*7)),p=solveRings(s);if(p&&p.length>=6&&p.length<=10)return s;}return [3,6,5];})();
const SLIDE_N=6;                               // 빗장 판 한 변의 칸 수 (붉은 빗장은 위에서 셋째 줄, 오른쪽 출구로 나간다)
const SLIDE_INIT=[["K","h",2,0,2],["A","v",4,0,2],["B","v",2,3,2],["C","v",4,5,2],["D","v",2,4,2],["E","v",1,5,2],["F","v",0,0,2],["G","v",0,2,2],["H","h",5,1,2],["I","h",4,1,2],["J","h",1,3,2],["L","v",4,3,2]]; // id, 가로(h)/세로(v), 행, 열, 길이
const MAZE={Ro:.185,rings:[{R:.14,gap:180},{R:.095,gap:20},{R:.05,gap:200}],radials:[{a:90,r0:.14,r1:.185},{a:270,r0:.095,r1:.14},{a:110,r0:.05,r1:.095}],
  gapW:.042,wall:.003,ball:.008,hole:.012,start:[.1625,0]};

/* ───────────────────────── 방 ───────────────────────── */
const room=G(scene);
const obstacles=[]; // {x0,x1,z0,z1} 또는 {cx,cz,r}
{
  const floor=M(new THREE.PlaneGeometry(6,6),P({map:TEX.floor,roughness:.42,clearcoat:.25,clearcoatRoughness:.5,envMapIntensity:.3}),room,0,0,0,false);floor.rotation.x=-PI/2;
  const rug=M(new THREE.CircleGeometry(1.65,72),St({map:TEX.rug,roughness:1,envMapIntensity:.03}),room,0,.004,0,false);rug.rotation.x=-PI/2;
  const ceil=M(new THREE.PlaneGeometry(6,6),St({map:TEX.plaster,roughness:1,envMapIntensity:.02}),room,0,3.2,0,false);ceil.rotation.x=PI/2;
  for(const z of [-2,0,2]){const b=M(rbox(6,.16,.2,.015),MAT.ebony,room,0,3.13,z,false);b.receiveShadow=false;}
  const wallMat=St({map:TEX.wall,roughness:.92,envMapIntensity:.06});
  const wains=P({map:TEX.walnut,roughness:.55,clearcoat:.2,envMapIntensity:.18,color:0x8a7260});
  for(let i=0;i<4;i++){const g=G(room);g.rotation.y=i*PI/2;const door=i===2;   // i=2: 남쪽 벽 — 문 자리를 뚫어 둔다
    if(door){const sh=new THREE.Shape();sh.moveTo(-3,0);sh.lineTo(3,0);sh.lineTo(3,3.2);sh.lineTo(-3,3.2);sh.closePath();
      const h=new THREE.Path();h.moveTo(-.56,0);h.lineTo(-.56,2.26);h.lineTo(.56,2.26);h.lineTo(.56,0);h.closePath();sh.holes.push(h);
      const ge=new THREE.ShapeGeometry(sh),uv=ge.attributes.uv,ps=ge.attributes.position;for(let k=0;k<uv.count;k++)uv.setXY(k,(ps.getX(k)+3)/6,ps.getY(k)/3.2);
      M(ge,wallMat,g,0,0,-3,false);}
    else M(new THREE.PlaneGeometry(6,3.2),wallMat,g,0,1.6,-3,false);
    for(const [cx,w] of (door?[[-1.8,2.4],[1.8,2.4]]:[[0,6]])){
      M(rbox(w,1.0,.03,.004,1),wains,g,cx,.5,-2.985,false);M(rbox(w,.06,.07,.02),MAT.ebony,g,cx,1.02,-2.97,false);M(rbox(w,.14,.05,.012),MAT.ebony,g,cx,.07,-2.975,false);}
    M(rbox(6,.12,.12,.03),MAT.ebony,g,0,3.14,-2.95,false);
    for(let k=0;k<8;k++){if(door&&(k===3||k===4))continue;M(rbox(.56,.66,.02,.012),wains,g,-2.625+k*.75,.54,-2.965,false);}
  }
  // 창 (동쪽 벽) + 달빛
  const win=G(room,2.985,1.8,1.25);win.rotation.y=-PI/2;
  M(new THREE.PlaneGeometry(.96,1.46),new THREE.MeshBasicMaterial({color:0x3a5a8c}),win,0,0,-.012,false);
  const fr=MAT.ebony;M(rbox(1.16,.1,.08,.02),fr,win,0,.78,0);M(rbox(1.2,.08,.14,.02),fr,win,0,-.78,.02);M(rbox(.1,1.6,.08,.02),fr,win,-.53,0,0);M(rbox(.1,1.6,.08,.02),fr,win,.53,0,0);
  M(rbox(.035,1.5,.04,.01),fr,win,0,0,0);M(rbox(1.0,.035,.04,.01),fr,win,0,.2,0);M(rbox(1.0,.035,.04,.01),fr,win,0,-.3,0);
  M(rbox(1.0,1.5,.006,.001,1),MAT.glass,win,0,0,.012,false);
  M(rbox(1.24,.035,.24,.012),fr,win,0,-.735,.07);                                   // 넓은 창턱
  reg('windowSill',hitProxy(win,rbox(1.0,1.36,.02,.004,1),0,.06,.0),{view:'window',label:'달빛 드는 창가',click(){toast('창밖은 깊은 밤이다. 달빛이 창턱 위를 비추고 있다.');}});
  {const gs=gearMesh(GEAR.gearS.r,GEAR.gearS.N,.012,MAT.brassB,5);gs.position.set(.2,-.709,.09);gs.rotation.set(-PI/2,0,.4);win.add(gs);regPickup('gearS',gs,'window',null,.045);}
  const moon=new THREE.SpotLight(0x8fb0ff,30,14,.21,.45,1.2);moon.position.set(7.2,4.6,2.6);moon.target.position.set(-.6,0,.2);
  moon.castShadow=true;moon.shadow.mapSize.set(1024,1024);moon.shadow.camera.near=3;moon.shadow.camera.far=13;moon.shadow.bias=-.0004;scene.add(moon,moon.target);
}
/* 조명 */
const hemi=new THREE.HemisphereLight(0x8fa6c8,0x2a1a0c,.32);scene.add(hemi);
const lampG=G(scene,0,2.42,0);
{
  M(cyl(.004,.004,.8,8),MAT.iron,lampG,0,.4,0,false);
  M(lathe([[.0,.09],[.03,.09],[.04,.07],[.06,.05],[.2,-.02],[.215,-.035],[.21,-.04],[.19,-.03],[.055,.035],[.0,.04]]),P({color:0x0e3a2b,roughness:.25,metalness:.2,clearcoat:1,side:THREE.DoubleSide,envMapIntensity:.8}),lampG);
  M(tor(.213,.006,10,64),MAT.brassB,lampG,0,-.037,0).rotation.x=PI/2;
  M(lathe([[0,.12],[.018,.118],[.03,.1],[.03,.088],[0,.088]]),MAT.brassB,lampG);
  const bulb=M(sph(.035,20),new THREE.MeshBasicMaterial({color:0xffe2a8}),lampG,0,0,0,false);
}
const keyLight=new THREE.SpotLight(0xffd9a0,8.5,9,.78,.75,1.6);keyLight.position.set(0,2.4,0);keyLight.target.position.set(0,0,0);
keyLight.castShadow=true;keyLight.shadow.mapSize.set(2048,2048);keyLight.shadow.camera.near=.4;keyLight.shadow.camera.far=3.2;keyLight.shadow.bias=-.00025;keyLight.shadow.normalBias=.004;keyLight.shadow.radius=3;
scene.add(keyLight,keyLight.target);
const fillA=new THREE.PointLight(0xffb878,3.6,6,1.6);fillA.position.set(0,1.75,2.2);scene.add(fillA);     // 큐브 정면 보조광
/* 벽등 */
function sconce(x,y,z,ry){const g=G(scene,x,y,z);g.rotation.y=ry;M(lathe([[0,0],[.06,0],[.066,.006],[.05,.014],[.02,.02],[0,.02]],32),MAT.brass,g).rotation.x=PI/2;
  const arm=M(new THREE.TorusGeometry(.07,.008,10,24,PI/2),MAT.brassB,g,0,.0,.09);arm.rotation.set(0,PI/2,PI);
  M(lathe([[0,0],[.03,0],[.045,.012],[.05,.03],[.046,.034],[.03,.018],[0,.014]],28),MAT.brassB,g,0,.07,.09);
  M(sph(.05,24),new THREE.MeshBasicMaterial({color:0xffd9a0}),g,0,.135,.09,false).scale.set(1,1.25,1);
  const l=new THREE.PointLight(0xffb468,2.6,5.5,1.7);l.position.set(0,.14,.16);g.add(l);return g;}
sconce(2.97,1.95,-.35,-PI/2);sconce(.15,1.95,-2.97,0);sconce(-2.97,2.05,1.35,PI/2);sconce(1.25,1.95,2.97,PI);
/* 떠다니는 먼지 */
const dust=(()=>{const n=420,pos=new Float32Array(n*3),ph=[];for(let i=0;i<n;i++){const a=rnd()*TAU,r=Math.sqrt(rnd())*1.5,y=rr(.3,2.4);pos[i*3]=Math.cos(a)*r;pos[i*3+1]=y;pos[i*3+2]=Math.sin(a)*r;ph.push(rnd()*TAU);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const p=new THREE.Points(g,new THREE.PointsMaterial({color:0xffe0a8,size:.0045,transparent:true,opacity:.13,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(p);p.userData.ph=ph;return p;})();

/* ───────────────────────── 받침 탁자 ───────────────────────── */
const pedestal=G(scene);
{
  M(lathe([[0,0],[.34,0],[.35,.02],[.33,.05],[.2,.075],[.12,.11],[.085,.2],[.07,.32],[.095,.4],[.1,.44],[.07,.5],[.06,.62],[.09,.7],[.2,.745],[.4,.76],[.4,.765],[0,.765]],72),MAT.walnut,pedestal);
  M(lathe([[0,.765],[.44,.765],[.455,.775],[.455,.795],[.44,.805],[0,.805]],96),P({map:TEX.ebony,roughness:.6,clearcoat:.15,clearcoatRoughness:.5,envMapIntensity:.12}),pedestal);
  M(tor(.452,.008,12,96),MAT.brassB,pedestal,0,.785,0).rotation.x=PI/2;
  M(lathe([[0,.805],[.31,.805],[.325,.812],[.325,.83],[.3,.84],[0,.84]],96),MAT.brass,pedestal);
  for(let i=0;i<24;i++){const a=i/24*TAU;M(sph(.006,10),MAT.brassB,pedestal,Math.cos(a)*.312,.836,Math.sin(a)*.312,false);}
  obstacles.push({cx:0,cz:0,r:.74});
}

/* ───────────────────────── 책상 (서쪽 벽) ───────────────────────── */
const desk=G(scene,-2.55,0,-.3);const deskS={open:0,target:0};
{
  const dtop=M(rbox(.74,.05,1.56,.012),MAT.walnut,desk,0,.79,0);
  M(rbox(.66,.012,1.48,.004),P({color:0x0f2f24,roughness:.9,sheen:.6,sheenColor:new THREE.Color(0x2f7f5f),envMapIntensity:.05}),dtop,0,.027,0,false);
  reg('deskTop',dtop,{view:'desk',label:'책상',click(){}});
  const leg=lathe([[0,0],[.02,0],[.026,.03],[.02,.06],[.03,.2],[.036,.38],[.026,.46],[.04,.5],[.04,.56],[.034,.6],[.034,.77],[0,.77]],28);
  for(const [x,z] of [[-.31,-.72],[.31,-.72],[-.31,.72],[.31,.72]])M(leg,MAT.walnut,desk,x,0,z);
  M(rbox(.62,.14,.03,.006),MAT.walnut,desk,0,.695,-.72);M(rbox(.62,.14,.03,.006),MAT.walnut,desk,0,.695,.72);M(rbox(.03,.14,1.44,.006),MAT.walnut,desk,-.31,.695,0);
  // 서랍이 들어가는 앞판 (서랍 구멍 제외)
  M(rbox(.03,.14,.42,.006),MAT.walnut,desk,.31,.695,-.49);M(rbox(.03,.14,.42,.006),MAT.walnut,desk,.31,.695,.49);M(rbox(.03,.02,.56,.004),MAT.walnut,desk,.31,.755,0);
  // 탁상 램프
  const lp=G(desk,-.14,.823,-.52);
  M(lathe([[0,0],[.075,0],[.08,.008],[.07,.018],[.03,.03],[.014,.05],[.011,.3],[.016,.31],[0,.31]],40),MAT.brass,lp);
  const arm=M(cyl(.007,.007,.2,12),MAT.brass,lp,.06,.335,0);arm.rotation.z=PI/2*.72;
  const shade=M(new THREE.CapsuleGeometry(.05,.2,10,28),P({color:0x0d5a3c,roughness:.12,transparent:true,opacity:.88,emissive:0x1b7a4c,emissiveIntensity:.7,clearcoat:1,envMapIntensity:1}),lp,.15,.36,0);shade.rotation.x=PI/2;shade.scale.set(1,1,.62);
  M(tor(.05,.004,8,30),MAT.brassB,lp,.15,.36,.125,false).scale.set(1,.62,1);M(tor(.05,.004,8,30),MAT.brassB,lp,.15,.36,-.125,false).scale.set(1,.62,1);
  const dl=new THREE.PointLight(0xffc98a,1.5,3.2,1.8);dl.position.set(.15,.3,0);lp.add(dl);
  // 책 더미, 잉크병, 돋보기
  const bk=(w,h,d,c,x,y,z,ry)=>{const b=M(rbox(w,h,d,.004),St({color:c,roughness:.7,envMapIntensity:.15}),desk,x,y,z);b.rotation.y=ry;M(rbox(w*.94,h*.8,d*.98,.002,1),MAT.paper,b,.008,0,0,false);return b;};
  bk(.2,.035,.27,0x5a1a1a,-.1,.842,.5,.1);bk(.18,.03,.25,0x1f3b57,-.09,.875,.5,-.12);bk(.16,.028,.22,0x3d2c12,-.1,.904,.49,.3);
  M(lathe([[0,0],[.028,0],[.03,.004],[.03,.035],[.012,.047],[.012,.058],[.016,.06],[.016,.066],[0,.066]],28),P({color:0x101a3a,roughness:.05,transmission:0,metalness:.1,clearcoat:1,envMapIntensity:1.3}),desk,.2,.823,-.33);
  const mg=G(desk,.14,.83,.2);mg.rotation.set(-PI/2,0,.6);M(tor(.045,.005,10,40),MAT.brassB,mg);M(cyl(.043,.043,.003,40),MAT.glass,mg,0,0,0,false).rotation.x=PI/2;
  const mh=M(lathe([[0,0],[.008,0],[.011,.03],[.008,.09],[0,.092]],16),MAT.ebony,mg,0,-.14,0);
  // 편지
  const letter=M(rbox(.19,.002,.26,.0008,1),MAT.paper,desk,.12,.825,.02,false);letter.rotation.y=.25;
  const lt=M(new THREE.PlaneGeometry(.17,.24),new THREE.MeshBasicMaterial({map:canvasTex(256,360,(g,w,h)=>{g.fillStyle='#d9c9a2';g.fillRect(0,0,w,h);g.fillStyle='rgba(40,28,12,.75)';for(let i=0;i<19;i++)g.fillRect(22,30+i*16,(i%6==5?90:rr(170,212)),2);}),toneMapped:true}),letter,0,.0013,0,false);lt.rotation.x=-PI/2;
  reg('letter',letter,{view:'desk',label:'편지',click(){showLetter();}});
  // 서랍
  const dr=G(desk,.08,.69,0);deskS.g=dr;
  M(rbox(.46,.008,.5,.002,1),MAT.walnut,dr,0,-.05,0);M(rbox(.46,.1,.012,.003,1),MAT.walnut,dr,0,0,-.25);M(rbox(.46,.1,.012,.003,1),MAT.walnut,dr,0,0,.25);M(rbox(.012,.1,.5,.003,1),MAT.walnut,dr,-.225,0,0);
  M(rbox(.44,.004,.48,.001,1),MAT.velvet,dr,0,-.044,0,false);
  const dfront=M(rbox(.03,.115,.55,.008),MAT.walnut,dr,.235,0,0);
  const pull=M(tor(.035,.007,12,30,PI),MAT.brassB,dr,.255,0,0);pull.rotation.set(PI/2,0,-PI/2);pull.geometry=new THREE.TorusGeometry(.035,.007,12,30,PI);
  M(rbox(.004,.05,.12,.002,1),MAT.brass,dr,.251,0,0,false);
  reg('deskDrawer',dr,{view:'desk',label:'책상 서랍',click(){setDrawer(deskS.target>0.1?0:1);},
    dragStart(){this.s0=deskS.open;},drag(ray,ev,dx,dy){deskS.open=deskS.target=clamp(this.s0+dy*.0035+dx*.002,0,1);},dragEnd(moved){if(moved){deskS.target=deskS.open>.45?1:0;SFX.wood();if(deskS.target)progress('drawer');}}});
  function setDrawer(v){deskS.target=v;SFX.wood();if(v)progress('drawer');}
  desk.userData.setDrawer=setDrawer;
  // 물건: 작은 톱니(책상 위), 큰 톱니(서랍 속)
  const gl=gearMesh(GEAR.gearL.r,GEAR.gearL.N,.012,MAT.brass,6);gl.position.set(-.02,-.034,.05);gl.rotation.set(-PI/2,0,.2);dr.add(gl);
  regPickup('gearL',gl,'desk',()=>deskS.open>.55,.07);
  obstacles.push({x0:-3.2,x1:-2.0,z0:-1.25,z1:.65});
  // 벽 그림: 달밤의 시계탑 (장식)
  const bp=G(scene,-2.972,1.66,-.3);bp.rotation.y=PI/2;
  M(rbox(1.0,.7,.03,.008),MAT.ebony,bp,0,0,0);M(rbox(.94,.64,.012,.004),MAT.brass,bp,0,0,.012,false);
  const bpt=canvasTex(1024,680,(g,w,h)=>{
    const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#070d24');sky.addColorStop(.45,'#1b2f5e');sky.addColorStop(.78,'#5b5486');sky.addColorStop(1,'#b98a7a');g.fillStyle=sky;g.fillRect(0,0,w,h);
    for(let i=0;i<260;i++){g.fillStyle=`rgba(255,245,220,${rr(.25,.95)})`;const s=rr(.6,2.1);g.fillRect(rnd()*w,rnd()*h*.6,s,s);}
    const mx=w*.76,my=h*.24;const mg=g.createRadialGradient(mx,my,10,mx,my,230);mg.addColorStop(0,'rgba(255,244,205,.75)');mg.addColorStop(.25,'rgba(255,236,190,.22)');mg.addColorStop(1,'rgba(255,236,190,0)');g.fillStyle=mg;g.fillRect(0,0,w,h);
    g.fillStyle='#fff3cf';g.beginPath();g.arc(mx,my,46,0,TAU);g.fill();g.fillStyle='rgba(190,170,130,.35)';for(const [a,b,c] of [[-14,-10,10],[12,8,7],[-4,18,6],[18,-16,5]]){g.beginPath();g.arc(mx+a,my+b,c,0,TAU);g.fill();}
    for(let k=0;k<5;k++){g.fillStyle=`rgba(230,225,245,${.07+k*.012})`;g.beginPath();const y=rr(.12,.5)*h,x=rr(0,.8)*w;g.ellipse(x,y,rr(120,260),rr(10,24),0,0,TAU);g.fill();}
    const hill=(base,amp,col,seed)=>{g.fillStyle=col;g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=16)g.lineTo(x,base+Math.sin(x*.006+seed)*amp+Math.sin(x*.017+seed*2)*amp*.4);g.lineTo(w,h);g.closePath();g.fill();};
    hill(h*.66,26,'#3b3a66',1);hill(h*.73,22,'#2a2a4e',3.1);
    // 시계탑
    const tx=w*.33,tb=h*.86,tw=92,th=400;g.fillStyle='#131326';g.fillRect(tx-tw/2,tb-th,tw,th);g.beginPath();g.moveTo(tx-tw/2-12,tb-th);g.lineTo(tx,tb-th-130);g.lineTo(tx+tw/2+12,tb-th);g.closePath();g.fill();
    g.fillRect(tx-2,tb-th-170,4,44);g.fillRect(tx-tw/2-10,tb-th+96,tw+20,10);
    const dg=g.createRadialGradient(tx,tb-th+50,4,tx,tb-th+50,80);dg.addColorStop(0,'rgba(255,220,140,.95)');dg.addColorStop(.42,'rgba(255,205,120,.9)');dg.addColorStop(.45,'rgba(255,190,100,.28)');dg.addColorStop(1,'rgba(255,190,100,0)');g.fillStyle=dg;g.fillRect(tx-90,tb-th-40,180,180);
    g.strokeStyle='#131326';g.lineWidth=4;g.beginPath();g.arc(tx,tb-th+50,34,0,TAU);g.stroke();g.lineWidth=3.5;g.beginPath();g.moveTo(tx,tb-th+50);g.lineTo(tx,tb-th+24);g.moveTo(tx,tb-th+50);g.lineTo(tx+17,tb-th+58);g.stroke();
    for(let i=0;i<12;i++){const a=i/12*TAU;g.fillRect(tx+Math.sin(a)*29-1.5,tb-th+50-Math.cos(a)*29-1.5,3,3);}
    g.fillStyle='rgba(255,200,110,.9)';for(const y of [170,250,330])g.fillRect(tx-9,tb-th+y,18,30);
    // 마을 지붕
    let x=0;while(x<w){const bw=rr(46,96),bh=rr(40,110);if(Math.abs(x+bw/2-tx)>80){g.fillStyle='#0f0f20';g.fillRect(x,tb-bh,bw,bh+40);g.beginPath();g.moveTo(x-6,tb-bh);g.lineTo(x+bw/2,tb-bh-rr(24,46));g.lineTo(x+bw+6,tb-bh);g.closePath();g.fill();
        g.fillStyle='rgba(255,196,104,.85)';for(let k=0;k<2;k++)if(rnd()<.6)g.fillRect(x+rr(8,bw-18),tb-bh+rr(10,bh-20),8,11);}x+=bw+rr(2,14);}
    hill(h*.9,9,'#0a0a16',5.3);
    for(let i=0;i<5200;i++){g.strokeStyle=`rgba(${rnd()<.5?'255,240,210':'10,10,30'},${rr(.02,.07)})`;g.lineWidth=rr(1,3);const px=rnd()*w,py=rnd()*h;g.beginPath();g.moveTo(px,py);g.lineTo(px+rr(-14,14),py+rr(-4,4));g.stroke();}
    const vg=g.createRadialGradient(w/2,h/2,h*.3,w/2,h/2,w*.7);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.45)');g.fillStyle=vg;g.fillRect(0,0,w,h);});
  const bpm=M(new THREE.PlaneGeometry(.9,.6),St({map:bpt,roughness:.7,envMapIntensity:.05,emissive:0x222233,emissiveMap:bpt,emissiveIntensity:.5}),bp,0,0,.0185,false);
  put(plaque(.26,.03,(c,W,H)=>{c.font=`bold ${H*.5}px serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('TURRIS HOROLOGII',W/2,H/2);},1800),bp,0,-.325,.02);
  reg('blueprint',bp,{view:'blueprint',label:'벽에 걸린 그림',click(){toast('달밤의 시계탑을 그린 유화. 엘리아스가 젊은 날 처음 지은 탑이라고 한다. 지금도 저 시계는 돌고 있을까.');}});
}
/* ───────────────────────── 괘종시계 (동쪽 벽) ───────────────────────── */
const clock=G(scene,2.74,0,-1.3);clock.rotation.y=-PI/2;
const clockS={doorOpen:false,running:false,th:0,om:0,drawer:0,hands:0,weightOn:false};
{
  const W=MAT.walnut;
  M(rbox(.56,.08,.36,.01),MAT.ebony,clock,0,.04,0);M(rbox(.52,.06,.32,.01),W,clock,0,.47,0);
  // 밑단 (서랍 구멍 포함): 좌우/위아래 판
  M(rbox(.07,.36,.32,.008),W,clock,-.225,.26,0);M(rbox(.07,.36,.32,.008),W,clock,.225,.26,0);M(rbox(.38,.1,.32,.008),W,clock,0,.13,0);M(rbox(.38,.1,.32,.008),W,clock,0,.39,0);M(rbox(.38,.16,.02,.004),W,clock,0,.26,-.15);
  const cd=G(clock,0,.26,0);clockS.drawerG=cd;
  M(rbox(.36,.006,.26,.002,1),W,cd,0,-.07,.0);M(rbox(.006,.12,.26,.002,1),W,cd,-.177,-.01,0);M(rbox(.006,.12,.26,.002,1),W,cd,.177,-.01,0);M(rbox(.34,.004,.24,.001,1),MAT.velvet,cd,0,-.065,0,false);
  M(rbox(.375,.155,.02,.006),W,cd,0,0,.15);M(rbox(.3,.09,.004,.002,1),MAT.brass,cd,0,0,.161,false);M(sph(.014,18),MAT.brassB,cd,0,0,.172);
  // 몸통
  M(rbox(.42,1.06,.02,.004),W,clock,0,1.03,-.13);M(rbox(.03,1.06,.28,.006),W,clock,-.2,1.03,0);M(rbox(.03,1.06,.28,.006),W,clock,.2,1.03,0);
  M(rbox(.37,1.02,.004,.001,1),MAT.velvet,clock,0,1.03,-.117,false);
  const door=G(clock,-.185,1.03,.135);clockS.door=door;
  M(rbox(.04,1.04,.022,.005),W,door,.02,0,0);M(rbox(.04,1.04,.022,.005),W,door,.35,0,0);M(rbox(.37,.05,.022,.005),W,door,.185,.495,0);M(rbox(.37,.05,.022,.005),W,door,.185,-.495,0);
  const pane=M(rbox(.3,.95,.004,.001,1),MAT.glass,door,.185,0,0,false);M(sph(.009,14),MAT.brassB,door,.35,0,.016);
  reg('clockDoor',door,{view:'clock',label:'시계 유리문',click(){if(clockS.doorOpen)return;clockS.doorOpen=true;SFX.latch();tween(.9,t=>door.rotation.y=-t*1.9,E.out);progress('clockDoor');}});
  // 머리부
  M(rbox(.56,.05,.36,.012),MAT.ebony,clock,0,1.585,0);M(rbox(.5,.5,.3,.012),W,clock,0,1.86,0);M(rbox(.58,.06,.38,.015),MAT.ebony,clock,0,2.13,0);
  M(lathe([[0,0],[.05,0],[.055,.015],[.03,.03],[.02,.07],[.04,.1],[.03,.13],[0,.15]],24),MAT.brass,clock,0,2.16,0);
  for(const x of [-.23,.23])M(lathe([[0,0],[.02,0],[.024,.02],[.016,.04],[.016,.4],[.024,.42],[.02,.44],[0,.44]],18),MAT.ebony,clock,x,1.62,.14);
  const dial=canvasTex(512,512,(g,w)=>{const c=w/2;g.fillStyle='#e9dfc4';g.beginPath();g.arc(c,c,c,0,TAU);g.fill();const gd=g.createRadialGradient(c,c,40,c,c,c);gd.addColorStop(0,'rgba(255,255,255,.3)');gd.addColorStop(1,'rgba(120,90,40,.35)');g.fillStyle=gd;g.fillRect(0,0,w,w);
    g.strokeStyle='#2a1c0a';g.fillStyle='#2a1c0a';g.lineWidth=5;g.beginPath();g.arc(c,c,c-14,0,TAU);g.stroke();g.lineWidth=2;g.beginPath();g.arc(c,c,c-62,0,TAU);g.stroke();
    const R=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'];g.font='bold 40px serif';g.textAlign='center';g.textBaseline='middle';
    R.forEach((s,i)=>{const a=i/12*TAU;g.save();g.translate(c+Math.sin(a)*(c-38),c-Math.cos(a)*(c-38));g.rotate(a);g.fillText(s,0,0);g.restore();});
    for(let i=0;i<60;i++){const a=i/60*TAU;g.lineWidth=i%5?1.5:4;g.beginPath();g.moveTo(c+Math.sin(a)*(c-62),c-Math.cos(a)*(c-62));g.lineTo(c+Math.sin(a)*(c-74),c-Math.cos(a)*(c-74));g.stroke();}
    g.font='italic 22px serif';g.fillText('Elias  &  Sohn',c,c+70);});
  M(tor(.19,.014,14,64),MAT.brassB,clock,0,1.86,.152);
  const df=M(new THREE.CircleGeometry(.185,64),St({map:dial,roughness:.6,envMapIntensity:.1,emissive:0x3a3020,emissiveIntensity:.35}),clock,0,1.86,.153,false);
  const hh=G(clock,0,1.86,.158),mh=G(clock,0,1.86,.162);clockS.hh=hh;clockS.mh=mh;
  const hsh=new THREE.Shape();hsh.moveTo(-.006,-.02);hsh.lineTo(.006,-.02);hsh.lineTo(.004,.06);hsh.absarc(0,.075,.013,-PI/2+.3,PI*1.5-.3,false);hsh.lineTo(-.004,.06);hsh.closePath();
  M(EXT(hsh,.002,.0004,12),MAT.iron,hh).castShadow=false;M(rbox(.007,.17,.002,.001,1),MAT.iron,mh,0,.065,0,false);M(cyl(.009,.009,.01,18),MAT.brassB,clock,0,1.86,.162,false).rotation.x=PI/2;
  M(lathe([[0,.012],[.1,.01],[.16,.004],[.186,0]],64),MAT.glass,clock,0,1.86,.166,false).rotation.x=PI/2;
  hh.rotation.z=-(10+10/60)/12*TAU;mh.rotation.z=-10/60*TAU;
  // 진자, 사슬, 추
  const pend=G(clock,0,1.5,-.02);clockS.pend=pend;M(cyl(.004,.004,.62,10),MAT.brass,pend,0,-.31,0);M(lathe([[0,-.012],[.05,-.008],[.07,0],[.05,.008],[0,.012]],48),MAT.brassB,pend,0,-.64,0).rotation.x=PI/2;
  const chain=(x,len)=>{const g=G(clock,x,1.52,.04);const n=Math.round(len/.016);for(let i=0;i<n;i++){const l=M(tor(.006,.0016,6,14),MAT.brassD,g,0,-i*.016,0,false);l.rotation.y=i%2?PI/2:0;l.scale.y=1.5;}return g;};
  chain(-.1,.36);chain(.1,.5);
  const wgeo=lathe([[0,0],[.024,0],[.028,.006],[.028,.15],[.024,.158],[.008,.164],[.008,.172],[0,.172]],36);
  const w1=G(clock,-.1,.97,.04);M(wgeo,MAT.brass,w1);M(tor(.009,.0025,8,20),MAT.brassB,w1,0,.18,0,false);
  const hook=G(clock,.1,1.0,.04);clockS.hook=hook;const hk=M(new THREE.TorusGeometry(.012,.003,8,20,PI*1.4),MAT.steel,hook,0,0,0,false);hk.rotation.z=-PI*.2-PI/2;
  hitProxy(hook,sph(.05,8));
  const w2=G(hook,0,-.2,0);w2.visible=false;M(wgeo,MAT.brassB,w2);M(tor(.009,.0025,8,20),MAT.brassB,w2,0,.18,0,false);clockS.w2=w2;
  reg('clockHook',hook,{view:'clock',label:'빈 사슬 갈고리',enabled:()=>clockS.doorOpen&&!clockS.weightOn,
    click(){toast('사슬 끝의 갈고리가 비어 있다. 추 하나가 빠져서 시계가 멈춘 것 같다.');},
    use(id){if(id!=='weight')return false;removeItem('weight');clockS.weightOn=true;w2.visible=true;w2.position.y=-.1;SFX.place();tween(.5,t=>w2.position.y=-.1-.1*t,E.bounce);
      progress('weightOn');after(.7,startClock);return true;}});
  // 시계 서랍 속 열쇠 몸통
  const ks=makeItem('keyShaft');ks.position.set(-.04,-.055,.02);ks.rotation.set(-PI/2,0,.35);cd.add(ks);
  regPickup('keyShaft',ks,'clock',()=>clockS.drawer>.8,.06);
  reg('clockBody',hitProxy(clock,rbox(.5,1.9,.1,.01,1),0,1.1,-.1),{view:'clock',label:'괘종시계',click(){if(!clockS.doorOpen)toast('멈춰 선 괘종시계. 유리문 안으로 진자와 사슬이 보인다.');}});
  obstacles.push({x0:2.3,x1:3.2,z0:-1.7,z1:-.9});
}
function startClock(){clockS.running=true;clockS.om=.5;toast('추의 무게가 걸리자 진자가 흔들리기 시작한다…');
  const h0=clockS.hh.rotation.z,m0=clockS.mh.rotation.z;
  tween(4.2,t=>{clockS.mh.rotation.z=lerp(m0,-TAU*2,t);clockS.hh.rotation.z=lerp(h0,-TAU,t);},E.io,()=>{
    SFX.bell(0);SFX.bell(1.1);SFX.bell(2.2);after(2.6,()=>{SFX.latch();SFX.wood();tween(1.0,t=>{clockS.drawer=t;clockS.drawerG.position.z=t*.2;},E.back);
      if(S.mode==='focus'&&S.view==='clock')flyTo(VIEWS.clockIn.pos,VIEWS.clockIn.tgt,46,S.fast?.05:1.3);   // 서랍 안을 내려다보는 시점으로
      toast('종이 울리고, 시계 밑단에서 서랍이 밀려 나왔다.');S.flags.clockDone=true;progress('clockDone');});});}

/* ───────────────────────── 책장 (북쪽 벽) + 미닫이 상자 ───────────────────────── */
const shelf=G(scene,-1.3,0,-2.8);const boxS={open:0,target:0};
{
  const W=MAT.walnut;M(rbox(1.6,2.14,.02,.004),W,shelf,0,1.07,-.15);M(rbox(.04,2.14,.34,.008),W,shelf,-.8,1.07,0);M(rbox(.04,2.14,.34,.008),W,shelf,.8,1.07,0);
  M(rbox(1.7,.07,.38,.015),MAT.ebony,shelf,0,2.16,0);M(rbox(1.66,.1,.36,.01),MAT.ebony,shelf,0,.05,0);
  const ys=[.1,.56,1.02,1.48,1.9];for(const y of ys)M(rbox(1.58,.028,.32,.006),W,shelf,0,y,0);
  const cols=[0x5a1a1a,0x1f3b57,0x2e4a2a,0x3d2c12,0x4a2a4a,0x6a4a1a,0x202020,0x7a2a1a];const bg=rbox(1,1,1,.07,2);
  ys.slice(0,4).forEach((y,si)=>{let x=-.74;while(x<.72){const w=rr(.028,.06),h=rr(.24,.36),d=rr(.2,.26);
      if(si===2&&x>-.12&&x<.5){x+=w;continue;}             // 상자 자리 비우기
      if(rnd()<.08){x+=rr(.03,.08);continue;}
      const b=M(bg,St({color:cols[(rnd()*cols.length)|0],roughness:.65,envMapIntensity:.12}),shelf,x+w/2,y+.014+h/2,rr(-.02,.02));b.scale.set(w,h,d);
      if(rnd()<.14)b.rotation.z=rr(-.14,.14);
      const band=M(rbox(1.02,.03,1.01,.003,1),MAT.brassB,b,0,.3,0,false);const band2=M(rbox(1.02,.02,1.01,.003,1),MAT.brassB,b,0,-.32,0,false);
      x+=w+.003;}});
  // 미닫이 상자
  const bx=G(shelf,.15,1.034,.03);
  M(rbox(.26,.01,.15,.003,1),MAT.ebony,bx,0,.005,0);M(rbox(.26,.08,.012,.004,1),MAT.ebony,bx,0,.045,-.069);M(rbox(.26,.08,.012,.004,1),MAT.ebony,bx,0,.045,.069);
  M(rbox(.012,.08,.15,.004,1),MAT.ebony,bx,-.124,.045,0);M(rbox(.012,.066,.15,.004,1),MAT.ebony,bx,.124,.038,0);M(rbox(.234,.004,.124,.001,1),MAT.velvet,bx,0,.012,0,false);
  for(const [x,z] of [[-.115,.075],[.115,.075]])M(rbox(.02,.082,.004,.001,1),MAT.brass,bx,x,.045,z,false);
  const lid=G(bx,0,.079,0);boxS.lid=lid;M(rbox(.252,.01,.124,.003,1),MAT.walnut,lid);M(rbox(.2,.002,.08,.0008,1),MAT.brass,lid,0,.0055,0,false);
  const lk=M(lathe([[0,0],[.012,0],[.014,.004],[.008,.009],[.011,.016],[0,.019]],20),MAT.brassB,lid,.09,.005,0);
  hitProxy(lid,rbox(.26,.03,.14,.002,1),0,.01,0);
  reg('boxLid',lid,{view:'shelf',label:'미닫이 상자 뚜껑',click(){boxS.target=boxS.target>.1?0:1;SFX.slide();if(boxS.target)progress('boxOpen');},
    dragStart(){this.s0=boxS.open;},drag(ray,ev,dx){boxS.open=boxS.target=clamp(this.s0+dx*.004,0,1);},dragEnd(moved){if(moved){boxS.target=boxS.open>.4?1:0;SFX.slide();if(boxS.target)progress('boxOpen');}}});
  const kb=makeItem('keyBow');kb.position.set(-.05,.022,0);kb.rotation.set(-PI/2,0,.5);bx.add(kb);
  regPickup('keyBow',kb,'shelf',()=>boxS.open>.6,.05);
  reg('shelfBody',hitProxy(shelf,rbox(1.5,.5,.06,.01,1),0,1.22,-.11),{view:'shelf',label:'책장',click(){}});
  obstacles.push({x0:-2.3,x1:-.3,z0:-3.2,z1:-2.4});
  // 북쪽 벽 액자
  const fr=G(scene,1.15,1.72,-2.972);M(rbox(.78,.78,.03,.008),MAT.ebony,fr);M(rbox(.72,.72,.012,.004),MAT.brass,fr,0,0,.012,false);
  const ft=canvasTex(700,700,(g,w)=>{const h=w,hz=h*.6;   // 그림: 새벽의 항구 (장식)
    const sky=g.createLinearGradient(0,0,0,hz);sky.addColorStop(0,'#27406e');sky.addColorStop(.5,'#8d8fb8');sky.addColorStop(.82,'#f0b98c');sky.addColorStop(1,'#ffe1a4');g.fillStyle=sky;g.fillRect(0,0,w,hz);
    const sx=w*.62,sg=g.createRadialGradient(sx,hz,4,sx,hz,260);sg.addColorStop(0,'rgba(255,250,225,1)');sg.addColorStop(.1,'rgba(255,236,180,.9)');sg.addColorStop(.5,'rgba(255,200,140,.25)');sg.addColorStop(1,'rgba(255,200,140,0)');g.fillStyle=sg;g.fillRect(0,0,w,hz);
    for(let k=0;k<7;k++){g.fillStyle=`rgba(255,${rr(190,225)|0},${rr(170,200)|0},${rr(.25,.5)})`;g.beginPath();g.ellipse(rnd()*w,rr(.12,.5)*h,rr(60,170),rr(6,16),0,0,TAU);g.fill();}
    const sea=g.createLinearGradient(0,hz,0,h);sea.addColorStop(0,'#e9b98a');sea.addColorStop(.2,'#6f86a8');sea.addColorStop(1,'#16263f');g.fillStyle=sea;g.fillRect(0,hz,w,h-hz);
    for(let i=0;i<420;i++){const y=hz+Math.pow(rnd(),1.6)*(h-hz),k=(y-hz)/(h-hz),sp=20+k*150,x=sx+rr(-sp,sp);g.fillStyle=`rgba(255,${rr(215,245)|0},${rr(160,200)|0},${rr(.25,.8)*(1-k*.5)})`;g.fillRect(x,y,rr(8,26)*(1+k*2),rr(1.5,3.5));}
    for(let i=0;i<500;i++){const y=hz+rnd()*(h-hz);g.fillStyle=`rgba(${rnd()<.5?'10,20,40':'200,215,235'},${rr(.05,.2)})`;g.fillRect(rnd()*w,y,rr(10,50),rr(1,2.5));}
    // 먼 곶과 등대
    g.fillStyle='#3a3f5c';g.beginPath();g.moveTo(0,hz);g.lineTo(0,hz-46);g.quadraticCurveTo(90,hz-70,170,hz-26);g.quadraticCurveTo(210,hz-8,250,hz);g.closePath();g.fill();
    g.fillStyle='#2a2e48';g.fillRect(88,hz-128,16,74);g.beginPath();g.moveTo(84,hz-128);g.lineTo(96,hz-150);g.lineTo(108,hz-128);g.closePath();g.fill();
    const lg=g.createRadialGradient(96,hz-134,2,96,hz-134,46);lg.addColorStop(0,'rgba(255,240,170,1)');lg.addColorStop(1,'rgba(255,240,170,0)');g.fillStyle=lg;g.fillRect(40,hz-190,112,112);
    // 범선
    const bx=w*.36,by=hz+70;g.fillStyle='#141826';g.beginPath();g.moveTo(bx-120,by-30);g.lineTo(bx+130,by-30);g.lineTo(bx+150,by-52);g.lineTo(bx+168,by-52);g.quadraticCurveTo(bx+140,by+16,bx+90,by+18);g.lineTo(bx-86,by+18);g.quadraticCurveTo(bx-116,by+6,bx-120,by-30);g.closePath();g.fill();
    g.strokeStyle='#141826';g.lineWidth=6;for(const [mx,mh] of [[-60,250],[20,300],[96,230]]){g.beginPath();g.moveTo(bx+mx,by-30);g.lineTo(bx+mx,by-30-mh);g.stroke();}
    g.lineWidth=1.6;for(const [a,b,c,d] of [[-60,-280,-150,-40],[20,-330,-60,-280],[20,-330,96,-260],[96,-260,168,-52],[20,-330,168,-52]]){g.beginPath();g.moveTo(bx+a,by+b);g.lineTo(bx+c,by+d);g.stroke();}
    const sail=(mx,y0,wd,ht)=>{const s=g.createLinearGradient(bx+mx-wd,0,bx+mx+wd,0);s.addColorStop(0,'#c9b48e');s.addColorStop(.6,'#f6e4bb');s.addColorStop(1,'#a8926e');g.fillStyle=s;g.beginPath();g.moveTo(bx+mx-wd,by+y0);g.quadraticCurveTo(bx+mx,by+y0-10,bx+mx+wd,by+y0);g.quadraticCurveTo(bx+mx+wd+12,by+y0+ht*.5,bx+mx+wd*.92,by+y0+ht);g.quadraticCurveTo(bx+mx,by+y0+ht+10,bx+mx-wd*.92,by+y0+ht);g.quadraticCurveTo(bx+mx-wd+10,by+y0+ht*.5,bx+mx-wd,by+y0);g.closePath();g.fill();};
    sail(-60,-262,40,62);sail(-60,-188,50,70);sail(-60,-106,56,66);sail(20,-312,42,64);sail(20,-236,54,74);sail(20,-150,62,78);sail(20,-62,62,26);sail(96,-240,36,58);sail(96,-172,46,66);sail(96,-96,50,58);
    g.fillStyle='rgba(10,14,28,.55)';g.beginPath();g.ellipse(bx+20,by+30,170,12,0,0,TAU);g.fill();
    // 부두
    g.fillStyle='#0f1220';g.fillRect(0,h-70,w,70);for(let x=30;x<w;x+=110){g.fillRect(x,h-104,16,40);g.beginPath();g.arc(x+8,h-104,10,0,TAU);g.fill();}
    g.strokeStyle='rgba(20,22,36,.9)';g.lineWidth=3;for(let x=38;x<w-110;x+=110){g.beginPath();g.moveTo(x,h-98);g.quadraticCurveTo(x+55,h-72,x+110,h-98);g.stroke();}
    g.strokeStyle='rgba(30,30,50,.8)';g.lineWidth=1.6;for(let i=0;i<6;i++){const qx=w*(.55+rnd()*.4),qy=h*(.1+rnd()*.25);g.beginPath();g.moveTo(qx-8,qy-3);g.quadraticCurveTo(qx-3,qy-8,qx,qy);g.quadraticCurveTo(qx+3,qy-8,qx+8,qy-3);g.stroke();}
    for(let i=0;i<4200;i++){g.strokeStyle=`rgba(${rnd()<.5?'255,240,210':'10,10,30'},${rr(.02,.07)})`;g.lineWidth=rr(1,3);const px=rnd()*w,py=rnd()*h;g.beginPath();g.moveTo(px,py);g.lineTo(px+rr(-14,14),py+rr(-4,4));g.stroke();}
    const vg=g.createRadialGradient(w/2,h/2,h*.32,w/2,h/2,w*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.42)');g.fillStyle=vg;g.fillRect(0,0,w,h);});
  M(new THREE.PlaneGeometry(.68,.68),St({map:ft,roughness:.7,envMapIntensity:.04,emissive:0x222226,emissiveMap:ft,emissiveIntensity:.45}),fr,0,0,.0185,false);
  put(plaque(.24,.03,(c,W,H)=>{c.font=`bold ${H*.5}px serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('PORTUS AURORAE',W/2,H/2);},1800),fr,0,-.365,.02);
  reg('ringChart',fr,{view:'chart',label:'벽에 걸린 그림',click(){toast('새벽빛 속에 닻을 올리는 범선을 그린 유화. 뒷면에 “언젠가 이 방을 나서는 날에”라고 적혀 있다.');}});
}
/* ───────────────────────── 지구의 (장식) ───────────────────────── */
{
  const gl=G(scene,2.3,0,-2.35);M(lathe([[0,0],[.2,0],[.21,.02],[.18,.04],[.05,.07],[.03,.2],[.04,.5],[.028,.72],[.05,.76],[0,.77]],40),MAT.walnut,gl);
  const gt=canvasTex(1024,512,(g,w,h)=>{g.fillStyle='#b9a676';g.fillRect(0,0,w,h);for(let i=0;i<46;i++){g.fillStyle=`rgba(${rnd()<.6?'96,74,36':'70,90,60'},${rr(.35,.7)})`;g.beginPath();const x=rnd()*w,y=rr(.15,.85)*h;g.moveTo(x,y);
      for(let k=0;k<9;k++)g.quadraticCurveTo(x+rr(-120,120),y+rr(-70,70),x+rr(-90,90),y+rr(-60,60));g.fill();}
    g.strokeStyle='rgba(50,35,10,.5)';g.lineWidth=1.5;for(let i=0;i<=24;i++){g.beginPath();g.moveTo(i/24*w,0);g.lineTo(i/24*w,h);g.stroke();}for(let i=0;i<=12;i++){g.beginPath();g.moveTo(0,i/12*h);g.lineTo(w,i/12*h);g.stroke();}});
  const ball=M(sph(.24,48),St({map:gt,roughness:.55,envMapIntensity:.25}),gl,0,1.05,0);ball.rotation.z=.4;
  const ring=M(tor(.255,.008,10,64),MAT.brass,gl,0,1.05,0);ring.rotation.y=PI/2;ring.rotation.z=.0;
  let spin=0;reg('globe',ball,{label:'지구의',click(){spin+=6;SFX.whirr();tween(3,t=>{ball.rotation.y=spin*t;},E.out);}});
  obstacles.push({cx:2.3,cz:-2.35,r:.5});
}
/* ───────────────────────── 문 (남쪽 벽) ───────────────────────── */
const doorG=G(scene,0,0,2.975);doorG.rotation.y=PI;const doorS={open:false};
{
  const W=MAT.walnut;M(rbox(.12,2.3,.14,.02),MAT.ebony,doorG,-.6,1.15,0);M(rbox(.12,2.3,.14,.02),MAT.ebony,doorG,.6,1.15,0);M(rbox(1.32,.14,.14,.02),MAT.ebony,doorG,0,2.3,0);
  const leaf=G(doorG,.54,0,-.01);doorS.leaf=leaf;const L=G(leaf,-.54,0,0);
  M(rbox(1.08,2.22,.05,.008),W,L,0,1.12,0);
  for(const [x,y,w,h] of [[-.25,1.72,.38,.78],[.25,1.72,.38,.78],[-.25,.52,.38,.78],[.25,.52,.38,.78],[0,1.12,.9,.26]])M(rbox(w,h,.02,.012),W,L,x,y,.03);
  // 태엽 자물쇠 뭉치
  const lk=G(L,0,1.12,.045);doorS.lock=lk;M(rbox(.34,.2,.018,.02),MAT.brass,lk);M(rbox(.3,.16,.004,.012),MAT.brassD,lk,0,0,.01,false);
  for(const [x,y] of [[-.15,.08],[.15,.08],[-.15,-.08],[.15,-.08]])screw(lk,x,y,.0095,.007);
  doorS.g1=gearMesh(.04,16,.008,MAT.brassB,5);doorS.g1.position.set(-.085,.0,.02);lk.add(doorS.g1);
  doorS.g2=gearMesh(.03,12,.008,MAT.copper,4);doorS.g2.position.set(-.016,.012,.02);lk.add(doorS.g2);doorS.g2.rotation.z=.2;
  M(lathe([[0,0],[.036,0],[.04,.006],[.034,.014],[.02,.018],[.02,.01],[0,.01]],40),MAT.brassB,lk,.085,0,.012).rotation.x=PI/2;
  M(rbox(.016,.016,.01,.001,1),MAT.black,lk,.085,0,.024,false);
  doorS.bolt=M(rbox(.12,.03,.016,.004),MAT.steel,lk,-.2,-.0,.0);
  hitProxy(lk,rbox(.4,.26,.06,.01,1),0,0,.02);
  reg('doorLock',lk,{view:'door',label:'문의 태엽 자물쇠',enabled:()=>!doorS.keyIn,click(){toast('문은 굳게 잠겨 있다. 네모난 태엽 구멍이 있다 — 상자 속에 든 것이 필요하다.');},
    use(id){if(id!=='masterKey')return false;removeItem('masterKey');insertDoorKey();return true;}});
  reg('doorBody',hitProxy(L,rbox(1.0,2.1,.04,.01,1),0,1.1,.03),{view:'door',label:'잠긴 문',click(){toast('밀어도 당겨도 꿈쩍하지 않는다.');SFX.rattle();}});
  // 문 밖: 새벽의 길 (문이 열릴 때 보이기 시작)
  const out=G(scene);out.visible=false;doorS.out=out;const B=o=>new THREE.MeshBasicMaterial(Object.assign({fog:false},o));
  const skyT=canvasTex(1024,512,(g,w,h)=>{const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#3d5a9c');s.addColorStop(.38,'#8fa6d6');s.addColorStop(.6,'#f1c9a8');s.addColorStop(.72,'#ffe2a6');s.addColorStop(.8,'#fff3cf');s.addColorStop(1,'#ffe9b8');g.fillStyle=s;g.fillRect(0,0,w,h);
    const sx=w*.5,sy=h*.775;const sg=g.createRadialGradient(sx,sy,6,sx,sy,330);sg.addColorStop(0,'rgba(255,255,240,1)');sg.addColorStop(.12,'rgba(255,244,200,.85)');sg.addColorStop(.45,'rgba(255,214,150,.3)');sg.addColorStop(1,'rgba(255,214,150,0)');g.fillStyle=sg;g.fillRect(0,0,w,h);
    for(let k=0;k<9;k++){g.fillStyle=`rgba(255,${rr(205,240)|0},${rr(190,225)|0},${rr(.25,.5)})`;g.beginPath();g.ellipse(rnd()*w,rr(.28,.66)*h,rr(70,190),rr(7,18),0,0,TAU);g.fill();}
    const hill=(base,amp,col,seed)=>{g.fillStyle=col;g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=12)g.lineTo(x,base+Math.sin(x*.008+seed)*amp+Math.sin(x*.021+seed*2)*amp*.45);g.lineTo(w,h);g.closePath();g.fill();};
    hill(h*.79,12,'#b9a6b4',.4);hill(h*.815,10,'#8f8a94',2.2);hill(h*.84,7,'#6c7a5c',4.0);
    g.fillStyle='#55506a';g.fillRect(w*.63,h*.735,7,46);g.beginPath();g.moveTo(w*.63-4,h*.735);g.lineTo(w*.63+3.5,h*.705);g.lineTo(w*.63+11,h*.735);g.closePath();g.fill();   // 멀리 보이는 시계탑
    g.strokeStyle='rgba(60,50,70,.7)';g.lineWidth=1.6;for(let i=0;i<7;i++){const bx=w*(.3+rnd()*.3),by=h*(.3+rnd()*.25);g.beginPath();g.moveTo(bx-7,by-3);g.quadraticCurveTo(bx-3,by-7,bx,by);g.quadraticCurveTo(bx+3,by-7,bx+7,by-3);g.stroke();}});
  const sky=M(new THREE.PlaneGeometry(64,32),B({map:skyT}),out,0,11.5,24,false);sky.rotation.y=PI;
  const grT=canvasTex(512,1024,(g,w,h)=>{g.fillStyle='#7d8a46';g.fillRect(0,0,w,h);for(let i=0;i<9000;i++){g.fillStyle=`rgba(${rnd()<.5?'60,80,30':'190,200,110'},${rr(.08,.3)})`;g.fillRect(rnd()*w,rnd()*h,rr(1,3),rr(2,7));}
    g.fillStyle='#d9c59c';g.beginPath();g.moveTo(w*.5-20,h);g.lineTo(w*.5+20,h);g.lineTo(w*.5+13,0);g.lineTo(w*.5-13,0);g.closePath();g.fill();
    for(let i=0;i<900;i++){g.fillStyle=`rgba(${rnd()<.5?'120,100,70':'255,245,220'},${rr(.1,.35)})`;g.beginPath();g.ellipse(w*.5+rr(-17,17),rnd()*h,rr(2,6),rr(1.5,4),0,0,TAU);g.fill();}
    const lg=g.createLinearGradient(0,0,0,h);lg.addColorStop(0,'rgba(255,236,190,.55)');lg.addColorStop(1,'rgba(255,236,190,0)');g.fillStyle=lg;g.fillRect(0,0,w,h);});
  const gr=M(new THREE.PlaneGeometry(40,22),B({map:grT}),out,0,-.012,13.95,false);gr.rotation.x=-PI/2;gr.rotation.z=PI;
  M(rbox(1.5,.06,.5,.02),B({color:0xcdbb96}),out,0,-.02,3.22,false);
  // 사이프러스 나무: 매끈한 회전체 + 음영을 구운 잎 텍스처
  const leafT=canvasTex(256,256,(g,w,h)=>{for(let x=0;x<w;x++){const l=.5+.5*Math.cos((x/w-.3)*TAU);g.fillStyle=`rgb(${28+l*92|0},${58+l*96|0},${30+l*38|0})`;g.fillRect(x,0,1,h);}
    const v=g.createLinearGradient(0,0,0,h);v.addColorStop(0,'rgba(255,240,180,.28)');v.addColorStop(1,'rgba(0,20,10,.5)');g.fillStyle=v;g.fillRect(0,0,w,h);
    for(let i=0;i<2600;i++){g.fillStyle=`rgba(${rnd()<.5?'10,30,12':'190,215,120'},${rr(.08,.3)})`;g.beginPath();g.ellipse(rnd()*w,rnd()*h,rr(1.5,5),rr(3,9),rr(-.4,.4),0,TAU);g.fill();}});
  const crown=lathe([[0,.5],[.2,.52],[.36,.66],[.45,.95],[.47,1.35],[.44,1.85],[.37,2.4],[.27,2.95],[.16,3.4],[.07,3.72],[0,3.86]],40),trunk=lathe([[0,0],[.09,0],[.075,.2],[.065,.62],[0,.62]],16);
  for(const [x,z,s] of [[-1.9,4.6,1],[2.0,5.4,1.15],[-2.3,7.4,1.3],[2.5,8.6,1.1],[-2.2,10.8,1.25],[2.3,12.4,1.3],[-3.7,5.8,.9],[3.9,7,1],[-4.6,9.5,1.4],[4.8,11,1.35]]){const t=G(out,x,0,z);t.scale.setScalar(s);t.rotation.y=rnd()*TAU;
    M(crown,B({map:leafT}),t,0,0,0,false);M(trunk,B({color:0x4a3524}),t,0,0,0,false);}
  // 길가의 돌담과 등불 기둥
  for(const s of [-1,1]){M(rbox(.34,.5,9,.06),B({color:0xb7a88a}),out,s*1.15,.25,7.9,false);for(const z of [3.6,12.3]){M(lathe([[0,0],[.13,0],[.14,.06],[.09,.12],[.08,.9],[.13,.96],[.13,1.02],[0,1.06]],24),B({color:0xa59677}),out,s*1.15,0,z,false);M(sph(.11,20),B({color:0xfff0c4}),out,s*1.15,1.15,z,false);}}
  doorS.light=new THREE.SpotLight(0xffe6b8,0,12,.55,.7,1);doorS.light.position.set(0,1.6,-1.2);doorS.light.target.position.set(0,.6,3);doorG.add(doorS.light,doorS.light.target);
}

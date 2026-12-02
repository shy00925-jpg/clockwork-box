/* ───────────────────────── 기계식 큐브 ───────────────────────── */
const cube=G(scene,0,CY,0);
const faces={};const gems=[];
function sideFace(name,rotY){const orient=G(cube);orient.rotation.y=rotY;const pivot=G(orient,0,-.21,FACE);const g=G(pivot,0,.21,0);faces[name]={orient,pivot,g};return g;}
const fFront=sideFace('front',0),fRight=sideFace('right',PI/2),fBack=sideFace('back',PI),fLeft=sideFace('left',-PI/2);
const topOrient=G(cube);topOrient.rotation.x=-PI/2;const topLift=G(topOrient,0,0,FACE);const fTop=topLift;faces.top={orient:topOrient,g:topLift};
function plateGeo(holes=[]){const sh=new THREE.Shape();rrectPath(sh,-.21,-.21,.42,.42,.012);holes.forEach(h=>sh.holes.push(h));const g=EXT(sh,.014,.0012,40);g.translate(0,0,-.014);return g;}
const HID=new THREE.MeshBasicMaterial({visible:false});
function recess(parent,x,y,w,h,d){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),MAT.velvetIn);m.position.set(x,y,-.0135-d/2);m.receiveShadow=true;parent.add(m);
  const o=new THREE.Mesh(new THREE.BoxGeometry(w+.008,h+.008,d+.004),[MAT.iron,MAT.iron,MAT.iron,MAT.iron,HID,MAT.iron]);o.position.set(x,y,-.0135-(d+.004)/2);o.castShadow=true;parent.add(o);return m;}
function corners(g,mat=MAT.brassB){for(const [x,y] of [[-.192,.192],[.192,.192],[-.192,-.192],[.192,-.192]])screw(g,x,y,.0025,.0055,mat);}
{ // 뼈대
  const B=MAT.brassD,beamV=rbox(.042,.5,.042,.008),beamH=rbox(.5,.042,.042,.008);
  for(const [x,z] of [[-.23,-.23],[.23,-.23],[-.23,.23],[.23,.23]]){
    M(beamV,B,cube,x,0,z);M(lathe([[0,0],[.034,0],[.038,.008],[.03,.016],[0,.016]],28),MAT.brassB,cube,x,-.266,z);
    const cap=G(topLift,x,-z,.005);const c=M(lathe([[0,0],[.03,0],[.036,.006],[.036,.02],[.028,.03],[.012,.036],[.016,.046],[.01,.056],[0,.06]],28),MAT.brassB,cap,0,0,0);c.rotation.x=PI/2;
    const rod=M(cyl(.007,.007,.26,14),MAT.steel,cap,0,0,-.13);rod.rotation.x=PI/2;
    for(const y of [-.12,0,.12])M(tor(.0225,.003,8,28),MAT.brassB,cube,x,y,z,false).rotation.x=PI/2;
  }
  for(const s of [-1,1]){M(beamH,B,cube,0,-.23,s*.23);const b=M(beamH,B,cube,s*.23,-.23,0);b.rotation.y=PI/2;
    M(beamH,B,topLift,0,s*.23,.005);const t=M(beamH,B,topLift,s*.23,0,.005);t.rotation.z=PI/2;}
  M(rbox(.42,.012,.42,.004),MAT.iron,cube,0,-.215,0);
  // 자물쇠 표시 보석
  const gp=[[0,-.2535,.005,PI/2,0],[.2535,0,.005,0,PI/2],[0,.2535,.005,-PI/2,0],[-.2535,0,.005,0,-PI/2],[-.172,.172,.006,0,0]];
  gp.forEach(([x,y,z,rx,ry],i)=>{const g=G(topLift,x,y,z);g.rotation.set(rx,ry,0);M(tor(.0115,.003,10,28),MAT.brassB,g,0,0,.002,false);
    const m=M(new THREE.IcosahedronGeometry(.0095,1),gemMat(0xb01008),g,0,0,.004,false);m.scale.z=.7;gems.push(m);});
}
function setGem(i,on){const m=gems[i].material;m.color.set(on?0x18c050:0xb01008);m.emissive.set(on?0x18e060:0xb01008);m.emissiveIntensity=on?2.6:1.6;
  document.querySelectorAll('.pip')[i].classList.toggle('on',on);}
function attachPick(it,obj){obj.traverse(o=>{if(o.isMesh){o.userData.it=it;pickSet.add(o);}});pickList=[...pickSet];}
function detachPick(obj){obj.traverse(o=>{if(o.isMesh)pickSet.delete(o);});pickList=[...pickSet];}
function solveLock(i){if(S.locks[i])return;S.locks[i]=true;setGem(i,true);SFX.solve();progress('lock'+i);
  if(S.locks.every(Boolean))after(2.4,finale);}

/* ═════════ 자물쇠 1 — 정면: 톱니열 조립 + 크랭크 ═════════ */
const L1={ang:0,prog:0,solved:false,nodes:[],tooth:0,jamT:0};
{
  const g=fFront,hole=rrectHole(.06,-.2,.14,.1,.008);
  const plate=M(plateGeo([hole]),MAT.walnut,g);reg('plateFront',plate,{view:()=>cubeView('cubeFront'),label:'기계 상자 — 정면',click(){}});
  corners(g);recess(g,.13,-.15,.14,.1,.065);
  put(plaque(.12,.026,(c,W,H)=>{c.font=`bold ${H*.5}px serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('I · ROTA',W/2,H/2);}),g,-.1,.185,.002);
  // 구동 톱니 + 크랭크
  const drv=gearMesh(GFIX_R,GFIX_N,.012,MAT.steel,4);drv.position.set(GP[0][0],GP[0][1],.016);g.add(drv);
  const arm=M(rbox(.04,.012,.005,.002),MAT.brassB,drv,.014,0,.009);M(lathe([[0,0],[.008,0],[.01,.004],[.006,.008],[.008,.022],[.0095,.026],[0,.03]],20),MAT.ebony,drv,.03,0,.011).rotation.x=PI/2;
  M(cyl(.007,.007,.008,16),MAT.brassB,drv,0,0,.01).rotation.x=PI/2;
  const out=gearMesh(GFIX_R,GFIX_N,.012,MAT.steel,4);out.position.set(GP[4][0],GP[4][1],.016);g.add(out);M(cyl(.007,.007,.008,16),MAT.brassB,out,0,0,.01).rotation.x=PI/2;
  L1.nodes=[{p:GP[0],r:GFIX_R,N:GFIX_N,obj:drv},{p:GP[1],r:0},{p:GP[2],r:0},{p:GP[3],r:0},{p:GP[4],r:GFIX_R,N:GFIX_N,obj:out}];
  for(const n of [L1.nodes[0],L1.nodes[4]])M(lathe([[0,0],[.014,0],[.016,.003],[.012,.006],[0,.006]],24),MAT.brassD,g,n.p[0],n.p[1],.001).rotation.x=PI/2;
  // 랙(톱니 막대)과 셔터
  const rack=G(g,GP[4][0]+GFIX_R+.007,-.03,.016);L1.rack=rack;M(rbox(.008,.2,.008,.002,1),MAT.steel,rack);for(let i=0;i<20;i++)M(rbox(.005,.004,.008,.001,1),MAT.steel,rack,-.005,-.095+i*.01,0,false);
  for(const y of [-.075,.105])M(rbox(.02,.012,.014,.003,1),MAT.brassD,g,GP[4][0]+GFIX_R+.007,y,.012);
  const sh=G(g,.13,-.15,-.006);L1.shutter=sh;M(rbox(.138,.098,.006,.002,1),MAT.brass,sh);for(let i=0;i<6;i++)M(rbox(.13,.003,.002,.0008,1),MAT.brassD,sh,0,-.04+i*.016,.0035,false);
  M(new THREE.IcosahedronGeometry(.007,1),gemMat(0x0d4a8a),sh,0,0,.004,false);
  // 빈 축 3개
  for(let i=1;i<=3;i++){const n=L1.nodes[i],sp=G(g,n.p[0],n.p[1],0);
    M(lathe([[0,0],[.012,0],[.014,.003],[.009,.007],[.0042,.009],[.0042,.026],[.003,.028],[0,.028]],20),MAT.steel,sp).rotation.x=PI/2;
    hitProxy(sp,cyl(.024,.024,.03,16),0,0,.016).rotation.x=PI/2;
    n.it=reg('spindle'+i,sp,{view:'cubeFront',label:()=>n.r?trf('{0} (클릭하면 빼낸다)',tr(GEAR[n.id].name)):trf('빈 축 {0}',['Ⅰ','Ⅱ','Ⅲ'][i-1]),
      click(){if(L1.solved)return;if(n.r){l1Remove(i);}else toast('빈 축이다. 맞는 크기의 톱니바퀴를 끼워야 한다. (인벤토리에서 톱니를 고른 뒤 축을 클릭)');},
      use(id){if(!GEAR[id]||L1.solved)return false;if(n.r){toast('이 축에는 이미 톱니가 끼워져 있다. 먼저 클릭해서 빼내자.');return true;}return l1Place(i,id),true;}});}
  reg('crank',hitProxy(drv,cyl(.048,.048,.04,20),0,0,.01),{view:'cubeFront',label:'크랭크 (잡고 원을 그리며 돌린다)',click(){},
    dragStart(ray){const p=rayLocal(ray,g,.03);this.a=p?Math.atan2(p.y-GP[0][1],p.x-GP[0][0]):0;},
    drag(ray){const p=rayLocal(ray,g,.03);if(!p)return;const a=Math.atan2(p.y-GP[0][1],p.x-GP[0][0]);const d=wrapPi(a-this.a);this.a=a;l1Turn(clamp(d,-.6,.6));}});
  IT.crank.obj.rotation.x=PI/2;
  // 보상: 캡슐
  const cap=makeItem('capsule');cap.position.set(.13,-.178,-.045);cap.rotation.set(0,.4,PI/2);g.add(cap);regPickup('capsule',cap,'cubeFront',()=>L1.solved,.04);
}
function l1Fits(i,id){const n=L1.nodes[i],r=GEAR[id].r;for(let j=0;j<5;j++){const b=L1.nodes[j];if(j===i||!b.r)continue;if(Math.hypot(b.p[0]-n.p[0],b.p[1]-n.p[1])<r+b.r-.004)return false;}return true;}
function l1Place(i,id){const n=L1.nodes[i];
  if(!l1Fits(i,id)){SFX.deny();toast('이 톱니바퀴는 이 축에 들어가지 않는다 — 옆 톱니와 이가 겹친다.');return false;}
  removeItem(id);n.r=GEAR[id].r;n.N=GEAR[id].N;n.id=id;n.obj=makeItem(id);n.obj.position.set(n.p[0],n.p[1],.016);fFront.add(n.obj);attachPick(n.it,n.obj);
  const o=n.obj;tween(.35,t=>{o.position.z=.09-(.09-.016)*t;},E.out,()=>SFX.place());l1Angles();
  const full=l1Angles();const meshes=l1Meshed(i);
  if(full)toast('톱니열이 구동축에서 출력축까지 빈틈없이 이어졌다. 크랭크를 돌려 보자.');else if(!meshes)toast('끼워지긴 했지만 옆 톱니와 닿지 않아 헛돈다.');
  progress('gear');return true;}
function l1Meshed(i){const n=L1.nodes[i];for(let j=0;j<5;j++){const b=L1.nodes[j];if(j===i||!b.r)continue;if(Math.abs(Math.hypot(b.p[0]-n.p[0],b.p[1]-n.p[1])-(n.r+b.r))<.004)return true;}return false;}
function l1Remove(i){const n=L1.nodes[i];if(!n.r||L1.solved)return;detachPick(n.obj);fFront.remove(n.obj);const id=n.id;n.r=0;n.obj=null;n.id=null;addItem(id,true);l1Angles();}
function l1Angles(){const N=L1.nodes;N.forEach(n=>n.linked=false);N[0].linked=true;N[0].th=L1.ang;const q=[0];
  while(q.length){const a=N[q.shift()];for(let j=1;j<5;j++){const b=N[j];if(b.linked||!b.r)continue;const dx=b.p[0]-a.p[0],dy=b.p[1]-a.p[1];
    if(Math.abs(Math.hypot(dx,dy)-(a.r+b.r))<.004){const phi=Math.atan2(dy,dx);b.th=phi+PI-PI/b.N-(a.N/b.N)*(a.th-phi);b.linked=true;q.push(j);}}}
  N.forEach(n=>{if(n.obj&&n.linked)n.obj.rotation.z=n.th;});return N[4].linked;}
function l1Turn(d){if(L1.solved||!d)return;const full=l1Angles();
  if(full){const np=L1.prog-d/(TAU*2.2);
    if(np<0&&L1.prog<=0){if(S.time-L1.jamT>.6){L1.jamT=S.time;SFX.deny();toast('이쪽으로는 걸려서 돌지 않는다. 반대 방향(시계 방향)으로 돌려 보자.');}return;}
    L1.prog=clamp(np,0,1);}
  else if(S.time-L1.jamT>4&&!S.fast){L1.jamT=S.time;toast('크랭크는 돌지만 톱니열이 중간에 끊겨 있어 힘이 전해지지 않는다.');}
  L1.ang+=d;l1Angles();const tk=Math.floor(L1.ang/(TAU/GFIX_N));if(tk!==L1.tooth){L1.tooth=tk;SFX.ratchet();}
  const p=L1.prog;L1.shutter.position.z=-.006-Math.min(1,p*10)*.012;L1.shutter.position.y=-.15+Math.max(0,(p-.1)/.9)*.108;L1.rack.position.y=-.03+p*.11;
  if(p>=1){L1.solved=true;SFX.clunk();toast('셔터가 끝까지 올라가고, 안쪽 칸에서 황동 캡슐이 모습을 드러냈다.');solveLock(0);}}

/* ═════════ 자물쇠 2 — 오른쪽: 서로 얽혀 도는 세 겹 고리 + 미끄럼 핀 ═════════ */
const L2={st:RING_INIT.slice(),ang:[0,0,0],peg:.195,solved:false,busy:false,rings:[],open:false};
const RING_R=[[.058,.092],[.097,.131],[.136,.170]],PEG_STOP=[.105,.144,.183];L2.rmid=RING_R.map(r=>(r[0]+r[1])/2);
{
  const g=fRight,hole=new THREE.Path();hole.absarc(0,0,.178,0,TAU,true);
  const plate=M(plateGeo([hole]),MAT.iron,g);reg('plateRight',plate,{view:()=>cubeView('cubeRight'),label:'기계 상자 — 오른쪽 면',click(){}});corners(g);
  put(plaque(.12,.026,(c,W,H)=>{c.font=`bold ${H*.5}px serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('II · ORBIS',W/2,H/2);}),g,-.135,-.192,.002);
  const rc=M(new THREE.CylinderGeometry(.172,.172,.066,48,1,true),MAT.velvetIn,g,0,0,-.0465,false);rc.rotation.x=PI/2;M(new THREE.CircleGeometry(.172,48),MAT.velvet,g,0,0,-.079,false);
  M(new THREE.CylinderGeometry(.176,.176,.07,48,1,true),MAT.iron,g,0,0,-.0485).rotation.x=PI/2;M(new THREE.CircleGeometry(.176,48),MAT.iron,g,0,0,-.0835,false).rotation.y=PI;
  const door=G(g,-.19,0,0);L2.door=door;const D=G(door,.19,0,0);
  M(lathe([[0,-.012],[.174,-.012],[.176,-.01],[.176,.002],[.172,.004],[0,.004]],96),MAT.brassD,D).rotation.x=PI/2;
  for(const y of [-.07,.07]){const h=M(cyl(.007,.007,.04,14),MAT.brassB,door,-.004,y,.004);}
  M(rbox(.012,.2,.002,.001,1),MAT.black,D,0,.1,.0045,false);          // 핀이 지나는 길
  M(lathe([[0,0],[.05,0],[.053,.004],[.046,.012],[.02,.016],[.02,.008],[0,.008]],48),MAT.brassB,D,0,0,.004).rotation.x=PI/2;
  M(cyl(.013,.013,.004,24),MAT.black,D,0,0,.013,false).rotation.x=PI/2;
  const mats=[MAT.brassB,MAT.copper,MAT.brass],ringMark=St({color:0xc01818,emissive:0x700808,emissiveIntensity:.8,roughness:.3,metalness:.2});
  for(let k=0;k<RING_N;k++){const [ri,ro]=RING_R[k],rg=G(D,0,0,.005);L2.rings.push(rg);const gap=.036/ri;
    M(sectorGeo(ri,ro,gap,.009),mats[k],rg);
    for(let i=1;i<8;i++){const a=PI/2+i*PI/4,rm=(ri+ro)/2;M(sph(.0046,12),MAT.steel,rg,Math.cos(a)*rm,Math.sin(a)*rm,.0105,false);}
    for(const s of [-1,1]){const a=PI/2+s*(gap/2+.022/ri);M(rbox(.0045,ro-ri-.008,.003,.001,1),ringMark,rg,Math.cos(a)*(ri+ro)/2,Math.sin(a)*(ri+ro)/2,.0105,false).rotation.z=a-PI/2;}
    reg('ring'+k,rg,{view:'cubeRight',label:()=>trf('{0} — 잡고 돌린다',tr(['첫째 고리 (가장 안쪽)','둘째 고리','셋째 고리 (가장 바깥)'][k])),enabled:()=>!L2.solved,click(){},
      dragStart(ray){if(L2.busy||L2.peg<.19)return this.ok=false;this.ok=true;const p=rayLocal(ray,g,.015);this.a=Math.atan2(p.y,p.x);this.acc=0;this.tk=0;},
      drag(ray){if(!this.ok)return;const p=rayLocal(ray,g,.015);if(!p)return;const a=Math.atan2(p.y,p.x),d=clamp(wrapPi(a-this.a),-.5,.5);this.a=a;this.acc+=d;l2Apply(k,d);
        const t=Math.round(this.acc/(PI/4));if(t!==this.tk){this.tk=t;SFX.ratchet();}},
      dragEnd(){if(!this.ok)return;const steps=Math.round(this.acc/(PI/4)),res=steps*PI/4-this.acc;L2.busy=true;let last=0;
        tween(.18,t=>{l2Apply(k,res*(t-last));last=t;},E.out,()=>{l2Commit(k,steps);L2.busy=false;});}});}
  // 미끄럼 핀
  const peg=G(D,0,.195,.012);L2.pegG=peg;M(lathe([[0,0],[.011,0],[.011,.006],[.006,.009],[.006,.016],[.0095,.02],[.0095,.024],[0,.027]],24),MAT.steel,peg).rotation.x=PI/2;
  M(new THREE.IcosahedronGeometry(.005,1),gemMat(0xb01008),peg,0,0,.027,false);hitProxy(peg,sph(.022,10),0,0,.012);
  reg('peg',peg,{view:'cubeRight',label:'미끄럼 핀 (중심 쪽으로 끌어내린다)',enabled:()=>!L2.solved,click(){},
    dragStart(ray){this.ok=!L2.busy;this.hit=false;const p=rayLocal(ray,g,.03);this.off=p?p.y-L2.peg:0;},
    drag(ray){if(!this.ok)return;const p=rayLocal(ray,g,.03);if(!p)return;const lim=l2PegLimit();const want=p.y-this.off;const v=clamp(want,lim,.195);
      if(want<lim-.004&&!this.hit&&lim>0){this.hit=true;SFX.clunk();toast('핀이 고리에 막혔다. 세 고리의 홈이 모두 핀이 지나는 길(맨 위)에 일직선으로 놓여야 한다.');}
      if(Math.floor(v*200)!==Math.floor(L2.peg*200))SFX.tick();l2SetPeg(v);},
    dragEnd(){if(!this.ok)return;l2ReleasePeg();}});
  const gm=makeItem('gearM');gm.position.set(0,0,-.05);gm.rotation.set(.18,.14,0);g.add(gm);M(cyl(.004,.004,.03,10),MAT.steel,g,0,0,-.064,false).rotation.x=PI/2;
  regPickup('gearM',gm,'cubeRight',()=>L2.open,.055);
  l2Commit(0,0);
}
function l2Apply(k,d){const a=L2.ang;for(const [r,sg] of RING_LINK[k])a[r]+=sg*d;L2.rings.forEach((r,i)=>r.rotation.z=a[i]);}
function l2Commit(k,steps){if(steps)L2.st=ringMove(L2.st,k,steps);for(let i=0;i<RING_N;i++)L2.ang[i]=L2.st[i]*PI/4;L2.rings.forEach((r,i)=>r.rotation.z=L2.ang[i]);if(steps){S.moves++;SFX.click();if(L2.st.every(v=>v===0))progress('ringsAligned');}}
function l2PegLimit(){for(let i=RING_N-1;i>=0;i--)if(L2.st[i])return PEG_STOP[i];return 0;}
function l2SetPeg(v){L2.peg=v;L2.pegG.position.y=v;}
function l2ReleasePeg(){if(L2.solved)return;if(L2.peg<=.03){l2Solve();return;}const a=L2.peg;L2.busy=true;tween(.25,t=>l2SetPeg(lerp(a,.195,t)),E.out,()=>{L2.busy=false;});}
function l2Solve(){L2.solved=true;l2SetPeg(0);SFX.clunk();toast('핀이 세 고리를 꿰뚫고 중심에 박혔다. 고리 전체가 금고 문처럼 열린다.');
  after(.5,()=>{SFX.whirr();tween(1.0,t=>{L2.rings.forEach((r,i)=>r.rotation.z=(i%2?-1:1)*t*TAU);},E.io);});
  after(1.6,()=>{SFX.latch();tween(1.5,t=>L2.door.rotation.y=-t*2.0,E.io,()=>{L2.open=true;});});solveLock(1);}

/* ═════════ 자물쇠 3 — 왼쪽: 미끄럼 빗장 ═════════ */
const L3={pieces:[],solved:false,open:false,s:.29/SLIDE_N,x0:-.165,y0:.145};
{
  const g=fLeft,hole=rrectHole(-.187,-.187,.374,.374,.01);
  const plate=M(plateGeo([hole]),MAT.brassD,g);reg('plateLeft',plate,{view:()=>cubeView('cubeLeft'),label:'기계 상자 — 왼쪽 면',click(){}});
  recess(g,0,0,.36,.36,.08);
  const door=G(g,-.19,0,0);L3.door=door;const D=G(door,.19,0,0);L3.D=D;
  const panel=M(rbox(.37,.37,.014,.008),MAT.ebony,D,0,0,-.007);reg('slidePanel',panel,{view:()=>cubeView('cubeLeft'),label:'기계 상자 — 왼쪽 면',click(){}});
  for(const y of [-.1,.1])M(cyl(.007,.007,.05,14),MAT.brassB,door,-.002,y,.004);
  const s=L3.s,bw=SLIDE_N*s;M(rbox(bw+.004,bw+.004,.004,.003,1),MAT.iron,D,L3.x0+bw/2,L3.y0-bw/2,.001,false);
  for(let i=1;i<SLIDE_N;i++){M(rbox(.0012,bw,.0012,.0004,1),MAT.brassD,D,L3.x0+i*s,L3.y0-bw/2,.0034,false);M(rbox(bw,.0012,.0012,.0004,1),MAT.brassD,D,L3.x0+bw/2,L3.y0-i*s,.0034,false);}
  // 테두리 (오른쪽 가운데 행에 출구)
  const fm=MAT.brass,t=.012;M(rbox(bw+2*t,t,.016,.003),fm,D,L3.x0+bw/2,L3.y0+t/2,.008);M(rbox(bw+2*t,t,.016,.003),fm,D,L3.x0+bw/2,L3.y0-bw-t/2,.008);
  M(rbox(t,bw,.016,.003),fm,D,L3.x0-t/2,L3.y0-bw/2,.008);M(rbox(t,2*s,.016,.003),fm,D,L3.x0+bw+t/2,L3.y0-s,.008);M(rbox(t,(SLIDE_N-3)*s,.016,.003),fm,D,L3.x0+bw+t/2,L3.y0-(3+(SLIDE_N-3)/2)*s,.008);
  M(rbox(.05,.008,.014,.002,1),fm,D,L3.x0+bw+.027,L3.y0-2*s+.004,.007);M(rbox(.05,.008,.014,.002,1),fm,D,L3.x0+bw+.027,L3.y0-3*s-.004,.007);M(rbox(.008,s+.016,.014,.002,1),fm,D,L3.x0+bw+.052,L3.y0-2.5*s,.007);
  put(plaque(.1,.022,(c,W,H)=>{c.font=`bold ${H*.5}px serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('III · PESSULUS',W/2,H/2);},2400),D,-.1,-.172,.001);
  const pm=[MAT.brassB,MAT.copper,MAT.brass];let mi=0;
  for(const [id,dir,r,c,len] of SLIDE_INIT){const pc={id,dir,r,c,len};const w=dir==='h'?len*s:s,h=dir==='h'?s:len*s;const o=G(D);pc.obj=o;
    if(id==='K'){M(rbox(w-.006,h-.006,.014,.006),MAT.steel,o,0,0,.011);M(new THREE.IcosahedronGeometry(.011,1),gemMat(0xb01008),o,-.02,0,.018,false).scale.z=.6;
      const ar=new THREE.Shape();ar.moveTo(0,-.012);ar.lineTo(.02,0);ar.lineTo(0,.012);ar.closePath();M(EXT(ar,.002,.0005,4),MAT.brassB,o,.012,0,.018,false);}
    else{M(rbox(w-.006,h-.006,.014,.006),pm[(mi++)%3],o,0,0,.011);const gr=dir==='h'?[w-.03,.004]:[.004,h-.03];M(rbox(gr[0],gr[1],.002,.001,1),MAT.brassD,o,0,0,.0185,false);
      for(const e of [-1,1])M(sph(.0045,10),MAT.steel,o,dir==='h'?e*(w/2-.014):0,dir==='h'?0:e*(h/2-.014),.0185,false);}
    L3.pieces.push(pc);l3Pos(pc,dir==='h'?c:r);
    reg('slide'+id,o,{view:'cubeLeft',label:id==='K'?'붉은 보석 빗장 (오른쪽 출구로 빼낸다)':'황동 막대 (밀어서 옮긴다)',enabled:()=>!L3.solved,click(){},
      dragStart(ray){const p=rayLocal(ray,D,.02);this.p0=p?(dir==='h'?p.x:-p.y):0;this.c0=dir==='h'?pc.c:pc.r;this.rg=l3Range(pc);this.cur=this.c0;},
      drag(ray){const p=rayLocal(ray,D,.02);if(!p)return;const v=clamp(this.c0+((dir==='h'?p.x:-p.y)-this.p0)/s,this.rg[0],this.rg[1]);
        if((v===this.rg[0]||v===this.rg[1])&&this.cur!==v&&v!==this.c0)SFX.tock();this.cur=v;l3Pos(pc,v);},
      dragEnd(){const n=Math.round(this.cur),a=this.cur;tween(.1,t=>l3Pos(pc,lerp(a,n,t)),E.out);l3Move(id,n);}});}
  const hk=M(new THREE.TorusGeometry(.012,.003,8,20,PI*1.4),MAT.steel,g,0,.1,-.052,false);hk.rotation.z=-PI*.2-PI/2;M(cyl(.003,.003,.075,8),MAT.steel,g,0,.148,-.052,false);
  const wt=makeItem('weight');wt.position.set(0,.0,-.052);g.add(wt);regPickup('weight',wt,'cubeLeft',()=>L3.open,.05);
}
function l3Pos(pc,v){const s=L3.s;if(pc.dir==='h')pc.obj.position.set(L3.x0+(v+pc.len/2)*s,L3.y0-(pc.r+.5)*s,0);else pc.obj.position.set(L3.x0+(pc.c+.5)*s,L3.y0-(v+pc.len/2)*s,0);}
function l3Occ(pieces,skip){const o=new Array(SLIDE_N*SLIDE_N).fill(false);for(const p of pieces){if(p===skip)continue;for(let k=0;k<p.len;k++){const r=p.dir==='h'?p.r:p.r+k,c=p.dir==='h'?p.c+k:p.c;o[r*SLIDE_N+c]=true;}}return o;}
function l3Range(pc,pieces=L3.pieces){const o=l3Occ(pieces,pc);let lo=pc.dir==='h'?pc.c:pc.r,hi=lo;const cell=v=>pc.dir==='h'?o[pc.r*SLIDE_N+v]:o[v*SLIDE_N+pc.c];
  while(lo-1>=0&&!cell(lo-1))lo--;while(hi+pc.len<=SLIDE_N-1&&!cell(hi+pc.len))hi++;return [lo,hi];}
function l3Move(id,n){const pc=L3.pieces.find(p=>p.id===id);if(L3.solved||!pc)return false;const rg=l3Range(pc),cur=pc.dir==='h'?pc.c:pc.r;if(n<rg[0]||n>rg[1])return false;
  if(n===cur){l3Pos(pc,n);return true;}if(pc.dir==='h')pc.c=n;else pc.r=n;if(S.fast)l3Pos(pc,n);S.moves++;SFX.click();
  if(pc.id==='K'&&pc.c===SLIDE_N-2)l3Solve(pc);else if(pc.id==='K')progress('slideK');return true;}
function l3Solve(pc){L3.solved=true;toast('붉은 보석 빗장이 출구로 빠져나가며 걸쇠를 밀어냈다.');
  after(.15,()=>{SFX.slide();tween(.5,t=>l3Pos(pc,SLIDE_N-2+t*.048/L3.s),E.io,()=>SFX.clunk());});
  after(1.3,()=>{SFX.latch();tween(1.5,t=>L3.door.rotation.y=-t*1.95,E.io,()=>{L3.open=true;});});solveLock(2);}

/* ═════════ 자물쇠 4 — 뒷면: 변형 열쇠 ═════════ */
const L4={solved:false,drawer:0,busy:false,open:false};
{
  const g=fBack,hole=rrectHole(-.15,-.2,.3,.1,.008);
  const plate=M(plateGeo([hole]),MAT.walnut,g);reg('plateBack',plate,{view:()=>cubeView('cubeBack'),label:'기계 상자 — 뒷면',click(){}});corners(g);
  const pq=plaque(.34,.11,(c,W,H)=>{const sy=H*.3,x0=W*.2,x1=W*.9;c.lineWidth=H*.05;c.beginPath();c.arc(W*.1,sy,H*.16,0,TAU);c.stroke();c.beginPath();c.arc(W*.1,sy,H*.05,0,TAU);c.fill();
    c.lineWidth=H*.075;c.beginPath();c.moveTo(W*.1+H*.16,sy);c.lineTo(x1,sy);c.stroke();
    const tw=W*.07,base=sy+H*.035,u=H*.13;KEY_TARGET.forEach((lv,i)=>{const x=W*.4+i*W*.125;c.fillRect(x-tw/2,base,tw,H*.07+lv*u);});
    c.lineWidth=1.5;c.setLineDash([6,6]);c.font=`${H*.1}px serif`;c.textAlign='left';c.textBaseline='middle';for(let k=0;k<4;k++){const y=base+H*.07+k*u;c.beginPath();c.moveTo(W*.33,y);c.lineTo(W*.9,y);c.stroke();c.fillText(String(k),W*.915,y);}c.setLineDash([]);
    c.font=`bold ${H*.11}px serif`;c.textAlign='left';c.fillText('IV · CLAVIS',W*.035,H*.87);},2600);
  pq.position.set(0,.135,.002);g.add(pq);reg('keyPlaque',pq,{view:'cubeBack',label:'열쇠 날 도안',click(){toast(trf('열쇠의 옆모습이 새겨져 있다. 손잡이 쪽부터 날 네 개의 길이가 눈금 {0} 에 닿아 있다.',KEY_TARGET.join(' · ')));progress('sawPlaque');}});
  const es=G(g,0,.005,0);L4.es=es;
  M(lathe([[0,0],[.062,0],[.066,.004],[.06,.01],[.05,.012],[.046,.008],[0,.008]],64),MAT.brassB,es).rotation.x=PI/2;
  for(let i=0;i<8;i++){const a=i/8*TAU+PI/8;M(sph(.004,10),MAT.steel,es,Math.cos(a)*.055,Math.sin(a)*.055,.011,false);}
  const plug=G(es,0,0,.008);L4.plug=plug;M(cyl(.03,.03,.006,40),MAT.steel,plug).rotation.x=PI/2;
  M(cyl(.0075,.0075,.003,20),MAT.black,plug,0,0,.003,false).rotation.x=PI/2;M(rbox(.0065,.026,.003,.001,1),MAT.black,plug,0,-.012,.003,false);
  hitProxy(es,cyl(.06,.06,.03,16),0,0,.015).rotation.x=PI/2;
  reg('keyhole',es,{view:'cubeBack',label:'열쇠 구멍',enabled:()=>!L4.solved,
    click(){toast('정교한 열쇠 구멍이다. 위쪽 명판에 맞는 열쇠의 날 모양이 새겨져 있다.');},
    use(id){if(L4.busy)return true;if(id==='keyShaft'){toast('열쇠 몸통은 구멍에 들어가지만, 손잡이가 없어 돌릴 수가 없다.');SFX.deny();return true;}
      if(id==='keyBow'){toast('손잡이만으로는 아무것도 할 수 없다. 열쇠 몸통과 합쳐야 한다.');return true;}
      if(id!=='morphKey')return false;l4TryKey();return true;}});
  // 서랍
  const dr=G(g,0,-.15,0);L4.dr=dr;M(rbox(.296,.096,.012,.004),MAT.ebony,dr,0,0,-.006);M(rbox(.24,.05,.003,.002,1),MAT.brass,dr,0,0,.001,false);
  M(lathe([[0,0],[.01,0],[.012,.004],[.007,.008],[.011,.016],[0,.019]],20),MAT.brassB,dr,0,0,.002).rotation.x=PI/2;
  M(rbox(.28,.004,.15,.001,1),MAT.walnut,dr,0,-.044,-.085);M(rbox(.004,.07,.15,.001,1),MAT.walnut,dr,-.14,-.01,-.085);M(rbox(.004,.07,.15,.001,1),MAT.walnut,dr,.14,-.01,-.085);M(rbox(.28,.07,.004,.001,1),MAT.walnut,dr,0,-.01,-.16);
  M(rbox(.27,.003,.14,.001,1),MAT.velvet,dr,0,-.04,-.085,false);
  const hd=makeItem('handle');hd.position.set(.01,-.024,-.08);hd.rotation.set(0,.3,PI/2);dr.add(hd);regPickup('handle',hd,'cubeBack',()=>L4.open,.045);
}
function l4TryKey(){L4.busy=true;const ok=S.keyTeeth.every((v,i)=>v===KEY_TARGET[i]);
  const k=makeItem('morphKey');const kk=G(L4.es,0,0,.16);kk.add(k);k.rotation.y=PI/2;k.position.z=.03;       // 날이 아래, 끝이 안쪽
  SFX.slide();tween(.6,t=>kk.position.z=.16-.18*t,E.io,()=>{SFX.click();
    if(ok){removeItem('morphKey');after(.25,()=>{SFX.latch();tween(.8,t=>{kk.rotation.z=-t*PI/2;L4.plug.rotation.z=-t*PI/2;},E.io,()=>{
        L4.solved=true;L4.busy=false;toast('날이 자물쇠 속 핀들과 정확히 맞물렸다. 아래쪽 서랍이 밀려 나온다.');solveLock(3);
        after(.5,()=>{SFX.wood();tween(1.1,t=>{L4.dr.position.z=t*.15;},E.back,()=>{L4.open=true;});
          if(S.mode==='focus'&&S.view==='cubeBack')flyTo(VIEWS.cubeBackIn.pos,VIEWS.cubeBackIn.tgt,40,S.fast?.05:1.3);});});});}
    else{SFX.rattle();tween(.5,t=>{kk.rotation.z=Math.sin(t*PI*5)*.14*(1-t);},E.lin,()=>{
        toast('열쇠가 들어가긴 하지만 돌아가지 않는다. 날의 모양이 명판의 도안과 다르다. (인벤토리에서 열쇠를 살펴보며 날을 조절)');
        tween(.5,t=>kk.position.z=-.02+.18*t,E.io,()=>{L4.es.remove(kk);L4.busy=false;});});}});}

/* ═════════ 자물쇠 5 — 윗면: 기울임 구슬 미로 (물리) ═════════ */
const L5={hasBall:false,hasHandle:false,solved:false,x:MAZE.start[0],y:MAZE.start[1],vx:0,vy:0,tx:0,ty:0,cx:0,cy:0,kx:0,ky:0,segs:[],dragging:false,hitT:0};
{
  const g=fTop;const plate=M(plateGeo(),P({map:TEX.ebony,color:0x8a7a6c,roughness:.5,clearcoat:.3,envMapIntensity:.2}),g);reg('plateTop',plate,{view:()=>cubeView('cubeTop'),label:'기계 상자 — 윗면',click(){}});
  M(lathe([[.186,0],[.2,0],[.204,.004],[.204,.016],[.198,.022],[.192,.022],[.19,.018],[.186,.018]],96),MAT.brassB,g).rotation.x=PI/2;
  put(plaque(.1,.022,(c,W,H)=>{c.font=`bold ${H*.5}px serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('V · LABYRINTHUS',W/2,H/2);},2400),g,0,-.196,.002);
  const tray=G(g,0,0,.008);L5.tray=tray;
  M(lathe([[0,0],[.184,0],[.184,.004],[0,.004]],96),P({map:TEX.ebony,color:0x6a5c50,roughness:.5,clearcoat:.3,envMapIntensity:.15}),tray,0,0,-.004).rotation.x=PI/2;
  M(new THREE.CircleGeometry(MAZE.hole,32),MAT.black,tray,0,0,.0004,false);M(tor(MAZE.hole+.002,.002,8,36),MAT.brassB,tray,0,0,.001,false);
  M(new THREE.CircleGeometry(.011,24),St({color:0x1d4a2f,roughness:.8}),tray,MAZE.start[0],MAZE.start[1],.0004,false);
  const wh=.011,wm=MAT.brass;
  M(lathe([[MAZE.Ro,0],[MAZE.Ro+.004,0],[MAZE.Ro+.004,wh],[MAZE.Ro,wh],[MAZE.Ro,0]],96),wm,tray).rotation.x=PI/2;
  for(const r of MAZE.rings){const ga=MAZE.gapW/r.R;const m=M(sectorGeo(r.R-MAZE.wall,r.R+MAZE.wall,ga,wh,.0006),wm,tray);m.rotation.z=(r.gap-90)*DEG;
    const h=ga/2,a0=r.gap*DEG+h,a1=r.gap*DEG-h+TAU,n=Math.ceil((a1-a0)/(5*DEG));
    for(let i=0;i<n;i++){const p=a0+(a1-a0)*i/n,q=a0+(a1-a0)*(i+1)/n;L5.segs.push([r.R*Math.cos(p),r.R*Math.sin(p),r.R*Math.cos(q),r.R*Math.sin(q)]);}}
  for(const r of MAZE.radials){const a=r.a*DEG,rm=(r.r0+r.r1)/2;const m=M(rbox(r.r1-r.r0,MAZE.wall*2,wh,.001,1),wm,tray,Math.cos(a)*rm,Math.sin(a)*rm,wh/2);m.rotation.z=a;
    L5.segs.push([r.r0*Math.cos(a),r.r0*Math.sin(a),r.r1*Math.cos(a),r.r1*Math.sin(a)]);}
  const ball=M(sph(MAZE.ball,28),MAT.chrome,tray,L5.x,L5.y,MAZE.ball);ball.visible=false;L5.ball=ball;
  M(lathe([[.19,.0],[.19,.03],[.184,.044],[.16,.058],[.11,.07],[.05,.076],[0,.078]],72),P({color:0xffffff,roughness:.02,transparent:true,opacity:.05,envMapIntensity:.3,depthWrite:false}),g,0,0,.02,false).rotation.x=PI/2;
  // 구슬 투입구, 손잡이 꽂이
  // 구슬 투입구: 테두리 위의 깔때기 → 유리 덮개를 뚫고 들어가는 경사관 → 미로 출발점 위
  const iTop=V3(.207,0,.066),iBot=V3(.171,0,.031),iDir=iTop.clone().sub(iBot).normalize(),iLen=iTop.distanceTo(iBot),qY=new THREE.Quaternion().setFromUnitVectors(V3(0,1,0),iDir),qZ=new THREE.Quaternion().setFromUnitVectors(V3(0,0,1),iDir);
  const tubeM=St({color:0xc9a155,metalness:1,roughness:.4,roughnessMap:TEX.brushed,envMapIntensity:.9,side:THREE.DoubleSide});
  const tube=M(new THREE.CylinderGeometry(.0112,.0112,iLen,28,1,true),tubeM,g);tube.position.copy(iTop).add(iBot).multiplyScalar(.5);tube.quaternion.copy(qY);
  const fun=M(lathe([[.0112,0],[.0125,.002],[.021,.016],[.0225,.017],[.0225,.019],[.0205,.019],[.0118,.004],[.0112,.004]],32),tubeM,g);fun.position.copy(iTop).addScaledVector(iDir,-.002);fun.quaternion.copy(qY);
  for(const [k,r] of [[.5,.0128],[.02,.0128]]){const c=M(tor(r,.0022,10,32),MAT.brassB,g,0,0,0,false);c.position.copy(iBot).addScaledVector(iDir,iLen*k);c.quaternion.copy(qZ);}   // 덮개를 지나는 자리의 물림쇠, 관 끝 테
  M(rbox(.012,.03,.022,.003,1),MAT.brass,g,.207,0,.04);                                                                                          // 깔때기 받침
  L5.inlet={top:iTop.clone().addScaledVector(iDir,.012),bot:iBot.clone()};
  const sock=G(g,.172,-.172,.0);L5.sock=sock;M(lathe([[0,0],[.02,0],[.022,.004],[.016,.01],[.009,.012],[.009,.006],[0,.006]],28),MAT.brassB,sock).rotation.x=PI/2;M(rbox(.012,.012,.004,.001,1),MAT.black,sock,0,0,.0105,false);
  const hd=makeItem('handle');hd.rotation.x=PI/2;hd.position.z=.04;hd.visible=false;sock.add(hd);L5.handle=hd;
  hitProxy(g,cyl(.215,.215,.012,32),0,0,.05).rotation.x=PI/2;hitProxy(sock,sph(.035,8),0,0,.03);
  const it={view:()=>cubeView('cubeTop'),label:()=>L5.solved?'구슬 미로':(L5.hasBall&&L5.hasHandle)?'구슬 미로 (드래그하거나 방향키로 판을 기울인다)':'유리 덮개 아래의 원형 미로',
    click(){if(L5.solved)return;if(!L5.hasBall&&!L5.hasHandle)toast('유리 덮개 아래 원형 미로가 있다. 한가운데에 구멍이 뚫려 있지만 굴릴 구슬이 없고, 판을 기울일 손잡이 꽂이도 비어 있다. 오른쪽 가장자리에는 덮개 안으로 이어지는 황동 깔때기가 있다.');
      else if(!L5.hasBall)toast('손잡이는 꽂았지만 미로 안에 굴릴 구슬이 없다. 오른쪽 가장자리의 깔때기가 덮개 안쪽 출발점으로 이어져 있다.');
      else if(!L5.hasHandle)toast('구슬은 들어갔지만 판이 고정되어 기울일 수 없다. 모서리의 네모난 꽂이에 손잡이가 필요하다.');},
    use(id){if(id==='ball'&&!L5.hasBall){removeItem('ball');L5.hasBall=true;L5.busy=true;ball.visible=true;SFX.place();      // 깔때기에 떨어뜨리면 경사관을 타고 미로 안으로 굴러 들어간다
        const a=L5.inlet.top,b=L5.inlet.bot,tz=-.008,d=S.fast?.01:1;ball.position.set(a.x,a.y,a.z+tz+.05);
        tween(.28*d,t=>ball.position.z=a.z+tz+.05*(1-t),E.in,()=>{SFX.ballHit(.3);tween(.4*d,t=>ball.position.set(lerp(a.x,b.x,t),0,lerp(a.z,b.z,t)+tz),E.in,()=>{
          tween(.2*d,t=>ball.position.set(lerp(b.x,L5.x,t),0,lerp(b.z+tz,MAZE.ball,t)),E.in,()=>{SFX.ballHit(.35);L5.busy=false;ball.position.set(L5.x,L5.y,MAZE.ball);l5Ready();});});});return true;}
      if(id==='handle'&&!L5.hasHandle){removeItem('handle');L5.hasHandle=true;hd.visible=true;SFX.latch();tween(.35,t=>hd.position.z=lerp(.08,.04,t),E.out);l5Ready();return true;}
      if(id==='capsule'){toast('캡슐째로는 깔때기에 들어가지 않는다. 캡슐을 살펴보고 열어야 한다.');return true;}return false;},
    dragStart(){L5.dragging=true;},drag(ray,ev,dx,dy){if(!l5Active())return;L5.tx=clamp(dx*.0011,-.12,.12);L5.ty=clamp(-dy*.0011,-.12,.12);},dragEnd(){L5.dragging=false;L5.tx=L5.ty=0;}};
  reg('top',g,it);IT.plateTop=it;
}
const l5Active=()=>L5.hasBall&&L5.hasHandle&&!L5.solved&&!L5.busy;
function l5Ready(){progress('top');if(l5Active())toast('준비가 끝났다. 윗면을 드래그하거나 방향키(WASD)로 판을 기울여 구슬을 한가운데 구멍까지 굴리자.');}
function l5Step(dt){ // 구슬 물리: 경사 가속 + 구름 저항 + 벽 충돌(원-캡슐)
  const A=7.0,rb=MAZE.ball,lim=MAZE.Ro-rb,minD=rb+MAZE.wall,e=.32;const n=Math.max(1,Math.ceil(dt/(1/300))),h=dt/n;let hit=0;
  for(let s=0;s<n;s++){
    L5.vx+=A*Math.sin(L5.cx)*h;L5.vy+=A*Math.sin(L5.cy)*h;const dmp=Math.exp(-1.1*h);L5.vx*=dmp;L5.vy*=dmp;L5.x+=L5.vx*h;L5.y+=L5.vy*h;
    const r=Math.hypot(L5.x,L5.y);
    if(r>lim){const nx=L5.x/r,ny=L5.y/r;L5.x=nx*lim;L5.y=ny*lim;const vn=L5.vx*nx+L5.vy*ny;if(vn>0){L5.vx-=(1+e)*vn*nx;L5.vy-=(1+e)*vn*ny;hit=Math.max(hit,vn);}}
    for(const sg of L5.segs){const ex=sg[2]-sg[0],ey=sg[3]-sg[1];let t=((L5.x-sg[0])*ex+(L5.y-sg[1])*ey)/(ex*ex+ey*ey);t=t<0?0:t>1?1:t;
      const px=sg[0]+ex*t,py=sg[1]+ey*t,dx=L5.x-px,dy=L5.y-py,d=Math.hypot(dx,dy);
      if(d<minD&&d>1e-9){const nx=dx/d,ny=dy/d;L5.x=px+nx*minD;L5.y=py+ny*minD;const vn=L5.vx*nx+L5.vy*ny;if(vn<0){L5.vx-=(1+e)*vn*nx;L5.vy-=(1+e)*vn*ny;hit=Math.max(hit,-vn);}}}
    if(Math.hypot(L5.x,L5.y)<MAZE.hole-.003){l5Solve();return;}
  }
  if(hit>.06&&S.time-L5.hitT>.07){L5.hitT=S.time;SFX.ballHit(hit);}
}
function l5Update(dt){
  if(l5Active()){const tx=clamp(L5.tx+L5.kx*.1,-.12,.12),ty=clamp(L5.ty+L5.ky*.1,-.12,.12);const k=Math.min(1,dt*9);L5.cx+=(tx-L5.cx)*k;L5.cy+=(ty-L5.cy)*k;l5Step(dt);}
  else{L5.cx*=.9;L5.cy*=.9;}
  L5.tray.rotation.y=L5.cx*.7;L5.tray.rotation.x=-L5.cy*.7;L5.handle.rotation.set(PI/2-L5.cy*2.2,0,-L5.cx*2.2);
  if(L5.ball.visible&&!L5.solved){const b=L5.ball;const sp=Math.hypot(L5.vx,L5.vy);if(l5Active()){b.position.x=L5.x;b.position.y=L5.y;
      if(sp>1e-4){_d.set(-L5.vy,L5.vx,0).normalize();b.rotateOnWorldAxis(_d.transformDirection(L5.tray.matrixWorld),sp*dt/MAZE.ball);}}
    if(rollGain&&!S.fast)rollGain.gain.value=muted?0:Math.min(.12,sp*.5);}
}
function l5Solve(){L5.solved=true;L5.tx=L5.ty=0;if(rollGain)rollGain.gain.value=0;const b=L5.ball,x=b.position.x,y=b.position.y;SFX.ballHit(.5);
  tween(.45,t=>{b.position.set(lerp(x,0,t),lerp(y,0,t),MAZE.ball-t*.03);},E.in,()=>{b.visible=false;SFX.thud();});
  toast('구슬이 한가운데 구멍으로 떨어졌다. 상자 깊은 곳에서 무언가 풀리는 소리가 난다.');after(.5,()=>solveLock(4));}

/* ═════════ 피날레 — 큐브가 꽃처럼 열리고 심장이 솟는다 ═════════ */
const coreG=G(cube,0,-.2,0);coreG.visible=false;
{
  M(lathe([[0,0],[.1,0],[.11,.01],[.08,.03],[.035,.05],[.03,.13],[.05,.15],[.06,.16],[.05,.168],[.03,.158],[0,.156]],48),MAT.brassB,coreG);
  // 받침을 바닥에서 밀어 올리는 승강 기둥 (올라오기 전에는 받침 탁자 속에 들어가 있다)
  M(cyl(.019,.019,.24,24),MAT.steel,coreG,0,-.12,0);for(let k=0;k<9;k++)M(tor(.0195,.0022,8,28),MAT.brassD,coreG,0,-.012-k*.022,0,false).rotation.x=PI/2;
  M(lathe([[.021,0],[.062,0],[.07,.006],[.066,.014],[.04,.02],[.03,.036],[.021,.036]],40),MAT.brass,cube,0,-.209,0);for(let k=0;k<6;k++){const a=k/6*TAU;screw(cube,Math.cos(a)*.055,-.2015,Math.sin(a)*.055,.004).rotation.x=-PI/2;}
  // 구슬을 붙잡는 황동 테와 꼭대기의 열쇠 꽂이
  for(const ry of [0,PI/2]){const r=M(tor(.0462,.0026,10,56),MAT.brassB,coreG,0,.195,0,false);r.rotation.y=ry;}M(tor(.0462,.003,10,56),MAT.brassB,coreG,0,.195,0,false).rotation.x=PI/2;
  const sock=G(coreG,0,.236,0);coreG.userData.sock=sock;M(lathe([[0,0],[.016,0],[.018,.004],[.013,.01],[.0115,.02],[.008,.021],[.008,.012],[0,.012]],28),MAT.brassB,sock);for(let k=0;k<4;k++){const a=k/4*TAU;M(sph(.0028,8),MAT.steel,sock,Math.cos(a)*.0125,.012,Math.sin(a)*.0125,false);}
  const orb=M(sph(.045,40),P({color:0xffc060,emissive:0xff9a30,emissiveIntensity:1.4,roughness:.1,transparent:true,opacity:.55,clearcoat:1,depthWrite:false}),coreG,0,.195,0,false);
  const mk=makeItem('masterKey');mk.position.set(0,.349,0);mk.scale.setScalar(1.3);coreG.add(mk);coreG.userData.mk=mk;
  coreG.userData.light=new THREE.PointLight(0xffb050,0,2.5,1.5);coreG.userData.light.position.y=.25;coreG.add(coreG.userData.light);
  regPickup('masterKey',mk,'cubeCore',()=>S.flags.coreOpen,.07);
}
function finale(){if(S.flags.finale)return;S.flags.finale=true;coreG.visible=true;SFX.grand();SFX.whirr();toast('다섯 자물쇠가 모두 풀렸다. 상자가 스스로 열리기 시작한다…');
  if(S.mode==='inspect')closeInspect();if(S.mode==='focus'||S.mode==='explore')enterFocus('cubeCore');
  tween(1.6,t=>{topLift.position.z=FACE+t*.24;},E.io,()=>SFX.clunk());
  after(1.2,()=>{SFX.whirr();tween(2.2,t=>{for(const n of ['front','right','back','left'])faces[n].pivot.rotation.x=t*52*DEG;},E.io,()=>SFX.thud());});
  after(2.6,()=>{tween(2.4,t=>{coreG.position.y=-.2+t*.19;coreG.userData.light.intensity=t*3;},E.out,()=>{S.flags.coreOpen=true;SFX.chime();toast('승강 기둥이 받침을 밀어 올리자, 구슬 꼭대기에 꽂힌 태엽 열쇠가 모습을 드러냈다.');progress('core');});});}
function cubeView(v){return S.flags.finale?'cubeCore':v;}

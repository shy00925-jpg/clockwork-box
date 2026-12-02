/* ───────────────────────── 시점(뷰) ───────────────────────── */
const VIEWS={
  cubeFront:{pos:[0,CY+.09,1.24],tgt:[0,CY-.03,.2],name:'정면'},cubeRight:{pos:[1.24,CY+.09,0],tgt:[.2,CY-.03,0]},
  cubeBack:{pos:[0,CY+.09,-1.24],tgt:[0,CY-.03,-.2]},cubeLeft:{pos:[-1.24,CY+.09,0],tgt:[-.2,CY-.03,0]},
  cubeTop:{pos:[0,CY+1.12,.52],tgt:[0,CY+.2,-.02]},cubeCore:{pos:[0,CY+.46,1.5],tgt:[0,CY+.16,0]},
  desk:{pos:[-1.3,1.72,-.3],tgt:[-2.2,.8,-.3]},blueprint:{pos:[-1.72,1.66,-.3],tgt:[-2.97,1.66,-.3]},
  clock:{pos:[.34,1.2,-1.3],tgt:[2.74,.9,-1.3]},shelf:{pos:[-1.15,1.36,-1.98],tgt:[-1.15,1.09,-2.78]},
  chart:{pos:[1.15,1.72,-1.85],tgt:[1.15,1.72,-2.97]},window:{pos:[1.92,1.5,1.34],tgt:[2.95,1.12,1.36]},shelfIn:{pos:[-1.2,1.6,-2.36],tgt:[-1.17,1.045,-2.775]},clockIn:{pos:[1.93,1.02,-1.3],tgt:[2.5,.22,-1.32]},cubeBackIn:{pos:[0,CY+.56,-.74],tgt:[0,CY-.17,-.31]},door:{pos:[0,1.3,1.7],tgt:[0,1.14,2.97]}};
const ORBIT=['cubeFront','cubeRight','cubeBack','cubeLeft'];
const player={x:.9,z:2.15,yaw:.32,pitch:-.12,walk:0,step:0};
const cam={tgt:V3(0,CY,0),fly:null,lastSide:'cubeFront',fovBase:62};
// PC: 탐색 중에는 마우스를 화면에 고정해, 움직이는 대로 시점이 따라온다. (터치 기기는 끌어서 둘러보기)
const isLocked=()=>document.pointerLockElement===canvas;
let lockFail=false,mouseIn=true;   // lockFail: 브라우저가 마우스 고정을 거부한 경우 → 고정 없이도 마우스 이동으로 시점이 돈다
function lockMouse(){if(S.touch||S.ended||S.mode!=='explore'||QS.has('nolock')||isLocked())return;if(!canvas.requestPointerLock){lockFail=true;return;}
  try{const p=canvas.requestPointerLock();if(p&&p.catch)p.catch(()=>{lockFail=true;});}catch(_){lockFail=true;}
  setTimeout(()=>{if(!isLocked()&&S.mode==='explore'&&document.hasFocus())lockFail=true;},600);}
document.addEventListener('pointerlockerror',()=>{lockFail=true;});
document.addEventListener('mouseleave',()=>{mouseIn=false;});document.addEventListener('mouseenter',()=>{mouseIn=true;});
document.addEventListener('pointerlockchange',()=>{if(isLocked())lockFail=false;if(!isLocked()&&S.mode==='explore'&&S.started&&!S.ended&&!S.touch)toast('커서가 풀렸다. 인벤토리·힌트를 누를 수 있다. 화면을 클릭하면 다시 마우스로 둘러본다.');syncUI();});
const fovAdj=f=>{const a=camera.aspect;return a>=1.2?f:2*Math.atan(Math.tan(f*DEG/2)*Math.min(2.1,1.2/a))/DEG;};   // 세로 화면에서도 큐브가 잘리지 않게
function setFov(f){cam.fovBase=f;camera.fov=fovAdj(f);applyView();}
// 작은 화면에서는 확대 화면을 인벤토리 위쪽으로 살짝 올려 그린다
function applyView(){const w=Math.max(2,innerWidth),h=Math.max(2,innerHeight),sm=h<520||w<760;if(sm&&S.mode==='focus'&&!S.ended){camera.fov=fovAdj(cam.fovBase)*1.1;camera.setViewOffset(w,h,0,Math.round(h*.085),w,h);}else camera.clearViewOffset();camera.updateProjectionMatrix();}
function flyTo(pos,tgt,fov,dur,done){const p0=camera.position.clone(),t0=cam.tgt.clone(),f0=cam.fovBase,p1=V3(...pos),t1=V3(...tgt);
  const r0=Math.hypot(p0.x,p0.z),r1=Math.hypot(p1.x,p1.z),orbit=r0<1.5&&r1<1.5&&r0>.3&&r1>.3,a0=Math.atan2(p0.x,p0.z),da=wrapPi(Math.atan2(p1.x,p1.z)-a0);
  if(cam.fly)cam.fly.dead=true;
  cam.fly=tween(dur,t=>{camera.position.lerpVectors(p0,p1,t);if(orbit){const r=lerp(r0,r1,t),a=a0+da*t;camera.position.x=Math.sin(a)*r;camera.position.z=Math.cos(a)*r;}
    cam.tgt.lerpVectors(t0,t1,t);camera.lookAt(cam.tgt);setFov(lerp(f0,fov,t));},E.io,()=>{cam.fly=null;done&&done();});}
function enterFocus(v){if(!VIEWS[v])return;if(S.mode==='explore'){_d.set(0,0,-1).applyQuaternion(camera.quaternion);cam.tgt.copy(camera.position).addScaledVector(_d,1.5);}
  if(isLocked())document.exitPointerLock();S.mode='focus';S.view=v;if(ORBIT.includes(v))cam.lastSide=v;L5.tx=L5.ty=L5.kx=L5.ky=0;
  const vv=v==='shelf'&&boxS.target>.5?VIEWS.shelfIn:v==='clock'&&S.flags.clockDone?VIEWS.clockIn:v==='cubeBack'&&L4.open&&!S.flags.got_handle?VIEWS.cubeBackIn:VIEWS[v];flyTo(vv.pos,vv.tgt,v.startsWith('cube')?40:46,S.fast?.05:.95);syncUI();}
function exitFocus(){if(S.mode!=='focus')return;S.mode='explore';S.view=null;L5.tx=L5.ty=L5.kx=L5.ky=0;
  const p=[player.x,1.6,player.z],cp=Math.cos(player.pitch);const t=[p[0]-Math.sin(player.yaw)*cp*1.5,p[1]+Math.sin(player.pitch)*1.5,p[2]-Math.cos(player.yaw)*cp*1.5];
  flyTo(p,t,62,S.fast?.05:.8);syncUI();lockMouse();}
function orbit(d){if(S.mode!=='focus'||!S.view.startsWith('cube')||S.view==='cubeCore')return;
  if(d==='up'){enterFocus(S.view==='cubeTop'?cam.lastSide:'cubeTop');return;}
  const i=ORBIT.indexOf(S.view==='cubeTop'?cam.lastSide:S.view);enterFocus(ORBIT[(i+d+4)%4]);}

/* ───────────────────────── UI ───────────────────────── */
let toastT=0;
function toast(msg){msg=fixJosa(tr(msg));if(S.fast)return;const el=$('toast');el.textContent=msg;el.classList.add('on');toastT=Math.max(2.8,msg.length*.085);}
function syncUI(){const m=S.mode,play=S.started&&!S.ended;
  $('cross').classList.toggle('hidden',!(m==='explore'&&play&&!S.touch&&isLocked()));$('joy').classList.toggle('hidden',!(m==='explore'&&play&&S.touch));if(m!=='explore')joyReset();$('focusUI').classList.toggle('hidden',m!=='focus'||!play);
  $('orbit').classList.toggle('hidden',!(play&&m==='focus'&&S.view&&S.view.startsWith('cube')&&S.view!=='cubeCore'));
  $('btnU').textContent=tr(S.view==='cubeTop'?'▼ 옆면':'▲ 윗면');
  $('inspectUI').classList.toggle('hidden',m!=='inspect');$('invHelp').classList.toggle('hidden',!(S.selected&&m!=='inspect'&&play));
  for(const id of ['hud','btns','inv'])$(id).classList.toggle('hidden',!play);}
const THUMB={};
function renderInv(newId){const el=$('inv');el.innerHTML='';if(!S.inv.length){el.innerHTML='<span id="invEmpty">'+tr('가진 물건이 없다')+'</span>';syncUI();return;}
  S.inv.forEach((id,i)=>{const d=document.createElement('div');d.className='slot'+(S.selected===id?' sel':'')+(newId===id?' new':'');d.dataset.id=id;
    if(!THUMB[id]&&!S.fast)THUMB[id]=makeThumb(id);d.innerHTML=`<img src="${THUMB[id]||''}" alt=""><span class="nm">${i+1}. ${tr(ITEMS[id].name)}</span>`;
    d.onclick=e=>{e.stopPropagation();slotClick(id);};d.ondblclick=e=>{e.stopPropagation();S.selected=id;openInspect(id);};el.appendChild(d);});syncUI();}
function slotClick(id){initAudio();if(S.mode==='inspect'){openInspect(id);return;}
  if(S.selected&&S.selected!==id){if(combine(S.selected,id))return;}
  S.selected=S.selected===id?null:id;SFX.tick();renderInv();
  if(S.selected&&!S.flags.tipUse){S.flags.tipUse=true;toast(trf(S.touch?'{0} 선택됨 — 쓸 곳을 누르면 사용, 🔍 버튼으로 자세히 살펴보기, 다른 물건을 누르면 합치기.':'{0} 선택됨 — 쓸 곳을 클릭하면 사용, F 키로 자세히 살펴보기, 다른 물건을 클릭하면 합치기.',tr(ITEMS[id].name)));}}
function addItem(id,quiet){if(S.inv.includes(id))return;S.inv.push(id);S.flags['got_'+id]=true;renderInv(id);if(!quiet){SFX.pick();toast(trf('「{0}」을(를) 손에 넣었다.',tr(ITEMS[id].name)));}progress('item:'+id);}
function removeItem(id){S.inv=S.inv.filter(x=>x!==id);if(S.selected===id)S.selected=null;renderInv();}
function combine(a,b){const pair=[a,b].sort().join('+');
  if(pair==='keyBow+keyShaft'){removeItem('keyShaft');removeItem('keyBow');SFX.latch();addItem('morphKey',true);S.selected='morphKey';renderInv('morphKey');
    toast('손잡이의 물림쇠 구멍에 열쇠 몸통을 끼워 맞췄다. 「변형 열쇠」가 완성되었다.');if(!S.fast)openInspect('morphKey');return true;}
  SFX.deny();toast(trf('{0}와(과) {1}은(는) 서로 맞물리지 않는다.',tr(ITEMS[a].name),tr(ITEMS[b].name)));return false;}
function regPickup(id,obj,view,enabled,pr=.04){hitProxy(obj,sph(pr,8));
  reg('pick_'+id,obj,{view,label:()=>trf('{0} (집는다)',tr(ITEMS[id].name)),enabled:()=>obj.visible&&!S.flags['got_'+id]&&(!enabled||enabled()),click(){takeWorld(id,obj);}});}
function takeWorld(id,obj){if(S.flags['got_'+id])return;S.flags['got_'+id]=true;detachPick(obj);
  const p0=obj.position.clone(),p1=obj.parent.worldToLocal(camera.position.clone()).lerp(p0,.45),s0=obj.scale.x;
  tween(S.fast?.01:.4,t=>{obj.position.lerpVectors(p0,p1,t);obj.scale.setScalar(s0*(1-t*.7));},E.in,()=>{obj.visible=false;});addItem(id);}
let letterAt=-1e9;
function showLetter(){letterAt=performance.now();SFX.paper();$('letterSheet').innerHTML=ui('letter');$('letter').classList.remove('hidden');progress('letter');}

/* ───────────────────────── 물건 살펴보기 ───────────────────────── */
const ins={id:null,obj:null,prev:'explore',busy:false};
function openInspect(id){if(!id||!S.inv.includes(id)||S.ended)return;if(S.mode!=='inspect')ins.prev=S.mode;if(isLocked())document.exitPointerLock();
  iHolder.clear();ins.id=id;ins.busy=false;ins.model=makeItem(id);ins.obj=fitItem(ins.model,.115);ins.obj.rotation.set(.35,-.5,0);iHolder.add(ins.obj);iCam.position.z=.62;
  if(id==='morphKey'||id==='keyShaft')ins.obj.rotation.set(.1,0,0);
  inspectPass.enabled=true;S.mode='inspect';$('insName').textContent=tr(ITEMS[id].name);$('insDesc').textContent=tr(ITEMS[id].desc);SFX.tick();syncUI();}
function closeInspect(){if(S.mode!=='inspect')return;iHolder.clear();inspectPass.enabled=false;S.mode=ins.prev;lockMouse();if((ins.id==='morphKey'||ins.id==='keyShaft')&&!S.fast){delete THUMB[ins.id];renderInv();}ins.id=null;syncUI();}
function keyToothClick(i,model){S.keyTeeth[i]=(S.keyTeeth[i]+1)%4;SFX.ratchet();if(model)setKeyTeeth(model,S.keyTeeth,true);
  if(S.keyTeeth.every((v,k)=>v===KEY_TARGET[k])&&S.inv.includes('morphKey'))toast('날의 모양이 명판의 도안과 똑같아졌다.');}
function openCapsule(){if(!S.inv.includes('capsule')||ins.busy)return;ins.busy=true;const done=()=>{removeItem('capsule');addItem('ball',true);S.selected='ball';renderInv('ball');SFX.pick();
    toast('캡슐이 둘로 갈라지며 안에서 「강철 구슬」이 굴러 나왔다.');if(S.mode==='inspect')openInspect('ball');};
  if(S.fast||S.mode!=='inspect'||!ins.model.userData.cap){done();return;}
  const cap=ins.model.userData.cap;for(let i=0;i<6;i++)after(i*.14,()=>SFX.ratchet());
  tween(.95,t=>{cap.rotation.y=t*TAU*1.5;cap.position.y=t*.012;},E.io,()=>{SFX.click();tween(.8,t=>{cap.position.y=.012+t*.022;cap.position.x=t*.05;cap.rotation.z=-t*1.5;},E.io,()=>{       // 뚜껑을 옆으로 젖혀 속의 구슬을 드러낸 뒤
      after(.45,()=>{SFX.ballHit(.25);tween(.55,t=>{ins.model.userData.ball.position.y=-.0207+t*.04;},E.out,()=>after(.3,done));});});});}
function inspectClick(x,y){const rc=new THREE.Raycaster();rc.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,-(y/innerHeight)*2+1),iCam);
  const h=rc.intersectObject(ins.obj,true)[0];if(!h)return;const o=h.object;
  if(o.userData.tooth!==undefined){keyToothClick(o.userData.tooth,o.parent);return;}
  if(ins.id==='capsule'){openCapsule();return;}
  if(ins.id==='morphKey'||ins.id==='keyShaft')toast('날(작은 황동 조각) 하나하나를 클릭하면 길이가 바뀐다.');}

/* ───────────────────────── 힌트 ───────────────────────── */
const HINTS={
  rings:{view:'cubeRight',h:['상자의 오른쪽 면으로 가 보자. 세 겹의 고리마다 붉은 표시 사이에 홈이 하나씩 파여 있고, 맨 위에는 붉은 보석이 박힌 미끄럼 핀이 있다. 세 홈이 모두 맨 위에 와야 핀이 중심까지 내려간다.',
    '고리는 혼자 돌지 않는다. 첫째(가장 안쪽)를 돌리면 둘째가 같은 쪽으로, 둘째를 돌리면 셋째(가장 바깥)가 같은 쪽으로, 셋째를 돌리면 둘째는 같은 쪽·첫째는 반대쪽으로 따라 돈다. 돌리는 순서는 결과와 상관없으니, 고리마다 "몇 칸 돌릴지"만 따지면 된다.',
    ()=>{const n=Array(RING_N).fill(0);(solveRings(L2.st)||[]).forEach(([k,d])=>n[k]+=d);const nm=['첫째(가장 안쪽)','둘째','셋째(가장 바깥)'],ps=n.map((v,k)=>v?trf(v>0?'{0} 고리를 반시계 방향으로 {1}칸':'{0} 고리를 시계 방향으로 {1}칸',tr(nm[k]),Math.abs(v)):null).filter(Boolean);
      return ps.length?trf('지금 놓인 상태에서는 {0} 돌리면 세 홈이 모두 맨 위에 온다(순서는 상관없다). 그다음 핀을 중심까지 끌어내리자.',ps.join(tr(', '))):tr('세 홈이 모두 맨 위에 있다. 핀을 중심까지 끌어내리자.');}]},
  takeGearM:{view:'cubeRight',h:['오른쪽 면의 고리 문이 열렸다. 그 안을 들여다보자.','문 뒤 붉은 칸 안에 구리 톱니바퀴가 걸려 있다.','오른쪽 면에서 구리 톱니바퀴를 클릭해 집자.']},
  findGearS:{view:'window',h:['정면의 톱니열에는 톱니가 세 개 빠져 있다. 방 안에서 찾아보자.','동쪽 벽의 창가를 살펴보자. 달빛이 무언가를 비추고 있다.','창가를 클릭해 다가간 뒤, 창턱 위에 놓인 작은 톱니바퀴를 집자.']},
  findGearL:{view:'desk',h:['톱니가 하나 더 필요하다. 아직 열어 보지 않은 곳이 있을 것이다.','책상에는 서랍이 하나 있다.','책상 서랍을 클릭(또는 드래그)해서 열고 안에 든 큰 톱니바퀴를 집자.']},
  gears:{view:'cubeFront',h:['정면의 빈 축 세 개에 톱니바퀴 세 개를 끼워, 크랭크의 힘이 출력축까지 이어지게 해야 한다.','축 사이의 간격이 서로 다르다. 이웃한 두 톱니는 이가 겹치지도, 떨어지지도 않고 딱 맞닿아야 한다. 간격이 넓은 곳에는 큰 톱니가 들어간다.','왼쪽 아래부터 Ⅰ축 = 중간(구리), Ⅱ축 = 큰 것, Ⅲ축 = 작은 것. 다 끼웠으면 크랭크를 잡고 시계 방향으로 원을 그리며 돌리자.']},
  takeCapsule:{view:'cubeFront',h:['정면의 셔터가 올라갔다. 그 안을 보자.','오른쪽 아래 칸 안에 황동 캡슐이 누워 있다.','정면 오른쪽 아래 칸의 캡슐을 클릭해 집자.']},
  openCapsule:{view:null,h:['캡슐 안에서 뭔가 굴러다닌다. 물건은 자세히 살펴볼 수 있다.','인벤토리에서 캡슐을 고르고 F 키(또는 더블클릭)로 살펴보자.','살펴보기 화면에서 캡슐을 클릭하면 뚜껑이 돌아가며 열리고 강철 구슬이 나온다.']},
  slide:{view:'cubeLeft',h:['상자의 왼쪽 면에는 미끄럼 빗장 판이 있다. 붉은 보석이 박힌 강철 빗장을 오른쪽 출구로 빼내야 한다.','막대는 길이 방향으로만 움직인다. 빗장의 길을 막는 세로 막대를 치우려면, 먼저 그 막대의 길을 막는 것부터 치워야 한다. 막힌 것을 거꾸로 따라가며 어느 막대부터 움직여야 하는지 찾아보자.',()=>slideHint()]},
  takeWeight:{view:'cubeLeft',h:['왼쪽 면의 판이 문처럼 열렸다.','열린 문 뒤 붉은 칸 안에 무언가 매달려 있다.','왼쪽 면 안쪽에 걸린 황동 시계추를 클릭해 집자.']},
  clock:{view:'clock',h:['시계추는 어디에 쓰는 물건일까? 방 안에 멈춰 선 것이 하나 있다.','동쪽 벽의 괘종시계에 다가가 유리문을 열어 보자. 사슬 두 줄 중 하나는 갈고리가 비어 있다.','괘종시계의 유리문을 클릭해 열고, 인벤토리에서 시계추를 고른 뒤 빈 갈고리를 클릭해 걸자.']},
  takeShaft:{view:'clock',h:['시계가 종을 치자 어딘가에서 무언가 열렸다.','괘종시계의 밑단을 보자. 서랍이 밀려 나와 있다.','괘종시계 밑단 서랍 속의 열쇠 몸통을 클릭해 집자.']},
  findBow:{view:'shelf',h:['열쇠 몸통에는 손잡이가 없다. 방 어딘가에 나머지 반쪽이 있을 것이다.','북쪽 벽 책장의 가운데 칸에 책이 아닌 것이 하나 놓여 있다.','책장의 미닫이 상자 뚜껑을 클릭(또는 옆으로 드래그)해 열고, 안의 열쇠 손잡이를 집자.']},
  combineKey:{view:null,h:['열쇠 몸통과 손잡이는 한 쌍이다.','인벤토리에서 물건 하나를 고른 뒤 다른 물건을 클릭하면 둘을 합칠 수 있다.','인벤토리에서 열쇠 몸통을 클릭해 고르고, 이어서 열쇠 손잡이를 클릭하면 변형 열쇠가 된다.']},
  key:{view:'cubeBack',h:['상자의 뒷면에 열쇠 구멍이 있고, 그 위 명판에는 열쇠의 옆모습이 새겨져 있다.','변형 열쇠를 살펴보기(F)로 열고 날 네 개를 클릭하면 길이가 한 단씩 바뀐다. 명판의 점선 눈금(0~3)과 같은 모양으로 맞추자.',()=>trf('날의 길이를 손잡이 쪽부터 {0} 로 맞춘 뒤, 열쇠를 고른 채 뒷면의 열쇠 구멍을 클릭하자.',KEY_TARGET.join(' · '))]},
  takeHandle:{view:'cubeBack',h:['뒷면 아래쪽에서 서랍이 밀려 나왔다.','서랍 안 벨벳 위에 손잡이처럼 생긴 것이 놓여 있다.','뒷면 서랍 속의 짐벌 손잡이를 클릭해 집자.']},
  topSetup:{view:'cubeTop',h:['남은 것은 상자의 윗면이다. (상자를 보는 중에 ▲ 윗면 버튼)','유리 덮개 아래의 미로에는 굴릴 구슬과, 판을 기울일 손잡이가 필요하다.','윗면에서 강철 구슬을 고르고 미로를 클릭해 넣고, 짐벌 손잡이도 같은 식으로 꽂자. (구슬은 캡슐을 살펴보기에서 열어야 나온다)']},
  maze:{view:'cubeTop',h:['윗면을 누른 채 끌면 그 방향으로 판이 기울고 구슬이 굴러간다. 방향키/WASD로도 기울일 수 있다.','벽마다 틈은 하나뿐이고 막다른 칸막이도 있다. 바깥 길에서는 아래쪽으로 돌아 왼쪽 틈으로, 둘째 길에서는 위쪽으로 돌아 오른쪽 틈으로 가야 한다.','바깥 길: 아래로 반 바퀴 돌아 왼쪽(9시) 틈 → 둘째 길: 위로 돌아 오른쪽(3시 조금 위) 틈 → 셋째 길: 아래로 돌아 왼쪽 아래(8시) 틈 → 가운데 구멍. 살살 기울이면 쉽다.']},
  takeMaster:{view:'cubeCore',h:['상자가 열렸다. 한가운데를 보자.','솟아오른 받침 위, 빛나는 구슬 꼭대기의 꽂이에 태엽 열쇠가 꽂혀 있다.','상자 한가운데 받침에 꽂힌 태엽 열쇠를 클릭해 집자.']},
  door:{view:'door',h:['이제 이 방을 나갈 차례다.','남쪽 벽의 문에는 네모난 태엽 구멍이 달린 자물쇠가 있다.','문에 다가가 태엽 열쇠를 고른 채 자물쇠를 클릭해 꽂은 다음, 열쇠를 잡고 시계 방향으로 원을 그리며 두 바퀴 감자.']}};
const got=id=>!!S.flags['got_'+id];
function chainA(){if(!S.locks[1])return 'rings';if(!got('gearM'))return 'takeGearM';if(!S.locks[0]){if(!got('gearS'))return 'findGearS';if(!got('gearL'))return 'findGearL';return 'gears';}
  if(!got('capsule'))return 'takeCapsule';if(!got('ball'))return 'openCapsule';return null;}
function chainB(){if(!S.locks[2])return 'slide';if(!got('weight'))return 'takeWeight';if(!S.flags.clockDone)return 'clock';if(!got('keyShaft'))return 'takeShaft';if(!got('keyBow'))return 'findBow';
  if(!got('morphKey'))return 'combineKey';if(!S.locks[3])return 'key';if(!got('handle'))return 'takeHandle';return null;}
function currentTask(){if(S.flags.finale)return got('masterKey')?'door':'takeMaster';const a=chainA(),b=chainB();
  if(!a&&!b)return(!L5.hasBall||!L5.hasHandle)?'topSetup':'maze';
  if(a&&b){if(S.view==='cubeTop'&&(L5.hasBall||L5.hasHandle))return a;return(HINTS[b].view===S.view&&HINTS[a].view!==S.view)?b:a;}return a||b;}
const hint={task:null,level:0,autoAt:0};
function revealHint(auto){const t=currentTask();if(hint.task!==t){hint.task=t;hint.level=0;}
  if(hint.level<3){hint.level++;S.hintsUsed++;}hint.autoAt=S.time;const hv=HINTS[t].h[hint.level-1],txt=tr(typeof hv==='function'?hv():hv);
  if(auto){toast('💡 '+txt);$('btnHint').classList.add('pulse');}renderHints();return txt;}
function renderHints(){const t=hint.task;if(!t)return;$('hintList').innerHTML=HINTS[t].h.slice(0,hint.level).map((s,i)=>`<div class="h"><b>${trf('{0}단계',i+1)}</b>${tr(typeof s==='function'?s():s)}</div>`).join('');
  $('btnHintMore').style.display=hint.level>=3?'none':'';}
function openHints(){$('btnHint').classList.remove('pulse');const t=currentTask();if(hint.task!==t||hint.level===0)revealHint(false);else renderHints();$('hintPanel').classList.remove('hidden');}
function progress(tag){S.lastProgress=S.time;$('btnHint').classList.remove('pulse');if(hint.task&&hint.task!==currentTaskSafe()){hint.task=null;hint.level=0;$('hintPanel').classList.add('hidden');}}
function currentTaskSafe(){try{return currentTask();}catch(e){return null;}}

/* ───────────────────────── 입력 ───────────────────────── */
const rc=new THREE.Raycaster();const ndc=new THREE.Vector2();
function rayAt(x,y){ndc.set(x/innerWidth*2-1,-(y/innerHeight)*2+1);rc.setFromCamera(ndc,camera);return rc.ray;}
const viewOf=it=>typeof it.view==='function'?it.view():it.view;
const labelOf=it=>tr(typeof it.label==='function'?it.label():it.label);
function pickAt(x,y){rayAt(x,y);const hits=rc.intersectObjects(pickList,false);
  for(const h of hits){const it=h.object.userData.it;if(!it||!visibleDeep(h.object))continue;if(it.enabled&&!it.enabled())continue;const v=viewOf(it);
    if(S.mode==='focus'){if(v&&v!==S.view)continue;if(S.view==='cubeCore'&&it.id!=='pick_masterKey')continue;}else if(h.distance>5)continue;return {it,point:h.point,distance:h.distance};}return null;}
function activate(it,hit){const v=viewOf(it);
  if(v&&S.view!==v){if(S.mode==='explore')enterFocus(v);return;}
  const sel=S.selected;
  if(sel&&it.use){if(!it.use(sel)){SFX.deny();toast(trf('「{0}」은(는) 여기에 쓸 수 없다.',tr(ITEMS[sel].name)));}return;}
  if(it.click)it.click(hit);}
const ptr={down:false,sx:0,sy:0,x:innerWidth/2,y:innerHeight/2,moved:false,it:null,hit:null};
canvas.addEventListener('contextmenu',e=>e.preventDefault());
const touches=new Map();let pinchD=0;
canvas.addEventListener('pointerdown',e=>{initAudio();if(e.pointerType==='touch'&&!S.touch){S.touch=true;syncUI();}if(!S.started||S.ended)return;if(e.button===2){back();return;}if(e.button!==0)return;
  touches.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.down&&e.pointerId!==ptr.id){ptr.moved=true;pinchD=0;return;}   // 두 번째 손가락: 탭으로 취급하지 않음
  ptr.id=e.pointerId;ptr.down=true;ptr.sx=ptr.x=ptr.lx=e.clientX;ptr.sy=ptr.y=ptr.ly=e.clientY;ptr.moved=false;ptr.it=null;
  try{canvas.setPointerCapture(e.pointerId);}catch(_){}
  if(S.mode==='focus'&&!cam.fly){const h=pickAt(e.clientX,e.clientY);if(h){ptr.it=h.it;ptr.hit=h;if(h.it.dragStart&&viewOf(h.it)===S.view)h.it.dragStart(rayAt(e.clientX,e.clientY),e);}}});
canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&S.touch){S.touch=false;syncUI();}if(touches.has(e.pointerId))touches.set(e.pointerId,[e.clientX,e.clientY]);
  if(touches.size===2){const [a,b]=[...touches.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(S.mode==='inspect'&&pinchD>0)iCam.position.z=clamp(iCam.position.z*pinchD/Math.max(d,1),.34,1.0);pinchD=d;ptr.moved=true;ptr.lx=e.clientX;ptr.ly=e.clientY;if(S.mode==='inspect')return;}
  if(ptr.down&&e.pointerId!==ptr.id)return;ptr.x=e.clientX;ptr.y=e.clientY;
  if(S.mode==='explore'&&isLocked()){player.yaw-=e.movementX*.0021;player.pitch=clamp(player.pitch-e.movementY*.0021,-1.2,1.2);return;}
  if(!ptr.down&&lockFail&&S.mode==='explore'&&S.started&&!S.ended&&!cam.fly&&e.pointerType==='mouse'){mouseIn=true;player.yaw-=(e.movementX||0)*.0026;player.pitch=clamp(player.pitch-(e.movementY||0)*.0026,-1.2,1.2);return;}
  if(!ptr.down)return;const dx=e.clientX-ptr.sx,dy=e.clientY-ptr.sy,mx=e.clientX-ptr.lx,my=e.clientY-ptr.ly;ptr.lx=e.clientX;ptr.ly=e.clientY;if(Math.hypot(dx,dy)>5)ptr.moved=true;
  if(S.mode==='explore'&&ptr.moved){const sg=e.pointerType==='touch'?-1:1;player.yaw+=sg*mx*.0042;player.pitch=clamp(player.pitch+sg*my*.0042,-1.2,1.2);}
  else if(S.mode==='focus'&&ptr.it&&ptr.it.drag&&viewOf(ptr.it)===S.view)ptr.it.drag(rayAt(e.clientX,e.clientY),e,dx,dy);
  else if(S.mode==='inspect'&&ins.obj&&ptr.moved){const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(my*.009,mx*.009,0));ins.obj.quaternion.premultiply(q);}});
function pointerUp(e){touches.delete(e.pointerId);pinchD=0;if(!ptr.down||e.pointerId!==ptr.id)return;ptr.down=false;try{canvas.releasePointerCapture(e.pointerId);}catch(_){}
  if(!S.started||S.ended)return;
  if(S.mode==='focus'){const it=ptr.it;ptr.it=null;if(it){if(it.dragEnd&&viewOf(it)===S.view)it.dragEnd(ptr.moved);if(!ptr.moved)activate(it,ptr.hit);}return;}
  if(S.mode==='inspect'){if(!ptr.moved)inspectClick(e.clientX,e.clientY);return;}
  if(S.mode==='explore'&&!ptr.moved&&!cam.fly){const lk=isLocked();const h=lk?pickAt(innerWidth/2,innerHeight/2):pickAt(e.clientX,e.clientY);
    if(h)activate(h.it,h);else if(!lk&&e.pointerType==='mouse')lockMouse();}}
canvas.addEventListener('pointerup',pointerUp);canvas.addEventListener('pointercancel',pointerUp);
canvas.addEventListener('wheel',e=>{if(S.mode==='inspect')iCam.position.z=clamp(iCam.position.z+e.deltaY*.0006,.34,1.0);},{passive:true});
function back(){if(!$('letter').classList.contains('hidden')){$('letter').classList.add('hidden');return;}
  if(!$('hintPanel').classList.contains('hidden')){$('hintPanel').classList.add('hidden');return;}
  if(S.mode==='inspect'){closeInspect();return;}if(S.selected&&S.mode==='explore'){S.selected=null;renderInv();return;}if(S.mode==='focus')exitFocus();}
const keys={};
/* 가상 조이스틱 (터치 이동) */
const joy={x:0,y:0,id:null,tid:null};
function joyReset(){joy.x=joy.y=0;joy.id=null;joy.tid=null;$('joyK').style.transform='';}
{const el=$('joy'),at=(x,y)=>{const r=el.getBoundingClientRect(),R=r.width/2-18;let dx=x-(r.left+r.width/2),dy=y-(r.top+r.height/2);const l=Math.hypot(dx,dy);if(l>R){dx*=R/l;dy*=R/l;}
    joy.x=dx/R;joy.y=-dy/R;$('joyK').style.transform=`translate(${dx}px,${dy}px)`;};
  // 터치 이벤트: 손가락이 스틱 밖으로 나가도 처음 누른 스틱으로 계속 전달되므로, 휴대폰에서는 이 경로가 기준이 된다
  const touchOf=e=>{for(const t of e.changedTouches)if(t.identifier===joy.tid)return t;return null;};
  el.addEventListener('touchstart',e=>{initAudio();if(!S.touch){S.touch=true;syncUI();}const t=e.changedTouches[0];joy.tid=t.identifier;at(t.clientX,t.clientY);e.preventDefault();e.stopPropagation();},{passive:false});
  el.addEventListener('touchmove',e=>{const t=touchOf(e);if(t)at(t.clientX,t.clientY);e.preventDefault();},{passive:false});
  for(const n of ['touchend','touchcancel'])el.addEventListener(n,e=>{if(touchOf(e))joyReset();e.preventDefault();},{passive:false});
  // 포인터 이벤트: 마우스·펜용. 터치가 잡고 있는 동안에는 포인터 쪽의 취소·해제가 스틱을 놓아 버리지 않게 한다
  el.addEventListener('pointerdown',e=>{initAudio();joy.id=e.pointerId;try{el.setPointerCapture(e.pointerId);}catch(_){}at(e.clientX,e.clientY);e.stopPropagation();});
  el.addEventListener('pointermove',e=>{if(e.pointerId===joy.id)at(e.clientX,e.clientY);});
  for(const n of ['pointerup','pointercancel'])el.addEventListener(n,e=>{if(e.pointerId===joy.id){joy.id=null;if(joy.tid===null)joyReset();}});
  el.addEventListener('contextmenu',e=>e.preventDefault());}
addEventListener('keydown',e=>{if(!S.started||S.ended)return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(e.repeat&&!['w','a','s','d'].includes(k)&&!k.startsWith('Arrow'))return;keys[k]=true;
  if(k==='Escape'){back();return;}if(k==='h'){$('hintPanel').classList.contains('hidden')?openHints():$('hintPanel').classList.add('hidden');return;}
  if(k==='m'){setMuted(!muted);return;}if(k==='f'){if(S.mode==='inspect')closeInspect();else if(S.selected)openInspect(S.selected);else toast('먼저 인벤토리에서 살펴볼 물건을 고르자.');return;}
  if(/^[1-9]$/.test(k)&&S.inv[+k-1]){slotClick(S.inv[+k-1]);return;}
  if(S.mode==='focus'&&S.view.startsWith('cube')&&!e.repeat){const top=S.view==='cubeTop'&&l5Active();
    if(!top){if(k==='ArrowLeft'||k==='a')orbit(-1);else if(k==='ArrowRight'||k==='d')orbit(1);else if(k==='ArrowUp'||k==='w')orbit('up');else if((k==='ArrowDown'||k==='s')&&S.view==='cubeTop')orbit('up');}}
  if(k.startsWith('Arrow')||k===' ')e.preventDefault();});
addEventListener('keyup',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;keys[k]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
$('btnBack').onclick=()=>back();$('btnL').onclick=()=>orbit(-1);$('btnR').onclick=()=>orbit(1);$('btnU').onclick=()=>orbit('up');
$('btnHint').onclick=()=>{$('hintPanel').classList.contains('hidden')?openHints():$('hintPanel').classList.add('hidden');};
$('btnHintMore').onclick=()=>revealHint(false);$('btnHintClose').onclick=()=>$('hintPanel').classList.add('hidden');
$('btnSound').onclick=()=>{initAudio();setMuted(!muted);};$('btnHelp').onclick=()=>toast(S.touch?'왼쪽 아래 스틱으로 이동 · 화면을 끌어 둘러보기 · 탭으로 다가가기/조작 · 끌어서 돌리고 밀고 당기기 · 인벤토리 탭 후 대상 탭 = 사용 · 🔍 버튼으로 살펴보기(두 손가락 확대)':'WASD 이동 · 마우스를 움직여 둘러보기(Esc로 커서 꺼내기, 화면 클릭으로 복귀) · 숫자키로 물건 선택 · 클릭으로 다가가기/조작 · 드래그로 돌리고 밀고 당기기 · Esc/우클릭 물러나기 · 인벤토리 클릭 후 대상 클릭 = 사용 · F 살펴보기 · H 힌트');
$('btnInspect').onclick=()=>openInspect(S.selected);$('btnDesel').onclick=()=>{S.selected=null;renderInv();};$('btnInsClose').onclick=()=>closeInspect();
$('letter').onclick=()=>{if(performance.now()-letterAt<600)return;$('letter').classList.add('hidden');};   // 터치 직후 따라오는 클릭에 바로 닫히지 않게
$('btnAgain').onclick=()=>{try{location.reload();}catch(_){location.href=location.href;}};   // 새로 불러오면 퍼즐·소리가 모두 처음 상태로 돌아간다
let hoverN=0;
function hover(){if(++hoverN%3)return;let h=null;const play=S.started&&!S.ended;if(S.touch){$('label').classList.remove('on');return;}
  if(play&&!cam.fly&&!ptr.down){if(S.mode==='explore')h=isLocked()?pickAt(innerWidth/2,innerHeight/2):pickAt(ptr.x,ptr.y);else if(S.mode==='focus')h=pickAt(ptr.x,ptr.y);}
  const lb=$('label');if(h&&labelOf(h.it)){let t=labelOf(h.it);const v=viewOf(h.it);if(S.mode==='explore'&&v)t=trf('다가가기 — {0}',t.replace(/ ?[(（][^()（）]*[)）]$/,''));lb.textContent=t;lb.classList.add('on');
    if(S.mode==='focus'||!isLocked()){lb.style.left=ptr.x+'px';lb.style.top=(ptr.y+24)+'px';}else{lb.style.left='50%';lb.style.top='calc(50% + 26px)';}}
  else lb.classList.remove('on');
  $('cross').classList.toggle('hot',!!h);canvas.style.cursor=S.mode==='inspect'?'grab':h?'pointer':(S.mode==='explore'?'crosshair':'default');}

/* ───────────────────────── 엔딩 ───────────────────────── */
// 문: 열쇠를 꽂은 뒤, 플레이어가 직접 시계 방향으로 감아야 빗장이 풀린다
function insertDoorKey(){doorS.keyIn=true;doorS.wind=0;const lk=doorS.lock,kk=G(lk,.085,0,.14);doorS.kk=kk;const k=makeItem('masterKey');k.rotation.x=PI/2;kk.add(k);hitProxy(kk,sph(.075,10),0,0,.03);
  SFX.slide();tween(S.fast?.01:.7,t=>kk.position.z=.14-.05*t,E.io,()=>{SFX.click();toast('태엽 열쇠가 자물쇠에 꼭 맞게 들어갔다. 열쇠를 잡고 시계 방향으로 원을 그리며 감아 보자.');
    reg('doorKey',kk,{view:'door',label:'태엽 열쇠 — 잡고 시계 방향으로 감는다',enabled:()=>!S.ended,click(){toast('열쇠를 누른 채 시계 방향으로 원을 그리며 돌려야 태엽이 감긴다.');},
      dragStart(ray){const p=rayLocal(ray,lk,.1);this.a=p?Math.atan2(p.y,p.x-.085):0;},
      drag(ray){const p=rayLocal(ray,lk,.1);if(!p)return;const a=Math.atan2(p.y,p.x-.085),d=clamp(wrapPi(a-this.a),-.6,.6);this.a=a;doorWind(d);}});progress('keyIn');});}
function doorWind(d){if(S.ended||!doorS.keyIn||!d)return;const np=doorS.wind-d/(TAU*2);
  if(np<0&&doorS.wind<=0){if(S.time-(doorS.jamT===undefined?-9:doorS.jamT)>.8){doorS.jamT=S.time;SFX.deny();toast('이쪽으로는 감기지 않는다. 시계 방향으로 돌려 보자.');}return;}
  const t=doorS.wind=clamp(np,0,1);doorS.kk.rotation.z=-t*TAU*2;doorS.g1.rotation.z=t*TAU;doorS.g2.rotation.z=.2-t*TAU*1.333;doorS.bolt.position.x=-.2+t*.07;
  const tk=Math.floor(t*36);if(tk!==doorS.tk){doorS.tk=tk;SFX.ratchet();}if(t>=1)doorOpen();}
function doorOpen(){S.ended=true;S.flags.escaped=true;syncUI();$('label').classList.remove('on');SFX.clunk();SFX.grand();
      doorS.out.visible=true;scene.fog.density=.012;fadeMaster(.4,3.2);                 // 문이 열리는 동안 소리가 잦아들고
      tween(3.2,t=>{doorS.leaf.rotation.y=-t*1.85;doorS.light.intensity=t*70;gradePass.uniforms.white.value=t*.1;},E.io,()=>{
        for(let i=0;i<7;i++)after(i*.5,()=>SFX.step());                      // 문턱을 넘어 밖으로 걸어 나간다
        fadeMaster(0,3.6);S.flags.audioFaded=true;                           // 밖으로 걸어 나가는 동안 완전히 사라진다
        flyTo([0,1.6,5.4],[0,1.75,14],62,3.8);tween(3.8,t=>{gradePass.uniforms.white.value=.1+.9*Math.pow(t,2.6);},E.lin,showEnding);});}
function fmt(t){const s=Math.floor(t);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
function showEnding(){$('endTime').textContent=fmt(S.time);$('endHints').textContent=S.hintsUsed;const m=S.time/60,h=S.hintsUsed;
  $('endRank').textContent=tr(h===0&&m<=9?'명장':h<=3&&m<=13?'장인':h<=8?'직공':'견습');$('ending').classList.remove('hidden');if(!S.fast)requestAnimationFrame(()=>$('ending').classList.add('on'));}

/* ───────────────────────── 매 프레임 갱신 ───────────────────────── */
let uiT=0;
function update(dt){
  if(S.started&&!S.ended)S.time+=dt;updateTweens(dt);
  if(toastT>0){toastT-=dt;if(toastT<=0)$('toast').classList.remove('on');}
  // 이동
  if(S.mode==='explore'&&!cam.fly&&S.started&&!S.ended){
    let f=(keys.w||keys.ArrowUp?1:0)-(keys.s||keys.ArrowDown?1:0)+joy.y,r=(keys.d||keys.ArrowRight?1:0)-(keys.a||keys.ArrowLeft?1:0)+joy.x;
    if(Math.hypot(f,r)>.12){const l=Math.hypot(f,r),sp=1.75*dt*Math.min(1,l)/l,sy=Math.sin(player.yaw),cy=Math.cos(player.yaw);
      player.x+=(-sy*f+cy*r)*sp;player.z+=(-cy*f-sy*r)*sp;player.walk+=dt*8.5;if(Math.floor(player.walk/PI)!==player.step){player.step=Math.floor(player.walk/PI);SFX.step();}}
    if(lockFail&&mouseIn&&!S.touch&&!ptr.down){const ex=ptr.x/innerWidth,ey=ptr.y/innerHeight;   // 고정 없이 둘러볼 때: 커서가 화면 가장자리에 닿으면 계속 돈다
      if(ex<.05)player.yaw+=dt*1.5*(1-ex/.05);else if(ex>.95)player.yaw-=dt*1.5*((ex-.95)/.05);if(ey<.05)player.pitch=Math.min(1.2,player.pitch+dt*.9);else if(ey>.97)player.pitch=Math.max(-1.2,player.pitch-dt*.9);}
    const R=.28;player.x=clamp(player.x,-2.68,2.68);player.z=clamp(player.z,-2.68,2.68);
    for(const o of obstacles){if(o.r){const dx=player.x-o.cx,dz=player.z-o.cz,d=Math.hypot(dx,dz),m=o.r+R;if(d<m&&d>1e-6){player.x=o.cx+dx/d*m;player.z=o.cz+dz/d*m;}}
      else if(player.x>o.x0-R&&player.x<o.x1+R&&player.z>o.z0-R&&player.z<o.z1+R){const px=[player.x-(o.x0-R),(o.x1+R)-player.x,player.z-(o.z0-R),(o.z1+R)-player.z];const m=Math.min(...px);
        if(m===px[0])player.x=o.x0-R;else if(m===px[1])player.x=o.x1+R;else if(m===px[2])player.z=o.z0-R;else player.z=o.z1+R;}}
    camera.position.set(player.x,1.6+Math.sin(player.walk*1)*.011,player.z);camera.rotation.set(player.pitch,player.yaw,0);
  }else if(S.mode==='title'){const a=S.titleA=(S.titleA||0)+dt*.07;camera.position.set(Math.sin(a+.5)*1.9,1.55,Math.cos(a+.5)*1.9);camera.lookAt(0,CY,0);}
  // 서랍 / 상자 뚜껑
  if(!(ptr.down&&ptr.it===IT.deskDrawer))deskS.open+=(deskS.target-deskS.open)*Math.min(1,dt*7);deskS.g.position.x=.08+deskS.open*.36;
  if(!(ptr.down&&ptr.it===IT.boxLid))boxS.open+=(boxS.target-boxS.open)*Math.min(1,dt*8);boxS.lid.position.x=boxS.open*.17;
  if(boxS.target!==boxS.seen){boxS.seen=boxS.target;   // 뚜껑을 열면 위에서 상자 안을 들여다보는 시점으로 옮긴다
    if(S.mode==='focus'&&S.view==='shelf'&&!(ptr.down&&ptr.it===IT.boxLid)){const vv=boxS.target>.5?VIEWS.shelfIn:VIEWS.shelf;flyTo(vv.pos,vv.tgt,46,S.fast?.05:.9);}}
  // 진자 (단진자 운동방정식 + 탈진기)
  if(clockS.running){const p=clockS,th0=p.th;p.om+=(-(9.81/.64)*Math.sin(p.th)-.04*p.om)*dt;p.th+=p.om*dt;
    if(th0*p.th<=0&&th0!==p.th){p.om=Math.sign(p.om||1)*lerp(Math.abs(p.om),.5,.6);(p.om>0?SFX.tick:SFX.tock)();}p.pend.rotation.z=p.th;}
  // 미로 조작(키보드)
  if(S.mode==='focus'&&S.view==='cubeTop'){L5.kx=(keys.d||keys.ArrowRight?1:0)-(keys.a||keys.ArrowLeft?1:0);L5.ky=(keys.w||keys.ArrowUp?1:0)-(keys.s||keys.ArrowDown?1:0);if(L5.kx||L5.ky){L5.kx*=1.2;L5.ky*=1.2;}}else L5.kx=L5.ky=0;
  l5Update(dt);
  if(coreG.visible){coreG.userData.mk.rotation.y+=dt*.9;coreG.userData.sock.rotation.y=coreG.userData.mk.rotation.y;}
  // 자동 힌트: 2분간 진전이 없으면 단계별로 공개
  if(S.started&&!S.ended&&S.mode!=='title'){const idle=S.time-S.lastProgress;
    if(idle>120&&S.time-hint.autoAt>75&&(hint.task!==currentTask()||hint.level<3)&&$('hintPanel').classList.contains('hidden'))revealHint(true);
    if((uiT+=dt)>.5){uiT=0;$('timer').textContent=fmt(S.time);}}
  // 먼지
  if(!S.fast){const pa=dust.geometry.attributes.position,ph=dust.userData.ph;for(let i=0;i<pa.count;i++){let y=pa.getY(i)+dt*.012*(1+Math.sin(ph[i]));if(y>2.4)y=.3;pa.setY(i,y);pa.setX(i,pa.getX(i)+Math.sin(S.time*.3+ph[i])*dt*.006);}pa.needsUpdate=true;}
}
let lastT=performance.now(),fAcc=0,fN=0,qLevel=0;
function adapt(raw){if(raw>.5||!S.started||document.hidden)return;fAcc+=raw;fN++;if(fAcc<3)return;const fps=fN/fAcc;fAcc=0;fN=0;   // 느린 기기에서는 해상도·블룸을 단계적으로 낮춘다
  if(fps<32&&qLevel<3){qLevel++;renderer.setPixelRatio(Math.min(devicePixelRatio||1,[1.5,1.15,.9,.72][qLevel]));if(qLevel>=2)bloom.enabled=false;if(qLevel>=3){keyLight.shadow.mapSize.set(1024,1024);if(keyLight.shadow.map){keyLight.shadow.map.dispose();keyLight.shadow.map=null;}}resize();}}
function frame(now){requestAnimationFrame(frame);if(!innerWidth||!innerHeight)return;const raw=(now-lastT)/1000,dt=Math.min(.05,raw);lastT=now;if(S.fast)return;adapt(raw);update(dt);hover();gradePass.uniforms.time.value=(now*.001)%100;composer.render(dt);}

/* ───────────────────────── 자체 검증 (논리 검사) ───────────────────────── */
// 빗장 풀이: 주어진 배치(없으면 처음 배치)에서 붉은 빗장이 출구에 닿기까지의 최단 순서를 너비 우선 탐색으로 구한다
function solveSlide(from){const init=(from||SLIDE_INIT.map(([id,dir,r,c,len])=>({id,dir,r,c,len}))).map(p=>({id:p.id,dir:p.dir,r:p.r,c:p.c,len:p.len}));const key=ps=>ps.map(p=>p.dir==='h'?p.c:p.r).join('');
  const seen=new Map([[key(init),null]]);let q=[init];
  while(q.length){const nq=[];for(const ps of q){const ki=ps.findIndex(p=>p.id==='K');if(ps[ki].c===SLIDE_N-2){const path=[];let k=key(ps);while(seen.get(k)){const e=seen.get(k);path.unshift(e.mv);k=e.prev;}return path;}
      ps.forEach((p,i)=>{const [lo,hi]=l3Range(p,ps),cur=p.dir==='h'?p.c:p.r;for(let n=lo;n<=hi;n++){if(n===cur)continue;const np=ps.map(x=>({...x}));if(p.dir==='h')np[i].c=n;else np[i].r=n;
        const k=key(np);if(!seen.has(k)){seen.set(k,{prev:key(ps),mv:[p.id,n]});nq.push(np);}}});}q=nq;}return null;}
// 지금 판 상태에서 다음에 옮길 막대들을 말로 풀어 준다 (한 번에 여섯 수까지)
function slideHint(){const ps=L3.pieces.map(p=>({id:p.id,dir:p.dir,r:p.r,c:p.c,len:p.len})),path=solveSlide(ps)||[],out=[];
  for(const [id,n] of path.slice(0,6)){const p=ps.find(x=>x.id===id),d=n-(p.dir==='h'?p.c:p.r),k=Math.abs(d);
    out.push(id==='K'?trf(d>0?'붉은 보석 빗장을 오른쪽으로 {0}칸':'붉은 보석 빗장을 왼쪽으로 {0}칸',k)
      :p.dir==='h'?trf(d>0?'위에서 {0}번째 줄의 가로 막대(왼쪽에서 {1}번째 칸에서 시작)를 오른쪽으로 {2}칸':'위에서 {0}번째 줄의 가로 막대(왼쪽에서 {1}번째 칸에서 시작)를 왼쪽으로 {2}칸',p.r+1,p.c+1,k)
      :trf(d>0?'왼쪽에서 {0}번째 줄의 세로 막대(위에서 {1}번째 칸에서 시작)를 아래로 {2}칸':'왼쪽에서 {0}번째 줄의 세로 막대(위에서 {1}번째 칸에서 시작)를 위로 {2}칸',p.c+1,p.r+1,k));
    if(p.dir==='h')p.c=n;else p.r=n;}
  return trf('지금 상태에서는 다음 순서로 옮기자: {0}',out.join(' → '))+(path.length>6?tr(' → … (여기까지 옮긴 뒤 힌트를 다시 열면 다음 순서가 나온다)'):'');}
function selfTest(){const R=[];const T=(name,ok,detail='')=>R.push({name,ok:!!ok,detail});
  const sp=solveSlide();T('미끄럼 빗장 풀이 존재',sp&&sp.length>=6,sp?`최소 ${sp.length}수`:'풀이 없음');
  const rp=solveRings(RING_INIT);T('세 겹 고리 풀이 존재',ringReach()===RING_STATES&&rp&&rp.length>0,rp?`최소 ${rp.length}칸 회전`:'');
  const ids=['gearS','gearM','gearL'],perms=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];let good=[];
  for(const p of perms){const r=[GFIX_R,...p.map(i=>GEAR[ids[i]].r),GFIX_R];let ok=true;for(let i=0;i<4;i++)if(Math.abs(Math.hypot(GP[i+1][0]-GP[i][0],GP[i+1][1]-GP[i][1])-(r[i]+r[i+1]))>.004)ok=false;
    for(let i=0;i<5;i++)for(let j=i+1;j<5;j++)if(Math.hypot(GP[j][0]-GP[i][0],GP[j][1]-GP[i][1])<r[i]+r[j]-.004)ok=false;if(ok)good.push(p.map(i=>ids[i]).join());}
  T('톱니열 정답 유일',good.length===1&&good[0]==='gearM,gearL,gearS',good.join(' | '));
  T('열쇠 날 도안 유효',KEY_TARGET.length===4&&KEY_TARGET.every(v=>v>=0&&v<=3)&&KEY_TARGET.some(v=>v!==0));
  // 미로: 구슬 중심이 지날 수 있는 격자를 채워 출발점→구멍 도달 가능성 확인
  const cs=.002,n=Math.ceil(MAZE.Ro*2/cs)+1,free=(x,y)=>{if(Math.hypot(x,y)>MAZE.Ro-MAZE.ball)return false;for(const s of L5.segs){const ex=s[2]-s[0],ey=s[3]-s[1];let t=((x-s[0])*ex+(y-s[1])*ey)/(ex*ex+ey*ey);t=clamp(t,0,1);
      if(Math.hypot(x-s[0]-ex*t,y-s[1]-ey*t)<MAZE.ball+MAZE.wall+.001)return false;}return true;};
  const idx=(x,y)=>[Math.round((x+MAZE.Ro)/cs),Math.round((y+MAZE.Ro)/cs)];const seen=new Uint8Array(n*n);let [sx,sy]=idx(...MAZE.start),q=[[sx,sy]],reach=false;seen[sy*n+sx]=1;
  while(q.length&&!reach){const [i,j]=q.pop();const x=i*cs-MAZE.Ro,y=j*cs-MAZE.Ro;if(Math.hypot(x,y)<MAZE.hole-.004){reach=true;break;}
    for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj;if(a<0||b<0||a>=n||b>=n||seen[b*n+a])continue;seen[b*n+a]=1;if(free(a*cs-MAZE.Ro,b*cs-MAZE.Ro))q.push([a,b]);}}
  T('구슬 미로 경로 존재',reach);
  // 진행 의존 그래프: 모든 단계가 순서대로 도달 가능한지
  const rules=[[[],'gearS'],[[],'gearL'],[[],'keyBow'],[[],'lock2'],[['lock2'],'gearM'],[['gearS','gearM','gearL'],'lock1'],[['lock1'],'capsule'],[['capsule'],'ball'],[[],'lock3'],[['lock3'],'weight'],
    [['weight'],'clock'],[['clock'],'keyShaft'],[['keyShaft','keyBow'],'morphKey'],[['morphKey'],'lock4'],[['lock4'],'handle'],[['ball','handle'],'lock5'],
    [['lock1','lock2','lock3','lock4','lock5'],'masterKey'],[['masterKey'],'escape']];const have=new Set();let ch=true;while(ch){ch=false;for(const [need,out] of rules)if(!have.has(out)&&need.every(x=>have.has(x))){have.add(out);ch=true;}}
  T('전체 진행 순서 도달 가능',have.has('escape')&&have.size===rules.length,`${have.size}/${rules.length} 단계`);
  for(const k in HINTS)if(HINTS[k].h.length!==3)T('힌트 '+k,false);
  return R;}

/* ───────────────────────── 자동 플레이 테스트 (실제 조작 경로 사용) ───────────────────────── */
function autoTest(){const log=[];const ok=(c,m)=>{log.push((c?'✓ ':'✗ ')+m);if(!c)throw new Error('자동 플레이 실패: '+m);};
  const adv=s=>{for(let i=0;i<Math.ceil(s*60);i++)update(1/60);};
  const go=v=>{if(S.view!==v){if(S.mode==='focus')exitFocus();adv(.2);enterFocus(v);adv(.2);}};
  const click=id=>{const it=IT[id];ok(it,'대상 존재: '+id);go(viewOf(it));ok(!it.enabled||it.enabled(),'조작 가능: '+id);S.selected=null;activate(it,null);adv(.1);};
  const use=(item,id)=>{const it=IT[id];go(viewOf(it));ok(S.inv.includes(item),'보유: '+item);ok(!it.enabled||it.enabled(),'사용 대상 활성: '+id);S.selected=item;activate(it,null);adv(.1);};
  S.fast=true;const t0=performance.now();
  try{
    if(!S.started){S.started=true;S.mode='explore';}
    // 고리
    go('cubeRight');ok(l2PegLimit()>0,'고리: 초기에는 핀이 막힘');l2SetPeg(l2PegLimit());l2ReleasePeg();adv(.5);ok(!L2.solved&&Math.abs(L2.peg-.195)<1e-6,'고리: 막힌 핀은 되돌아옴');
    for(const [k,d] of solveRings(L2.st)){l2Apply(k,d*PI/4);l2Commit(k,d);}ok(L2.st.every(v=>v===0),'고리: 홈 정렬');ok(l2PegLimit()===0,'고리: 핀 길 열림');
    l2SetPeg(0);l2ReleasePeg();adv(4);ok(S.locks[1]&&L2.open,'자물쇠 2 해제 + 문 열림');click('pick_gearM');ok(S.inv.includes('gearM'),'중간 톱니 획득');
    // 책상
    go('desk');ok(!IT.pick_gearL.enabled(),'서랍이 닫혀 있으면 큰 톱니를 집을 수 없음');click('pick_gearS');click('deskDrawer');adv(1.5);click('pick_gearL');ok(S.inv.includes('gearS')&&S.inv.includes('gearL'),'톱니 2개 획득');
    // 톱니열: 오답 → 거부/헛돎 확인 후 정답
    use('gearL','spindle1');ok(S.inv.includes('gearL')&&!L1.nodes[1].r,'톱니: 겹치는 배치는 거부');
    use('gearS','spindle1');ok(L1.nodes[1].r>0,'톱니: 작은 톱니는 끼워짐(헛돎)');l1Turn(-1);ok(L1.prog===0,'톱니: 끊긴 톱니열은 셔터를 못 올림');click('spindle1');ok(S.inv.includes('gearS'),'톱니: 빼내기');
    use('gearM','spindle1');use('gearL','spindle2');use('gearS','spindle3');adv(.5);ok(l1Angles(),'톱니열 연결');l1Turn(.3);ok(L1.prog===0,'크랭크: 역방향은 걸림');
    for(let i=0;i<200&&!L1.solved;i++)l1Turn(-.15);adv(1);ok(S.locks[0],'자물쇠 1 해제');click('pick_capsule');ok(S.inv.includes('capsule'),'캡슐 획득');
    go('cubeTop');use('capsule','top');ok(S.inv.includes('capsule'),'캡슐째로는 미로에 못 넣음');
    openCapsule();adv(.2);ok(S.inv.includes('ball')&&!S.inv.includes('capsule'),'캡슐 분리 → 구슬');
    // 빗장
    go('cubeLeft');ok(!l3Move('K',SLIDE_N-2),'빗장: 막힌 이동은 불가');for(const [id,n] of solveSlide())ok(l3Move(id,n),'빗장 이동 '+id+'→'+n);adv(4);ok(S.locks[2]&&L3.open,'자물쇠 3 해제 + 문 열림');click('pick_weight');
    // 시계
    go('clock');ok(!IT.clockHook.enabled(),'시계: 유리문을 열기 전에는 갈고리에 닿지 않음');click('clockDoor');adv(1.2);use('weight','clockHook');adv(12);ok(S.flags.clockDone&&clockS.running,'시계 작동 + 서랍 열림');click('pick_keyShaft');
    go('cubeBack');use('keyShaft','keyhole');ok(S.inv.includes('keyShaft')&&!L4.solved,'열쇠 몸통만으로는 안 열림');
    go('shelf');ok(!IT.pick_keyBow.enabled(),'상자 뚜껑이 닫혀 있으면 손잡이를 못 집음');click('boxLid');adv(1);click('pick_keyBow');
    ok(combine('keyShaft','keyBow')&&S.inv.includes('morphKey'),'열쇠 결합');
    use('morphKey','keyhole');adv(3);ok(!L4.solved&&S.inv.includes('morphKey'),'모양이 틀린 열쇠는 돌아가지 않음');
    for(let i=0;i<4;i++)while(S.keyTeeth[i]!==KEY_TARGET[i])keyToothClick(i,null);
    use('morphKey','keyhole');adv(5);ok(S.locks[3]&&L4.open,'자물쇠 4 해제 + 서랍 열림');click('pick_handle');
    // 미로
    go('cubeTop');use('handle','top');ok(!l5Active(),'미로: 구슬 없이는 작동 안 함');use('ball','top');adv(1);ok(l5Active(),'미로 준비 완료');
    const wps=[];const arc=(r,a0,a1)=>{const n=Math.ceil(Math.abs(a1-a0)/20);for(let i=1;i<=n;i++){const a=(a0+(a1-a0)*i/n)*DEG;wps.push([r*Math.cos(a),r*Math.sin(a)]);}};
    arc(.1625,0,-180);wps.push([-.1175,0]);arc(.1175,180,20);wps.push([.0725*Math.cos(20*DEG),.0725*Math.sin(20*DEG)]);arc(.0725,20,-160);wps.push([.028*Math.cos(200*DEG),.028*Math.sin(200*DEG)],[0,0]);
    let wi=0,steps=0;while(!L5.solved&&steps<60*90){const w=wps[Math.min(wi,wps.length-1)],dx=w[0]-L5.x,dy=w[1]-L5.y;if(Math.hypot(dx,dy)<.011&&wi<wps.length-1)wi++;
      L5.tx=clamp(dx*9-L5.vx*1.1,-.12,.12);L5.ty=clamp(dy*9-L5.vy*1.1,-.12,.12);update(1/60);steps++;}
    ok(L5.solved,`미로: 실제 물리로 구슬 골인 (${(steps/60).toFixed(1)}초)`);adv(1.5);ok(S.locks[4],'자물쇠 5 해제');
    adv(9);ok(S.flags.coreOpen,'피날레: 상자 개방');click('pick_masterKey');ok(S.inv.includes('masterKey'),'태엽 열쇠 획득');
    use('masterKey','doorLock');adv(1.5);ok(doorS.keyIn&&!S.ended,'문: 열쇠를 꽂기만 해서는 열리지 않음');doorWind(.5);ok(doorS.wind===0,'문: 반대 방향으로는 감기지 않음');
    for(let i=0;i<200&&!S.ended;i++)doorWind(-.2);ok(S.ended,'문: 열쇠를 직접 두 바퀴 감아야 열림');adv(13);ok(camera.position.z>4.5,'엔딩: 문밖으로 걸어 나감');ok(S.flags.escaped&&!$('ending').classList.contains('hidden'),'탈출 성공');
    ok(S.inv.length===0,'남은 물건 없음 (모든 물건이 쓰임)');
  }catch(e){log.push('✗ '+e.message);S.fast=false;return {pass:false,log,ms:performance.now()-t0};}
  S.fast=false;$('ending').classList.add('on');return {pass:true,log,ms:Math.round(performance.now()-t0),simTime:fmt(S.time),moves:S.moves};}

/* ───────────────────────── 언어 적용 ───────────────────────── */
function applyLang(l){if(l&&I18N_UI[l]){LANG=l;try{localStorage.setItem('cwbox.lang',l);}catch(_){}}
  document.documentElement.lang=LANG==='zh'?'zh-CN':LANG;document.title=ui('title');const H=(sel,k)=>{const e=document.querySelector(sel);if(e)e.innerHTML=ui(k);};
  H('#title h1','title');H('#title .sub','sub');H('#title .story','story');H('#keys','keys');H('#btnHint','hint');H('#btnBack','back');H('#btnInspect','inspect');H('#btnDesel','desel');H('#insTip','insTip');H('#btnInsClose','close');
  H('#hintPanel h3','hintTitle');H('#btnHintMore','hintMore');H('#btnHintClose','hintClose');H('#ending h1','endTitle');H('#ending p','endText');H('#btnAgain','again');H('#langLabel','lang');
  document.querySelectorAll('#ending .stat div').forEach((d,i)=>{d.firstChild.nodeValue=ui(['endTime','endHints','endRank'][i]);});
  const b=$('btnStart');b.textContent=ui(b.disabled?'loading':'start');document.querySelectorAll('#langs button').forEach(x=>x.classList.toggle('on',x.dataset.lang===LANG));
  renderInv();renderHints();if(S.mode==='inspect'&&ins.id){$('insName').textContent=tr(ITEMS[ins.id].name);$('insDesc').textContent=tr(ITEMS[ins.id].desc);}$('toast').classList.remove('on');syncUI();}
// 번역 누락 점검: 각 언어로 모든 라벨·물건·힌트·UI 문구를 만들어 보고, 한글이 남은 것을 모은다
function i18nAudit(){const out={},save=LANG;for(const [l] of LANGS){if(l==='ko')continue;LANG=l;I18N_MISS.clear();const bad=[],chk=s=>{if(typeof s==='string'&&/[가-힣]/.test(s))bad.push(s);};
    for(const id in IT)chk(labelOf(IT[id]));for(const id in ITEMS){chk(tr(ITEMS[id].name));chk(tr(ITEMS[id].desc));}
    for(const k in HINTS)for(const h of HINTS[k].h)chk(tr(typeof h==='function'?h():h));for(const k in I18N_UI.ko)chk(ui(k));
    for(const r of ['명장','장인','직공','견습','▼ 옆면','▲ 윗면','가진 물건이 없다'])chk(tr(r));out[l]={bad,miss:[...I18N_MISS]};}LANG=save;return out;}

/* ───────────────────────── 시작 ───────────────────────── */
resize();renderInv();syncUI();setGem(0,false);
$('langs').innerHTML='<span id="langLabel"></span>'+LANGS.map(([c,n])=>`<button data-lang="${c}">${n}</button>`).join('');
document.querySelectorAll('#langs button').forEach(b=>b.onclick=()=>{initAudio();SFX.tick();applyLang(b.dataset.lang);});applyLang();
const verify=selfTest();const vOK=verify.every(r=>r.ok);
console.log('%c[자체 검증]','color:#d9b46a',verify);
$('verify').textContent=(vOK?'✓ 퍼즐 자체 검증 통과 ':'✗ 자체 검증 실패 ')+verify.filter(r=>r.ok).length+'/'+verify.length+' — '+verify.filter(r=>r.detail).map(r=>r.detail).slice(0,2).join(' · ');
$('verify').classList.toggle('bad',!vOK);$('verify').classList.toggle('hidden',vOK);   // 검증 결과는 콘솔에만 남기고, 실패했을 때만 화면에 띄운다
window.__game={slideHint,SLIDE_N,fixJosa,trf,applyLang,i18nAudit,I18N_MISS,getLang:()=>LANG,KEY_TARGET,doorWind,lockState:()=>({lockFail,locked:isLocked()}),doorS,render(){composer.render(0);},hover(){hoverN=2;hover();},iCamZ:()=>iCam.position.z,hint,ins,ptr,cam,S,IT,L1,L2,L3,L4,L5,VIEWS,player,camera,selfTest,autoTest,enterFocus,exitFocus,openInspect,addItem,activate,deskS,boxS,clockS,solveSlide,solveRings,update,
  screenOf(id){const o=typeof id==='string'?IT[id].obj:id;o.updateWorldMatrix(true,false);const p=o.getWorldPosition(V3()).project(camera);return [Math.round((p.x+1)/2*innerWidth),Math.round((1-p.y)/2*innerHeight)];}};
update(0);composer.render(0);
{$('fade').style.opacity=0;const b=$('btnStart');b.disabled=false;b.textContent=ui('start');requestAnimationFrame(frame);
  if(QS.has('autotest')){const r=autoTest();console.log('[자동 플레이 테스트]',r);const d=document.createElement('pre');d.id='autotest';d.style.cssText='position:fixed;z-index:99;left:10px;top:10px;max-height:94vh;overflow:auto;background:rgba(0,0,0,.85);color:'+(r.pass?'#9fe8a8':'#ff9a8a')+';padding:12px;font-size:12px;margin:0';
    d.textContent=(r.pass?'자동 플레이 테스트 통과':'자동 플레이 테스트 실패')+` (${r.ms}ms, 가상 시간 ${r.simTime||'-'})\n`+r.log.join('\n');document.body.appendChild(d);$('title').classList.add('hidden');}}
$('btnStart').onclick=()=>{initAudio();$('title').classList.add('hidden');S.started=true;S.mode='explore';S.lastProgress=0;setFov(62);syncUI();lockMouse();
  after(.8,()=>toast('문이 등 뒤에서 잠겼다. 방 한가운데, 등불 아래에 황동 상자가 놓여 있다. (마우스를 움직여 둘러보고, 가운데 점을 맞춰 클릭하면 다가간다 · Esc: 커서 꺼내기)'));SFX.thud();after(.3,()=>SFX.latch());};

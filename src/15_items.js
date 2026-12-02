/* ───────────────────────── 물건 정의 ───────────────────────── */
S.keyTeeth=[0,0,0,0];
const weightGeo=()=>lathe([[0,0],[.024,0],[.028,.006],[.028,.15],[.024,.158],[.008,.164],[.008,.172],[0,.172]],36);
function keyShaftModel(){const g=new THREE.Group();
  const sh=M(cyl(.0036,.0036,.092,20),MAT.steel,g,.046,0,0);sh.rotation.z=PI/2;
  M(lathe([[0,0],[.0036,0],[.006,.002],[.006,.006],[.0036,.008],[0,.008]],20),MAT.brassB,g,.006,0,0).rotation.z=-PI/2;
  M(lathe([[0,0],[.0036,0],[.005,.0015],[.004,.004],[0,.0065]],20),MAT.steel,g,.092,0,0).rotation.z=-PI/2;
  M(rbox(.014,.005,.005,.0008,1),MAT.steel,g,-.006,0,0);
  g.userData.teeth=[];for(let i=0;i<4;i++){const t=M(rbox(.0085,.01,.0034,.0008,1),MAT.brassB,g,.034+i*.0145,0,0);t.userData.tooth=i;g.userData.teeth.push(t);
    M(tor(.0042,.0009,6,16),MAT.brassD,g,.034+i*.0145-.0055,0,0,false).rotation.y=PI/2;
    hitProxy(g,new THREE.BoxGeometry(.0142,.036,.016),.034+i*.0145,-.011,0).userData.tooth=i;}   // 날 주변을 넉넉히 눌러도 인식
  setKeyTeeth(g,S.keyTeeth);return g;}
function setKeyTeeth(g,lv,anim){g.userData.teeth.forEach((t,i)=>{const len=.0035+lv[i]*.0045;const apply=L=>{t.scale.y=L/.01;t.position.y=-(.0026+L/2);};
  if(anim&&t.userData.len!==undefined&&t.userData.len!==len){const a=t.userData.len;tween(.22,k=>apply(lerp(a,len,k)),E.back);}else apply(len);t.userData.len=len;});}
function keyBowModel(){const g=new THREE.Group();
  M(tor(.017,.0034,12,40),MAT.brassB,g,-.03,0,0);for(const [x,y] of [[-.052,0],[-.03,.022],[-.03,-.022]])M(tor(.0075,.0024,10,24),MAT.brassB,g,x,y,0);
  M(lathe([[0,0],[.0065,0],[.0075,.003],[.006,.012],[.0075,.014],[0,.014]],20),MAT.brass,g,-.0125,0,0).rotation.z=-PI/2;
  M(new THREE.IcosahedronGeometry(.006,1),gemMat(0x7a0d16),g,-.03,0,0);return g;}
const ITEMS={
  gearS:{name:'작은 톱니바퀴',desc:'이가 14개인 황동 톱니바퀴. 달빛 드는 창턱에 놓여 있었다.',make:()=>gearMesh(.035,14,.012,MAT.brassB,5)},
  gearM:{name:'중간 톱니바퀴',desc:'이가 20개인 구리 톱니바퀴. 상자의 고리 문 뒤에 숨겨져 있었다.',make:()=>gearMesh(.05,20,.012,MAT.copper,5)},
  gearL:{name:'큰 톱니바퀴',desc:'이가 28개인 묵직한 황동 톱니바퀴. 서랍 속에 있었다.',make:()=>gearMesh(.07,28,.012,MAT.brass,6)},
  capsule:{name:'황동 캡슐',desc:'가운데에 이음매가 있는 캡슐. 흔들면 안에서 무언가 굴러다닌다. 뚜껑을 클릭해 돌려 열어 보자.',make(){const g=new THREE.Group();
      // 바깥 껍데기(이음매 테두리까지)와 안쪽 벽을 따로 만들어, 열면 속이 빈 컵 두 개로 보인다
      const outer=[[0,0],[.008,.001],[.014,.006],[.016,.014],[.016,.03],[.0165,.031],[.0165,.034],[.0146,.034]],inner=[[.0146,.034],[.0146,.015],[.0128,.008],[.0075,.0035],[0,.0028]];
      const lining=P({color:0x3a2a14,metalness:.6,roughness:.55,envMapIntensity:.35});
      M(lathe(outer,40),MAT.brass,g,0,-.034,0);M(lathe(inner,40),lining,g,0,-.034,0,false);
      M(lathe([[.0146,0],[.0152,0],[.0152,.0035],[.0146,.0035]],40),MAT.brassB,g,0,-.0005,0,false);                      // 뚜껑이 물리는 안쪽 턱
      for(let k=0;k<3;k++)M(tor(.0163,.0005,6,40),MAT.brassD,g,0,-.008-k*.004,0,false).rotation.x=PI/2;                  // 나사산
      const cap=G(g,0,0,0);const cm=M(lathe(outer,40),MAT.brassB,cap,0,.034,0);cm.rotation.x=PI;const ci=M(lathe(inner,40),lining,cap,0,.034,0,false);ci.rotation.x=PI;
      for(let i=0;i<12;i++){const a=i/12*TAU;M(rbox(.0015,.008,.002,.0004,1),MAT.brassD,cap,Math.cos(a)*.0166,.006,Math.sin(a)*.0166,false).rotation.y=-a;}
      const b=M(sph(.0105,32),MAT.chrome,g,0,-.0207,0);g.userData.cap=cap;g.userData.ball=b;cm.userData.part='cap';cap.children.forEach(c=>c.userData.part='cap');return g;}},
  ball:{name:'강철 구슬',desc:'거울처럼 닦인 강철 구슬. 어딘가를 굴러가도록 만들어진 것 같다.',make:()=>{const g=new THREE.Group();M(sph(.0105,40),MAT.chrome,g);return g;}},
  weight:{name:'시계추',desc:'황동으로 깎은 묵직한 추. 꼭대기에 사슬에 거는 고리가 달려 있다.',make(){const g=new THREE.Group();M(weightGeo(),MAT.brassB,g,0,-.09,0);M(tor(.009,.0025,8,20),MAT.brassB,g,0,.09,0);return g;}},
  keyShaft:{name:'열쇠 몸통',desc:'날 네 개가 미끄러져 드나드는 기묘한 열쇠 몸통. 손잡이가 없어 이대로는 돌릴 수 없다.',make:keyShaftModel},
  keyBow:{name:'열쇠 손잡이',desc:'세잎 장식이 달린 열쇠 손잡이. 끝에 네모난 물림쇠 구멍이 있다.',make(){const g=keyBowModel();g.position.x=.03;const w=new THREE.Group();w.add(g);return w;}},
  morphKey:{name:'변형 열쇠',desc:'날을 클릭하면 길이가 한 단씩 바뀐다(0→1→2→3). 자물쇠가 요구하는 모양으로 깎아 맞춰야 한다.',make(){const g=keyShaftModel();g.add(keyBowModel());g.position.x=-.03;const w=new THREE.Group();w.add(g);w.userData.key=g;return w;}},
  handle:{name:'짐벌 손잡이',desc:'네모난 꽂이가 달린 조종 손잡이. 무언가를 기울이는 데 쓰는 것 같다.',make(){const g=new THREE.Group();
      M(rbox(.012,.016,.012,.0015,1),MAT.steel,g,0,-.03,0);M(lathe([[0,0],[.012,0],[.013,.003],[.006,.008],[.0045,.04],[.007,.046],[0,.05]],24),MAT.brassB,g,0,-.022,0);
      M(sph(.013,28),P({color:0x5a0c10,roughness:.15,clearcoat:1,envMapIntensity:1.2}),g,0,.036,0);return g;}},
  masterKey:{name:'태엽 열쇠',desc:'상자의 심장에 들어 있던 태엽 열쇠. 문의 태엽 자물쇠에 꼭 맞을 것이다.',make(){const g=new THREE.Group();
      M(cyl(.005,.005,.07,20),MAT.brassB,g,0,-.03,0);M(rbox(.0085,.016,.0085,.001,1),MAT.steel,g,0,-.07,0);
      M(lathe([[0,0],[.008,0],[.01,.004],[.007,.01],[.01,.014],[0,.016]],24),MAT.brassB,g,0,.002,0);
      for(const s of [-1,1]){const w=M(tor(.02,.0042,12,40),MAT.brassB,g,s*.026,.03,0);w.scale.set(1,1.25,1);M(tor(.009,.0025,10,24),MAT.brass,g,s*.026,.03,0);}
      M(new THREE.IcosahedronGeometry(.008,1),gemMat(0xffb040),g,0,.022,0);return g;}},
};
function makeItem(id){const o=ITEMS[id].make();o.userData.itemId=id;return o;}
/* 살펴보기 / 썸네일용: 물건을 반지름 R 구 안에 맞춘다 */
function fitItem(obj,R){const w=new THREE.Group();w.add(obj);obj.updateWorldMatrix(true,true);const b=new THREE.Box3().setFromObject(obj),c=b.getCenter(V3()),s=b.getSize(V3()).length()/2;
  obj.position.sub(c);w.scale.setScalar(R/s);return w;}
const TS=192;const thumbRT=new THREE.WebGLRenderTarget(192,192);
function makeThumb(id){
  const obj=fitItem(makeItem(id),.15);obj.rotation.set(.5,-.6,.15);if(id.startsWith('gear'))obj.rotation.set(-.35,.45,0);
  iHolder.visible=false;iBack.visible=false;iScene.add(obj);const cam=iCam.clone();cam.aspect=1;cam.updateProjectionMatrix();
  const pc=renderer.getClearColor(new THREE.Color()),pa=renderer.getClearAlpha(),tm=renderer.toneMapping;renderer.setClearColor(0,0);renderer.toneMapping=THREE.NoToneMapping;
  renderer.setRenderTarget(thumbRT);renderer.clear();renderer.render(iScene,cam);
  const px=new Uint8Array(TS*TS*4);renderer.readRenderTargetPixels(thumbRT,0,0,TS,TS,px);renderer.setRenderTarget(null);renderer.setClearColor(pc,pa);renderer.toneMapping=tm;
  iScene.remove(obj);iHolder.visible=true;iBack.visible=true;
  const c=document.createElement('canvas');c.width=c.height=TS;const g=c.getContext('2d'),im=g.createImageData(TS,TS);
  for(let y=0;y<TS;y++)for(let x=0;x<TS;x++){const s=((TS-1-y)*TS+x)*4,d=(y*TS+x)*4;for(let k=0;k<3;k++){const v=px[s+k]/255;im.data[d+k]=Math.pow(v/(v*.25+.75),1/2.2)*255;}im.data[d+3]=px[s+3];}
  g.putImageData(im,0,0);return c.toDataURL();}

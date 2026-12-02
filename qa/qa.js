// 개발용 QA 하네스: 실제 포인터/키보드 이벤트를 캔버스에 보내 전체 게임을 처음부터 끝까지 플레이한다.
// 사용: 브라우저 콘솔에서  await (await import('/qa/qa.js')).runAll()
const G = window.__game;
const cv = document.getElementById('c');
export const QA = {
  log: [],
  pump(s) { for (let i = 0; i < Math.ceil(s * 60); i++) G.update(1 / 60); G.render(); },
  ev(type, x, y) { cv.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, button: 0, buttons: type === 'pointerup' ? 0 : 1, pointerId: 1, pointerType: 'mouse', bubbles: true })); },
  click(x, y) { this.ev('pointerdown', x, y); this.ev('pointerup', x, y); this.pump(.15); },
  drag(pts, hold) { this.ev('pointerdown', ...pts[0]); for (const p of pts.slice(1)) { this.ev('pointermove', ...p); if (hold) this.pump(hold); } this.ev('pointerup', ...pts[pts.length - 1]); this.pump(.4); },
  proj(o, x = 0, y = 0, z = 0) { G.render(); const V = o.position.constructor; const p = o.localToWorld(new V(x, y, z)).project(G.camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; },
  at(id) { return this.proj(G.IT[id].obj); },
  clickIt(id, x, y, z) { const p = this.proj(G.IT[id].obj, x, y, z); this.click(p[0], p[1]); },
  key(k) { window.dispatchEvent(new KeyboardEvent('keydown', { key: k })); window.dispatchEvent(new KeyboardEvent('keyup', { key: k })); this.pump(.1); },
  exit() { let n = 0; while (G.S.mode !== 'explore' && n++ < 5) { this.key('Escape'); this.pump(1.2); } },
  sel(id) { const el = document.querySelector('.slot[data-id=' + id + ']'); if (!el) { this.ok(false, 'slot missing: ' + id); return; } el.click(); this.pump(.05); },
  ok(c, m) { this.log.push((c ? 'OK   ' : 'FAIL ') + m); return c; },
  face(yaw, pitch = -.15, x = .9, z = 2.15) { this.exit(); G.player.x = x; G.player.z = z; G.player.yaw = yaw; G.player.pitch = pitch; this.pump(.2); },
  hoverLabel(x, y) { this.ev('pointermove', x, y); G.update(1 / 60); G.render(); G.hover(); return document.getElementById('label').textContent; },
};
const S = G.S;
export const steps = {
  start() {
    if (!S.started) document.getElementById('btnStart').click(); QA.pump(1.5);
    QA.ok(S.mode === 'explore', '시작 → 탐색 모드');
    // 이동과 충돌
    const x0 = G.player.x, z0 = G.player.z; window.dispatchEvent(new KeyboardEvent('keydown', { key: 'w' })); QA.pump(6); window.dispatchEvent(new KeyboardEvent('keyup', { key: 'w' }));
    const d = Math.hypot(G.player.x, G.player.z); QA.ok(Math.hypot(G.player.x - x0, G.player.z - z0) > .5, 'WASD 이동'); QA.ok(d >= 1.0, '탁자와 충돌(관통하지 않음): 중심거리 ' + d.toFixed(2));
    G.player.x = .9; G.player.z = 2.15; G.player.yaw = .32; G.player.pitch = -.12; QA.pump(.2);
    const y0 = G.player.yaw; QA.drag([[300, 300], [340, 300], [400, 310]]); QA.ok(Math.abs(G.player.yaw - y0) > .1, '드래그로 시점 회전'); G.player.yaw = .32; G.player.pitch = -.12; QA.pump(.2);
    const lb = QA.hoverLabel(...QA.at('plateFront')); QA.ok(/다가가기/.test(lb), '탐색 중 호버 라벨: ' + lb);
    QA.clickIt('plateFront'); QA.pump(1.3); QA.ok(S.view === 'cubeFront', '클릭으로 큐브 정면 접근');
  },
  rings() {
    document.getElementById('btnR').click(); QA.pump(1.3); QA.ok(S.view === 'cubeRight', '▶ 버튼으로 오른쪽 면');
    const F = G.IT.plateRight.obj, RR = G.L2.rmid;
    const peg = () => { const pp = []; for (let i = 0; i <= 10; i++)pp.push(QA.proj(F, 0, .195 - .195 * i / 10, .03)); QA.drag(pp); };
    peg(); QA.pump(.6); QA.ok(!G.L2.solved && Math.abs(G.L2.peg - .195) < 1e-3, '막힌 핀은 되돌아옴');
    for (const [k, d] of G.solveRings(G.L2.st)) { const a0 = G.L2.ang[k] - Math.PI / 2, pts = []; for (let i = 0; i <= 6; i++) { const a = a0 + d * Math.PI / 4 * i / 6; pts.push(QA.proj(F, Math.cos(a) * RR[k], Math.sin(a) * RR[k], .012)); }
      const b = G.L2.st.join(); QA.drag(pts); QA.ok(G.L2.st.join() !== b, `고리 ${k} 드래그: ${b} → ${G.L2.st.join()}`); }
    peg(); QA.pump(4); QA.ok(G.L2.solved && G.L2.open && S.locks[1], '자물쇠 2 해제(실제 드래그)');
    QA.clickIt('pick_gearM'); QA.pump(.6); QA.ok(S.inv.includes('gearM'), '중간 톱니 집기');
  },
  desk() {
    QA.face(.953, -.25); QA.clickIt('deskTop'); QA.pump(1.3); QA.ok(S.view === 'desk', '책상 접근');
    const before = G.deskS.target; QA.clickIt('deskTop', .1, 0, .3); QA.pump(.5); QA.ok(G.deskS.target === before, '책상 상판 클릭이 서랍을 관통해 조작하지 않음');
    QA.clickIt('pick_gearL'); QA.pump(.5); QA.ok(!S.inv.includes('gearL'), '닫힌 서랍 속 톱니는 집을 수 없음');
    QA.ok(!G.IT.pick_gearS.obj.parent || G.IT.pick_gearS.view === 'window', '작은 톱니는 책상이 아니라 창가에 있음');
    const p = QA.proj(G.IT.deskDrawer.obj, .262, 0, 0); QA.drag([p, [p[0], p[1] + 60], [p[0], p[1] + 140], [p[0], p[1] + 220]]); QA.pump(1.5); QA.ok(G.deskS.open > .9, '서랍 드래그로 열기: ' + G.deskS.open.toFixed(2));
    QA.clickIt('pick_gearL'); QA.pump(.6); QA.ok(S.inv.includes('gearL'), '큰 톱니 집기');
    QA.clickIt('letter'); QA.ok(!document.getElementById('letter').classList.contains('hidden'), '편지 열림'); document.getElementById('letter').click(); QA.ok(!document.getElementById('letter').classList.contains('hidden'), '편지: 연 직후의 클릭(터치 잔상)에는 닫히지 않음'); QA.key('Escape'); QA.ok(document.getElementById('letter').classList.contains('hidden'), '편지: Esc로 닫힘');
    QA.exit(); G.player.yaw = 1.2; G.player.pitch = .0; QA.pump(.2); QA.clickIt('blueprint'); QA.pump(1.3); QA.ok(S.view === 'blueprint', '도면 접근');
    QA.face(-Math.PI / 2, -.12, 1.5, 1.3); QA.clickIt('windowSill'); QA.pump(1.3); QA.ok(S.view === 'window', '창가 접근'); QA.clickIt('pick_gearS'); QA.pump(.6); QA.ok(S.inv.includes('gearS'), '창턱의 작은 톱니 집기');
  },
  gears() {
    QA.face(.32, -.12); QA.clickIt('plateFront'); QA.pump(1.3); QA.ok(S.view === 'cubeFront', '정면 접근');
    QA.clickIt('spindle1'); QA.ok(G.L1.nodes[1].r === 0, '아무것도 고르지 않고 빈 축 클릭 → 변화 없음');
    QA.sel('gearL'); QA.clickIt('spindle1'); QA.pump(.5); QA.ok(S.inv.includes('gearL') && !G.L1.nodes[1].r, '큰 톱니는 Ⅰ축에서 거부');
    QA.sel('gearS'); QA.ok(S.selected === 'gearS', '선택 전환'); QA.clickIt('spindle2'); QA.pump(.6); QA.ok(G.L1.nodes[2].id === 'gearS', '작은 톱니 Ⅱ축에 끼움(오답)');
    QA.clickIt('spindle2', 0, .02, .016); QA.pump(.4); QA.ok(S.inv.includes('gearS') && !G.L1.nodes[2].r, '끼운 톱니 클릭으로 빼내기');
    QA.sel('gearM'); QA.clickIt('spindle1'); QA.pump(.6); QA.sel('gearL'); QA.clickIt('spindle2'); QA.pump(.6); QA.sel('gearS'); QA.clickIt('spindle3'); QA.pump(.6);
    QA.ok(G.L1.nodes[1].id === 'gearM' && G.L1.nodes[2].id === 'gearL' && G.L1.nodes[3].id === 'gearS', '톱니 3개 정답 배치'); QA.ok(S.inv.length === 0, '인벤토리 비워짐');
    const F = G.IT.plateFront.obj, c = G.L1.nodes[0].p; const circ = (turns, dir) => { const pts = []; const n = Math.round(turns * 30); for (let i = 0; i <= n; i++) { const a = dir * i / 30 * Math.PI * 2; pts.push(QA.proj(F, c[0] + Math.cos(a) * .028, c[1] + Math.sin(a) * .028, .03)); } return pts; };
    QA.drag(circ(.5, 1)); QA.ok(G.L1.prog === 0, '크랭크 역방향: 진행 없음');
    QA.drag(circ(1.2, -1)); QA.ok(G.L1.prog > .3 && !G.L1.solved, '크랭크 절반: 셔터 ' + G.L1.prog.toFixed(2));
    QA.drag(circ(1.4, -1)); QA.pump(1); QA.ok(G.L1.solved && S.locks[0], '자물쇠 1 해제(크랭크 드래그)');
    QA.clickIt('pick_capsule'); QA.pump(.6); QA.ok(S.inv.includes('capsule'), '캡슐 집기');
  },
  capsule() {
    QA.sel('capsule'); QA.key('f'); QA.ok(S.mode === 'inspect', 'F로 살펴보기'); G.render();
    QA.drag([[400, 300], [460, 320], [520, 330]]); QA.ok(S.mode === 'inspect', '살펴보기 중 드래그 회전');
    QA.click(innerWidth / 2, innerHeight / 2); QA.pump(3); QA.ok(S.inv.includes('ball') && !S.inv.includes('capsule'), '캡슐 분리 → 구슬'); QA.ok(G.ins.id === 'ball', '구슬 살펴보기로 전환');
    QA.key('Escape'); QA.ok(S.mode === 'focus', '살펴보기 닫기 → 이전 모드 복귀');
  },
  slide() {
    document.getElementById('btnL').click(); QA.pump(1.3); QA.ok(S.view === 'cubeLeft', '◀ 버튼으로 왼쪽 면');
    const mv = (id, n) => { const it = G.IT['slide' + id], o = it.obj, D = o.parent, pc = G.L3.pieces.find(p => p.id === id), cur = pc.dir === 'h' ? pc.c : pc.r, d = (n - cur) * G.L3.s;
      const p0 = [o.position.x, o.position.y], p1 = pc.dir === 'h' ? [p0[0] + d, p0[1]] : [p0[0], p0[1] - d]; const pts = []; for (let i = 0; i <= 5; i++)pts.push(QA.proj(D, p0[0] + (p1[0] - p0[0]) * i / 5, p0[1] + (p1[1] - p0[1]) * i / 5, .02)); QA.drag(pts); return (pc.dir === 'h' ? pc.c : pc.r); };
    QA.ok(mv('K', G.SLIDE_N - 2) < G.SLIDE_N - 2, '막힌 빗장은 출구까지 가지 못함'); QA.ok(G.solveSlide().length >= 12, '빗장 최소 수: ' + G.solveSlide().length);
    for (const [id, n] of G.solveSlide(G.L3.pieces)) QA.ok(mv(id, n) === n, `빗장 드래그 ${id} → ${n}`);
    QA.pump(4); QA.ok(G.L3.solved && G.L3.open && S.locks[2], '자물쇠 3 해제(실제 드래그)');
    QA.clickIt('pick_weight'); QA.pump(.6); QA.ok(S.inv.includes('weight'), '시계추 집기');
  },
  clock() {
    QA.face(-Math.PI / 2, -.1, .8, -1.3); QA.clickIt('clockBody'); QA.pump(1.3); QA.ok(S.view === 'clock', '시계 접근');
    QA.sel('weight'); QA.clickIt('clockHook'); QA.pump(.3); QA.ok(S.inv.includes('weight'), '유리문이 닫혀 있으면 추를 걸 수 없음');
    S.selected = null; QA.clickIt('clockDoor', .185, 0, 0); QA.pump(1.3); QA.ok(G.clockS.doorOpen, '유리문 열기');
    QA.clickIt('clockHook'); QA.ok(!G.clockS.weightOn, '추 없이 갈고리 클릭 → 변화 없음');
    QA.sel('weight'); QA.clickIt('clockHook'); QA.pump(12); QA.ok(G.clockS.weightOn && G.clockS.running && S.flags.clockDone, '추 걸기 → 시계 작동 → 서랍');
    QA.ok(Math.abs(G.clockS.th) < .3 && Math.abs(G.clockS.om) > .05, '진자 물리 진동 중'); QA.ok(G.camera.position.y < 1.1 && G.camera.position.x > 1.8, '서랍이 열리면 서랍 안을 내려다보는 시점으로 이동');
    QA.clickIt('pick_keyShaft'); QA.pump(.6); QA.ok(S.inv.includes('keyShaft'), '열쇠 몸통 집기');
  },
  key() {
    QA.face(0, -.1, -1.15, -1.0); QA.clickIt('shelfBody'); QA.pump(1.3); QA.ok(S.view === 'shelf', '책장 접근');
    QA.clickIt('pick_keyBow'); QA.pump(.4); QA.ok(!S.inv.includes('keyBow'), '닫힌 상자 속 손잡이는 집을 수 없음');
    const p = QA.proj(G.IT.boxLid.obj, .09, .02, 0); QA.drag([p, [p[0] + 60, p[1]], [p[0] + 130, p[1]], [p[0] + 200, p[1]]]); QA.pump(1.5); QA.ok(G.boxS.open > .9, '상자 뚜껑 드래그로 열기: ' + G.boxS.open.toFixed(2)); QA.ok(G.camera.position.y > 1.55 && G.camera.position.z < -2.2, '뚜껑을 열면 상자 안을 내려다보는 시점으로 이동');
    QA.clickIt('pick_keyBow'); QA.pump(.6); QA.ok(S.inv.includes('keyBow'), '열쇠 손잡이 집기');
    QA.sel('keyBow'); QA.sel('keyShaft'); QA.pump(.2); QA.ok(S.inv.includes('morphKey') && !S.inv.includes('keyShaft') && !S.inv.includes('keyBow'), '결합 → 변형 열쇠'); QA.ok(S.mode === 'inspect' && G.ins.id === 'morphKey', '결합 후 살펴보기 열림');
    // 날 클릭 (살펴보기 장면의 화면 좌표 계산)
    const tan = Math.tan(18 * Math.PI / 180), asp = innerWidth / innerHeight, teeth = G.ins.model.userData.key.userData.teeth, V = teeth[0].position.constructor;
    const scr = t => { const w = t.getWorldPosition(new V()); const dz = G.iCamZ() - w.z; return [(w.x / dz / (tan * asp) + 1) / 2 * innerWidth, (1 - w.y / dz / tan) / 2 * innerHeight]; };
    G.render(); const tgt = G.KEY_TARGET;
    { const q = scr(teeth[0]); QA.click(q[0] + 3, q[1] - 14); QA.pump(.3); QA.ok(S.keyTeeth[0] === 1, '날 위쪽(몸통 부근)을 눌러도 날이 조작됨'); }
    teeth.forEach((t, i) => { for (let k = 0; k < 8 && S.keyTeeth[i] !== tgt[i]; k++) { G.render(); const q = scr(t); QA.click(q[0], q[1]); QA.pump(.3); } });
    QA.ok(S.keyTeeth.join() === tgt.join(), '날 클릭으로 모양 변형: ' + S.keyTeeth.join());
    QA.key('Escape'); QA.exit();
    QA.face(.32, -.12); QA.clickIt('plateFront'); QA.pump(1.3); document.getElementById('btnR').click(); QA.pump(1.3); document.getElementById('btnR').click(); QA.pump(1.3); QA.ok(S.view === 'cubeBack', '뒷면으로 이동');
    return 1;
  },
  keyTurn(wrongFirst) {
    if (wrongFirst) { const i = 1; const save = S.keyTeeth[i]; S.keyTeeth[i] = (save + 1) % 4; QA.sel('morphKey'); QA.clickIt('keyhole'); QA.pump(3); QA.ok(!G.L4.solved && S.inv.includes('morphKey'), '틀린 모양의 열쇠는 돌아가지 않고 되돌아옴'); S.keyTeeth[i] = save; S.selected = null; }
    QA.clickIt('keyPlaque'); QA.pump(.2);
    QA.sel('morphKey'); if (S.selected !== 'morphKey') QA.sel('morphKey'); QA.clickIt('keyhole'); QA.pump(5); QA.ok(G.L4.solved && G.L4.open && S.locks[3], '자물쇠 4 해제'); QA.ok(G.camera.position.y > 1.4 && G.camera.position.z > -1, '서랍이 나오면 서랍 안을 내려다보는 시점으로 이동');
    QA.clickIt('pick_handle'); QA.pump(.6); QA.ok(S.inv.includes('handle'), '짐벌 손잡이 집기');
  },
  top() {
    if (S.view !== 'cubeTop') { document.getElementById('btnU').click(); QA.pump(1.3); } QA.ok(S.view === 'cubeTop', '▲ 버튼으로 윗면');
    const c = QA.proj(G.IT.top.obj, 0, 0, .05);
    if (S.inv.includes('handle')) { QA.sel('handle'); QA.click(c[0], c[1]); QA.pump(.6); } QA.ok(G.L5.hasHandle && !S.inv.includes('handle'), '손잡이 꽂기');
    if (S.inv.includes('ball')) { QA.sel('ball'); QA.click(c[0], c[1]); QA.pump(1); } QA.ok(G.L5.hasBall && !S.inv.includes('ball'), '구슬 넣기');
    // 실제 드래그로 판을 기울여 구슬 굴리기 (웨이포인트 추종)
    const L = G.L5, D = Math.PI / 180, wps = []; const arc = (r, a0, a1) => { const n = Math.ceil(Math.abs(a1 - a0) / 20); for (let i = 1; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * D; wps.push([r * Math.cos(a), r * Math.sin(a)]); } };
    arc(.1625, 0, -180); wps.push([-.1175, 0]); arc(.1175, 180, 20); wps.push([.0725 * Math.cos(20 * D), .0725 * Math.sin(20 * D)]); arc(.0725, 20, -160); wps.push([.028 * Math.cos(200 * D), .028 * Math.sin(200 * D)], [0, 0]);
    QA.ev('pointerdown', c[0], c[1]); let wi = 0, n = 0; const cl = v => Math.max(-.12, Math.min(.12, v));
    while (!L.solved && n < 60 * 120) { const w = wps[Math.min(wi, wps.length - 1)], dx = w[0] - L.x, dy = w[1] - L.y; if (Math.hypot(dx, dy) < .011 && wi < wps.length - 1) wi++;
      const tx = cl(dx * 9 - L.vx * 1.1), ty = cl(dy * 9 - L.vy * 1.1); QA.ev('pointermove', c[0] + tx / .0011, c[1] - ty / .0011); G.update(1 / 60); n++; }
    QA.ev('pointerup', c[0], c[1]); QA.ok(L.solved, `구슬 미로: 드래그 기울임으로 골인 (${(n / 60).toFixed(1)}초)`); QA.pump(1.5); QA.ok(S.locks[4], '자물쇠 5 해제');
  },
  end() {
    QA.pump(9); QA.ok(S.flags.coreOpen && S.view === 'cubeCore', '피날레 → 심장 시점');
    QA.clickIt('pick_masterKey'); QA.pump(.6); QA.ok(S.inv.includes('masterKey'), '태엽 열쇠 집기');
    QA.face(2.31, -.15); QA.clickIt('doorLock'); QA.pump(1.3); QA.ok(S.view === 'door', '문 접근');
    QA.clickIt('doorLock'); QA.ok(!S.ended, '열쇠를 고르지 않고 자물쇠 클릭 → 변화 없음');
    QA.sel('masterKey'); QA.clickIt('doorLock'); QA.pump(3); QA.ok(G.doorS.keyIn && !S.ended && !G.doorS.out.visible, '열쇠를 꽂기만 해서는 문이 열리지 않음');
    const lk = G.IT.doorLock.obj, circ = (turns, dir) => { const pts = [], n = Math.round(turns * 30); for (let i = 0; i <= n; i++) { const a = dir * i / 30 * Math.PI * 2; pts.push(QA.proj(lk, .085 + Math.cos(a) * .035, Math.sin(a) * .035, .1)); } return pts; };
    QA.drag(circ(.5, 1)); QA.ok(G.doorS.wind === 0, '문 열쇠: 반대 방향은 감기지 않음'); QA.drag(circ(1, -1)); QA.ok(G.doorS.wind > .4 && !S.ended, '문 열쇠: 한 바퀴 감음 ' + G.doorS.wind.toFixed(2)); QA.drag(circ(1.2, -1)); QA.ok(S.ended, '문 열쇠: 두 바퀴 감자 빗장이 풀림');
    QA.pump(5); QA.ok(G.doorS.out.visible && Math.abs(G.doorS.leaf.rotation.y) > 1, '문이 열리고 바깥 풍경이 보임'); QA.ok(S.flags.audioFaded, '나가는 동안 소리가 사라지도록 페이드아웃 시작'); QA.ok(typeof document.getElementById('btnAgain').onclick === 'function', '다시 하기 버튼이 연결되어 있음'); QA.pump(8); QA.ok(G.camera.position.z > 4.5, '문밖으로 걸어 나감: z=' + G.camera.position.z.toFixed(2)); QA.ok(S.flags.escaped && !document.getElementById('ending').classList.contains('hidden'), '탈출 엔딩');
  },
};
steps.hints = function () {
  if (!S.started) document.getElementById('btnStart').click(); QA.pump(1.5);
  const hb = document.getElementById('btnHint'); QA.pump(100); QA.ok(!hb.classList.contains('pulse') && G.hint.level === 0, '100초 정체: 아직 힌트 없음');
  QA.pump(25); QA.ok(hb.classList.contains('pulse') && G.hint.level === 1 && /^💡/.test(document.getElementById('toast').textContent), '2분 정체 → 1단계 힌트 자동 제공: ' + document.getElementById('toast').textContent.slice(0, 30));
  QA.pump(80); QA.ok(G.hint.level === 2, '추가 정체 → 2단계 힌트'); QA.pump(80); QA.ok(G.hint.level === 3, '추가 정체 → 3단계 힌트'); QA.pump(200); QA.ok(G.hint.level === 3 && S.hintsUsed === 3, '3단계 이후 더 늘지 않음');
  hb.click(); QA.ok(!document.getElementById('hintPanel').classList.contains('hidden') && document.querySelectorAll('#hintList .h').length === 3, '힌트 패널에 3단계 모두 표시'); document.getElementById('btnHintClose').click();
  QA.face(-Math.PI / 2, -.12, 1.5, 1.3); QA.clickIt('windowSill'); QA.pump(1.3); QA.clickIt('pick_gearS'); QA.pump(.6); QA.ok(!hb.classList.contains('pulse'), '진전 시 힌트 알림 해제');
  hb.click(); const t1 = document.querySelector('#hintList .h').textContent; QA.ok(G.hint.task === 'rings' && G.hint.level >= 1, '현재 진행 단계에 맞는 힌트: ' + G.hint.task); document.getElementById('btnHintClose').click();
  QA.exit(); QA.face(.32, -.12); QA.clickIt('plateFront'); QA.pump(1.3); document.getElementById('btnL').click(); QA.pump(1.3); hb.click(); QA.ok(G.hint.task === 'slide', '보고 있는 면에 맞춰 힌트 전환: ' + G.hint.task); document.getElementById('btnHintClose').click();
};
steps.touch = function () {
  if (!S.started) document.getElementById('btnStart').click(); QA.pump(1.5);
  const tev = (el, type, x, y, id) => el.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, button: 0, buttons: type === 'pointerup' ? 0 : 1, pointerId: id, pointerType: 'touch', bubbles: true }));
  QA.ok(!document.getElementById('btnLock'), '자유 커서 버튼 제거됨'); QA.ok(document.getElementById('joy').classList.contains('hidden'), '마우스 환경에서는 스틱 숨김');
  tev(cv, 'pointerdown', 6, 200, 7); tev(cv, 'pointerup', 6, 200, 7); QA.pump(.1); QA.exit();
  const j = document.getElementById('joy'); QA.ok(S.touch && !j.classList.contains('hidden'), '터치 감지 → 가상 스틱 표시');
  const r = j.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, x0 = G.player.x, z0 = G.player.z;
  tev(j, 'pointerdown', cx, cy, 9); tev(j, 'pointermove', cx, cy - 60, 9); QA.pump(1); const d = Math.hypot(G.player.x - x0, G.player.z - z0); QA.ok(d > .8, '스틱 위로 → 전진: ' + d.toFixed(2) + 'm');
  // 스틱을 누른 채 다른 손가락으로 시점 회전 (멀티터치)
  const y0 = G.player.yaw; tev(cv, 'pointerdown', 500, 300, 11); tev(cv, 'pointermove', 560, 300, 11); tev(cv, 'pointermove', 640, 305, 11); tev(cv, 'pointerup', 640, 305, 11); QA.pump(.2); QA.ok(Math.abs(G.player.yaw - y0) > .2, '스틱 + 다른 손가락으로 시점 회전'); QA.ok(G.player.yaw < y0, '터치: 오른쪽으로 끌면 시점이 오른쪽으로 돈다');
  tev(j, 'pointerup', cx, cy - 60, 9); const x1 = G.player.x, z1 = G.player.z; QA.pump(.5); QA.ok(Math.hypot(G.player.x - x1, G.player.z - z1) < 1e-6, '스틱을 놓으면 정지');
  // 네 방향 모두 움직이는지 (시점 yaw=0 기준: 위=-z, 아래=+z, 왼쪽=-x, 오른쪽=+x)
  for (const [nm, dx, dy, ax, sg] of [['위', 0, -40, 'z', -1], ['아래', 0, 40, 'z', 1], ['왼쪽', -40, 0, 'x', -1], ['오른쪽', 40, 0, 'x', 1]]) { G.player.x = 1.5; G.player.z = 1.5; G.player.yaw = 0; QA.pump(.05); const b = { x: G.player.x, z: G.player.z };
    tev(j, 'pointerdown', cx, cy, 9); tev(j, 'pointermove', cx + dx, cy + dy, 9); QA.pump(.5); const d = G.player[ax] - b[ax], other = Math.abs(G.player[ax === 'x' ? 'z' : 'x'] - b[ax === 'x' ? 'z' : 'x']); tev(j, 'pointerup', cx + dx, cy + dy, 9); QA.pump(.1);
    QA.ok(d * sg > .5 && other < .05, '스틱 ' + nm + ' 방향 이동: ' + d.toFixed(2)); }
  // 포인터가 도중에 취소돼도, 터치가 계속 잡고 있으면 스틱이 유지된다 (실기기에서 생기는 상황)
  if (typeof Touch === 'function' && typeof TouchEvent === 'function') { const mk = (type, x, y) => { const t = new Touch({ identifier: 5, target: j, clientX: x, clientY: y }); j.dispatchEvent(new TouchEvent(type, { changedTouches: [t], touches: type === 'touchend' ? [] : [t], targetTouches: type === 'touchend' ? [] : [t], bubbles: true, cancelable: true })); };
    G.player.x = 1.5; G.player.z = 1.5; G.player.yaw = 0; QA.pump(.05); tev(j, 'pointerdown', cx, cy - 20, 9); mk('touchstart', cx, cy - 20); tev(j, 'pointercancel', cx, cy - 20, 9); mk('touchmove', cx - 45, cy + 5); QA.pump(.5);
    QA.ok(G.player.x < 1.5 - .5, '터치 이벤트만으로 왼쪽 이동(포인터 취소 후에도 유지): ' + (G.player.x - 1.5).toFixed(2)); mk('touchmove', cx + 5, cy + 45); const z1 = G.player.z; QA.pump(.5); QA.ok(G.player.z > z1 + .5, '터치 이벤트만으로 뒤로 이동: ' + (G.player.z - z1).toFixed(2));
    mk('touchend', cx, cy + 45); const x2 = G.player.x, z2 = G.player.z; QA.pump(.3); QA.ok(Math.hypot(G.player.x - x2, G.player.z - z2) < 1e-6, '손가락을 떼면 정지'); }
  G.player.x = .9; G.player.z = 2.15; G.player.yaw = .32; G.player.pitch = -.12; QA.pump(.2);
  // 탭으로 접근 + 두 번째 손가락은 탭으로 처리하지 않음
  const p = QA.at('plateFront'); tev(cv, 'pointerdown', p[0], p[1], 21); tev(cv, 'pointerup', p[0], p[1], 21); QA.pump(1.3); QA.ok(S.view === 'cubeFront', '탭으로 큐브 접근'); QA.ok(document.getElementById('joy').classList.contains('hidden'), '확대 화면에서는 스틱 숨김');
  QA.exit();
};
export function run(names) { QA.log = []; for (const n of names) { try { steps[n](); } catch (e) { QA.log.push('FAIL [' + n + '] 예외: ' + e.message + ' @ ' + (e.stack || '').split('\n')[1]); break; } } return QA.log; }
export function runAll() { const log = run(['start', 'rings', 'desk', 'gears', 'capsule', 'slide', 'clock', 'key']); steps.keyTurn(true); steps.top(); steps.end(); return { pass: !QA.log.some(l => l.startsWith('FAIL')), fails: QA.log.filter(l => l.startsWith('FAIL')), count: QA.log.length, log: QA.log }; }
window.QA = QA; window.QAsteps = steps; window.QArun = run; window.QArunAll = runAll;

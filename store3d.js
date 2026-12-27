/* META SQUARE — 스마트 백화점 콘셉트 3D (메타인테리어) */
(() => {
const $ = s => document.querySelector(s);
const host = $('#bldHost');
if (!host) return;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOUCH = matchMedia('(pointer: coarse)').matches;
const js = src => new Promise((res, rej) => { const e = document.createElement('script'); e.src = src; e.onload = res; e.onerror = rej; document.head.appendChild(e); });
const EX = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, sm = t => t * t * (3 - 2 * t);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

/* ---------- concept data ---------- */
const H = 5.2;
const FLOORS = [
  {id: 'B2', name: '스마트 주차·EV', c: '#8b9aab', kind: 'park', txt: '번호판 인식 진입부터 빈자리 안내, EV 충전까지 멈춤 없이 이어지는 주차장.', zones: ['EV 충전존', '빈자리 안내 구역', '발레 존', '픽업 라운지'], iot: ['초음파 주차 센서', '번호판 인식 카메라', 'EV 충전 부하 관리', 'CO 농도 연동 환기'], mat: '에폭시 바닥 · 반사 라인 사인 · 고연색 LED'},
  {id: 'B1', name: '푸드홀·고메마켓', c: '#e9a15a', kind: 'food', txt: '오픈 키친과 마켓이 한 홀에 모인 미식 층. 주방 열기와 냄새를 센서로 읽어 환기량을 조절합니다.', zones: ['오픈 키친 스트리트', '고메 마켓', '베이커리', '와인 셀러', '커뮤니티 테이블'], iot: ['주방 배기 연동 공기질 센서', '냉장 쇼케이스 온도 감시', '테이블 재석 센서', '무인 결제 키오스크'], mat: '테라초 바닥 · 오크 카운터 · 황동 펜던트'},
  {id: '1F', name: '뷰티·그랜드 아트리움', c: '#f0c2ae', txt: '8층까지 열린 아트리움과 파노라마 엘리베이터가 맞이하는 첫 층.', zones: ['그랜드 아트리움', '코스메틱 부티크', '프래그런스 바', '컨시어지', '팝업 스테이지'], iot: ['출입 인원 계수', '디지털 사이니지', '미디어 파사드 제어', '향 확산 스케줄링'], mat: '화이트 대리석 · 샴페인 골드 메탈 · 곡면 유리'},
  {id: '2F', name: '럭셔리 부티크', c: '#d4b073', txt: '브랜드마다 독립된 파사드를 가진 부티크 거리. 조명 색온도를 브랜드별로 따로 씁니다.', zones: ['플래그십 부티크', '주얼리·워치 살롱', 'VIP 라운지', '퍼스널 쇼핑룸'], iot: ['AI CCTV 이상행동 감지', '진열장 개폐 센서', 'VIP 도착 알림', '조도·색온도 자동 씬'], mat: '트래버틴 · 월넛 패널 · 브론즈 미러'},
  {id: '3F', name: '여성 컨템포러리', c: '#e0a6bb', txt: '편집숍과 스마트 피팅룸, 쉬어 가는 카페가 한 동선에 이어집니다.', zones: ['컨템포러리 편집숍', '스마트 피팅룸', '데님·니트 존', '카페 라운지'], iot: ['스마트 미러 피팅룸', 'RFID 재고 연동', '혼잡도 기반 공조', '고객 동선 히트맵'], mat: '라이트 오크 · 테라코타 · 패브릭 흡음'},
  {id: '4F', name: '남성·디지털 라이프', c: '#8fb3d9', txt: '패션과 테크 스토어를 섞은 층. 체험 기기의 전력과 소음을 따로 관리합니다.', zones: ['남성 패션', '테크 스토어', '오디오 청음실', '그루밍 바'], iot: ['체험 기기 전력 모니터링', '청음실 소음 센서', '전자 가격표(ESL)', '셀프 체크아웃'], mat: '다크 스틸 · 그레이 콘크리트 · 레더'},
  {id: '5F', name: '스포츠·아웃도어', c: '#8cc79b', txt: '한 층 물러난 건물 위에 야외 테라스가 생깁니다. 날씨에 따라 차양이 움직입니다.', zones: ['러닝·피트니스', '아웃도어 기어', '클라이밍 체험벽', '야외 테라스'], iot: ['기상 센서 연동 차양', '체험존 안전 센서', '외기 도입 제어', '일사량 연동 블라인드'], mat: '러버 플로어 · 노출 목구조 · 그린월'},
  {id: '6F', name: '키즈·컬처홀', c: '#f2cf6b', txt: '아이와 가족이 머무는 층. 위치 태그와 환기를 가장 촘촘하게 둡니다.', zones: ['키즈 플레이', '문화센터 강의실', '갤러리', '가족 라운지'], iot: ['아동 위치 태그', '강의실 예약·재실 연동', 'CO₂ 기반 환기', '비상 안내 음성'], mat: '코르크 · 파스텔 리놀륨 · 흡음 펠트'},
  {id: '7F', name: '리빙·스마트홈 쇼룸', c: '#b4a3e3', txt: '집에 들일 조명과 가전을 실제 스마트홈처럼 켜고 꺼 보는 쇼룸.', zones: ['스마트홈 체험관', '가구·조명', '키친웨어', '슬립 스튜디오'], iot: ['스마트홈 허브 시연', '조명 씬 체험', '가전 에너지 표시', '음성 제어 데모'], mat: '내추럴 화이트 · 리넨 · 무광 세라믹'},
  {id: '8F', name: '다이닝·스카이 라운지', c: '#ec8a5e', txt: '아트리움 천창 둘레로 레스토랑이 모이고, 해 질 녘 조명이 시간대에 맞춰 바뀝니다.', zones: ['파인 다이닝', '스카이 라운지', '와인 바', '프라이빗 다이닝'], iot: ['좌석 대기 알림', '주방 가스·화재 감지', '시간대 조명·음악 씬', '전망 유리 일사 제어'], mat: '다크 월넛 · 벨벳 · 앰버 조명'},
  {id: 'RF', name: '루프탑 가든·태양광', c: '#7fb069', kind: 'roof', txt: '태양광 어레이와 정원, 이벤트 데크가 함께 있는 옥상.', zones: ['루프탑 가든', '태양광 어레이', '이벤트 데크', '빗물 저장'], iot: ['태양광 발전 모니터링', '토양 수분 자동 관수', '풍속 경보', '옥상 출입 통제'], mat: '데크 목재 · 자갈 · 자생 식재'}];
const GRADC = ['#0C419A', '#0A54A3', '#0767AC', '#057AB4', '#028DBD', '#00A0C6', '#1CAFD1', '#38BEDD', '#55CDE8', '#71DCF4', '#8DEBFF'];
FLOORS.forEach((f, i) => { f.led = GRADC[i]; f.y = (i - 2) * H; f.big = i <= 5; f.w = f.big ? 72 : 60; f.d = f.big ? 48 : 40; f.r = f.big ? 9 : 8; f.z0 = f.big ? 0 : -3; f.atr = i >= 3 && i <= 9; });
const ATW = 20, ATD = 12;
const LAYERS = [['people', '인파 밀도'], ['energy', '에너지'], ['air', '공기질'], ['security', '보안·안전'], ['mobility', '주차·이동']];

/* ---------- state ---------- */
let paused = false, T = 0, tod = 19.4, playTime = false, sel = null, layers = {people: true}, R, scene, cam, ctl, sun, hemi, ground, plaza, roadG, siteG, floors = [], people = [], pplMesh, cabins = [], cars = [], carMesh, escal = [], mediaTex, mediaCtx, crownTex, running = false, visible = true, lastK = 0;
const KP = {vis: 0, pw: 0, solar: 0, co2: 0, park: 0, wait: 0};

/* ---------- textures ---------- */
function canvasTex(w, h, fn, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); fn(g, w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } t.anisotropy = 8; return t; }
const paving = () => canvasTex(512, 512, (g, w) => { g.fillStyle = '#9a948a'; g.fillRect(0, 0, w, w); for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const v = 160 + Math.random() * 28 | 0; g.fillStyle = `rgb(${v + 10},${v + 4},${v - 8})`; g.fillRect(j * 128 + (i % 2) * 64 + 2, i * 64 + 2, 124, 60); } }, [30, 24]);
const asphalt = () => canvasTex(256, 256, (g, w) => { g.fillStyle = '#3a3b3e'; g.fillRect(0, 0, w, w); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .05})`; g.fillRect(Math.random() * w, Math.random() * w, 2, 2); } }, [40, 2]);
const stepTex = () => canvasTex(64, 64, (g, w) => { g.fillStyle = '#8c9096'; g.fillRect(0, 0, w, w); g.fillStyle = '#5c6066'; for (let i = 0; i < 8; i++) g.fillRect(0, i * 8, w, 3); }, [1, 6]);

/* ---------- geometry helpers ---------- */
function rrect(w, d, r, x0 = 0, z0 = 0) { const s = new THREE.Shape(), x = -w / 2 + x0, y = -d / 2 - z0; // shape Y = -world Z
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + d - r); s.absarc(x + w - r, y + d - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + d); s.absarc(x + r, y + d - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; }
function holeRect(w, d) { const p = new THREE.Path(); p.moveTo(-w / 2, -d / 2); p.lineTo(-w / 2, d / 2); p.lineTo(w / 2, d / 2); p.lineTo(w / 2, -d / 2); p.lineTo(-w / 2, -d / 2); return p; }
function extrude(shape, depth) { const g = new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled: false, curveSegments: 18}); g.rotateX(-Math.PI / 2); return g; }
function ring(w, d, r, t, z0) { const s = rrect(w, d, r, 0, z0); const inner = rrect(w - t * 2, d - t * 2, Math.max(.5, r - t), 0, z0); s.holes.push(new THREE.Path(inner.getPoints(48).reverse())); return s; }
const std = o => new THREE.MeshStandardMaterial(Object.assign({envMapIntensity: .4}, o));

/* ---------- build ---------- */
function init() {
  V = new THREE.Vector3(); M4 = new THREE.Matrix4(); Q = new THREE.Quaternion(); S1 = new THREE.Vector3(1, 1, 1);
  R = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance'}); R.setPixelRatio(Math.min(devicePixelRatio, TOUCH ? 1.6 : 1.75));
  R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(R.domElement); R.domElement.setAttribute('aria-label', '메타 스퀘어 스마트 백화점 3D 모델');
  scene = new THREE.Scene(); scene.fog = new THREE.Fog('#1A4A8F', 180, 520);
  cam = new THREE.PerspectiveCamera(32, 1, 1, 2000); cam.position.set(128, 62, 142);
  ctl = new THREE.OrbitControls(cam, R.domElement); ctl.target.set(0, 15, 0); ctl.enableDamping = true; ctl.dampingFactor = .07; ctl.enablePan = false; ctl.enableZoom = false; ctl.maxPolarAngle = Math.PI * .47; ctl.minPolarAngle = Math.PI * .12;
  ctl.minDistance = 45; ctl.maxDistance = 360; ctl.autoRotate = !RM; ctl.autoRotateSpeed = .35; if (TOUCH) ctl.enabled = false;
  ctl.addEventListener('start', () => { camMoved = true; ctl.autoRotate = false; clearTimeout(init.t); init.t = setTimeout(() => { if (sel == null && !RM) ctl.autoRotate = true; }, 12000); });
  if (THREE.RoomEnvironment) { const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(new THREE.RoomEnvironment(), .04).texture; pm.dispose(); }
  hemi = new THREE.HemisphereLight('#dfe9f5', '#8a7a66', .5); scene.add(hemi);
  sun = new THREE.DirectionalLight('#ffd8a8', 2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -110; sc.right = sc.top = 110; sc.near = 10; sc.far = 500; sun.shadow.bias = -.0005; sun.shadow.normalBias = .04; scene.add(sun, sun.target);
  buildSite(); FLOORS.forEach((f, i) => floors.push(buildFloor(f, i))); buildRoof(); buildAtrium(); buildPeople(); buildMedia();
  setTime(tod); resize(); new ResizeObserver(resize).observe(host);
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) start(); }, {threshold: .01}).observe(host);
  ui(); start(); }
let camMoved = false, lastNar = null;
function resize() { const w = host.clientWidth, h = host.clientHeight; if (!w || !R) return; R.setSize(w, h); cam.aspect = w / h; cam.fov = w < 700 ? 44 : 32; cam.updateProjectionMatrix(); const nar = cam.aspect < .8; if (nar !== lastNar && !camMoved && floors.length) { lastNar = nar; select(sel, true); } }

function buildSite() { siteG = new THREE.Group(); scene.add(siteG);
  ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), std({color: '#7f7b73', roughness: 1, transparent: true})); ground.rotation.x = -Math.PI / 2; ground.position.y = -.05; ground.receiveShadow = true; scene.add(ground);
  plaza = new THREE.Mesh(new THREE.PlaneGeometry(150, 120), std({map: paving(), roughness: .85, transparent: true})); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0, 4); plaza.receiveShadow = true; siteG.add(plaza);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(700, 16), std({map: asphalt(), roughness: .9})); road.rotation.x = -Math.PI / 2; road.position.set(0, .02, 74); road.receiveShadow = true; siteG.add(road);
  for (let x = -340; x < 340; x += 12) { const m = new THREE.Mesh(new THREE.PlaneGeometry(5, .25), std({color: '#e8e2cf', roughness: .6})); m.rotation.x = -Math.PI / 2; m.position.set(x, .04, 74); siteG.add(m); }
  const curb = new THREE.Mesh(new THREE.BoxGeometry(700, .25, 4), std({color: '#bdb6a6', roughness: .9})); curb.position.set(0, .1, 64); curb.receiveShadow = true; siteG.add(curb);
  // trees
  const trunk = new THREE.CylinderGeometry(.25, .35, 3.6, 8), crown = new THREE.IcosahedronGeometry(2.7, 1); const tm = std({color: '#5b4636', roughness: 1}), cm = std({color: '#6f8f4e', roughness: .95, flatShading: true});
  const pos = []; for (let x = -66; x <= 66; x += 11) pos.push([x, 60]); [[-70, 30], [-70, 10], [-70, -10], [70, 30], [70, 10], [70, -10], [-50, 40], [50, 40]].forEach(p => pos.push(p));
  const tI = new THREE.InstancedMesh(trunk, tm, pos.length), cI = new THREE.InstancedMesh(crown, cm, pos.length); const M = new THREE.Matrix4();
  pos.forEach(([x, z], i) => { M.makeTranslation(x, 1.8, z); tI.setMatrixAt(i, M); const s = .85 + Math.random() * .35; M.makeScale(s, s * 1.15, s).setPosition(x, 5.4 * s, z); cI.setMatrixAt(i, M); });
  tI.castShadow = cI.castShadow = true; siteG.add(tI, cI);
  // street lamps
  siteG.lamps = []; const pole = new THREE.CylinderGeometry(.12, .16, 7, 8), head = new THREE.SphereGeometry(.45, 12, 8); const pm = std({color: '#2c2f33', metalness: .6, roughness: .4});
  for (let x = -60; x <= 60; x += 24) { const p = new THREE.Mesh(pole, pm); p.position.set(x + 5.5, 3.5, 63); siteG.add(p); const h = new THREE.Mesh(head, std({color: '#fff3d6', emissive: '#ffcf86', emissiveIntensity: 0})); h.position.set(x + 5.5, 7.1, 63); siteG.add(h); siteG.lamps.push(h); }
  // cars on road
  carMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(4.4, 1.5, 1.9), std({roughness: .3, metalness: .5}), 16); const cols = ['#d8d8d8', '#1f2328', '#6b0f1a', '#2d4a6b', '#9aa0a6', '#f1f1f1'];
  for (let i = 0; i < 16; i++) { cars.push({x: -340 + Math.random() * 680, lane: i % 2 ? 70.5 : 77.5, sp: (i % 2 ? 1 : -1) * (9 + Math.random() * 5)}); carMesh.setColorAt(i, new THREE.Color(cols[i % cols.length])); }
  carMesh.castShadow = true; siteG.add(carMesh);
  // entrance canopy
  const can = new THREE.Mesh(new THREE.BoxGeometry(22, .35, 7), std({color: '#d9d4ca', metalness: .4, roughness: .3})); can.position.set(0, 6.2, 27); can.castShadow = true; siteG.add(can);
  const cg = new THREE.Mesh(new THREE.BoxGeometry(22, .05, 7), new THREE.MeshPhysicalMaterial({color: '#cfe0ea', transparent: true, opacity: .35, roughness: .05})); cg.position.set(0, 6.45, 27); siteG.add(cg);
  // parking ramp
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(9, .4, 28), std({color: '#55585c', roughness: .9})); ramp.position.set(42, -2.2, -40); ramp.rotation.x = -.16; siteG.add(ramp);
  const rampWall = new THREE.Mesh(new THREE.BoxGeometry(10, 1.2, 30), std({color: '#b8b1a3'})); rampWall.position.set(42, .4, -40); rampWall.scale.set(1, 1, 1); siteG.add(rampWall); rampWall.visible = false;
}

function buildFloor(f, i) { const g = new THREE.Group(); g.position.y = f.y; scene.add(g);
  const col = new THREE.Color(f.c), mats = [];
  const M = o => { const m = std(o); m.transparent = true; mats.push(m); m.userData.op = o.opacity == null ? 1 : o.opacity; return m; };
  const shape = rrect(f.w, f.d, f.r, 0, f.z0); if (f.atr) shape.holes.push(holeRect(ATW, ATD));
  const slabM = M({color: '#d9d5cd', roughness: .7}); const slab = new THREE.Mesh(extrude(shape, .7), slabM); slab.position.y = -.7; slab.castShadow = slab.receiveShadow = true; g.add(slab);
  const finM = M({color: col.clone().lerp(new THREE.Color('#a39a8c'), .75), roughness: .3, metalness: .05, envMapIntensity: .7}); const fin = new THREE.Mesh(new THREE.ShapeGeometry(shape, 18), finM); fin.rotation.x = -Math.PI / 2; fin.position.y = .02; fin.receiveShadow = true; g.add(fin);
  const led = M({color: '#ffffff', emissive: col, emissiveIntensity: .6, roughness: .4}); const edge = new THREE.Mesh(extrude(ring(f.w + .1, f.d + .1, f.r, .12, f.z0), .14), led); edge.position.y = -.32; g.add(edge);
  const F = {f, i, g, mats, led, lift: 0, liftT: 0, op: 1, opT: 1, layer: {}, stores: [], labelP: new THREE.Vector3(f.w / 2 + 1.5, 2.6, f.z0)};
  if (f.kind === 'roof') { g.remove(fin); return F; }
  if (i === 6) { const tm2 = M({color: '#b59572', roughness: .8}); const big = new THREE.Mesh(extrude(rrect(72, 48, 9), .7), slabM); big.position.y = -.72; big.castShadow = big.receiveShadow = true; g.add(big);
    const dk = new THREE.Mesh(new THREE.ShapeGeometry(rrect(71, 47, 8.6), 18), tm2); dk.rotation.x = -Math.PI / 2; dk.position.y = 0; dk.receiveShadow = true; g.add(dk);
    const rl = new THREE.Mesh(extrude(ring(72, 48, 9, .06, 0), 1.1), new THREE.MeshPhysicalMaterial({color: '#dbe8ee', transparent: true, opacity: .35, roughness: .05, depthWrite: false})); g.add(rl);
    const pl = std({color: '#6f9a4f', roughness: 1, transparent: true}); F.mats.push(pl); [[-30, 18], [30, 18], [-30, -20], [30, -20]].forEach(([x, z]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(8, .6, 3), pl); b.position.set(x, .3, z); g.add(b); }); }
  // facade
  const under = i < 2;
  if (under) { const w = M({color: '#9a958c', roughness: .95}); const wl = new THREE.Mesh(extrude(ring(f.w, f.d, f.r, .4, f.z0), H - .7), w); wl.receiveShadow = true; g.add(wl); F.facade = wl; }
  else { const gl = new THREE.MeshStandardMaterial({color: '#2b3c47', metalness: .55, roughness: .08, transparent: true, opacity: .62, envMapIntensity: .55, depthWrite: false, side: THREE.FrontSide}); gl.userData.op = .62; mats.push(gl);
    const glass = new THREE.Mesh(extrude(ring(f.w, f.d, f.r, .08, f.z0), H - 1.45), gl); glass.renderOrder = 2; g.add(glass); F.glass = glass; F.glassM = gl;
    const spM = M({color: '#8f7a5a', metalness: .8, roughness: .32, envMapIntensity: .45}); const sp = new THREE.Mesh(extrude(ring(f.w + .3, f.d + .3, f.r + .15, .45, f.z0), .75), spM); sp.position.y = H - 1.45; sp.castShadow = true; g.add(sp);
    const outline = rrect(f.w + .2, f.d + .2, f.r + .1, 0, f.z0); const n = Math.round(outline.getLength() / 2.4); const mullM = M({color: '#25282c', metalness: .7, roughness: .35});
    const mull = new THREE.InstancedMesh(new THREE.BoxGeometry(.14, H - 1.45, .3), mullM, n); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    for (let k = 0; k < n; k++) { const u = k / n, p = outline.getPointAt(u), t = outline.getTangentAt(u); q.setFromAxisAngle(up, Math.atan2(-t.y, t.x)); m4.compose(new THREE.Vector3(p.x, (H - 1.45) / 2, -p.y), q, new THREE.Vector3(1, 1, 1)); mull.setMatrixAt(k, m4); }
    mull.castShadow = true; g.add(mull);
    const litM = new THREE.MeshBasicMaterial({color: new THREE.Color('#ffd2c2').lerp(new THREE.Color(f.led), .3), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending});
    const lit = new THREE.Mesh(extrude(ring(f.w - 1.2, f.d - 1.2, Math.max(1, f.r - .6), .05, f.z0), H - 1.9), litM); lit.position.y = .25; g.add(lit); F.lit = litM; }
  // interior
  if (f.kind === 'park') buildPark(F); else if (f.kind === 'food') buildFood(F); else buildShops(F);
  // atrium railing
  if (f.atr) { const rm = M({color: '#dfe9ef', transparent: true, opacity: .35, roughness: .05, metalness: .1}); [[0, -ATD / 2, ATW, .06], [0, ATD / 2, ATW, .06], [-ATW / 2, 0, .06, ATD], [ATW / 2, 0, .06, ATD]].forEach(([x, z, w, d]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.1, d), rm); m.position.set(x, .55, z); g.add(m); }); }
  // IoT layer objects
  const hw = f.w, hd = f.d;
  const hc = document.createElement('canvas'); hc.width = 144; hc.height = 96; const ht = new THREE.CanvasTexture(hc);
  const heat = new THREE.Mesh(new THREE.ShapeGeometry(shape, 12), new THREE.MeshBasicMaterial({map: ht, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false}));
  heat.rotation.x = -Math.PI / 2; heat.position.y = .12; heat.renderOrder = 3; g.add(heat); const uv = heat.geometry.attributes.uv, pa = heat.geometry.attributes.position;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, (pa.getX(k) + hw / 2) / hw, (pa.getY(k) + hd / 2 + f.z0) / hd); uv.needsUpdate = true;
  F.layer.people = [heat]; F.heat = {c: hc, g: hc.getContext('2d'), t: ht};
  // air particles
  const np = 70, pg = new THREE.BufferGeometry(), arr = new Float32Array(np * 3); F.air = [];
  for (let k = 0; k < np; k++) { const p = randFloor(f); arr.set([p.x, 2 + Math.random() * 2.4, p.z], k * 3); F.air.push({vx: (Math.random() - .5) * 2, vz: (Math.random() - .5) * 2}); }
  pg.setAttribute('position', new THREE.BufferAttribute(arr, 3)); const pts = new THREE.Points(pg, new THREE.PointsMaterial({color: '#7fe0c2', size: .55, transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending})); g.add(pts); F.layer.air = [pts]; F.airPts = pts;
  // security cones
  const cones = []; const cg = new THREE.ConeGeometry(4.5, 11, 24, 1, true); cg.translate(0, -5.5, 0); cg.rotateX(-Math.PI / 2);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const m = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({color: '#ff4a3a', transparent: true, opacity: .045, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending}));
    const cx = sx * (hw / 2 - 6), cz = sz * (hd / 2 - 6) + f.z0; m.position.set(cx, H - 1.8, cz); m.lookAt(0, 0, f.z0); m.userData.base = m.rotation.y; g.add(m); cones.push(m);
    const cam = new THREE.Mesh(new THREE.SphereGeometry(.4, 10, 8), new THREE.MeshBasicMaterial({color: '#ff6a5a'})); cam.position.copy(m.position); g.add(cam); cones.push(cam); });
  F.layer.security = cones;
  // device markers (sensors)
  const dm = new THREE.InstancedMesh(new THREE.SphereGeometry(.32, 10, 8), new THREE.MeshBasicMaterial({color: '#ffffff'}), 14); const m4 = new THREE.Matrix4(); const dc = ['#7fe0c2', '#ffd36b', '#8fc2ff', '#ff8f7a'];
  for (let k = 0; k < 14; k++) { const p = randFloor(f); m4.makeTranslation(p.x, H - 1.6, p.z); dm.setMatrixAt(k, m4); dm.setColorAt(k, new THREE.Color(dc[k % 4])); } g.add(dm); F.layer.devices = [dm];
  Object.values(F.layer).flat().forEach(o => o.visible = false);
  return F; }
function randFloor(f, avoidAtr = true) { for (let k = 0; k < 40; k++) { const x = (Math.random() - .5) * (f.w - 30), z = (Math.random() - .5) * (f.d - 26) + f.z0; if (!(avoidAtr && f.atr && Math.abs(x) < ATW / 2 + 1 && Math.abs(z) < ATD / 2 + 1)) return {x, z}; } return {x: 0, z: f.z0 + f.d / 2 - 14}; }
function buildShops(F) { const f = F.f, g = F.g, col = new THREE.Color(f.c);
  const path = rrect(f.w - 15, f.d - 15, Math.max(2, f.r - 5), 0, f.z0); const L = path.getLength(); const n = Math.floor(L / 11.5);
  const wallM = std({color: col.clone().lerp(new THREE.Color('#2e2925'), .78), roughness: .6, transparent: true}); F.mats.push(wallM);
  const front = std({color: col.clone().lerp(new THREE.Color('#ffffff'), .35), emissive: col, emissiveIntensity: .5, roughness: .2, transparent: true, opacity: .92}); front.userData.op = .92; F.mats.push(front); F.front = front;
  const signM = std({color: '#fff', emissive: '#fff4de', emissiveIntensity: .8, transparent: true}); F.mats.push(signM); F.sign = signM;
  for (let k = 0; k < n; k++) { const u = (k + .5) / n, p = path.getPointAt(u); const wx = p.x, wz = -p.y; const ang = Math.atan2(-wx, -(wz - f.z0));
    const b = new THREE.Mesh(new THREE.BoxGeometry(9.4, 3.9, 6.2), [wallM, wallM, wallM, wallM, front, wallM]); b.position.set(wx, 1.95, wz); b.rotation.y = ang; b.castShadow = true; b.receiveShadow = true; g.add(b); F.stores.push(b);
    const s = new THREE.Mesh(new THREE.BoxGeometry(5.5, .35, .1), signM); s.position.set(0, 1.55, 3.15); b.add(s); }
  // display islands
  const im = std({color: '#ffffff', roughness: .3, transparent: true}); F.mats.push(im); for (let k = 0; k < 10; k++) { const p = randFloor(f); const m = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1, 1.4), im); m.position.set(p.x, .5, p.z); m.rotation.y = Math.random() * 3; m.castShadow = true; g.add(m); }
  // ceiling light panels glow (downlights)
  const dl = new THREE.Mesh(new THREE.ShapeGeometry(rrect(f.w - 4, f.d - 4, f.r - 2, 0, f.z0)), std({color: '#ffffff', emissive: '#fff1da', emissiveIntensity: .25, side: THREE.BackSide, transparent: true})); F.mats.push(dl.material); dl.rotation.x = -Math.PI / 2; dl.position.y = H - 1.5; F.ceil = dl.material; g.add(dl); }
function buildFood(F) { const f = F.f, g = F.g, col = new THREE.Color(f.c); const st = std({color: '#6b4a32', roughness: .6, transparent: true}), top = std({color: '#f2efe9', emissive: col, emissiveIntensity: .45, roughness: .3, transparent: true}); F.mats.push(st, top); F.front = top;
  for (let k = 0; k < 9; k++) { const x = -28 + k * 7; [-15, 15].forEach(z => { const m = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.1, 3), st); m.position.set(x, .55, z); g.add(m); const c = new THREE.Mesh(new THREE.BoxGeometry(5.6, .12, 3.1), top); c.position.set(x, 1.15, z); g.add(c); F.stores.push(c); }); }
  const tm = std({color: '#e7dcc8', roughness: .5, transparent: true}); F.mats.push(tm); for (let x = -24; x <= 24; x += 6) for (let z = -6; z <= 6; z += 6) { const t = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, .9, 18), tm); t.position.set(x, .45, z); g.add(t); } }
function buildPark(F) { const f = F.f, g = F.g; const lm = std({color: '#e9e4d6', emissive: '#ffffff', emissiveIntensity: .05, transparent: true}); F.mats.push(lm);
  const slots = []; for (let x = -32; x <= 32; x += 3) [-18, -9, 9, 18].forEach(z => slots.push([x, z])); F.slots = slots;
  const car = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 1.4, 4.3), std({color: '#8a929b', roughness: .35, metalness: .5}), slots.length); F.carI = car; F.taken = slots.map(() => Math.random() < .62);
  const sm = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, .03, 4.8), new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: .9}), slots.length); F.slotI = sm; const m4 = new THREE.Matrix4();
  slots.forEach(([x, z], k) => { m4.makeTranslation(x, F.taken[k] ? .7 : -50, z); car.setMatrixAt(k, m4); m4.makeTranslation(x, .05, z); sm.setMatrixAt(k, m4); sm.setColorAt(k, new THREE.Color(F.taken[k] ? '#ff6a5a' : '#5ee08a')); });
  g.add(car, sm); sm.visible = false; F.layer.mobility = [sm]; }
function buildRoof() { const F = floors[10], f = F.f, g = F.g; F.labelP.set(f.w / 2 + 1.5, 1.4, f.z0);
  const deck = std({color: '#a9825a', roughness: .8, transparent: true}), grass = std({color: '#6f9a4f', roughness: 1, transparent: true}), gravel = std({color: '#bdb6a8', roughness: 1, transparent: true}); F.mats.push(deck, grass, gravel);
  const gv = new THREE.Mesh(new THREE.ShapeGeometry(rrect(f.w - 1, f.d - 1, f.r, 0, f.z0)), gravel); gv.rotation.x = -Math.PI / 2; gv.position.y = .03; g.add(gv);
  [[-20, -12, 16, 10, grass], [-20, 6, 16, 9, deck], [20, 8, 14, 10, grass]].forEach(([x, z, w, d, m]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, .5, d), m); b.position.set(x, .25, z + f.z0); b.receiveShadow = true; g.add(b); });
  const tr = new THREE.IcosahedronGeometry(1.8, 1), tk = new THREE.CylinderGeometry(.18, .22, 2.4, 6); const tm = std({color: '#5f8545', flatShading: true, transparent: true}), km = std({color: '#5b4636', transparent: true}); F.mats.push(tm, km);
  [[-25, -14], [-16, -10], [-22, -8], [24, 10], [16, 12], [20, 5]].forEach(([x, z]) => { const a = new THREE.Mesh(tk, km); a.position.set(x, 1.7, z + f.z0); const b = new THREE.Mesh(tr, tm); b.position.set(x, 3.6, z + f.z0); b.castShadow = true; g.add(a, b); });
  // solar array
  const pnl = std({color: '#1d2a44', metalness: .6, roughness: .25, emissive: '#2a4a8a', emissiveIntensity: 0, transparent: true}); F.mats.push(pnl); F.solar = pnl;
  const PI = new THREE.InstancedMesh(new THREE.BoxGeometry(3.6, .08, 1.9), pnl, 40); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -.32); let k = 0;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++, k++) m4.compose(new THREE.Vector3(-9 + c * 4 + (c >= 5 ? 2 : 0), 1, -16.5 + r * 3 + f.z0), q, new THREE.Vector3(1, 1, 1)), PI.setMatrixAt(k, m4);
  PI.castShadow = true; g.add(PI);
  // skylight
  const sky = new THREE.Mesh(new THREE.BoxGeometry(ATW + .6, .3, ATD + .6), new THREE.MeshPhysicalMaterial({color: '#bfe0f0', transparent: true, opacity: .45, roughness: .05, metalness: .2})); sky.position.set(0, -.1, 0); g.add(sky);
  // parapet glass
  const rail = new THREE.Mesh(extrude(ring(f.w, f.d, f.r, .06, f.z0), 1.2), new THREE.MeshPhysicalMaterial({color: '#dbe8ee', transparent: true, opacity: .35, roughness: .05, depthWrite: false})); g.add(rail);
  // crown sign
  crownTex = canvasTex(1024, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.font = '900 96px Archivo, "Pretendard Variable", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff6e6'; c.fillText('META SQUARE', w / 2, h / 2 + 4); });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(26, 3.25), new THREE.MeshBasicMaterial({map: crownTex, transparent: true, toneMapped: false})); sign.position.set(0, 2.6, f.z0 + f.d / 2 + .2); g.add(sign); F.crown = sign; }
function buildAtrium() { // escalators + panoramic elevators (world space, follow floor lifts)
  const em = std({map: stepTex(), color: '#bfc4ca', metalness: .5, roughness: .4}), sideM = new THREE.MeshPhysicalMaterial({color: '#cfe0ea', transparent: true, opacity: .4, roughness: .05});
  for (let i = 2; i <= 8; i++) { const run = 9.5, rise = H, len = Math.hypot(run, rise), dir = i % 2 ? 1 : -1, x = (i % 2 ? -3.4 : 3.4);
    const e = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(1.3, .35, len), em); const s1 = new THREE.Mesh(new THREE.BoxGeometry(.06, .9, len), sideM); s1.position.set(.68, .55, 0); const s2 = s1.clone(); s2.position.x = -.68; e.add(b, s1, s2);
    e.rotation.x = dir * Math.atan2(rise, run); e.position.set(x, rise / 2, 0); const holder = new THREE.Group(); holder.add(e); scene.add(holder); escal.push({holder, i, tex: em.map}); }
  const cabM = new THREE.MeshPhysicalMaterial({color: '#e9f2f6', transparent: true, opacity: .35, roughness: .05, metalness: .3}), frM = std({color: '#d4c39c', metalness: .8, roughness: .25, emissive: '#ffcf86', emissiveIntensity: .3});
  [-8.6, 8.6].forEach((x, k) => { const c = new THREE.Group(); const box = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3, 2.6), cabM); box.position.y = 1.5; const top = new THREE.Mesh(new THREE.BoxGeometry(2.8, .2, 2.8), frM); top.position.y = 3.05; const bot = top.clone(); bot.position.y = .05; c.add(box, top, bot); c.position.set(x, 0, -3.8 + k * 7.6); scene.add(c); cabins.push({g: c, t: k * 4.5, from: 2, to: 2 + k * 3, y: 0}); }); }
function buildPeople() { const N = 640; pplMesh = new THREE.InstancedMesh(THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(.24, 1.1, 4, 8) : new THREE.CylinderGeometry(.25, .22, 1.65, 8), std({roughness: .7}), N); pplMesh.castShadow = true; scene.add(pplMesh);
  const tint = ['#2b2f36', '#e8e2d6', '#7a5a45', '#3e5a7a', '#a33a3a', '#c9b48a', '#5f6b52'];
  for (let k = 0; k < N; k++) { const fi = k < 120 ? -1 : 1 + (k % 9), f = fi < 0 ? null : FLOORS[fi]; const p = f ? randFloor(f) : plazaPt(), t = f ? randFloor(f) : plazaPt();
    people.push({fi, x: p.x, z: p.z, tx: t.x, tz: t.z, sp: .8 + Math.random() * .7, ph: Math.random() * 6}); pplMesh.setColorAt(k, new THREE.Color(tint[k % tint.length])); } }
function plazaPt() { const a = Math.random(); if (a < .7) return {x: (Math.random() - .5) * 120, z: 30 + Math.random() * 30}; return {x: (Math.random() < .5 ? -1 : 1) * (40 + Math.random() * 25), z: (Math.random() - .5) * 50}; }
function buildMedia() { const c = document.createElement('canvas'); c.width = 192; c.height = 1024; mediaCtx = c.getContext('2d'); mediaTex = new THREE.CanvasTexture(c); mediaTex.encoding = THREE.sRGBEncoding;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 4 * H - 1), new THREE.MeshBasicMaterial({map: mediaTex, toneMapped: false})); m.position.set(-25, (4 * H - 1) / 2 - .2, 24.35); scene.add(m); buildMedia.m = m; }
function drawMedia(t) { const g = mediaCtx, w = 192, h = 1024; const hue = (t * 12) % 360; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, `hsl(${hue},70%,55%)`); gr.addColorStop(.5, `hsl(${(hue + 60) % 360},75%,45%)`); gr.addColorStop(1, `hsl(${(hue + 120) % 360},70%,30%)`);
  g.fillStyle = gr; g.fillRect(0, 0, w, h); g.globalAlpha = .35; for (let i = 0; i < 18; i++) { const y = ((i * 70 + t * 90) % (h + 80)) - 40; g.fillStyle = '#fff'; g.fillRect(0, y, w, 6 + 4 * Math.sin(i + t)); } g.globalAlpha = 1;
  g.save(); g.translate(w / 2, h / 2); g.rotate(-Math.PI / 2); g.font = '900 120px Archivo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,250,240,.92)'; g.fillText('META SQUARE', 0, 6); g.restore();
  g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1); mediaTex.needsUpdate = true; }

/* ---------- time of day ---------- */
const SKY = [[0, '#050C24'], [5.5, '#10244a'], [6.5, '#e0a08a'], [8, '#c4dcf4'], [12, '#d2e6f8'], [16.5, '#c8dcf2'], [18.2, '#e89a84'], [19.1, '#1A5AA8'], [20.1, '#0c1e50'], [24, '#050C24']];
function skyAt(h) { for (let i = 0; i < SKY.length - 1; i++) if (h >= SKY[i][0] && h <= SKY[i + 1][0]) { const t = (h - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0]); return new THREE.Color(SKY[i][1]).lerp(new THREE.Color(SKY[i + 1][1]), sm(t)); } return new THREE.Color(SKY[0][1]); }
let night = 0, sunEl = 0;
function setTime(h) { tod = h; const a = (h - 6) / 12 * Math.PI; sunEl = Math.sin(a); const az = a * .9 + .6;
  night = clamp((.18 - sunEl) / .3, 0, 1); const day = 1 - night;
  const sky = skyAt(h); scene.background = sky; scene.fog.color = sky;
  sun.position.set(Math.cos(az) * 220, Math.max(8, sunEl * 260), Math.sin(az) * 120 + 90); sun.intensity = Math.max(0, sunEl) * 1.9 + .04; sun.color.set(sunEl < .35 ? '#ffb27a' : '#fff2dc');
  hemi.intensity = .12 + day * .3; hemi.color.set(night > .6 ? '#5c6b8f' : '#dfe9f5'); R.toneMappingExposure = .82 + night * .22;
  const open = h >= 10.5 && h <= 21.5 ? 1 : .25; floors.forEach(F => { if (F.front) F.front.emissiveIntensity = (.7 + night * 1.6) * open; if (F.sign) F.sign.emissiveIntensity = .5 + night * 1.6; if (F.ceil) F.ceil.emissiveIntensity = (.35 + night * .9) * open; });
  siteG.lamps.forEach(l => l.material.emissiveIntensity = night * 3); if (floors[10].solar) floors[10].solar.emissiveIntensity = layers.energy ? .2 + Math.max(0, sunEl) * .9 : 0;
  if (floors[10].crown) floors[10].crown.material.opacity = .55 + night * .45;
  const lab = $('#bldTime'); if (lab) lab.textContent = `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`; const sl = $('#bldTod'); if (sl && +sl.value !== h) sl.value = h; }

/* ---------- selection ---------- */
let camAnim = null;
function select(i, auto) { if (!auto && touring) stopTour(); sel = i; ctl.autoRotate = sel == null && !RM;
  floors.forEach((F, j) => { const above = sel != null && j > sel; F.liftT = above ? 20 + (j - sel) * 2.2 : 0; F.opT = above ? 0 : 1; F.glassT = sel === j ? 0 : 1; });
  const under = sel != null && sel <= 1; ground.material.opacity = under ? .12 : 1; ground.material.depthWrite = !under; plaza.material.opacity = under ? .12 : 1; siteG.children.forEach(o => { if (o !== plaza) o.visible = !under; });
  const nar0 = cam.aspect < .8; const tgt = sel == null ? new THREE.Vector3(0, nar0 ? 6 : 15, 0) : new THREE.Vector3(0, FLOORS[sel].y + 1.5 - (nar0 ? 16 : 0), FLOORS[sel].z0);
  const off = cam.position.clone().sub(ctl.target); const sph = new THREE.Spherical().setFromVector3(off); const nar = cam.aspect < .8; const dist = sel == null ? (nar ? 310 : 195) : (nar ? 175 : 92); sph.radius = dist; sph.phi = sel == null ? 1.16 : .9;
  camAnim = {t: 0, p0: cam.position.clone(), t0: ctl.target.clone(), p1: tgt.clone().add(new THREE.Vector3().setFromSpherical(sph)), t1: tgt};
  document.querySelectorAll('#bldFloors [data-i]').forEach(b => b.setAttribute('aria-current', String(+b.dataset.i === sel)));
  const card = $('#flCard'); document.body.classList.toggle('bsel', sel != null);
  if (sel != null) { const f = FLOORS[sel]; card.innerHTML = `<div class="fh"><b style="--c:${f.c}">${f.id}</b><div><h3>${esc(f.name)}</h3><p>${esc(f.txt)}</p></div></div>
    <h4>공간 구성</h4><div class="chips2">${f.zones.map(z => `<span>${esc(z)}</span>`).join('')}</div><h4>적용 IoT</h4><ul>${f.iot.map(z => `<li>${esc(z)}</li>`).join('')}</ul><h4>마감 콘셉트</h4><p class="mt">${esc(f.mat)}</p>
    <div class="nav2"><button data-step="-1" ${sel === 0 ? 'disabled' : ''}>아래층</button><button data-step="1" ${sel === FLOORS.length - 1 ? 'disabled' : ''}>위층</button><button data-all>전체 보기</button></div>`; }
  applyLayers(); zoneLabels(); }
const small = () => innerWidth <= 820;
function zoneLabels() { const box = $('#bldZones'); box.innerHTML = ''; if (sel == null) return; const F = floors[sel]; const f = F.f; if (!F.stores.length) return; const n = f.zones.length;
  F.zoneEls = f.zones.map((z, k) => { const st = F.stores[Math.floor((k + .3) / n * F.stores.length)]; const e = document.createElement('span'); e.className = 'zl'; e.textContent = z; box.appendChild(e); return {e, o: st}; }); }

/* ---------- simulation ---------- */
function visitors(h) { if (h < 9.5 || h > 22.5) return 40; const b = Math.exp(-((h - 15) ** 2) / 8) * .8 + Math.exp(-((h - 19.3) ** 2) / 2.2) * .7; return 600 + b * 7400; }
function kpis(dt) { const v = visitors(tod) * (1 + Math.sin(T * .7) * .03); const k = 1 - Math.exp(-dt * 2); KP.vis += (v - KP.vis) * k;
  const solar = Math.max(0, sunEl) * 640; KP.solar += (solar - KP.solar) * k; const pw = 780 + KP.vis * .21 + night * 260 - solar * .15; KP.pw += (pw - KP.pw) * k;
  KP.co2 += (420 + KP.vis * .055 + Math.sin(T * .5) * 6 - KP.co2) * k; KP.park += (Math.max(24, 860 - KP.vis * .095) - KP.park) * k; KP.wait += (14 + KP.vis * .0045 - KP.wait) * k; }
function showK() { const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
  set('kVis', Math.round(KP.vis).toLocaleString('ko-KR')); set('kPw', Math.round(KP.pw).toLocaleString('ko-KR')); set('kSol', Math.round(KP.solar).toLocaleString('ko-KR')); set('kCo2', Math.round(KP.co2)); set('kPark', Math.max(0, Math.round(KP.park))); set('kWait', Math.round(KP.wait));
  const sel2 = sel == null ? null : FLOORS[sel]; set('kScope', sel2 ? `${sel2.id} ${sel2.name}` : '건물 전체'); }
function drawHeat(F) { const {c, g, t} = F.heat, f = F.f; g.clearRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'lighter';
  people.forEach(p => { if (p.fi !== F.i || p.hide) return; const x = (p.x + f.w / 2) / f.w * c.width, y = ((p.z - f.z0 + f.d / 2) / f.d) * c.height; const r = g.createRadialGradient(x, y, 0, x, y, 12); r.addColorStop(0, 'rgba(255,120,40,.35)'); r.addColorStop(1, 'rgba(255,60,20,0)'); g.fillStyle = r; g.fillRect(x - 12, y - 12, 24, 24); });
  g.globalCompositeOperation = 'source-over'; t.needsUpdate = true; }

/* ---------- loop ---------- */
let V, M4, Q, S1;
let heatT = 0, kT = 0, mediaT = 0, labelEls = [];
function start() { if (running) return; running = true; let t0 = performance.now(); const loop = now => { const dt = Math.min(.05, (now - t0) / 1000); t0 = now;
    const active = visible && !paused && !document.body.classList.contains('tour') && !document.body.classList.contains('cadopen') && !document.hidden; if (!active) { running = false; return; }
    frame(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
function frame(dt) { T += dt; if (playTime) { setTime((tod + dt * .6) % 24); }
  // floors lift/fade
  floors.forEach(F => { F.lift += (F.liftT - F.lift) * (1 - Math.exp(-dt * 4)); F.op += (F.opT - F.op) * (1 - Math.exp(-dt * 5)); F.g.position.y = F.f.y + F.lift; F.g.visible = F.op > .02;
    F.mats.forEach(m => { m.opacity = m.userData.op * F.op; m.depthWrite = F.op > .98 && m.userData.op >= .9; });
    if (F.glassM) { F.gop = F.gop == null ? 1 : F.gop + ((F.glassT == null ? 1 : F.glassT) - F.gop) * (1 - Math.exp(-dt * 5)); F.glassM.opacity = .62 * F.gop * F.op; }
    if (F.lit) F.lit.opacity = (.06 + night * .3) * F.op * (F.gop == null ? 1 : F.gop) * (tod >= 10 && tod <= 22 ? 1 : .35);
    if (F.led) { const e = layers.energy ? energyCol(F) : new THREE.Color(F.f.led); F.led.emissive.copy(e); F.led.emissiveIntensity = (layers.energy ? 1.6 : .9) + night * 2.2; } });
  // escalators & elevators follow floor lifts
  escal.forEach(e => { e.holder.position.y = floors[e.i].g.position.y; e.holder.visible = floors[e.i].op > .5 && floors[e.i + 1].op > .5; e.tex.offset.y = (T * .4) % 1; });
  cabins.forEach(c => { c.t += dt; const per = 9, ph = (c.t % per) / per; if (c.t % per < dt) { c.from = c.to; c.to = 2 + Math.floor(Math.random() * 8); } const mv = clamp((ph - .25) / .5, 0, 1); const fy = lerp(floors[c.from].g.position.y, floors[c.to].g.position.y, sm(mv)); c.g.position.y = fy + .05; c.g.visible = sel == null || (c.to <= sel && c.from <= sel); });
  // cars
  cars.forEach((c, i) => { c.x += c.sp * dt; if (c.x > 350) c.x = -350; if (c.x < -350) c.x = 350; M4.makeTranslation(c.x, .75, c.lane); carMesh.setMatrixAt(i, M4); }); carMesh.instanceMatrix.needsUpdate = true;
  // people
  const frac = clamp(visitors(tod) / 8000, .06, 1); let n = 0;
  people.forEach((p, k) => { p.hide = (k / people.length) > frac + .04; const f = p.fi < 0 ? null : FLOORS[p.fi]; if (p.hide) { M4.makeScale(0, 0, 0); pplMesh.setMatrixAt(k, M4); return; }
    const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz); if (d < .5) { const t = f ? randFloor(f) : plazaPt(); p.tx = t.x; p.tz = t.z; } else { p.x += dx / d * p.sp * dt; p.z += dz / d * p.sp * dt; }
    const F = p.fi < 0 ? null : floors[p.fi]; const y = F ? F.g.position.y : 0; const vis = F ? F.op > .5 && (sel == null || p.fi <= sel) : sel == null || sel > 1;
    if (!vis) { M4.makeScale(0, 0, 0); } else { Q.identity(); M4.compose(V.set(p.x, y + .82 + Math.abs(Math.sin(T * 6 + p.ph)) * .04, p.z), Q, S1); } pplMesh.setMatrixAt(k, M4); n++; });
  pplMesh.instanceMatrix.needsUpdate = true;
  // layers
  heatT += dt; if (layers.people && heatT > .5) { heatT = 0; floors.forEach(F => { if (F.heat && F.op > .5) drawHeat(F); }); }
  if (layers.air) floors.forEach(F => { if (!F.airPts || F.op < .5) return; const a = F.airPts.geometry.attributes.position, f = F.f; for (let k = 0; k < a.count; k++) { let x = a.getX(k) + F.air[k].vx * dt, z = a.getZ(k) + F.air[k].vz * dt; if (Math.abs(x) > f.w / 2 - 4) F.air[k].vx *= -1; if (Math.abs(z - f.z0) > f.d / 2 - 4) F.air[k].vz *= -1; a.setX(k, x); a.setZ(k, z); } a.needsUpdate = true; const co = clamp((KP.co2 - 450) / 500, 0, 1); F.airPts.material.color.setHSL(.45 - co * .35, .7, .6); });
  if (layers.security) floors.forEach(F => (F.layer.security || []).forEach((m, k) => { if (k % 2 === 0) m.rotation.y = m.userData.base + Math.sin(T * .6 + k) * .5; }));
  // media facade
  mediaT += dt; if (mediaT > 1 / 15) { mediaT = 0; drawMedia(T); }
  if (camAnim) { camAnim.t = Math.min(1, camAnim.t + dt / 1.4); const e = sm(camAnim.t); cam.position.lerpVectors(camAnim.p0, camAnim.p1, e); ctl.target.lerpVectors(camAnim.t0, camAnim.t1, e); if (camAnim.t >= 1) camAnim = null; }
  ctl.update(); R.render(scene, cam);
  kT += dt; kpis(dt); if (kT > .5) { kT = 0; showK(); }
  labels(); }
function energyCol(F) { const v = clamp((KP.vis / 8000) * (.6 + (F.i % 3) * .2) + night * .2, 0, 1); return new THREE.Color().setHSL(.33 - v * .33, .85, .55); }
function labels() { const w = host.clientWidth, h = host.clientHeight; const proj = (p, g) => { V.copy(p); if (g) V.applyMatrix4(g.matrixWorld); V.project(cam); return [(V.x + 1) / 2 * w, (1 - V.y) / 2 * h, V.z < 1]; };
  labelEls.forEach((e, i) => { const F = floors[i]; const [x, y, ok] = proj(F.labelP, F.g); const show = ok && F.op > .6 && (sel == null || i === sel); e.style.transform = `translate(${x | 0}px,${y | 0}px)`; e.style.opacity = show ? 1 : 0; e.style.pointerEvents = show ? 'auto' : 'none'; });
  if (sel != null && floors[sel].zoneEls) floors[sel].zoneEls.forEach(({e, o}) => { o.updateMatrixWorld(); const [x, y, ok] = proj(new THREE.Vector3(0, 4.6, 0), o); e.style.transform = `translate(${x | 0}px,${y | 0}px)`; e.style.opacity = ok && floors[sel].op > .9 ? 1 : 0; }); }

/* ---------- UI ---------- */
function ui() {
  const fl = $('#bldFloors'); fl.innerHTML = FLOORS.map((f, i) => ({f, i})).reverse().map(({f, i}) => `<button data-i="${i}" aria-current="false"><b style="--c:${f.c}">${f.id}</b><span>${esc(f.name)}</span></button>`).join('');
  fl.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) select(+b.dataset.i === sel ? null : +b.dataset.i); });
  const tg = $('#bldTags'); tg.innerHTML = FLOORS.map((f, i) => `<button class="ftag" data-i="${i}"><b>${f.id}</b>${esc(f.name)}</button>`).join(''); labelEls = [...tg.children];
  tg.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) select(+b.dataset.i); });
  $('#flCard').addEventListener('click', e => { if (e.target.closest('[data-all]')) select(null); const s = e.target.closest('[data-step]'); if (s) select(clamp(sel + +s.dataset.step, 0, FLOORS.length - 1)); });
  const ly = $('#bldLayers'); ly.innerHTML = LAYERS.map(([k, n]) => `<button data-l="${k}" aria-pressed="${!!layers[k]}">${n}</button>`).join('');
  ly.addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (!b) return; const k = b.dataset.l; layers[k] = !layers[k]; b.setAttribute('aria-pressed', layers[k]); applyLayers(); });
  $('#bldTod').addEventListener('input', e => { playTime = false; $('#bldPlay').setAttribute('aria-pressed', 'false'); setTime(+e.target.value); });
  $('#bldPlay').onclick = () => { playTime = !playTime; $('#bldPlay').setAttribute('aria-pressed', playTime); };
  $('#bldZoomIn').onclick = () => zoom(.82); $('#bldZoomOut').onclick = () => zoom(1.2);
  $('#bldTour').onclick = () => { if (touring) { stopTour(); return; } const order = [2, 3, 4, 5, 6, 7, 8, 9, 10, 1, 0]; let k = 0; touring = true; select(order[0]); $('#bldTour').textContent = '둘러보는 중 · 멈추기';
    tourTimer = setInterval(() => { k++; if (k >= order.length) { stopTour(); select(null); return; } select(order[k], true); }, 4200); };
  const tb = $('#bldTouch'); if (TOUCH && tb) { tb.hidden = false; tb.onclick = () => { ctl.enabled = !ctl.enabled; tb.setAttribute('aria-pressed', ctl.enabled); host.classList.toggle('grab', ctl.enabled); tb.textContent = ctl.enabled ? '3D 조작 끄기' : '3D 조작하기'; }; }
  applyLayers(); select(null); }
let tourTimer = 0, touring = false;
function stopTour() { touring = false; clearInterval(tourTimer); const b = $('#bldTour'); if (b) b.textContent = '층별 둘러보기'; }
function zoom(f) { ctl.autoRotate = false; const off = cam.position.clone().sub(ctl.target).multiplyScalar(f); const L = clamp(off.length(), ctl.minDistance, ctl.maxDistance); off.setLength(L); camAnim = {t: 0, p0: cam.position.clone(), t0: ctl.target.clone(), p1: ctl.target.clone().add(off), t1: ctl.target.clone()}; }
function applyLayers() { floors.forEach(F => { ['people', 'air', 'security', 'mobility'].forEach(k => (F.layer[k] || []).forEach(o => o.visible = !!layers[k] && (k !== 'people' || sel === F.i))); (F.layer.devices || []).forEach(o => o.visible = LAYERS.some(([k]) => layers[k])); });
  if (floors[10].solar) floors[10].solar.emissiveIntensity = layers.energy ? .2 + Math.max(0, sunEl) * .9 : 0;
  const any = LAYERS.filter(([k]) => layers[k]).map(([, n]) => n); const e = $('#bldLayerNote'); if (e) e.textContent = any.length ? `표시 중: ${any.join(', ')}` : 'IoT 레이어를 켜 보세요'; }

/* ---------- boot ---------- */
const ready = (async () => {
  if (!(window.THREE && THREE.OrbitControls)) { await js('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'); await js(EX + 'controls/OrbitControls.js'); }
  try { await js(EX + 'environments/RoomEnvironment.js'); } catch (_) {}
  init(); return true; })().catch(err => { console.warn('bld', err); host.classList.add('fail'); return false; });
window.metaBld = {ready, select, FLOORS, start: () => start(), setActive: v => { paused = !v; if (v && R) start(); }};
// restart loop when coming back from tour / cad
new MutationObserver(() => { if (R) start(); }).observe(document.body, {attributes: true, attributeFilter: ['class']});
document.addEventListener('visibilitychange', () => { if (!document.hidden && R) start(); });
// floor concept cards (section below)
const fc = $('#floorCards'); if (fc) { fc.innerHTML = FLOORS.map((f, i) => ({f, i})).reverse().map(({f, i}) => `<button class="fcard" data-i="${i}"><i style="background:${f.c}"></i><b>${f.id}</b><h3>${esc(f.name)}</h3><p>${esc(f.txt)}</p><small>${esc(f.mat)}</small></button>`).join('');
  fc.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; document.getElementById('square').scrollIntoView({behavior: RM ? 'auto' : 'smooth'}); ready.then(ok => ok && setTimeout(() => select(+b.dataset.i), 450)); }); }
})();

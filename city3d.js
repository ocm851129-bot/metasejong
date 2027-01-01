/* 세종 스마트시티 3D — 실제 지형·시설을 단순화한 콘셉트 모델 (메타인테리어) */
(() => {
const $ = s => document.querySelector(s);
const host = $('#cityHost'); if (!host) return;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, COARSE = matchMedia('(pointer: coarse)').matches;
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
/* ---------- 도시 좌표 (1 = 약 10m, 북쪽 = -z, 링은 보기 좋게 축소) ---------- */
const C = {x: 0, z: -70}, RR = 125, RW = 15, BR = 23;
const rz = x => 7 * Math.sin(x / 70) + 3 * Math.sin(x / 23 + 1);
const BC = [0, rz(0)], HALL = [-24, 50];
const ring = (deg, r = RR) => { const a = deg * Math.PI / 180; return [C.x + r * Math.cos(a), C.z - r * Math.sin(a)]; };
const angOf = (x, z) => (Math.atan2(-(z - C.z), x - C.x) * 180 / Math.PI + 360) % 360;
const g = (h, m, s) => Math.exp(-((h - m) ** 2) / (2 * s * s));
const ZONES = [
  {k: '1생활권', f: '중앙행정', a: [112, 160], c: '#3D6BFF', d: '정부세종청사가 들어선 행정의 중심'},
  {k: '2생활권', f: '상업·문화·국제교류', a: [160, 235], c: '#5B9BFF', d: '상업과 문화 시설이 모이는 도심'},
  {k: '3생활권', f: '도시행정', a: [235, 300], c: '#19C3E6', d: '세종시청과 이응다리 남쪽 수변'},
  {k: '4생활권', f: '산업·대학·연구', a: [300, 360], c: '#00B8D4', d: '대학과 연구, 산업 기능'},
  {k: '5생활권', f: '의료·복지', a: [0, 55], c: '#36D6C8', d: '스마트시티 국가시범도시(5-1)'},
  {k: '6생활권', f: '첨단지식기반', a: [55, 112], c: '#8FB8FF', d: '지식 기반·미디어 기능'}];
const zoneOf = a => ZONES.findIndex(z => a >= z.a[0] && a < z.a[1]);
const PARK = [6, -46]; const P_GOV = ring(138, RR - 14), P_S51 = ring(36, RR + 30), P_MSQ = [-138, -94], P_LAKE = [-48, -100], P_ARB = [46, -58], P_LIB = [-74, -92], P_ASM = [38, -114];
const noise = (t, k) => Math.sin(t * .7 + k * 3.1) * .5 + Math.sin(t * 1.9 + k) * .5;
const LM = [
  {id: 'hall', n: '세종시청', tag: '3생활권 · 도시행정', c: '#19C3E6', p: HALL, y: 6, v: [-34, 30, 58],
   t: '도시행정을 맡는 3생활권의 중심. 이 모델에서는 도시 곳곳의 센서 데이터가 모이는 통합 관제 허브로 설정했습니다.',
   f: ['모든 거점의 데이터 흐름이 이곳으로 연결'],
   iot: [['연결된 센서', s => (12480 + Math.round(noise(s.T, 1) * 40)).toLocaleString() + '개'], ['처리 중 알림', s => Math.round(3 + 9 * s.act + noise(s.T, 2)) + '건'], ['신호 최적화 교차로', s => Math.round(86 + 30 * s.act) + '곳']]},
  {id: 'bridge', n: '이응다리', tag: '금강보행교', c: '#2F8BFF', p: BC, y: 5, v: [-36, 30, 64],
   t: '금강 북쪽 중앙녹지와 남쪽 3생활권 수변을 잇는 원형 보행교. 세종의 환상형 도시구조를 그대로 닮았습니다.',
   f: ['둘레 1,446m · 한글 반포 1446년에서 따온 길이', '지름 약 460m · 위층 보행, 아래층 자전거'],
   iot: [['다리 위 보행자', s => s.walk.toLocaleString() + '명'], ['경관조명 밝기', s => Math.round(100 * s.n * (.6 + .4 * s.act)) + '%'], ['구조 진동', s => (0.12 + .05 * s.act + .01 * noise(s.T, 3)).toFixed(2) + ' mm/s'], ['금강 수위', s => s.level + ' m']]},
  {id: 'park', n: '세종중앙공원', tag: '도시 중심 녹지', c: '#59D38C', p: PARK, y: 3, v: [-26, 34, 60],
   t: '도시 한가운데를 건물 대신 녹지로 비워 둔 자리. 어느 생활권에서나 같은 거리로 닿습니다.',
   f: ['환상형 구조의 중심 · 열린 녹지'],
   iot: [['초미세먼지', s => s.pm + ' ㎍/㎥'], ['스마트 관수 구역', s => Math.round(6 + 18 * (1 - s.n) * g(s.h, 6.5, 1.2) + 4 * g(s.h, 19, 1)) + '곳 가동'], ['공원 방문객', s => Math.round(120 + 2600 * s.act).toLocaleString() + '명']]},
  {id: 'lake', n: '세종호수공원', tag: '수변 공원', c: '#3FB7FF', p: P_LAKE, y: 3, v: [-24, 26, 48],
   t: '중앙녹지 서쪽의 호수 공원. 수질과 방문객 밀도를 읽어 조명과 안내를 조절하는 구성입니다.',
   f: ['수상무대섬과 수변 산책로'],
   iot: [['수온', s => (9.5 + 6 * g(s.h, 15, 4)).toFixed(1) + ' ℃'], ['용존산소', s => (8.4 + .4 * noise(s.T, 5)).toFixed(1) + ' mg/L'], ['산책로 조명', s => Math.round(100 * s.n) + '%']]},
  {id: 'arbor', n: '국립세종수목원', tag: '도심형 수목원', c: '#8BE05A', p: P_ARB, y: 5, v: [26, 24, 46],
   t: '중앙공원 옆 도심 수목원. 온실 환경을 센서로 읽고 자동으로 맞추는 구성입니다.',
   f: ['사계절전시온실'],
   iot: [['온실 온도', s => (24 + 2 * g(s.h, 14, 4) + .2 * noise(s.T, 6)).toFixed(1) + ' ℃'], ['온실 습도', s => Math.round(68 + 5 * noise(s.T, 7)) + '%'], ['토양 수분', s => Math.round(41 + 4 * noise(s.T, 8)) + '%']]},
  {id: 'gov', n: '정부세종청사', tag: '1생활권 · 중앙행정', c: '#3D6BFF', p: P_GOV, y: 6, v: [-30, 36, 60],
   t: '구불구불 이어진 청사 건물과 그 위의 옥상정원. 건물 에너지와 옥상 관수를 함께 관리하는 구성입니다.',
   f: ['건물을 따라 이어지는 옥상정원'],
   iot: [['건물 전력', s => (3.2 + 5.4 * g(s.h, 13.5, 3.6)).toFixed(1) + ' MW'], ['옥상 태양광', s => s.solar + ' MW'], ['재실 인원', s => Math.round(400 + 13000 * g(s.h, 13.5, 3.2)).toLocaleString() + '명']]},
  {id: 'lib', n: '국립세종도서관', tag: '문화 시설', c: '#A8C8FF', p: P_LIB, y: 4, v: [-18, 20, 38],
   t: '호수공원 옆, 펼친 책 모양의 도서관. 좌석과 열람 환경을 실시간으로 보여 주는 구성입니다.',
   f: ['호수공원과 맞닿은 문화 거점'],
   iot: [['빈 좌석', s => Math.max(0, Math.round(420 - 380 * g(s.h, 15, 3))) + '석'], ['실내 CO₂', s => Math.round(520 + 260 * g(s.h, 15, 3)) + ' ppm'], ['조도', s => Math.round(480 + 40 * noise(s.T, 9)) + ' lx']]},
  {id: 'brt', n: 'BRT 환상 링', tag: '대중교통축', c: '#FF9A3C', p: ring(322), y: 3, v: [30, 50, 70],
   t: '여섯 생활권을 한 바퀴로 잇는 간선급행버스 축. 버스 위치와 정류장 혼잡을 읽어 신호를 먼저 열어 줍니다.',
   f: ['약 23km의 환상형 대중교통축', '생활권 사이를 20분 안팎으로 연결'],
   iot: [['운행 중 버스', s => s.bus + '대'], ['평균 배차 간격', s => (s.bus > 10 ? 4 + 60 / s.bus : 18).toFixed(0) + '분'], ['우선신호 통과', s => Math.round(88 + 8 * (1 - s.act)) + '%']]},
  {id: 's51', n: '5-1 스마트시티', tag: '5생활권 · 국가시범도시', c: '#36D6C8', p: P_S51, y: 6, v: [34, 30, 50],
   t: '스마트시티 국가시범도시로 계획된 생활권. 자율주행과 에너지, 도시 데이터를 처음부터 설계에 넣는 곳입니다.',
   f: ['계획 단계부터 스마트 서비스를 넣는 시범도시'],
   iot: [['자율주행 셔틀', s => Math.round(4 + 8 * s.act) + '대 운행'], ['에너지 자립률', s => Math.round(22 + 58 * Math.max(0, Math.sin((s.h - 6) / 12 * Math.PI))) + '%'], ['디지털 트윈 동기화', s => (0.8 + .3 * Math.abs(noise(s.T, 4))).toFixed(1) + '초 전']]},
  {id: 'asm', n: '국회세종의사당 예정지', tag: 'S생활권 · 예정', c: '#FFD166', p: P_ASM, y: 5, v: [20, 26, 46],
   t: '도시 중앙부 S생활권에 계획된 자리. 아직 지어지지 않아 윤곽선으로만 표시했습니다.',
   f: ['계획 시설 · 건물 형태는 임의 표현'],
   iot: [['상태', () => '계획 단계'], ['부지 환경 센서', s => 'PM2.5 ' + s.pm + ' ㎍/㎥']]},
  {id: 'msq', n: '메타 스퀘어', tag: '가상의 콘셉트 백화점', c: '#6FD8FF', p: P_MSQ, y: 8, v: [-26, 26, 44], link: '#square',
   t: '메타인테리어가 이 도시에 짓는다고 가정한 콘셉트 백화점. 도시에서 건물로, 건물에서 층으로 내려가 볼 수 있습니다.',
   f: ['실제 건물이 아닌 가상 설정'],
   iot: [['방문객', s => Math.round(300 + 6200 * s.act).toLocaleString() + '명'], ['미디어 파사드', s => s.n > .3 ? '점등' : '대기']]}];
const LAYERS = [
  {k: 'hub', n: 'IoT 신경망', on: true, note: '건물 센서 → 엣지 게이트웨이 → 세종시청 관제 허브로 데이터가 흐릅니다.'},
  {k: 'move', n: '교통', on: true, note: 'BRT 버스 위치와 정류장 혼잡도.'},
  {k: 'walk', n: '보행', on: true, note: '이응다리와 공원의 보행 흐름.'},
  {k: 'env', n: '환경', on: false, note: '대기질·수질·수위 센서가 값을 보내는 지점.'},
  {k: 'energy', n: '에너지', on: false, note: '생활권별 전력 사용량 막대.'},
  {k: 'safe', n: '안전', on: false, note: '교차로와 다리 진입부의 영상 안전 구역.'}];

let R, scene, cam, ctl, sky, sun, hemi, amb, ground, river, lakeM, T = 0, tod = 19.4, playTime = false, sel = null, running = false, visible = true, last = 0, userMoved = false, fly = null, tourT = 0, tourI = -1;
const G = {}, mats = {}, pulses = [], pins = [], arcs = [], sweeps = [], bars = [];
const WX = {clear: {n: '맑음', sky: 0, c: '#8c97a8', fn: 190, ff: 600, sun: 1, rain: 0, snow: 0, wet: 0, cov: 0, note: '맑은 날. 센서 값이 평소 범위입니다.'},
  cloud: {n: '흐림', sky: .62, c: '#8c97a8', fn: 170, ff: 560, sun: .45, rain: 0, snow: 0, wet: 0, cov: 0, note: '구름이 끼어 태양광 발전이 줄어듭니다.'},
  rain: {n: '비', sky: .82, c: '#5d6878', fn: 110, ff: 430, sun: .3, rain: 1, snow: 0, wet: 1, cov: 0, note: '비가 오면 보행자가 줄고 금강 수위가 오릅니다.'},
  snow: {n: '눈', sky: .72, c: '#c3ccd8', fn: 100, ff: 400, sun: .5, rain: 0, snow: 1, wet: 0, cov: 1, note: '눈이 쌓이면 버스 운행이 줄고 제설 알림이 늘어납니다.'},
  fog: {n: '안개', sky: .86, c: '#b4bcc6', fn: 25, ff: 240, sun: .5, rain: 0, snow: 0, wet: .3, cov: 0, note: '안개 속에서는 가로등과 경관조명을 더 밝게 켭니다.'},
  dust: {n: '미세먼지', sky: .72, c: '#b8a888', fn: 60, ff: 340, sun: .6, rain: 0, snow: 0, wet: 0, cov: 0, note: '미세먼지가 높으면 대기질 센서가 경보를 보냅니다.'}};
const SEASON = {spring: {n: '봄', t: [1.35, 1.02, 1.18], hl: '#5f8f5a'}, summer: {n: '여름', t: [1, 1, 1], hl: '#4d7a55'}, autumn: {n: '가을', t: [2.1, 1.05, .42], hl: '#8a6a3a'}, winter: {n: '겨울', t: [1.05, .9, .78], hl: '#6a6a5a'}};
let wxK = 'clear', seK = 'summer', wx = null, rainL, snowP, snowCover, precip = [], wxMoving = false;
const mv = {on: false, pos: null, dest: null, keys: {}, y: 0, near: null}; let me, meRing, destRing, npcB, npcH, npcs = [], holos = [], portals = [], mvTags = [], mapImg = null, chatAt = 0, chatI = -1, chatMsg = '';
let zGoal = null, zHit = null, todGoal = null, seT = [1, 1, 1], layerMats = {};
const netU = {uTime: {value: 0}, uA: {value: 1}, uScale: {value: 700}}; let netStat = '', coreRings = [], gwMesh = [];
let RG = null, RGX = null, admPins = [], scope = 'c';
let D = null, HY = 6.4, CARL, BUSL, comp, bloom, pmrem, envScene, envRT, envAt = -1, sunGlow, carPts, carData = [], wN, pkPts, busM, pplPts, pplData = [], lampPts, bldM, starPts, V, M4, Q, S1, E1;
const st = {h: tod, n: 1, act: .5, T: 0, walk: 0, bus: 0, pm: 0, level: '2.41', solar: '0.0'};

function rng(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const MOUNT = [[62, -168, 30, 15], [98, -98, 22, 11], [128, 44, 26, 10], [-150, 70, 24, 9]];
const KEEP = [[HALL[0], HALL[1], 13], [P_MSQ[0], P_MSQ[1], 11], [P_S51[0], P_S51[1], 20], [BC[0], BC[1] + BR + 6, 9]];
const blocked = (x, z, m = 0) => Math.abs(z - rz(x)) < RW + 8 + m || MOUNT.some(q => Math.hypot(x - q[0], z - q[1]) < q[2] + 3) || KEEP.some(q => Math.hypot(x - q[0], z - q[1]) < q[2]);

/* ---------- 지도 텍스처 ---------- */
function mapTex() {
  const S = 2048, k = S / 800, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), r = rng(7);
  const px = v => (v + 400) * k; x.fillStyle = '#7f8f78'; x.fillRect(0, 0, S, S);
  // 도심 블록
  for (let rr = RR - 40; rr <= RR + 92; rr += 13) { const da = 9 / rr; for (let a = 0; a < Math.PI * 2 - da * .5; a += da) { const am = a + da / 2, deg = am * 180 / Math.PI, cx = C.x + rr * Math.cos(am), cz = C.z - rr * Math.sin(am);
    if (rr < RR - 4 && !(deg > 200 && deg < 340 && cz > rz(cx) + RW + 6) && !(rr > RR - 16 && deg > 100 && deg < 200)) continue; if (blocked(cx, cz, -4)) continue;
    const zc = ZONES[zoneOf(deg)].c, l = 168 + r() * 40 | 0; x.fillStyle = `rgb(${l},${l - 4},${l + 4})`; x.beginPath(); x.arc(px(C.x), px(C.z), (rr + 5.4) * k, -a - da + .012, -a - .012 + 0, false); x.arc(px(C.x), px(C.z), (rr - 5.4) * k, -a - .012, -a - da + .012, true); x.closePath(); x.fill();
    if (r() < .12) { x.fillStyle = zc + '55'; x.fill(); } if (r() < .08) { x.fillStyle = '#6fa26a'; x.fill(); } } }
  // 중앙 녹지
  const gr = x.createRadialGradient(px(C.x), px(C.z), 10, px(C.x), px(C.z), 92 * k); gr.addColorStop(0, '#6fae6c'); gr.addColorStop(.85, '#5f9a62'); gr.addColorStop(1, '#6f9a70'); x.fillStyle = gr; x.beginPath(); x.arc(px(C.x), px(C.z), 92 * k, 0, 7); x.fill();
  for (let i = 0; i < 260; i++) { const a = r() * 7, d = Math.sqrt(r()) * 90, X = C.x + d * Math.cos(a), Z = C.z + d * Math.sin(a); x.fillStyle = r() < .5 ? 'rgba(120,180,110,.5)' : 'rgba(70,130,80,.45)'; x.beginPath(); x.ellipse(px(X), px(Z), (3 + r() * 8) * k, (2 + r() * 5) * k, r() * 3, 0, 7); x.fill(); }
  x.strokeStyle = 'rgba(240,235,220,.75)'; x.lineWidth = 1.3 * k; for (let i = 0; i < 7; i++) { x.beginPath(); const a0 = r() * 7; for (let t = 0; t <= 1; t += .05) { const a = a0 + t * 2.2, d = 20 + 62 * t + 8 * Math.sin(t * 9 + i); x.lineTo(px(C.x + d * Math.cos(a)), px(C.z + d * Math.sin(a))); } x.stroke(); }
  // 금강 둔치와 물
  const path = (w, col) => { x.strokeStyle = col; x.lineWidth = w * k; x.lineCap = 'butt'; x.beginPath(); for (let X = -400; X <= 400; X += 6) x.lineTo(px(X), px(rz(X))); x.stroke(); };
  path((RW + 9) * 2, '#86a878'); path((RW + 3) * 2, '#b9b48f'); path(RW * 2, '#3b6fb0');
  x.fillStyle = '#3b6fb0'; x.beginPath(); x.ellipse(px(P_LAKE[0]), px(P_LAKE[1]), 19 * k, 12 * k, 0, 0, 7); x.fill();
  // 도로
  x.strokeStyle = '#4a4660'; x.lineWidth = 2.6 * k; x.beginPath(); x.arc(px(C.x), px(C.z), RR * k, 0, 7); x.stroke();
  x.lineWidth = 1.5 * k; x.beginPath(); for (let X = -200; X <= 200; X += 6) x.lineTo(px(X), px(rz(X) + RW + 12)); x.stroke();
  for (let i = 0; i < 60000; i++) { x.fillStyle = r() < .5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.06)'; x.fillRect(r() * S, r() * S, 1 + r() * 3, 1 + r() * 3); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; }
function glowTex() {
  const S = 1024, k = S / 800, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); const px = v => (v + 400) * k;
  x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.globalCompositeOperation = 'lighter'; x.lineWidth = 1.1;
  for (let rr = RR + 1.5; rr <= RR + 100; rr += 13) { x.strokeStyle = 'rgba(80,150,255,.5)'; x.beginPath(); x.arc(px(C.x), px(C.z), rr * k, 0, 7); x.stroke(); }
  for (let a = 0; a < 360; a += 7.5) { const p0 = ring(a, RR + 2), p1 = ring(a, RR + 98); const gq = x.createLinearGradient(px(p0[0]), px(p0[1]), px(p1[0]), px(p1[1])); gq.addColorStop(0, 'rgba(150,210,255,.55)'); gq.addColorStop(1, 'rgba(60,120,255,.12)'); x.strokeStyle = gq; x.beginPath(); x.moveTo(px(p0[0]), px(p0[1])); x.lineTo(px(p1[0]), px(p1[1])); x.stroke(); }
  for (let a = 205; a < 338; a += 9) { const p0 = ring(a, RR - 2), p1 = ring(a, RR - 44); x.strokeStyle = 'rgba(150,210,255,.4)'; x.beginPath(); x.moveTo(px(p0[0]), px(p0[1])); x.lineTo(px(p1[0]), px(p1[1])); x.stroke(); }
  x.globalCompositeOperation = 'destination-out'; x.strokeStyle = '#000'; x.lineWidth = (RW + 5) * 2 * k; x.beginPath(); for (let X = -400; X <= 400; X += 6) x.lineTo(px(X), px(rz(X))); x.stroke();
  x.beginPath(); x.arc(px(C.x), px(C.z), 92 * k, 0, 7); x.fill(); x.globalCompositeOperation = 'lighter';
  x.strokeStyle = 'rgba(255,170,90,.95)'; x.lineWidth = 2.2; x.beginPath(); x.arc(px(C.x), px(C.z), RR * k, 0, 7); x.stroke(); x.strokeStyle = 'rgba(255,120,60,.35)'; x.lineWidth = 7; x.stroke();
  x.strokeStyle = 'rgba(255,190,140,.6)'; x.lineWidth = 1.3; x.beginPath(); for (let X = -200; X <= 200; X += 6) x.lineTo(px(X), px(rz(X) + RW + 12)); x.stroke();
  x.strokeStyle = 'rgba(200,190,255,.35)'; x.lineWidth = 1; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(px(C.x), px(C.z), (30 + i * 14) * k, 0, 7); x.stroke(); }
  return new THREE.CanvasTexture(c); }
function winTex() { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'), r = rng(3); x.fillStyle = '#000'; x.fillRect(0, 0, 64, 128);
  for (let j = 0; j < 16; j++) for (let i = 0; i < 6; i++) if (r() < .46) { x.fillStyle = r() < .75 ? '#ffd9a0' : '#c9ccff'; x.globalAlpha = .5 + r() * .5; x.fillRect(4 + i * 10, 4 + j * 7.6, 6, 3.4); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function waterN() { const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), im = x.createImageData(S, S), H = new Float32Array(S * S), r = rng(5), W = []; for (let i = 0; i < 16; i++) W.push([(1 + (r() * 7 | 0)) * (r() < .5 ? -1 : 1), 1 + (r() * 7 | 0), r() * 6.28, .5 + r()]);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { let h = 0; for (const w of W) h += Math.sin((i * w[0] + j * w[1]) / S * 6.283 + w[2]) * w[3] / (Math.abs(w[0]) + w[1]); H[j * S + i] = h; }
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const dx = H[j * S + (i + 1) % S] - H[j * S + (i + S - 1) % S], dy = H[((j + 1) % S) * S + i] - H[((j + S - 1) % S) * S + i], k = (j * S + i) * 4, nx = -dx * 16, ny = -dy * 16, l = Math.hypot(nx, ny, 1); im.data[k] = (nx / l * .5 + .5) * 255; im.data[k + 1] = (ny / l * .5 + .5) * 255; im.data[k + 2] = (1 / l * .5 + .5) * 255; im.data[k + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function facade() { const S = 512, n = 8, u = S / n, mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; }, a = mk(), b = mk(), x = a.getContext('2d'), y = b.getContext('2d'), r = rng(11);
  x.fillStyle = '#d9d5de'; x.fillRect(0, 0, S, S); y.fillStyle = '#000'; y.fillRect(0, 0, S, S);
  for (let j = 0; j < n; j++) { x.fillStyle = 'rgba(60,55,80,.28)'; x.fillRect(0, j * u, S, 3); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(0, j * u + 3, S, 2);
    for (let i = 0; i < n; i++) { const wx = i * u + u * .14, wy = j * u + u * .26, ww = u * .72, wh = u * .5; const gq = x.createLinearGradient(0, wy, 0, wy + wh); gq.addColorStop(0, '#5d6f8e'); gq.addColorStop(1, '#2f3a54'); x.fillStyle = gq; x.fillRect(wx, wy, ww, wh); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(wx + ww * .48, wy, 2, wh); x.fillStyle = 'rgba(40,36,60,.5)'; x.fillRect(wx - 2, wy + wh, ww + 4, 4);
      if (r() < .44) { const warm = r() < .78; y.fillStyle = warm ? `rgba(255,${200 + r() * 40 | 0},${130 + r() * 60 | 0},${.55 + r() * .45})` : `rgba(190,205,255,${.5 + r() * .4})`; y.fillRect(wx, wy, r() < .3 ? ww * .48 : ww, wh); } } }
  for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},.05)`; x.fillRect(r() * S, r() * S, 2 + r() * 3, 1 + r() * 8); }
  const A = new THREE.CanvasTexture(a), B = new THREE.CanvasTexture(b); [A, B].forEach(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }); return [A, B]; }
function facades() { const S = 512, n = 8, u = S / n, out = [];
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const RM_ = (ro, me) => `rgb(0,${ro * 255 | 0},${me * 255 | 0})`, WALL = RM_(.86, 0), GLASS = RM_(.16, .42), FRAME = RM_(.5, .5), SIGN = RM_(.55, .05);
  for (let ty = 0; ty < 6; ty++) { const r = rng(31 + ty * 7), ca = mk(), ce = mk(), cm = mk(), ch = mk(), x = ca.getContext('2d'), e = ce.getContext('2d'), m = cm.getContext('2d'), hh = ch.getContext('2d');
    const all = (fa, fm, fh) => { x.fillStyle = fa; x.fillRect(0, 0, S, S); e.fillStyle = '#000'; e.fillRect(0, 0, S, S); m.fillStyle = fm; m.fillRect(0, 0, S, S); hh.fillStyle = fh; hh.fillRect(0, 0, S, S); };
    const glass = (gx, gy, gw, gh, c0, c1) => { const g = x.createLinearGradient(0, gy, 0, gy + gh); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g; x.fillRect(gx, gy, gw, gh); x.fillStyle = 'rgba(255,255,255,.1)'; x.beginPath(); x.moveTo(gx, gy + gh); x.lineTo(gx + gw * .45, gy); x.lineTo(gx + gw * .7, gy); x.lineTo(gx + gw * .25, gy + gh); x.fill(); m.fillStyle = GLASS; m.fillRect(gx, gy, gw, gh); hh.fillStyle = '#3a3a3a'; hh.fillRect(gx, gy, gw, gh); };
    const bar = (bx, by, bw, bh, c, mm, hv) => { x.fillStyle = c; x.fillRect(bx, by, bw, bh); m.fillStyle = mm || FRAME; m.fillRect(bx, by, bw, bh); hh.fillStyle = hv || '#d0d0d0'; hh.fillRect(bx, by, bw, bh); };
    const lit = (lx, ly, lw, lh, p, cool) => { if (r() > p) return; const w = r() < (cool ? .2 : .8); e.fillStyle = w ? `rgba(255,${196 + r() * 44 | 0},${120 + r() * 70 | 0},${.5 + r() * .5})` : `rgba(${190 + r() * 40 | 0},${210 + r() * 30 | 0},255,${.45 + r() * .5})`; e.fillRect(lx, ly, lw, lh); };
    if (ty === 0) { all('#d6d2ca', WALL, '#b0b0b0'); // 아파트: 발코니 창 띠와 계단실
      for (let j = 0; j < n; j++) { const y0 = j * u; for (let i = 0; i < n; i++) { const x0 = i * u; if (i % 4 === 3) { bar(x0 + 4, y0, u - 8, u, '#cfcbc3', WALL, '#c4c4c4'); glass(x0 + u * .36, y0 + u * .3, u * .28, u * .4, '#7b90a3', '#46566a'); lit(x0 + u * .36, y0 + u * .3, u * .28, u * .4, .3); continue; }
          glass(x0 + 3, y0 + u * .2, u - 6, u * .56, '#8299ad', '#4a5b6c'); bar(x0 + u * .33, y0 + u * .2, 2, u * .56, '#e4e4e1'); bar(x0 + u * .66, y0 + u * .2, 2, u * .56, '#e4e4e1'); bar(x0 + 3, y0 + u * .58, u - 6, 2, '#dededb'); bar(x0, y0 + u * .2, 3, u * .56, '#d6d2ca', WALL); lit(x0 + 4, y0 + u * .22, r() < .5 ? u - 8 : (u - 8) * .62, u * .34, .4); }
        bar(0, y0 + u * .78, S, u * .22, '#c9c5bc', WALL, '#e8e8e8'); bar(0, y0 + u * .76, S, 2, 'rgba(70,66,60,.5)', WALL, '#808080'); } }
    else if (ty === 1) { all('#2f4f68', GLASS, '#404040'); // 유리 커튼월 오피스
      for (let j = 0; j < n; j++) { const y0 = j * u, rowLit = r() < .22; for (let i = 0; i < n; i++) { const x0 = i * u, t = r(); glass(x0, y0, u, u, t < .5 ? '#6f9cb8' : '#6391ad', t < .5 ? '#1e3a52' : '#25445c'); lit(x0 + 2, y0 + u * .28, u - 4, u * .6, rowLit ? .92 : .3, true); bar(x0 + u / 2 - 1, y0, 2, u, 'rgba(210,222,232,.75)'); bar(x0 - 1, y0, 2, u, 'rgba(225,232,238,.9)'); }
        bar(0, y0, S, u * .2, '#1b3146', RM_(.18, .8), '#6a6a6a'); bar(0, y0 + u * .2, S, 2, 'rgba(220,230,238,.85)'); } }
    else if (ty === 2) { all('#c6c0b5', WALL, '#b0b0b0'); // 근린상가: 층마다 간판 띠
      const SG = ['#c8473a', '#2f6fb3', '#e0a12b', '#2f8f6a', '#f2f2ee', '#7a4fa8', '#e2703a', '#1f8fa8', '#d94f7a', '#3d4a5c'];
      for (let j = 0; j < n; j++) { const y0 = j * u; for (let i = 0; i < n; i++) { const x0 = i * u; glass(x0 + 3, y0 + u * .36, u - 6, u * .56, '#71859a', '#3a4856'); bar(x0 + u / 2 - 1, y0 + u * .36, 2, u * .56, '#3b3f46'); lit(x0 + 4, y0 + u * .38, u - 8, u * .5, .5);
          const c = SG[r() * SG.length | 0], w = r() < .3 ? u * 2 - 6 : u - 6; if (r() < .86) { bar(x0 + 3, y0 + u * .06, w, u * .24, c, SIGN, '#f0f0f0'); x.fillStyle = c === '#f2f2ee' ? 'rgba(40,40,50,.8)' : 'rgba(255,255,255,.88)'; for (let k = 0, kx = x0 + 8; k < 5 && kx < x0 + w - 6; k++) { const kw = 4 + r() * 7; x.fillRect(kx, y0 + u * .13, kw, u * .1); kx += kw + 3; } e.fillStyle = c; e.globalAlpha = .55 + r() * .35; e.fillRect(x0 + 3, y0 + u * .06, w, u * .24); e.globalAlpha = 1; } }
        bar(0, y0 + u * .94, S, u * .06, '#bdb6aa', WALL, '#e0e0e0'); } }
    else if (ty === 3) { all('#d3ccbf', WALL, '#b8b8b8'); // 저층 주택·소형 건물
      for (let j = 0; j < n; j++) { const y0 = j * u; for (let i = 0; i < n; i++) { const x0 = i * u, t = r(); if (t < .2) continue; const ww = t < .6 ? u * .42 : u * .62, wx = x0 + (u - ww) / 2; bar(wx - 2, y0 + u * .24, ww + 4, u * .5, '#e3e0d9', WALL, '#e0e0e0'); glass(wx, y0 + u * .27, ww, u * .44, '#74879a', '#3f4c5a'); bar(wx + ww / 2 - 1, y0 + u * .27, 2, u * .44, '#f1efe9'); bar(wx - 3, y0 + u * .74, ww + 6, 3, '#c9c1b2', WALL, '#f0f0f0'); lit(wx, y0 + u * .27, ww, u * .44, .42); }
        bar(0, y0, S, 2, 'rgba(90,80,66,.35)', WALL, '#909090'); } }
    else if (ty === 4) { all('#d9d8d2', RM_(.7, .05), '#c0c0c0'); // 공공청사: 석재 핀과 세로 유리
      for (let j = 0; j < n; j++) { const y0 = j * u; for (let i = 0; i < n; i++) { const x0 = i * u; glass(x0 + 9, y0 + 5, u - 18, u - 7, '#7fa6c0', '#27455e'); bar(x0 + u / 2 - 1, y0 + 5, 2, u - 7, 'rgba(230,236,240,.8)'); lit(x0 + 10, y0 + u * .3, u - 20, u * .55, .34, true); }
        bar(0, y0, S, 5, '#d9d7d0', RM_(.7, .05), '#f0f0f0'); } }
    else { all('#3a3f47', RM_(.5, .3), '#909090'); // 1층 로비·점포
      const SG = ['#c8473a', '#2f6fb3', '#e0a12b', '#2f8f6a', '#f2f2ee', '#e2703a', '#1f8fa8', '#3d4a5c'];
      for (let j = 0; j < n; j++) { const y0 = j * u; for (let i = 0; i < n; i++) { const x0 = i * u; glass(x0 + 2, y0 + u * .26, u - 4, u * .66, '#74899c', '#34414e'); bar(x0 + u / 2 - 1, y0 + u * .26, 2, u * .66, '#2a2e34'); lit(x0 + 3, y0 + u * .3, u - 6, u * .6, .82); const c = SG[r() * SG.length | 0]; if (r() < .8) { bar(x0 + 2, y0 + u * .04, u - 4, u * .2, c, SIGN, '#f0f0f0'); x.fillStyle = c === '#f2f2ee' ? 'rgba(40,40,50,.8)' : 'rgba(255,255,255,.9)'; for (let k = 0, kx = x0 + 7; k < 5 && kx < x0 + u - 8; k++) { const kw = 4 + r() * 7; x.fillRect(kx, y0 + u * .1, kw, u * .08); kx += kw + 3; } e.fillStyle = c; e.globalAlpha = .7; e.fillRect(x0 + 2, y0 + u * .04, u - 4, u * .2); e.globalAlpha = 1; } }
        bar(0, y0 + u * .92, S, u * .08, '#55585e', WALL, '#e8e8e8'); } }
    for (let i = 0; i < 2200; i++) { x.fillStyle = `rgba(${r() < .55 ? '0,0,0' : '255,255,255'},.04)`; x.fillRect(r() * S, r() * S, 1 + r() * 3, 2 + r() * 12); }
    out.push([ca, ce, cm, ch].map((c, k) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })); }
  return out; }
function dotTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.3, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
const col = h => new THREE.Color(h);
const mesh = (geo, mat, x = 0, y = 0, z = 0, par = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); par.add(m); return m; };
const flat = m => { m.rotation.x = -Math.PI / 2; return m; };
const grp = k => { const q = new THREE.Group(); scene.add(q); G[k] = q; return q; };
function gradRing(geo, n) { const p = geo.attributes.position, cs = new Float32Array(p.count * 3), a = col('#1E5BFF'), b = col('#2F8BFF'), c = col('#19C3E6'), o = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const t = (Math.atan2(p.getY(i), p.getX(i)) / Math.PI + 1) / 2, u = Math.abs(((t * n) % 2) - 1); u < .5 ? o.copy(a).lerp(b, u * 2) : o.copy(b).lerp(c, (u - .5) * 2); cs.set([o.r, o.g, o.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(cs, 3)); return geo; }
function pulse(x, z, c, max = 9, y = .5, par) { const m = flat(new THREE.Mesh(new THREE.RingGeometry(.82, 1, 48), new THREE.MeshBasicMaterial({color: c, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending}))); m.position.set(x, y, z); (par || scene).add(m); pulses.push({m, ph: Math.random(), sp: .22 + Math.random() * .12, max}); return m; }

/* ---------- 실제 지도 데이터 (OpenStreetMap) ---------- */
const GX = -490, GZ = -577, GS = 960;
const PL = (a, o = 0) => { const q = []; for (let i = o; i < a.length; i += 2) q.push([a[i] / 10, a[i + 1] / 10]); return q; };
const zp = (z, d) => D ? [D.lm['z' + z.k[0]][0] / 10, D.lm['z' + z.k[0]][1] / 10] : ring((z.a[0] + z.a[1]) / 2, RR + d);
function mkLines(cls) { const ls = []; let tot = 0; D.rd.forEach(r => { if (!cls.includes(r[0])) return; const p = PL(r, 2), c = [0]; for (let i = 1; i < p.length; i++) c.push(c[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); if (c[c.length - 1] > 6) { ls.push({p, c, s: tot, L: c[c.length - 1]}); tot += c[c.length - 1]; } }); ls.tot = tot; return ls; }
function along(ls, d, out) { d = ((d % ls.tot) + ls.tot) % ls.tot; let lo = 0, hi = ls.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; ls[m].s <= d ? lo = m : hi = m - 1; } const l = ls[lo], x = d - l.s; let i = 1; while (i < l.c.length - 1 && l.c[i] < x) i++; const a = l.p[i - 1], b = l.p[i], t = (x - l.c[i - 1]) / Math.max(.001, l.c[i] - l.c[i - 1]); out.set(a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t); return -Math.atan2(b[1] - a[1], b[0] - a[0]); }
const stops = () => Array.from({length: 10}, (_, i) => { along(BUSL, BUSL.tot * (i + .5) / 10, V); return [V.x, V.z]; });
const safePts = () => Array.from({length: 6}, (_, i) => { along(CARL, CARL.tot * (i + .37) / 6, V); return [V.x, V.z]; });
function realTex(S, glow) { const k = S / GS, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), r = rng(9), px = v => (v - GX) * k, pz = v => (v - GZ) * k;
  const poly = a => { x.beginPath(); for (let i = 0; i < a.length; i += 2) x.lineTo(px(a[i] / 10), pz(a[i + 1] / 10)); x.closePath(); }, line = (a, o) => { x.beginPath(); for (let i = o; i < a.length; i += 2) x.lineTo(px(a[i] / 10), pz(a[i + 1] / 10)); x.stroke(); };
  x.lineJoin = x.lineCap = 'round';
  if (!glow) { x.fillStyle = '#8d9686'; x.fillRect(0, 0, S, S);
    const GC = ['#6fa86c', '#86b078', '#7fb86e', '#4f8257', '#a6a87a']; [4, 1, 3, 0, 2].forEach(cl => D.g.forEach(g => { if (g[0] !== cl) return; x.fillStyle = GC[cl]; poly(g.slice(1)); x.fill(); }));
    x.fillStyle = '#3b6fb0'; D.w.forEach(w => { poly(w); x.fill(); });
    x.fillStyle = 'rgba(70,72,84,.42)'; D.b.forEach(b => { poly(b.slice(2)); x.fill(); });
    const W = [2.8, 2.3, 1.7, 1.15, 1.3]; [3, 2, 1, 0, 4].forEach(cl => { x.strokeStyle = cl === 4 ? '#5a4f52' : '#4a4a58'; x.lineWidth = Math.max(1, W[cl] * k); D.rd.forEach(q => q[0] === cl && line(q, 2)); });
    x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = Math.max(.6, .16 * k); x.setLineDash([1.6 * k, 1.6 * k]); D.rd.forEach(q => q[0] < 2 && line(q, 2)); x.setLineDash([]);
    for (let i = 0; i < 90000; i++) { x.fillStyle = r() < .5 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.05)'; x.fillRect(r() * S, r() * S, 1 + r() * 3, 1 + r() * 3); } }
  else { x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.globalCompositeOperation = 'lighter';
    const st = [['rgba(255,205,150,.75)', 1.6], ['rgba(170,215,255,.8)', 1.4], ['rgba(140,200,255,.6)', 1.1], ['rgba(110,180,255,.38)', .8], ['rgba(255,170,90,1)', 1.9]];
    [3, 2, 1, 0, 4].forEach(cl => { x.strokeStyle = st[cl][0]; x.lineWidth = Math.max(1, st[cl][1] * k * .6); D.rd.forEach(q => q[0] === cl && line(q, 2)); });
    x.strokeStyle = 'rgba(255,130,60,.3)'; x.lineWidth = 5 * k * .6; D.rd.forEach(q => q[0] === 4 && line(q, 2)); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; }
function buildReal(dot, r) {
  mats.ground = new THREE.MeshStandardMaterial({map: realTex(COARSE ? 2048 : 4096), emissiveMap: realTex(2048, true), emissive: '#ffffff', roughness: 1, metalness: 0});
  ground = flat(mesh(new THREE.PlaneGeometry(GS, GS), mats.ground, GX + GS / 2, 0, GZ + GS / 2));
  mats.far = new THREE.MeshBasicMaterial({color: '#20203a'}); flat(mesh(new THREE.CircleGeometry(60000, 48), mats.far, 0, -.4, 0));
  // 물 (금강, 세종호수 등)
  wN = waterN(); mats.water = new THREE.MeshStandardMaterial({color: '#31407a', roughness: .16, metalness: .9, normalMap: wN, normalScale: new THREE.Vector2(.13, .13)});
  D.w.forEach(w => { const p = PL(w); if (p.length < 3) return; const g = new THREE.ShapeGeometry(new THREE.Shape(p.map(q => new THREE.Vector2(q[0], -q[1])))), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 9, u.getY(i) / 9); const m = flat(mesh(g, mats.water, 0, .14, 0)); river = river || m; }); lakeM = river;
  // 산 (큰 숲 영역)과 나무
  mats.hill = new THREE.MeshStandardMaterial({color: '#4d7a55', roughness: 1});
  const polyA = p => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return Math.abs(a) / 2; }, inP = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  const spots = []; D.g.forEach((g, gi) => { const cl = g[0]; if (cl !== 0 && cl !== 3) return; const p = PL(g, 1), A = polyA(p); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, cx = 0, cz = 0; p.forEach(q => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); cx += q[0]; cz += q[1]; }); cx /= p.length; cz /= p.length;
    if (cl === 3 && A > 1500 && inP(p, cx, cz)) { const rad = Math.min(60, Math.sqrt(A / Math.PI) * .8), h = Math.min(26, rad * .42), m = mesh(new THREE.ConeGeometry(rad, h, 40, 10), mats.hill, cx, h / 2 - .2, cz), q = m.geometry.attributes.position; for (let j = 0; j < q.count; j++) { const X = q.getX(j), Y = q.getY(j), Z = q.getZ(j), a = Math.atan2(Z, X), f = 1 + .16 * Math.sin(a * 3 + gi) + .09 * Math.sin(a * 7 + Y * .6) + .05 * Math.sin(a * 13 + Y); q.setXYZ(j, X * f, Y * (1 - .12 * Math.cos(a * 2 + gi)) + .5 * Math.sin(a * 5 + Y), Z * f); } m.geometry.computeVertexNormals(); }
    const n = Math.min(260, Math.round(A / (cl === 3 ? 60 : 130))); for (let i = 0, t = 0; i < n && t < n * 4; t++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (inP(p, x, z)) { spots.push([x, z]); i++; } } });
  { const n = Math.min(spots.length, 5200), tm = new THREE.InstancedMesh(new THREE.SphereGeometry(1.25, 7, 5), new THREE.MeshStandardMaterial({roughness: 1}), n), cc = new THREE.Color(); for (let k = 0; k < n; k++) { const q = spots[(k * 7919) % spots.length], s = .55 + r() * .8; M4.compose(V.set(q[0], 1.3 * s, q[1]), Q.identity(), S1.set(s * (.8 + r() * .4), s * (1.1 + r() * .5), s * (.8 + r() * .4))); tm.setMatrixAt(k, M4); tm.setColorAt(k, cc.setHSL(.3 + r() * .08, .4, .3 + r() * .14)); } scene.add(tm); mats.tree = tm.material; }
  // 건물 (실제 건물 윤곽을 높이만큼 세움)
  { const FT = facades(), mk = (t, ro, me, em) => new THREE.MeshStandardMaterial({map: t[0], emissiveMap: t[1], emissive: '#ffffff', roughnessMap: t[2], metalnessMap: t[2], roughness: ro, metalness: me, bumpMap: t[3], bumpScale: .035, vertexColors: true, side: THREE.DoubleSide, envMapIntensity: em});
    mats.bSides = [mk(FT[0], 1, 1, .9), mk(FT[1], 1, 1, 1.5), mk(FT[2], 1, 1, .9), mk(FT[3], 1, 1, .7), mk(FT[4], 1, 1, 1.2), mk(FT[5], 1, 1, 1.1)]; mats.bSide = mats.bSides[0];
    mats.bTop = new THREE.MeshStandardMaterial({roughness: .9, color: '#c9c6d6', vertexColors: true, side: THREE.DoubleSide});
    const pos = [], uv = [], cl = [], iS = [[], [], [], [], [], []], iT = [], cc = new THREE.Color(), rc = new THREE.Color(), units = [];
    const TINT = [['#f4f1ea', '#ece7dc', '#e6e9ee', '#f1ece4', '#e3e8e4', '#efe6dc'], ['#ffffff', '#e4f1ff', '#e6fff6', '#fff1e0', '#eef0ff'], ['#efe9df', '#e6e0d6', '#dfe3e6', '#f0e6da'], ['#f1ebe0', '#e9e2d6', '#f3efe8', '#e2dccf', '#ecd9c8'], ['#ffffff', '#f4f7fb', '#f7f3ea']];
    const ROOF = [['#b4b8bd', '#6f9c7e', '#79a486', '#a9adb3', '#c2c4c8'], ['#8c929c', '#9aa0a8', '#7d848f'], ['#aeb2b6', '#6f9c7e', '#b9b6ae', '#8f959c'], ['#7c8894', '#a9573f', '#4f7396', '#b06a4a', '#8a8f96', '#5d7f6b'], ['#c4c8cc', '#b3b9c0']];
    let v = 0; const PH = .36;
    const wall = (a, c, y0, y1, ua, ub, va, vb, t, k0, k1) => { pos.push(a[0], y0, a[1], c[0], y0, c[1], c[0], y1, c[1], a[0], y1, a[1]); uv.push(ua, va, ub, va, ub, vb, ua, vb); cl.push(cc.r * k0, cc.g * k0, cc.b * k0, cc.r * k0, cc.g * k0, cc.b * k0, cc.r * k1, cc.g * k1, cc.b * k1, cc.r * k1, cc.g * k1, cc.b * k1); iS[t].push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4; };
    D.b.forEach(b => { const h = b[0] / 10, fl = b[1], P = PL(b, 2), n = P.length; if (!fl && Math.hypot(P[0][0] - P_MSQ[0], P[0][1] - P_MSQ[1]) < 10) return;
      const q = r(), A = polyA(P), ty = fl ? 4 : h >= 4 ? (q < .84 ? 0 : 1) : h >= 1 ? (q < .42 ? 2 : q < .62 ? 1 : 0) : (q < .22 ? 2 : 3), pod = h >= 1 && (ty === 1 || ty === 2 || ty === 4 || r() < .3);
      const tn = TINT[ty], rf = ROOF[ty]; cc.set(tn[r() * tn.length | 0]).multiplyScalar(.9 + r() * .1); rc.set(rf[r() * rf.length | 0]).multiplyScalar(.92 + r() * .16);
      const u0 = (r() * 8 | 0) / 8, v0 = (r() * 8 | 0) / 8, p0 = (r() * 8 | 0) / 8; let acc = 0;
      for (let i = 0; i < n; i++) { const a = P[i], c = P[(i + 1) % n], Lq = Math.hypot(c[0] - a[0], c[1] - a[1]), ua = u0 + Math.round(acc / .62) / 8, ub = u0 + Math.max(Math.round((acc + Lq) / .62), Math.round(acc / .62) + (Lq > .25 ? 1 : 0)) / 8; acc += Lq;
        if (pod) { wall(a, c, 0, PH, ua, ub, p0, p0 + 1 / 8, 5, .8, .96); wall(a, c, PH, h, ua, ub, v0, v0 + Math.max(1, Math.round((h - PH) / .32)) / 8, ty, .96, 1); }
        else wall(a, c, 0, h, ua, ub, v0, v0 + Math.max(1, Math.round(h / .32)) / 8, ty, .8, 1); }
      const tr = THREE.ShapeUtils.triangulateShape(P.map(q => new THREE.Vector2(q[0], q[1])), []); for (const q of P) { pos.push(q[0], h, q[1]); uv.push(0, 0); cl.push(rc.r * .86, rc.g * .86, rc.b * .8); } for (const t of tr) iT.push(v + t[0], v + t[1], v + t[2]); v += n;
      if (h >= 1 && A > 3 && ty !== 3) { let cx = 0, cz = 0; P.forEach(q => { cx += q[0]; cz += q[1]; }); cx /= n; cz /= n; const rad = Math.sqrt(A) * .28, m = A > 14 ? 3 : A > 6 ? 2 : 1; for (let k = 0; k < m; k++) { const x = cx + (r() - .5) * rad * 2, z = cz + (r() - .5) * rad * 2; if (inP(P, x, z) && inP(P, x + .35, z) && inP(P, x - .35, z) && inP(P, x, z + .35) && inP(P, x, z - .35)) units.push([x, h, z, k ? .18 + r() * .3 : .42 + r() * .25, k ? .12 + r() * .12 : .26 + r() * .16, k ? .18 + r() * .3 : .36 + r() * .2, Math.atan2(P[1][1] - P[0][1], P[1][0] - P[0][0])]); } } });
    const ix = []; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
    iS.forEach((a, t) => { g.addGroup(ix.length, a.length, t); for (let i = 0; i < a.length; i++) ix.push(a[i]); }); g.addGroup(ix.length, iT.length, 6); for (let i = 0; i < iT.length; i++) ix.push(iT[i]); g.setIndex(ix); g.computeVertexNormals(); bldM = new THREE.Mesh(g, mats.bSides.concat([mats.bTop])); scene.add(bldM);
    if (units.length) { mats.unit = new THREE.MeshStandardMaterial({color: '#aeb3ba', roughness: .7, metalness: .25}); const um = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mats.unit, units.length), e = new THREE.Euler(); units.forEach((u, i) => { Q.setFromEuler(e.set(0, -u[6], 0)); M4.compose(V.set(u[0], u[1] + u[4] / 2, u[2]), Q, S1.set(u[3], u[4], u[5])); um.setMatrixAt(i, M4); um.setColorAt(i, cc.setScalar(.75 + r() * .3)); }); scene.add(um); } }
  // 도로 (차선이 있는 실제 노선)
  { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#44454e'; x.fillRect(0, 0, 64, 128); for (let k = 0; k < 900; k++) { x.fillStyle = r() < .5 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.06)'; x.fillRect(r() * 64, r() * 128, 1 + r() * 2, 1 + r() * 2); }
    x.fillStyle = '#e9e9ee'; x.fillRect(3, 0, 2, 128); x.fillRect(59, 0, 2, 128); x.fillStyle = '#f1d37a'; x.fillRect(31, 0, 2, 64); const rt = new THREE.CanvasTexture(c); rt.wrapT = THREE.RepeatWrapping; rt.anisotropy = 8;
    const pos = [], uv = [], cl = [], ix = []; let v = 0; const Wd = [1.5, 1.3, 1, .62, .8]; D.rd.forEach(q => { const p = PL(q, 2), w = Wd[q[0]], y = q[1] ? .85 : .05 + q[0] * .004, t = q[0] === 4 ? [1.3, .78, .72] : [1, 1, 1]; let acc = 0; for (let i = 0; i < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L * w, nz = dx / L * w; if (i) acc += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
        pos.push(p[i][0] + nx, y, p[i][1] + nz, p[i][0] - nx, y, p[i][1] - nz); uv.push(0, acc / 5, 1, acc / 5); cl.push(...t, ...t); if (i) ix.push(v - 2, v - 1, v, v - 1, v + 1, v); v += 2; } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(ix); g.computeVertexNormals();
    mats.road = new THREE.MeshStandardMaterial({map: rt, emissiveMap: rt, emissive: '#ffffff', emissiveIntensity: 0, roughness: .85, vertexColors: true, side: THREE.DoubleSide}); mesh(g, mats.road); }
  mats.brt = new THREE.MeshBasicMaterial({color: '#FF9A3C'}); CARL = mkLines([0, 1]); BUSL = mkLines([4]); if (!BUSL.length) BUSL = CARL;
}
function buildRegion(dot, r) {
  const X0 = RG.ext[0] / 10 - 80, Z0 = RG.ext[1] / 10 - 80, X1 = RG.ext[2] / 10 + 80, Z1 = RG.ext[3] / 10 + 80, W = X1 - X0, H = Z1 - Z0; RGX = {X0, Z0, X1, Z1, cx: (X0 + X1) / 2, cz: (Z0 + Z1) / 2};
  const tex = glow => { const S = (COARSE ? 2048 : 4096) / (glow ? 2 : 1), k = S / Math.max(W, H), c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k); const x = c.getContext('2d'), px = v => (v / 10 - X0) * k, pz = v => (v / 10 - Z0) * k;
    const path = (a, o, close) => { x.beginPath(); for (let i = o; i < a.length; i += 2) x.lineTo(px(a[i]), pz(a[i + 1])); if (close) x.closePath(); }; x.lineJoin = x.lineCap = 'round';
    if (!glow) { x.fillStyle = '#8d9686'; x.fillRect(0, 0, c.width, c.height); const GC = ['#4f8257', '#a6a87a', '#9d9ca4', '#8a8d9c']; [1, 0, 2, 3].forEach(cl => RG.g.forEach(q => { if (q[0] !== cl) return; x.fillStyle = GC[cl]; path(q, 1, true); x.fill(); }));
      x.fillStyle = '#3b6fb0'; RG.w.forEach(q => { path(q, 0, true); x.fill(); }); x.strokeStyle = '#3b6fb0'; RG.st.forEach(q => { x.lineWidth = Math.max(1, (q[0] ? 5 : 1.6) * k); path(q, 1); x.stroke(); });
      x.fillStyle = 'rgba(70,72,84,.55)'; RG.b.forEach(b => x.fillRect(px(b[0] - b[2] / 2), pz(b[1] - b[3] / 2), Math.max(1, b[2] / 10 * k), Math.max(1, b[3] / 10 * k)));
      const Wd = [3, 2.4, 1.8]; [2, 1, 0].forEach(cl => { x.strokeStyle = '#4a4a58'; x.lineWidth = Math.max(1.1, Wd[cl] * k); RG.rd.forEach(q => { if (q[0] === cl) { path(q, 1); x.stroke(); } }); });
      x.strokeStyle = '#3b3a48'; x.lineWidth = Math.max(1, 1.2 * k); x.setLineDash([4, 3]); RG.rd.forEach(q => { if (q[0] === 5) { path(q, 1); x.stroke(); } }); x.setLineDash([]);
      for (let i = 0; i < 90000; i++) { x.fillStyle = r() < .5 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.05)'; x.fillRect(r() * c.width, r() * c.height, 1 + r() * 3, 1 + r() * 3); }
      x.beginPath(); x.rect(0, 0, c.width, c.height); for (let i = 0; i < RG.bd.length; i += 2) i ? x.lineTo(px(RG.bd[i]), pz(RG.bd[i + 1])) : x.moveTo(px(RG.bd[i]), pz(RG.bd[i + 1])); x.closePath(); x.fillStyle = 'rgba(6,14,32,.74)'; x.fill('evenodd');
      x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2; path(RG.bd, 0, true); x.stroke(); }
    else { x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(255,214,160,.2)'; RG.b.forEach(b => x.fillRect(px(b[0]) - .6, pz(b[1]) - .6, 1.2, 1.2));
      const stl = [['rgba(255,205,150,.85)', 2], ['rgba(170,215,255,.75)', 1.5], ['rgba(140,200,255,.42)', 1.1]]; [2, 1, 0].forEach(cl => { x.strokeStyle = stl[cl][0]; x.lineWidth = stl[cl][1]; RG.rd.forEach(q => { if (q[0] === cl) { path(q, 1); x.stroke(); } }); });
      x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 1; x.setLineDash([3, 3]); RG.rd.forEach(q => { if (q[0] === 5) { path(q, 1); x.stroke(); } }); x.setLineDash([]);
      x.strokeStyle = 'rgba(25,189,232,.2)'; x.lineWidth = 5; path(RG.bd, 0, true); x.stroke(); x.strokeStyle = 'rgba(120,225,255,.9)'; x.lineWidth = 1.5; x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; };
  mats.rground = new THREE.MeshStandardMaterial({map: tex(false), emissiveMap: tex(true), emissive: '#ffffff', roughness: 1, metalness: 0}); const pl = flat(mesh(new THREE.PlaneGeometry(W, H), mats.rground, RGX.cx, -.14, RGX.cz)); pl.userData.noShadow = true;
  // 도심 밖 건물 (윤곽 대신 상자)
  { const ft = facade(); mats.bSide2 = new THREE.MeshStandardMaterial({roughness: .62, metalness: .08, map: ft[0], emissiveMap: ft[1], emissive: '#ffffff'}); mats.bSide2.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_INSTANCING\n vUv = uv * vec2(max(1., floor(length(instanceMatrix[0].xyz) / .62 + .5)), max(1., floor(length(instanceMatrix[1].xyz) / .32 + .5))) / 8. + vec2(floor(instanceMatrix[3].x) * .125, floor(instanceMatrix[3].z) * .125);\n#endif'); };
    const top = new THREE.MeshStandardMaterial({roughness: .9, color: '#c9c6d6'}), n = RG.b.length, im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), [mats.bSide2, mats.bSide2, top, top, mats.bSide2, mats.bSide2], n), cc = new THREE.Color(), PAL = ['#d8dce6', '#cfd6e2', '#e2ddd6', '#d2d8dc', '#dcd6cf'];
    RG.b.forEach((b, i) => { const h = b[4] / 10; M4.compose(V.set(b[0] / 10, h / 2, b[1] / 10), Q.identity(), S1.set(b[2] / 10, h, b[3] / 10)); im.setMatrixAt(i, M4); im.setColorAt(i, cc.set(PAL[i % 5]).multiplyScalar(.8 + r() * .2)); }); im.frustumCulled = false; im.userData.noShadow = true; scene.add(im); }
  // 이름 있는 산
  RG.pk.forEach((q, i) => { const x = q[2] / 10, z = q[3] / 10; if (x > -470 && x < 450 && z > -520 && z < 330) return; const h = q[1] / 10 * 1.15, rad = h * 2.5, m = mesh(new THREE.ConeGeometry(rad, h, 30, 6), mats.hill, x, h / 2 - .3, z), p = m.geometry.attributes.position; for (let j = 0; j < p.count; j++) { const X = p.getX(j), Y = p.getY(j), Z = p.getZ(j), a = Math.atan2(Z, X), f = 1 + .18 * Math.sin(a * 3 + i) + .1 * Math.sin(a * 7 + Y * .5); p.setXYZ(j, X * f, Y, Z * f); } m.geometry.computeVertexNormals(); m.userData.noShadow = true; });
}
function regionView() { if (!RGX) return; if (mv.on) mvExit(); stopTour(); sel = null; $('#cityCard').innerHTML = ''; document.body.classList.remove('csel'); document.querySelectorAll('#cityList button').forEach(b => b.setAttribute('aria-current', 'false')); userMoved = true; const nr = narrow(); flyTo([RGX.cx - 260, nr ? 5200 : 3300, RGX.cz + (nr ? 3600 : 2700)], [RGX.cx, 0, RGX.cz - 80], 2.2); }
function realLamps(dot) { const ps = []; D.rd.forEach(q => { if (q[0] === 3 || q[0] === 0) return; const p = PL(q, 2); let acc = 0; for (let i = 1; i < p.length; i++) { const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); for (let d = 6 - acc; d < L; d += 6) { const t = d / L; ps.push(p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, 1.3, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t); } acc = (acc + L) % 6; } });
  for (let a = 0; a < 360; a += 18) ps.push((BR + 6) * Math.cos(a * .01745), 1.2, (BR + 6) * Math.sin(a * .01745));
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); mats.lamp = new THREE.PointsMaterial({map: dot, color: '#ffd9a0', size: 2.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}); lampPts = new THREE.Points(q, mats.lamp); scene.add(lampPts); }
/* ---------- IoT 신경망: 센서 → 엣지 게이트웨이 → 시청 관제 허브 ---------- */
function buildNet(q, r) {
  const hub = new THREE.Vector3(HALL[0], HY, HALL[1]), GW = [];
  LM.forEach(l => { if (l.id !== 'hall') GW.push({p: new THREE.Vector3(l.p[0], l.y + 2.5, l.p[1]), c: col(l.c), lm: true}); });
  ZONES.forEach(z => { const p = zp(z, 24); GW.push({p: new THREE.Vector3(p[0], 9, p[1]), c: col(z.c)}); });
  if (RG) RG.adm.forEach((a, i) => { if (a[3]) GW.push({p: new THREE.Vector3(a[1] / 10, 12, a[2] / 10), c: col(['#3D8BFF', '#19C3E6', '#7FE8FF', '#5B9BFF'][i % 4])}); });
  if (D) [[-250, -160], [-120, 90], [150, 60], [230, -220], [-60, -330], [120, -120], [-330, -30], [300, 120]].forEach((a, i) => GW.push({p: new THREE.Vector3(a[0], 9, a[1]), c: col(['#3D8BFF', '#19C3E6', '#7FE8FF', '#5B9BFF'][i % 4])}));
  // 센서 노드
  const S = [], NS = COARSE ? 320 : 620; if (D) { const st = D.b.length / NS; for (let i = 0; i < NS; i++) { const b = D.b[(i * st) | 0], n = (b.length - 2) / 2; let x = 0, z = 0; for (let k = 0; k < n; k++) { x += b[2 + k * 2]; z += b[3 + k * 2]; } S.push(new THREE.Vector3(x / n / 10, b[0] / 10 + .3, z / n / 10)); } }
  if (RG) { const n2 = COARSE ? 160 : 380, st = RG.b.length / n2; for (let i = 0; i < n2; i++) { const b = RG.b[(i * st) | 0]; S.push(new THREE.Vector3(b[0] / 10, b[4] / 10 + .3, b[1] / 10)); } }
  if (!D) for (let i = 0; i < NS; i++) { const p = ring(r() * 360, RR - 30 + r() * 110); if (!blocked(p[0], p[1])) S.push(new THREE.Vector3(p[0], 2 + r() * 5, p[1])); }
  const lp = [], lt = [], lph = [], lsp = [], lc = [], pp = [], pc = [], pe = [], pph = [], psp = [], psz = [], pcl = []; let links = 0;
  const WH = col('#ffffff'), curve = (a, b, lift, c, seg, sp, pk, sz) => { const m = a.clone().lerp(b, .5); m.y = Math.max(a.y, b.y) + lift; const ph = r(); let prev = a; for (let i = 1; i <= seg; i++) { const t = i / seg, P = a.clone().lerp(m, t).lerp(m.clone().lerp(b, t), t); lp.push(prev.x, prev.y, prev.z, P.x, P.y, P.z); lt.push((i - 1) / seg, t); lph.push(ph, ph); lsp.push(sp, sp); lc.push(c.r, c.g, c.b, c.r, c.g, c.b); prev = P; }
    for (let k = 0; k < pk; k++) { pp.push(a.x, a.y, a.z); pc.push(m.x, m.y, m.z); pe.push(b.x, b.y, b.z); pph.push(ph + k / pk); psp.push(sp); psz.push(sz); const cc = c.clone().lerp(WH, .45); pcl.push(cc.r, cc.g, cc.b); } links++; };
  const node = (a, c, sz, sp) => { pp.push(a.x, a.y, a.z); pc.push(a.x, a.y, a.z); pe.push(a.x, a.y, a.z); pph.push(r()); psp.push(sp); psz.push(sz); pcl.push(c.r, c.g, c.b); };
  S.forEach((a, i) => { let g = GW[0], bd = 1e9; for (const w of GW) { const d = Math.hypot(w.p.x - a.x, w.p.z - a.z); if (d < bd) { bd = d; g = w; } } a.g = g; curve(a, g.p, 2 + bd * .16, g.c, 9, .22 + r() * .22, i % 2 ? 1 : 2, .9); node(a, g.c.clone().lerp(WH, .3), 1.5, .25 + r() * .5); });
  // 이웃 센서끼리 그물망
  S.forEach((a, i) => { let b1 = null, d1 = 1e9, b2 = null, d2 = 1e9; for (let j = 0; j < S.length; j++) { if (j === i) continue; const d = a.distanceToSquared(S[j]); if (d < d1) { d2 = d1; b2 = b1; d1 = d; b1 = S[j]; } else if (d < d2) { d2 = d; b2 = S[j]; } } [b1, b2].forEach((b, k) => { if (b && (k ? d2 : d1) < 1600 && (k === 0 || i % 2 === 0)) curve(a, b, .6, a.g.c.clone().multiplyScalar(.8), 3, .5 + r() * .4, 0, 0); }); });
  // 게이트웨이끼리, 게이트웨이 → 시청
  GW.forEach((g, i) => { let b = null, bd = 1e9; GW.forEach((w, j) => { if (j === i) return; const d = g.p.distanceTo(w.p); if (d < bd) { bd = d; b = w; } }); if (b) curve(g.p, b.p, 5 + bd * .08, g.c.clone().lerp(b.c, .5), 14, .3, 3, 1.5); const d = g.p.distanceTo(hub); if (!g.lm) curve(g.p, hub, Math.min(210, 14 + d * .26), g.c, 30, .16 + 6 / d, 7, 2.3); else curve(g.p, hub, Math.min(240, 22 + d * .34), g.c.clone().lerp(WH, .2), 30, .12 + 5 / d, 3, 1.7); node(g.p, g.c.clone().lerp(WH, .5), 6, .5);
    if (!g.lm) { const m = mesh(new THREE.OctahedronGeometry(1.3), new THREE.MeshBasicMaterial({color: g.c, wireframe: true, transparent: true, opacity: .9}), g.p.x, g.p.y, g.p.z, q); mesh(new THREE.OctahedronGeometry(.6), new THREE.MeshBasicMaterial({color: '#ffffff'}), 0, 0, 0, m); gwMesh.push(m); mesh(new THREE.CylinderGeometry(.06, .06, g.p.y, 5), new THREE.MeshBasicMaterial({color: g.c, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false}), g.p.x, g.p.y / 2, g.p.z, q); pulse(g.p.x, g.p.z, '#' + g.c.getHexString(), 10, .5, q); } });
  // 허브 코어: 위로 솟는 데이터와 자이로 링
  for (let i = 0; i < 60; i++) { const a = r() * 6.283, d = .3 + r() * 1.8, A = new THREE.Vector3(hub.x + Math.cos(a) * d, hub.y + 1, hub.z + Math.sin(a) * d), B = new THREE.Vector3(hub.x + Math.cos(a) * d * .2, hub.y + 46 + r() * 30, hub.z + Math.sin(a) * d * .2); pp.push(A.x, A.y, A.z); pc.push((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); pe.push(B.x, B.y, B.z); pph.push(r()); psp.push(.12 + r() * .14); psz.push(1.1 + r()); pcl.push(.6, .9, 1); }
  [[4.2, '#7FE8FF'], [5.3, '#3D8BFF'], [6.4, '#ffffff']].forEach((a, i) => { const m = mesh(new THREE.TorusGeometry(a[0], .05, 6, 90), new THREE.MeshBasicMaterial({color: a[1], transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false}), hub.x, hub.y + 4.5, hub.z, q); m.rotation.set(i * 1.1, i * .7, 0); coreRings.push(m); });
  mesh(new THREE.IcosahedronGeometry(1.5, 1), new THREE.MeshBasicMaterial({color: '#bfefff', wireframe: true, transparent: true, opacity: .8}), hub.x, hub.y + 4.5, hub.z, q); coreRings.push(q.children[q.children.length - 1]); mesh(new THREE.SphereGeometry(.8, 16, 12), new THREE.MeshBasicMaterial({color: '#ffffff'}), hub.x, hub.y + 4.5, hub.z, q);
  const fa = (g, n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)), lg = new THREE.BufferGeometry(); fa(lg, 'position', lp, 3); fa(lg, 'aT', lt, 1); fa(lg, 'aPh', lph, 1); fa(lg, 'aSp', lsp, 1); fa(lg, 'aCol', lc, 3);
  const lm = new THREE.ShaderMaterial({uniforms: netU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'attribute float aT;attribute float aPh;attribute float aSp;attribute vec3 aCol;varying float vT;varying float vPh;varying float vSp;varying vec3 vCol;void main(){vT=aT;vPh=aPh;vSp=aSp;vCol=aCol;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float uTime;uniform float uA;varying float vT;varying float vPh;varying float vSp;varying vec3 vCol;void main(){float d=fract(vPh+uTime*vSp-vT);float g=exp(-d*8.);gl_FragColor=vec4(vCol*(.4+g*2.4),(.12+g*.88)*uA);}'});
  const L = new THREE.LineSegments(lg, lm); L.frustumCulled = false; q.add(L);
  const pg = new THREE.BufferGeometry(); fa(pg, 'position', pp, 3); fa(pg, 'aC', pc, 3); fa(pg, 'aE', pe, 3); fa(pg, 'aPh', pph, 1); fa(pg, 'aSp', psp, 1); fa(pg, 'aSz', psz, 1); fa(pg, 'aCol', pcl, 3);
  const pm = new THREE.ShaderMaterial({uniforms: netU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'attribute vec3 aC;attribute vec3 aE;attribute vec3 aCol;attribute float aPh;attribute float aSp;attribute float aSz;uniform float uTime;uniform float uScale;varying vec3 vCol;varying float vF;void main(){float t=fract(uTime*aSp+aPh);vec3 p=mix(mix(position,aC,t),mix(aC,aE,t),t);vec4 mvp=modelViewMatrix*vec4(p,1.);gl_PointSize=min(64.,aSz*uScale/-mvp.z);vF=sin(3.14159*t);vCol=aCol;gl_Position=projectionMatrix*mvp;}',
    fragmentShader: 'uniform float uA;varying vec3 vCol;varying float vF;void main(){float r=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,r);a*=a;gl_FragColor=vec4(vCol*(1.+a*1.5),a*vF*uA);}'});
  const P = new THREE.Points(pg, pm); P.frustumCulled = false; q.add(P);
  netStat = `센서 ${S.length.toLocaleString()}개 · 엣지 게이트웨이 ${GW.length}곳 · 연결 ${links.toLocaleString()}줄`;
}
/* ---------- 메타버스 모드 ---------- */
const NICK = ['보람동주민', '세종러', '한솔산책', '나성커피', '도담이', '금강라이더', '호수러너', '새롬맘', '어진직장인', '반곡대학생', '소담캠퍼', '고운하늘', '아름별', '종촌댁', '다정이', '대평러', '해밀초보', '집현연구원'], SAY = ['이응다리 야경 보러 왔어요', 'BRT 금방 오네요', '호수공원 한 바퀴 돌까요', '쇼룸 구경하러 가는 중', '수목원 온실 따뜻해요', '시청 앞에서 만나요', '자전거는 아래층이에요', '오늘 공기 어때요?'];
function holoTex(l) { const c = document.createElement('canvas'); c.width = 320; c.height = 128; const t = new THREE.CanvasTexture(c); t.userData = {c, l}; drawHolo(t); return t; }
function drawHolo(t) { const {c, l} = t.userData, x = c.getContext('2d'); x.clearRect(0, 0, 320, 128); x.fillStyle = 'rgba(6,18,42,.78)'; x.strokeStyle = l.c; x.lineWidth = 3; x.beginPath(); x.moveTo(18, 6); x.lineTo(302, 6); x.quadraticCurveTo(314, 6, 314, 18); x.lineTo(314, 98); x.quadraticCurveTo(314, 110, 302, 110); x.lineTo(176, 110); x.lineTo(160, 124); x.lineTo(144, 110); x.lineTo(18, 110); x.quadraticCurveTo(6, 110, 6, 98); x.lineTo(6, 18); x.quadraticCurveTo(6, 6, 18, 6); x.closePath(); x.fill(); x.stroke();
  x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '800 30px "Pretendard Variable", sans-serif'; x.fillText(l.n, 160, 46); x.fillStyle = l.c; x.font = '700 22px "Pretendard Variable", sans-serif'; x.fillText(l.iot[0][0] + '  ' + l.iot[0][1](st), 160, 86); t.needsUpdate = true; }
function buildMeta(dot, r) {
  const q = grp('meta'); mv.pos = new THREE.Vector3(0, 0, BR + 7);
  // 내 아바타
  me = new THREE.Group(); const skin = new THREE.MeshStandardMaterial({color: '#19C3E6', roughness: .4, emissive: '#0a5a8a', emissiveIntensity: .6}); mesh(new THREE.CylinderGeometry(.17, .22, .52, 12), skin, 0, .3, 0, me); mesh(new THREE.SphereGeometry(.16, 14, 10), new THREE.MeshStandardMaterial({color: '#fff1e0', roughness: .6}), 0, .72, 0, me); mesh(new THREE.BoxGeometry(.3, .08, .12), new THREE.MeshBasicMaterial({color: '#0C419A'}), 0, .74, .13, me);
  meRing = flat(mesh(new THREE.RingGeometry(.34, .44, 32), new THREE.MeshBasicMaterial({color: '#7FE8FF', transparent: true, opacity: .9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false}), 0, .04, 0, me)); mesh(new THREE.ConeGeometry(.09, .16, 4), new THREE.MeshBasicMaterial({color: '#7FE8FF'}), 0, 1.12, 0, me).rotation.x = Math.PI; q.add(me);
  destRing = flat(mesh(new THREE.RingGeometry(.3, .42, 28), new THREE.MeshBasicMaterial({color: '#fff', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false}), 0, .06, 0, q));
  // 다른 방문객 (시뮬레이션)
  const N = 70; npcB = new THREE.InstancedMesh(new THREE.CylinderGeometry(.17, .22, .52, 8), new THREE.MeshStandardMaterial({roughness: .5}), N); npcH = new THREE.InstancedMesh(new THREE.SphereGeometry(.16, 10, 8), new THREE.MeshStandardMaterial({color: '#fff1e0', roughness: .6}), N); const cc = new THREE.Color(), anchors = LM.filter(l => !['brt', 'asm', 's51'].includes(l.id));
  for (let i = 0; i < N; i++) { const onB = i < 22, a = anchors[i % anchors.length], o = {i, onB, ang: r() * 6.283, sp: (r() < .5 ? 1 : -1) * (.04 + r() * .05), hx: onB ? 0 : a.p[0] + 5 + (r() - .5) * 16, hz: onB ? 0 : a.p[1] + 5 + (r() - .5) * 16, x: 0, z: 0, tx: 0, tz: 0, v: .8 + r() * 1.2, name: NICK[i % NICK.length] + (i >= NICK.length ? (i / NICK.length | 0) + 1 : '')}; o.x = o.tx = o.hx; o.z = o.tz = o.hz; npcs.push(o); npcB.setColorAt(i, cc.setHSL(.5 + r() * .22, .7, .55)); }
  q.add(npcB, npcH); npcB.frustumCulled = npcH.frustumCulled = false;
  // 포털과 홀로그램 안내판
  const pm = new THREE.MeshBasicMaterial({color: '#7FE8FF', transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false}), pd = new THREE.MeshBasicMaterial({color: '#19C3E6', transparent: true, opacity: .22, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false});
  const addPortal = (l, x, z, act, label) => { const gq = new THREE.Group(); gq.position.set(x, 0, z); mesh(new THREE.TorusGeometry(1.1, .07, 8, 40), pm, 0, 1.25, 0, gq); mesh(new THREE.CircleGeometry(1.05, 32), pd, 0, 1.25, 0, gq); flat(mesh(new THREE.RingGeometry(1.2, 1.5, 32), pd, 0, .05, 0, gq)); q.add(gq); portals.push({l, x, z, g: gq, act, label}); };
  LM.forEach(l => { if (l.id === 'brt') return; addPortal(l, l.p[0] + (l.id === 'bridge' ? 0 : 5), l.p[1] + (l.id === 'bridge' ? BR + 4 : 5), null, l.n); const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: holoTex(l), transparent: true, depthWrite: false, fog: false})); sp.scale.set(7.5, 3, 1); sp.position.set(l.p[0] + (l.id === 'bridge' ? 0 : 5), 5.2, l.p[1] + (l.id === 'bridge' ? BR + 4 : 5)); q.add(sp); holos.push(sp); });
  const show = {id: 'show', n: '메타인테리어 쇼룸', c: '#7FE8FF', iot: [['입장', () => '매장 워크스루']]}; addPortal(show, 9, BR + 9, 'tour', '메타인테리어 쇼룸'); { const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: holoTex(show), transparent: true, depthWrite: false, fog: false})); sp.scale.set(7.5, 3, 1); sp.position.set(9, 5.2, BR + 9); q.add(sp); holos.push(sp); }
  q.visible = false;
}
function mvEnter() { if (mv.on) return; mv.on = true; stopTour(); sel = null; $('#cityCard').innerHTML = ''; document.body.classList.remove('csel'); document.body.classList.add('cmv'); G.meta.visible = true; ctl.autoRotate = false; ctl.enablePan = false; ctl.minDistance = 2.5; ctl.maxDistance = 70; ctl.maxPolarAngle = 1.5; cam.near = .25; cam.updateProjectionMatrix(); userMoved = true;
  flyTo([mv.pos.x - 3, mv.pos.y + 4.2, mv.pos.z + 9.5], [mv.pos.x, mv.pos.y + .9, mv.pos.z], 1.6); if (!mapImg && mats.ground.map) { mapImg = document.createElement('canvas'); mapImg.width = mapImg.height = 320; mapImg.getContext('2d').drawImage(mats.ground.map.image, 0, 0, 320, 320); } holos.forEach(h => drawHolo(h.material.map)); }
function mvExit() { if (!mv.on) return; mv.on = false; mv.dest = null; mv.keys = {}; document.body.classList.remove('cmv', 'csel'); $('#cityCard').innerHTML = ''; G.meta.visible = false; ctl.enablePan = true; ctl.minDistance = 24; ctl.maxDistance = 5600; ctl.maxPolarAngle = 1.4; cam.near = 1; cam.updateProjectionMatrix(); $('#mvPrompt').hidden = true; mvTags.forEach(t => t.style.display = 'none'); const hq = home(); flyTo(hq.p, hq.t, 1.6); }
function mvAct() { const p = mv.near; if (!p) return; if (p.act === 'tour') { mvExit(); window.metaSite && window.metaSite.enterTour && window.metaSite.enterTour(2); return; } select(p.l.id, true); }
function mvFrame(dt) {
  const k = mv.keys, f = V.copy(ctl.target).sub(cam.position).setY(0).normalize(), fx = f.x, fz = f.z; let dx = 0, dz = 0; const fw = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0), sd = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0);
  if ((fw || sd) && fly) fly = null;
  if (fw || sd) { dx = fx * fw - fz * sd; dz = fz * fw + fx * sd; mv.dest = null; } else if (mv.dest) { dx = mv.dest.x - mv.pos.x; dz = mv.dest.z - mv.pos.z; if (Math.hypot(dx, dz) < .25) { mv.dest = null; dx = dz = 0; } }
  const L = Math.hypot(dx, dz), spd = k.shift ? 22 : 9; if (!mv.vel) mv.vel = new THREE.Vector3(); let vx = 0, vz = 0; if (L > 0 && !fly) { const q = mv.dest ? Math.min(spd, L * 5 + .6) : spd; vx = dx / L * q; vz = dz / L * q; }
  const ka = RM ? 1 : 1 - Math.exp(-dt * (L > 0 ? 8 : 11)); mv.vel.x += (vx - mv.vel.x) * ka; mv.vel.z += (vz - mv.vel.z) * ka; const vs = Math.hypot(mv.vel.x, mv.vel.z);
  if (vs > .02) { mv.pos.x = Math.max(-440, Math.min(440, mv.pos.x + mv.vel.x * dt)); mv.pos.z = Math.max(-510, Math.min(330, mv.pos.z + mv.vel.z * dt)); const da = ((Math.atan2(mv.vel.x, mv.vel.z) - me.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI; me.rotation.y += da * (RM ? 1 : 1 - Math.exp(-dt * 12)); }
  const onDeck = Math.abs(Math.hypot(mv.pos.x - BC[0], mv.pos.z - BC[1]) - BR) < 1.45, ty = onDeck ? 3.56 : 0, oy = mv.pos.y; mv.pos.y += (ty - oy) * Math.min(1, dt * 8);
  me.position.copy(mv.pos); me.position.y += Math.abs(Math.sin(T * 11)) * Math.min(.07, vs * .008); me.rotation.x = Math.min(.16, vs * .011); meRing.rotation.z = T; if (!fly) { V.set(mv.pos.x, mv.pos.y + .9, mv.pos.z).sub(ctl.target).multiplyScalar(RM ? 1 : 1 - Math.exp(-dt * 9)); ctl.target.add(V); cam.position.add(V); }
  destRing.material.opacity = mv.dest ? .5 + .3 * Math.sin(T * 8) : 0; if (mv.dest) destRing.position.set(mv.dest.x, .07, mv.dest.z);
  // 방문객
  npcs.forEach(o => { let y = 0; if (o.onB) { const a = o.ang + T * o.sp; o.x = BC[0] + (BR + (o.i % 5 - 2) * .4) * Math.cos(a); o.z = BC[1] + (BR + (o.i % 5 - 2) * .4) * Math.sin(a); y = 3.56; } else { const ddx = o.tx - o.x, ddz = o.tz - o.z, d = Math.hypot(ddx, ddz); if (d < .3) { o.tx = o.hx + (Math.sin(o.i * 12.9 + T * .11) * 9); o.tz = o.hz + (Math.cos(o.i * 7.7 + T * .13) * 9); } else { o.x += ddx / d * o.v * dt; o.z += ddz / d * o.v * dt; } }
    M4.compose(V.set(o.x, y + .3, o.z), Q.identity(), S1.set(1, 1, 1)); npcB.setMatrixAt(o.i, M4); M4.compose(V.set(o.x, y + .72, o.z), Q.identity(), S1.set(1, 1, 1)); npcH.setMatrixAt(o.i, M4); o.y = y; }); npcB.instanceMatrix.needsUpdate = npcH.instanceMatrix.needsUpdate = true;
  // 포털
  let near = null, nd2 = 4.2; portals.forEach(p => { p.g.children[0].rotation.y = p.g.children[1].rotation.y = T * .9; const d = Math.hypot(p.x - mv.pos.x, p.z - mv.pos.z); if (d < nd2) { nd2 = d; near = p; } });
  if (near !== mv.near) { mv.near = near; const pr = $('#mvPrompt'); pr.hidden = !near; if (near) pr.firstElementChild.textContent = near.label; }
  // 이름표와 말풍선
  if (T > chatAt) { chatAt = T + 4.5; const c = npcs.filter(o => Math.hypot(o.x - mv.pos.x, o.z - mv.pos.z) < 26); chatI = c.length ? c[Math.random() * c.length | 0].i : -1; chatMsg = SAY[Math.random() * SAY.length | 0]; }
  const w = host.clientWidth, hgt = host.clientHeight, list = npcs.map(o => [Math.hypot(o.x - mv.pos.x, o.z - mv.pos.z), o]).filter(a => a[0] < 30).sort((a, b) => a[0] - b[0]).slice(0, 7);
  mvTags.forEach((el, i) => { const it = i === 0 ? {x: mv.pos.x, z: mv.pos.z, y: mv.pos.y, name: '나', me: 1} : list[i - 1] && list[i - 1][1]; if (!it) { el.style.display = 'none'; return; } V.set(it.x, it.y + 1.25, it.z).project(cam); if (V.z > 1 || Math.abs(V.x) > 1 || Math.abs(V.y) > 1) { el.style.display = 'none'; return; }
    el.style.display = ''; el.style.transform = `translate(${((V.x + 1) / 2 * w).toFixed(1)}px,${((1 - V.y) / 2 * hgt).toFixed(1)}px) translate(-50%,-100%)`; const say = !it.me && it.i === chatI && T < chatAt - 1 ? chatMsg : ''; const key = it.name + '|' + say; if (el.dataset.k !== key) { el.dataset.k = key; el.className = 'mvtag' + (it.me ? ' me' : ''); el.innerHTML = (say ? `<em>${say}</em>` : '') + `<span>${it.name}</span>`; } });
  // 미니맵
  if (((T * 8) | 0) !== mvFrame.t) { mvFrame.t = (T * 8) | 0; const cv = $('#mvMap'), x = cv.getContext('2d'), S = 320, kx = S / (D ? GS : 800), ox = D ? GX : -400, oz = D ? GZ : -400; x.clearRect(0, 0, S, S); if (mapImg) { x.globalAlpha = .85; x.drawImage(mapImg, 0, 0); x.globalAlpha = 1; } x.fillStyle = 'rgba(4,12,30,.35)'; x.fillRect(0, 0, S, S);
    LM.forEach(l => { x.fillStyle = l.c; x.beginPath(); x.arc((l.p[0] - ox) * kx, (l.p[1] - oz) * kx, 4, 0, 7); x.fill(); }); const px = (mv.pos.x - ox) * kx, pz = (mv.pos.z - oz) * kx; x.strokeStyle = '#fff'; x.lineWidth = 2; x.fillStyle = '#19C3E6'; x.beginPath(); x.arc(px, pz, 7, 0, 7); x.fill(); x.stroke(); x.strokeStyle = 'rgba(127,232,255,.7)'; x.beginPath(); x.arc(px, pz, 14 + 4 * Math.sin(T * 4), 0, 7); x.stroke(); }
}
function build() {
  const dot = dotTex(), r = rng(21);
  // 하늘
  sky = mesh(new THREE.SphereGeometry(1100, 24, 14), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {top: {value: col('#0a0820')}, bot: {value: col('#4FB4E6')}, mid: {value: col('#1560C0')}},
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 top,bot,mid;varying vec3 p;void main(){float h=normalize(p).y;vec3 c=mix(bot,mid,smoothstep(-.02,.16,h));c=mix(c,top,smoothstep(.1,.6,h));gl_FragColor=linearToOutputTexel(vec4(c,1.));}'}));
  { const n = 500, ps = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = r() * 6.283, e = .12 + r() * 1.3; ps.set([900 * Math.cos(a) * Math.cos(e), 900 * Math.sin(e), 900 * Math.sin(a) * Math.cos(e)], i * 3); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(ps, 3)); starPts = new THREE.Points(q, new THREE.PointsMaterial({color: '#fff', size: 2.2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false})); scene.add(starPts); }
  hemi = new THREE.HemisphereLight('#bcd', '#343', .6); scene.add(hemi); amb = new THREE.AmbientLight('#fff', .25); scene.add(amb); sun = new THREE.DirectionalLight('#fff', 1); scene.add(sun);
  if (!D) {
  // 지면
  mats.ground = new THREE.MeshStandardMaterial({map: mapTex(), emissiveMap: glowTex(), emissive: '#ffffff', roughness: 1, metalness: 0});
  ground = flat(mesh(new THREE.PlaneGeometry(800, 800), mats.ground));
  mats.far = new THREE.MeshBasicMaterial({color: '#20203a'}); flat(mesh(new THREE.CircleGeometry(1500, 48), mats.far, 0, -.3, 0));
  // 금강
  { const ps = [], ix = []; let i = 0; for (let X = -400; X <= 400; X += 5, i++) { ps.push(X, .14, rz(X) - RW, X, .14, rz(X) + RW); if (X > -400) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); const uv = []; for (let k = 0; k < ps.length; k += 3) uv.push(ps[k] / 9, ps[k + 2] / 9); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix); q.computeVertexNormals();
    wN = waterN(); mats.water = new THREE.MeshStandardMaterial({color: '#31407a', roughness: .16, metalness: .9, normalMap: wN, normalScale: new THREE.Vector2(.13, .13)}); river = mesh(q, mats.water);
    lakeM = flat(mesh(new THREE.CircleGeometry(1, 48), mats.water, P_LAKE[0], .16, P_LAKE[1])); lakeM.scale.set(19, 12, 1);
    mesh(new THREE.CylinderGeometry(2.4, 2.6, .5, 24), new THREE.MeshStandardMaterial({color: '#e9e4f5', roughness: .6}), P_LAKE[0] + 3, .3, P_LAKE[1] + 1); }
  // 산
  mats.hill = new THREE.MeshStandardMaterial({color: '#4d7a55', roughness: 1});
  MOUNT.forEach((q, i) => { const m = mesh(new THREE.ConeGeometry(q[2], q[3], 40, 10), mats.hill, q[0], q[3] / 2 - .2, q[1]); m.rotation.y = i; const p = m.geometry.attributes.position; for (let j = 0; j < p.count; j++) { const X = p.getX(j), Y = p.getY(j), Z = p.getZ(j), a = Math.atan2(Z, X), f = 1 + .16 * Math.sin(a * 3 + i) + .09 * Math.sin(a * 7 + Y * .6) + .05 * Math.sin(a * 13 + Y); p.setXYZ(j, X * f, Y * (1 - .12 * Math.cos(a * 2 + i)) + .5 * Math.sin(a * 5 + Y), Z * f); } m.geometry.computeVertexNormals();
    mesh(new THREE.ConeGeometry(q[2] * .55, q[3] * .7, 24, 4), mats.hill, q[0] + q[2] * .5, q[3] * .33, q[1] + q[2] * .3).rotation.y = i * 2; });
  // 나무
  { const n = 620, tm = new THREE.InstancedMesh(new THREE.SphereGeometry(1.25, 7, 5), new THREE.MeshStandardMaterial({roughness: 1}), n); let k = 0, guard = 0; const cc = new THREE.Color();
    while (k < n && guard++ < 9000) { const a = r() * 6.283, d = Math.sqrt(r()) * 90, x = C.x + d * Math.cos(a), z = C.z + d * Math.sin(a); if (Math.abs(z - rz(x)) < RW + 2 || Math.hypot((x - P_LAKE[0]) / 20, (z - P_LAKE[1]) / 13) < 1 || Math.hypot(x - P_ARB[0], z - P_ARB[1]) < 8 || Math.hypot(x - P_ASM[0], z - P_ASM[1]) < 10) continue;
      const s = .6 + r() * .9; M4.compose(V.set(x, 1.3 * s, z), Q.identity(), S1.set(s * (.8 + r() * .4), s * (1.1 + r() * .5), s * (.8 + r() * .4))); tm.setMatrixAt(k, M4); tm.setColorAt(k, cc.setHSL(.3 + r() * .08, .4, .3 + r() * .14)); k++; } tm.count = k; scene.add(tm); mats.tree = tm.material; }
  // 건물
  { const ft = facade(); mats.bSide = new THREE.MeshStandardMaterial({roughness: .62, metalness: .08, map: ft[0], emissiveMap: ft[1], emissive: '#ffffff'});
    mats.bSide.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_INSTANCING\n vUv = uv * vec2(max(1., floor(length(instanceMatrix[0].xyz) / .62 + .5)), max(1., floor(length(instanceMatrix[1].xyz) / .32 + .5))) / 8. + vec2(floor(instanceMatrix[3].x) * .125, floor(instanceMatrix[3].z) * .125);\n#endif'); }; mats.bTop = new THREE.MeshStandardMaterial({roughness: .9, color: '#c9c6d6'});
    const list = []; for (let rr = RR - 40; rr <= RR + 92; rr += 13) { const da = 9 / rr; for (let a = 0; a < Math.PI * 2 - da * .5; a += da) { const am = a + da / 2 + (r() - .5) * da * .2, deg = (am * 180 / Math.PI + 360) % 360, x = C.x + rr * Math.cos(am), z = C.z - rr * Math.sin(am);
      if (rr < RR - 4 && !(deg > 200 && deg < 340 && z > rz(x) + RW + 6) && !(rr > RR - 16 && deg > 165 && deg < 200)) continue; if (blocked(x, z) || r() < .1) continue; if (deg > 108 && deg < 168 && rr < RR + 4) continue;
      const zi = zoneOf(deg), out = (rr - RR) / 92, h = r() < .16 ? 1 + r() : (2.4 + r() * 5.2) * (1 - .35 * Math.max(0, out)) * (zi === 1 || zi === 2 ? 1.15 : 1);
      list.push({x: x + (r() - .5) * 2, z: z + (r() - .5) * 2, h, w: 4.2 + r() * 2.6, d: 2 + r() * 1.4, ry: am + Math.PI / 2 + (r() < .25 ? Math.PI / 2 : 0), zi}); if (r() < .45) list.push({x: x + 3.4 * Math.cos(am), z: z - 3.4 * Math.sin(am), h: h * (.6 + r() * .5), w: 3.6 + r() * 2, d: 1.9 + r(), ry: am + Math.PI / 2, zi}); } }
    bldM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), [mats.bSide, mats.bSide, mats.bTop, mats.bTop, mats.bSide, mats.bSide], list.length); const cc = new THREE.Color(), base = col('#d6d2e4');
    list.forEach((b, i) => { M4.compose(V.set(b.x, b.h / 2, b.z), Q.setFromAxisAngle(E1.set(0, 1, 0), b.ry), S1.set(b.w, b.h, b.d)); bldM.setMatrixAt(i, M4); bldM.setColorAt(i, cc.copy(base).lerp(col(ZONES[b.zi].c), .1 + r() * .1).multiplyScalar(.82 + r() * .18)); }); scene.add(bldM); }
  // BRT 링
  mats.road = new THREE.MeshStandardMaterial({color: '#35324a', roughness: .9}); flat(mesh(new THREE.RingGeometry(RR - 1.3, RR + 1.3, 200), mats.road, C.x, .22, C.z));
  mats.brt = new THREE.MeshBasicMaterial({color: '#FF9A3C'}); flat(mesh(new THREE.TorusGeometry(RR, .13, 4, 240), mats.brt, C.x, .42, C.z));
  [1, -1].forEach(sg => { let bx = sg * 100; for (let i = 0; i < 30; i++) { const z = rz(bx); bx = sg * Math.sqrt(Math.max(0, RR * RR - (z - C.z) ** 2)); } const m = mesh(new THREE.BoxGeometry(3.4, .5, RW * 2 + 8), mats.bTop, bx, 1.1, rz(bx)); m.rotation.y = sg * -.12;
    for (let j = -1; j <= 1; j += 2) mesh(new THREE.CylinderGeometry(.18, .5, 9, 6), mats.bTop, bx, 5, rz(bx) + j * 6); });
  } else { buildReal(dot, r); if (RG) buildRegion(dot, r); }
  // 이응다리
  { const b = grp('bridge'); b.position.set(BC[0], 0, BC[1]); const deck = new THREE.MeshStandardMaterial({color: '#dcd8ea', roughness: .7, side: THREE.DoubleSide});
    flat(mesh(new THREE.RingGeometry(BR - 1.35, BR + 1.35, 160), deck, 0, 3.5, 0, b)); flat(mesh(new THREE.RingGeometry(BR - .95, BR + .95, 160), new THREE.MeshStandardMaterial({color: '#8f8aa8', roughness: .8, side: THREE.DoubleSide}), 0, 2.5, 0, b));
    mats.truss = new THREE.MeshBasicMaterial({color: '#CFE4FF', wireframe: true, transparent: true, opacity: .6}); mesh(new THREE.CylinderGeometry(BR + 1, BR + 1, 1, 110, 1, true), mats.truss, 0, 3, 0, b); mesh(new THREE.CylinderGeometry(BR - 1, BR - 1, 1, 110, 1, true), mats.truss, 0, 3, 0, b);
    for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; mesh(new THREE.CylinderGeometry(.28, .34, 2.6, 6), deck, BR * Math.cos(a), 1.3, BR * Math.sin(a), b); }
    mats.led = new THREE.MeshBasicMaterial({vertexColors: true}); [BR + 1.42, BR - 1.42].forEach(q => flat(mesh(gradRing(new THREE.TorusGeometry(q, .1, 5, 220), 3), mats.led, 0, 3.72, 0, b))); flat(mesh(gradRing(new THREE.TorusGeometry(BR + 1.05, .07, 4, 220), 3), mats.led, 0, 2.5, 0, b));
    mats.ledGlow = new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide}); flat(mesh(gradRing(new THREE.RingGeometry(BR - 3.4, BR + 4, 160, 1), 3), mats.ledGlow, 0, .2, 0, b));
    // 북측 전망대, 남측 광장, 진입로
    const tw = mesh(new THREE.CylinderGeometry(.35, .5, 7.5, 8), deck, 0, 3.75, -BR - 5, b); mesh(new THREE.CylinderGeometry(1.6, 1.2, .5, 16), deck, 0, 7.6, -BR - 5, b); mats.beacon = new THREE.MeshBasicMaterial({color: '#2F8BFF'}); mesh(new THREE.SphereGeometry(.3, 8, 6), mats.beacon, 0, 8.2, -BR - 5, b);
    mesh(new THREE.CylinderGeometry(6.5, 6.5, .3, 32), new THREE.MeshStandardMaterial({color: '#cfcbe0', roughness: .9}), 0, .3, BR + 6.5, b);
    [[0, BR + 3.6, 0], [0, -BR - 3.6, 0]].forEach(q => { const m = mesh(new THREE.BoxGeometry(2.2, .25, 6.5), deck, q[0], 1.9, q[1], b); m.rotation.x = Math.sign(q[1]) * -.5; }); }
  if (!D) {
  // 세종시청 (관제 허브)
  { const h = grp('hall'); h.position.set(HALL[0], 0, HALL[1]); h.rotation.y = .2; h.scale.setScalar(1.3); const wall = new THREE.MeshStandardMaterial({color: '#ece8f6', roughness: .6}); mats.glass = new THREE.MeshStandardMaterial({color: '#24407A', roughness: .2, metalness: .5, emissive: '#ffcf9a', emissiveIntensity: .6});
    [[14, 1, 8, 0, 0], [12.6, 1.1, 7, .6, 1.5], [11, 1, 6.4, -.5, 3.1], [9, 1, 5.4, .4, 4.6]].forEach((q, i) => { mesh(new THREE.BoxGeometry(q[0], q[1], q[2]), wall, q[3], q[4] + .5, 0, h); mesh(new THREE.BoxGeometry(q[0] - 1.2, .5, q[2] - .8), mats.glass, q[3], q[4] + 1.25, 0, h); });
    mats.hub = new THREE.MeshBasicMaterial({color: '#19C3E6'}); const tr = flat(mesh(new THREE.TorusGeometry(2.6, .14, 6, 48), mats.hub, 0, 6.3, 0, h)); G.hubRing = tr;
    mats.beam = new THREE.MeshBasicMaterial({color: '#6FD8FF', transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide}); mesh(new THREE.CylinderGeometry(.25, 1.6, 90, 16, 1, true), mats.beam, 0, 51, 0, h);
    mesh(new THREE.SphereGeometry(2.2, 14, 8, 0, 6.283, 0, 1.57), new THREE.MeshBasicMaterial({color: '#9FE8FF', wireframe: true, transparent: true, opacity: .5}), 0, 6.1, 0, h);
    mesh(new THREE.BoxGeometry(18, .2, 5), new THREE.MeshStandardMaterial({color: '#cfcbe0', roughness: .9}), 0, .2, 7.5, h); }
  // 정부세종청사
  { const n = 50, pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push(ring(114 + 50 * t, RR - 13 + 6.5 * Math.sin(t * Math.PI * 5.2))); }
    const body = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), [mats.bSide, mats.bSide, mats.bTop, mats.bTop, mats.bSide, mats.bSide], n), roof = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({color: '#5fb866', roughness: 1}), n);
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) + .5, ry = -Math.atan2(b[1] - a[1], b[0] - a[0]); Q.setFromAxisAngle(E1.set(0, 1, 0), ry);
      M4.compose(V.set((a[0] + b[0]) / 2, 1.5, (a[1] + b[1]) / 2), Q, S1.set(L, 3, 3)); body.setMatrixAt(i, M4); body.setColorAt(i, col('#e2def0')); M4.compose(V.set((a[0] + b[0]) / 2, 3.12, (a[1] + b[1]) / 2), Q, S1.set(L, .24, 2.5)); roof.setMatrixAt(i, M4); }
    scene.add(body, roof); const t = ring(141, RR - 26); mesh(new THREE.BoxGeometry(4.4, 9, 4.4), mats.bSide, t[0], 4.5, t[1]).rotation.y = .5; }
  // 도서관, 대통령기록관, 수목원 온실
  { const w = new THREE.MeshStandardMaterial({color: '#efeaf8', roughness: .5}); mesh(new THREE.BoxGeometry(8, 1.6, 4.4), mats.glass, P_LIB[0], .9, P_LIB[1]).rotation.y = .5;
    [-1, 1].forEach(sg => { const m = mesh(new THREE.BoxGeometry(4.6, .35, 5), w, P_LIB[0] + sg * 2 * Math.cos(.5), 2.3, P_LIB[1] - sg * 2 * Math.sin(.5)); m.rotation.set(0, .5, sg * .26); });
    mesh(new THREE.BoxGeometry(3.4, 3.4, 3.4), mats.glass, P_LIB[0] - 11, 1.8, P_LIB[1] - 12).rotation.y = .3;
    mats.dome = new THREE.MeshStandardMaterial({color: '#cfeeff', roughness: .1, metalness: .3, transparent: true, opacity: .72, emissive: '#ffe2a8', emissiveIntensity: .5});
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + .4, m = mesh(new THREE.SphereGeometry(1, 20, 10, 0, 6.283, 0, 1.57), mats.dome, P_ARB[0] + 3.2 * Math.cos(a), 0, P_ARB[1] + 3.2 * Math.sin(a)); m.scale.set(4.2, 3.2 + (i === 0), 2.6); m.rotation.y = -a; } }
  } else { const h = grp('hall'); h.position.set(HALL[0], HY - 6.3, HALL[1]); mats.hub = new THREE.MeshBasicMaterial({color: '#19C3E6'}); G.hubRing = flat(mesh(new THREE.TorusGeometry(2.6, .14, 6, 48), mats.hub, 0, 6.3, 0, h));
    mats.beam = new THREE.MeshBasicMaterial({color: '#6FD8FF', transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide}); mesh(new THREE.CylinderGeometry(.25, 1.6, 90, 16, 1, true), mats.beam, 0, 51, 0, h);
    mesh(new THREE.SphereGeometry(2.2, 14, 8, 0, 6.283, 0, 1.57), new THREE.MeshBasicMaterial({color: '#9FE8FF', wireframe: true, transparent: true, opacity: .5}), 0, 6.1, 0, h);
    mats.glass = new THREE.MeshStandardMaterial({color: '#24407A', roughness: .2, metalness: .5, emissive: '#ffcf9a', emissiveIntensity: .6}); mats.dome = new THREE.MeshStandardMaterial({color: '#cfeeff', transparent: true, opacity: .7, emissive: '#ffe2a8'}); }
  // 국회세종의사당 예정지 (윤곽)
  { const q = grp('asm'); q.position.set(P_ASM[0], 0, P_ASM[1]); const e = new THREE.EdgesGeometry(new THREE.BoxGeometry(13, 4, 8)); const l = new THREE.LineSegments(e, new THREE.LineDashedMaterial({color: '#FFD166', dashSize: .8, gapSize: .5, transparent: true, opacity: .9})); l.computeLineDistances(); l.position.y = 2.1; q.add(l);
    mats.ghost = new THREE.MeshBasicMaterial({color: '#FFD166', transparent: true, opacity: .08, depthWrite: false}); mesh(new THREE.BoxGeometry(13, 4, 8), mats.ghost, 0, 2.1, 0, q); const d = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.SphereGeometry(3, 10, 5, 0, 6.283, 0, 1.57)), l.material); d.computeLineDistances(); d.position.y = 4.1; q.add(d); }
  // 5-1 스마트시티
  { const q = grp('s51'); q.position.set(P_S51[0], 0, P_S51[1]); mats.s51 = new THREE.MeshStandardMaterial({color: '#dff6f4', roughness: .4, emissive: '#36D6C8', emissiveIntensity: .25}); mats.s51e = new THREE.LineBasicMaterial({color: '#36D6C8', transparent: true, opacity: .9});
    for (let i = 0; i < 16; i++) { const a = i * 2.4, d = 3 + (i % 5) * 3.1, h = 2 + (i * 7 % 6) * 1.1, gq = new THREE.BoxGeometry(2.6, h, 2.6), m = mesh(gq, mats.s51, d * Math.cos(a), h / 2, d * Math.sin(a), q); m.rotation.y = a; const e = new THREE.LineSegments(new THREE.EdgesGeometry(gq), mats.s51e); m.add(e); }
    flat(mesh(new THREE.RingGeometry(17.4, 17.8, 6), new THREE.MeshBasicMaterial({color: '#36D6C8', side: THREE.DoubleSide, transparent: true, opacity: .8}), 0, .35, 0, q)); }
  // 메타 스퀘어 (가상)
  { const q = grp('msq'); q.position.set(P_MSQ[0], 0, P_MSQ[1]); q.rotation.y = .4; mats.msq = new THREE.MeshBasicMaterial({vertexColors: true});
    for (let i = 0; i < 7; i++) { const w = 8 - (i > 4 ? (i - 4) * 1.2 : 0); mesh(new THREE.BoxGeometry(w, 1, w * .8), mats.glass, 0, .6 + i * 1.15, 0, q); const t = flat(mesh(new THREE.TorusGeometry(w * .62, .09, 4, 4), new THREE.MeshBasicMaterial({color: col('#1E5BFF').lerp(col(i < 4 ? '#2F8BFF' : '#19C3E6'), i < 4 ? i / 3 : (i - 3) / 3)}), 0, 1.15 + i * 1.15, 0, q)); t.rotation.z = Math.PI / 4; t.scale.set(1, .8, 1); } }
  if (!D) {
  // 가로등
  { const ps = []; for (let a = 0; a < 360; a += 2.5) { const p = ring(a, RR + 1.8); ps.push(p[0], 1.3, p[1]); } for (let X = -190; X <= 190; X += 7) ps.push(X, 1.3, rz(X) + RW + 13.5); for (let a = 0; a < 360; a += 18) { ps.push(BC[0] + (BR + 6) * Math.cos(a * .01745), 1.2, BC[1] + (BR + 6) * Math.sin(a * .01745)); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); mats.lamp = new THREE.PointsMaterial({map: dot, color: '#ffd9a0', size: 3.2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}); lampPts = new THREE.Points(q, mats.lamp); scene.add(lampPts); }
  } else { realLamps(dot); }
  { const n = 230, gq = new THREE.BufferGeometry(), cs = new Float32Array(n * 3); gq.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    for (let i = 0; i < n; i++) { const d = i % 2 ? 1 : -1, road = i < 190 ? 0 : 1; carData.push({d, road, a: r() * 360, s: .9 + r() * .9}); const o = d > 0 ? [1, .95, .82] : [1, .22, .16]; cs.set(o, i * 3); } gq.setAttribute('color', new THREE.BufferAttribute(cs, 3));
    carPts = new THREE.Points(gq, new THREE.PointsMaterial({map: dot, vertexColors: true, size: 1.7, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); carPts.frustumCulled = false; scene.add(carPts);
    sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({map: dot, color: '#ffb070', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false})); sunGlow.scale.set(520, 520, 1); scene.add(sunGlow); }
  /* ----- IoT 레이어 ----- */
  // 관제 연결
  { const q = grp('hub'), pk = []; LM.filter(l => l.id !== 'hall').forEach((l, i) => { const a = new THREE.Vector3(l.p[0], l.y - 1, l.p[1]), b = new THREE.Vector3(HALL[0], HY, HALL[1]), d = a.distanceTo(b), c = new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, .5).setY(Math.min(230, 12 + d * .3)), b);
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(56)), new THREE.LineBasicMaterial({color: l.c, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false})); q.add(line); arcs.push({c, l, line, n: 5, sp: 26 / d * (.8 + i % 3 * .2)}); for (let k = 0; k < 5; k++) pk.push(l.c); });
    const gq = new THREE.BufferGeometry(); gq.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pk.length * 3), 3)); const cs = new Float32Array(pk.length * 3); pk.forEach((h, i) => { const o = col(h).lerp(col('#fff'), .35); cs.set([o.r, o.g, o.b], i * 3); }); gq.setAttribute('color', new THREE.BufferAttribute(cs, 3));
    pkPts = new THREE.Points(gq, new THREE.PointsMaterial({map: dot, vertexColors: true, size: 4.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); pkPts.frustumCulled = false; q.add(pkPts); pulse(HALL[0], HALL[1], '#19C3E6', 16, .6, q); pulse(HALL[0], HALL[1], '#2F8BFF', 11, .6, q); buildNet(q, r); }
  // 교통
  { const q = grp('move'); busM = new THREE.InstancedMesh(new THREE.BoxGeometry(3.2, 1, 1.1), new THREE.MeshBasicMaterial({color: '#FFC27A'}), 16); q.add(busM); for (const p of (D ? stops() : Array.from({length: 10}, (_, i) => ring(12 + i * 36, RR + 3.2)))) { mesh(new THREE.CylinderGeometry(.7, .7, .5, 10), new THREE.MeshBasicMaterial({color: '#FF9A3C'}), p[0], .5, p[1], q); pulse(p[0], p[1], '#FF9A3C', 6, .5, q); } }
  // 보행
  { const q = grp('walk'), n = 150, gq = new THREE.BufferGeometry(); gq.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); for (let i = 0; i < n; i++) pplData.push(i < 96 ? {t: 0, a: r() * 6.283, s: (r() < .5 ? 1 : -1) * (.035 + r() * .03), o: (r() - .5) * 1.8} : {t: 1, x: (D ? PARK[0] : C.x) + (r() - .5) * 110, z: (D ? PARK[1] : C.z + 10) + (r() - .5) * 60, a: r() * 6.283, s: .4 + r()});
    pplPts = new THREE.Points(gq, new THREE.PointsMaterial({map: dot, color: '#ffe9f4', size: 1.0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); pplPts.frustumCulled = false; q.add(pplPts); pulse(BC[0], BC[1] + BR + 6.5, '#6FD8FF', 7, .7, q); pulse(BC[0], BC[1] - BR - 5, '#6FD8FF', 7, .7, q); }
  // 환경
  { const q = grp('env'); [[P_LAKE, '#3FB7FF', 12], [PARK, '#59D38C', 14], [P_ARB, '#8BE05A', 10], [D ? [36, 3] : [BC[0] + 40, rz(40)], '#3FB7FF', 9], [D ? [-42, -3] : [BC[0] - 46, rz(-46)], '#3FB7FF', 9]].forEach(e => { pulse(e[0][0], e[0][1], e[1], e[2], .7, q); mesh(new THREE.CylinderGeometry(.16, .16, 4, 6), new THREE.MeshBasicMaterial({color: e[1]}), e[0][0], 2, e[0][1], q); mesh(new THREE.SphereGeometry(.5, 10, 8), new THREE.MeshBasicMaterial({color: e[1]}), e[0][0], 4.2, e[0][1], q); });
    ZONES.forEach(z => { const p = zp(z, 24); pulse(p[0], p[1], '#b9ffd0', 8, 1, q); }); }
  // 에너지
  { const q = grp('energy'); ZONES.forEach((z, i) => { const p = zp(z, 40), m = mesh(new THREE.CylinderGeometry(2.2, 2.2, 1, 6), new THREE.MeshBasicMaterial({color: z.c, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false}), p[0], 0, p[1], q); bars.push({m, i}); flat(mesh(new THREE.RingGeometry(2.6, 3, 6), new THREE.MeshBasicMaterial({color: z.c, side: THREE.DoubleSide}), p[0], .5, p[1], q)); }); }
  // 안전
  { const q = grp('safe'); (D ? safePts() : [0, 60, 120, 180, 240, 300].map(a => ring(a + 8, RR))).concat([[BC[0], BC[1] + BR + 6.5], [BC[0], BC[1] - BR - 5], [HALL[0] + 10, HALL[1] + 6]]).forEach((p, i) => { const m = flat(mesh(new THREE.CircleGeometry(9, 20, 0, .9), new THREE.MeshBasicMaterial({color: '#FF4D7A', transparent: true, opacity: .28, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false}), p[0], .7, p[1], q)); sweeps.push({m, o: i * 1.3}); mesh(new THREE.CylinderGeometry(.14, .14, 3, 5), new THREE.MeshBasicMaterial({color: '#FF4D7A'}), p[0], 1.5, p[1], q); }); }
  LAYERS.forEach(l => G[l.k].visible = l.on);
  buildMeta(dot, r);
  { const dyn = new Set(pulses.map(q => q.m.material).concat(arcs.map(a => a.line.material))); LAYERS.forEach(l => { const g = G[l.k], set = new Set(); g.traverse(o => { if (o.material && !dyn.has(o.material)) set.add(o.material); }); set.forEach(m => { m.userData.o = m.opacity; m.transparent = true; }); layerMats[l.k] = [...set]; g.userData.a = g.userData.goal = l.on ? 1 : 0; }); }
  { const n = COARSE ? 1600 : 4200, pr = rng(77); for (let i = 0; i < n; i++) precip.push([(pr() - .5) * 300, pr() * 130, (pr() - .5) * 300, pr()]);
    const a = new THREE.BufferGeometry(); a.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); rainL = new THREE.LineSegments(a, new THREE.LineBasicMaterial({color: '#cfe4ff', transparent: true, opacity: .4, depthWrite: false, fog: false})); rainL.frustumCulled = false; rainL.visible = false; scene.add(rainL);
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); snowP = new THREE.Points(b, new THREE.PointsMaterial({map: dot, color: '#ffffff', size: 1.5, transparent: true, depthWrite: false, fog: false})); snowP.frustumCulled = false; snowP.visible = false; scene.add(snowP);
    snowCover = flat(new THREE.Mesh(new THREE.PlaneGeometry(D ? GS : 800, D ? GS : 800), new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0, depthWrite: false}))); snowCover.position.set(D ? GX + GS / 2 : 0, .07, D ? GZ + GS / 2 : 0); snowCover.visible = false; snowCover.renderOrder = 1; scene.add(snowCover); }
  scene.traverse(o => { if (!o.isMesh) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!(m.isMeshStandardMaterial || m.isMeshPhongMaterial)) return; o.receiveShadow = true; if (!m.transparent) o.castShadow = true; (Array.isArray(o.material) ? o.material : [m]).forEach(q => { if (q.isMeshStandardMaterial) q.envMapIntensity = .4; }); });
  ground.castShadow = false; scene.traverse(o => { if (o.userData.noShadow) o.castShadow = false; }); scene.traverse(o => { if (o.isMesh && o.material === mats.water) o.castShadow = false; }); mats.water.envMapIntensity = 1.25; mats.glass.envMapIntensity = 1.1; mats.dome.envMapIntensity = 1.2; mats.ground.envMapIntensity = .22;
  sun.castShadow = true; const sh = sun.shadow; sh.mapSize.set(COARSE ? 2048 : 4096, COARSE ? 2048 : 4096); sh.camera.left = sh.camera.bottom = D ? -340 : -250; sh.camera.right = sh.camera.top = D ? 340 : 250; sh.camera.near = 20; sh.camera.far = 1100; sh.bias = -.0022; sh.normalBias = .6; sun.target.position.set(0, 0, D ? -90 : -40); scene.add(sun.target);
  pmrem = new THREE.PMREMGenerator(R); envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(sky.geometry, sky.material));
}

/* ---------- 시간 ---------- */
const SKY = [[0, '#040a1c', '#0a1a40', '#12306a'], [5.2, '#06102a', '#14306a', '#2a5a9a'], [6.6, '#3c4f9c', '#e79a8a', '#ffc38a'], [8.5, '#3f86dc', '#9cc8f5', '#d8ecff'], [16.5, '#3b7fd6', '#9cc4f0', '#e4ecf6'], [18.3, '#2a4aa0', '#d88a8a', '#ffb070'], [19.5, '#0a1648', '#1762c4', '#58bcec'], [20.8, '#050c24', '#0e2c68', '#1c4c94'], [24, '#040a1c', '#0a1a40', '#12306a']];
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function applyTime() {
  const h = tod; let i = 0; while (i < SKY.length - 2 && h >= SKY[i + 1][0]) i++; const A = SKY[i], B = SKY[i + 1], t = (h - A[0]) / (B[0] - A[0]), u = sky.material.uniforms;
  u.top.value.set(A[1]).lerp(col(B[1]), t); u.mid.value.set(A[2]).lerp(col(B[2]), t); u.bot.value.set(A[3]).lerp(col(B[3]), t);
  const n = 1 - ss(5.6, 7.4, h) * (1 - ss(17.6, 20.4, h)), day = 1 - n; st.n = n; st.h = h;
  { const gc = col(wx.c).multiplyScalar(.1 + day * .9); u.top.value.lerp(gc, wx.sky); u.mid.value.lerp(gc, wx.sky); u.bot.value.lerp(gc, wx.sky * .9); scene.fog.near = wx.fn; scene.fog.far = wx.ff; }
  scene.fog.color.copy(u.mid.value).lerp(u.bot.value, .45); mats.far.color.copy(scene.fog.color).multiplyScalar(.7);
  const sa = (h - 6) / 12 * Math.PI, el = Math.sin(sa); sun.position.set(Math.cos(sa) * 420 * (day > .2 ? 1 : -.6), Math.max(110, el * 460), day > .2 ? 150 : -120 - 40); sunGlow.position.set(-Math.cos(sa) * -900, Math.max(-40, el * 620), -420); sunGlow.userData.b = sunGlow.position.clone(); sunGlow.material.opacity = ss(-.55, .05, el) * (1 - .45 * ss(.3, .9, el)) * (1 - wx.sky); sunGlow.material.color.set('#ff8a4a').lerp(col('#fff6e0'), ss(0, .5, el)); sun.intensity = (.24 + day * .95) * wx.sun; sun.color.set(day > .5 ? '#fff4e2' : '#A8C8FF');
  hemi.intensity = .22 + day * .32; hemi.color.copy(u.top.value).lerp(col('#fff'), .45); hemi.groundColor.set('#20304A').lerp(col('#6f7a5a'), day); amb.intensity = .08 + day * .06;
  mats.ground.color.setScalar(.44 + day * .46); mats.ground.emissiveIntensity = n * 1.8; if (mats.rground) { mats.rground.color.setScalar(.44 + day * .46); mats.rground.emissiveIntensity = n * 1.5; } (mats.bSides || [mats.bSide]).forEach((m, i) => { m.emissiveIntensity = n * (i === 5 ? 1.7 : i === 2 ? 1.45 : 1.25); m.color.setScalar(.72 + day * .26); }); if (mats.bSide2) { mats.bSide2.emissiveIntensity = n * 1.25; mats.bSide2.color.setScalar(.72 + day * .26); } carPts.material.opacity = .25 + n * .75;
  mats.water.color.set('#3a4a8a').lerp(col('#8fb4dc'), day); if (bloom) { bloom.strength = .32 + n * .58; bloom.threshold = .62 + day * .3; } const nowT = performance.now(); if (nowT - envAt > 450) { envAt = nowT; const o = envRT; envRT = pmrem.fromScene(envScene, 0, 1, 3000); if (!/noenv/.test(location.hash)) scene.environment = envRT.texture; o && o.dispose(); } { const se = SEASON[seK], k = .5 + day * .5, w = wx.cov; mats.tree.color.setRGB(k * (seT[0] + (1.9 - seT[0]) * w), k * (seT[1] + (1.95 - seT[1]) * w), k * (seT[2] + (2.1 - seT[2]) * w)); mats.hill.color.set('#2c3f4a').lerp(col(se.hl), day).lerp(col('#dfe6ee').multiplyScalar(.35 + day * .65), w * .8);
    mats.bTop.color.set('#c9c6d6').lerp(col('#f4f7fb'), w); if (D) { mats.road.emissiveIntensity = n * .42; mats.road.roughness = .85 - wx.wet * .55; mats.road.metalness = wx.wet * .3; } mats.ground.roughness = 1 - wx.wet * .58; mats.ground.metalness = wx.wet * .28; mats.ground.envMapIntensity = .22 + wx.wet * .7;
    if (snowCover) { snowCover.material.opacity = w * .62; snowCover.visible = w > .01; snowCover.material.color.setScalar(.4 + day * .6); } }
  mats.led.color.setScalar(.35 + n * .65); mats.ledGlow.opacity = .05 + n * .4; mats.brt.color.set('#FF9A3C').multiplyScalar(.45 + n * .55); mats.lamp.opacity = n; mats.beam.opacity = .05 + n * .16;
  mats.glass.emissiveIntensity = .08 + n * .75; mats.dome.emissiveIntensity = .05 + n * .7; mats.s51.emissiveIntensity = .1 + n * .5; mats.truss.opacity = .35 + n * .3; starPts.material.opacity = Math.max(0, n - .35) * 1.4 * (1 - wx.sky); mats.lamp.size = (D ? 2.6 : 3.2) * (1 + wx.sky * .5);
  const tm = $('#cityTime'); if (tm) tm.textContent = String(h | 0).padStart(2, '0') + ':' + String((h % 1) * 60 | 0).padStart(2, '0');
}
function sim() {
  const h = tod; st.T = T; st.act = Math.min(1, .05 + .5 * g(h, 12.5, 2.4) + .9 * g(h, 19.3, 1.9) + .35 * g(h, 8, 1.2));
  st.walk = Math.round(40 + 1500 * g(h, 19.5, 2) + 520 * g(h, 11.5, 2.6) + 12 * noise(T, 1)); st.bus = h < 5.3 || h > 23.6 ? 4 : Math.round(20 + 18 * (g(h, 8, 1.2) + g(h, 18.3, 1.5)));
  { const w = wx; st.walk = Math.round(st.walk * (1 - .65 * w.rain - .5 * w.snow - .25 * (wxK === 'dust' || wxK === 'fog' ? w.sky : 0))); st.bus = Math.round(st.bus * (1 - .22 * w.snow)); } st.pm = Math.round((wxK === 'dust' ? 62 * wx.sky / .72 : 0) - 6 * wx.rain + 14 + 9 * g(h, 8.5, 1.6) + 7 * g(h, 18.5, 1.6) + noise(T * .3, 2)); st.level = (2.41 + .46 * wx.rain + .03 * noise(T * .2, 3)).toFixed(2); st.solar = (Math.max(0, Math.sin((h - 6.2) / 11.6 * Math.PI)) * 18.4 * (.25 + .75 * wx.sun)).toFixed(1); st.pm = Math.max(3, st.pm); st.rainK = wx.rain;
  const set = (id, v) => { const e = document.getElementById(id); if (!e) return; const sv = String(v), to = parseFloat(sv.replace(/,/g, '')); if (RM || isNaN(to) || e.dataset.v === undefined || e.dataset.v === '') { e.textContent = v; e.dataset.v = isNaN(to) ? '' : to; return; } const from = +e.dataset.v; if (from === to) return; const dec = (sv.split('.')[1] || '').length, t0 = performance.now(); e.dataset.v = to; cancelAnimationFrame(e._r); const step = now => { const k = Math.min(1, (now - t0) / 800), x = from + (to - from) * (1 - (1 - k) ** 3); e.textContent = dec ? x.toFixed(dec) : Math.round(x).toLocaleString(); if (k < 1) e._r = requestAnimationFrame(step); }; e._r = requestAnimationFrame(step); };
  set('ckWalk', st.walk.toLocaleString()); set('ckBus', st.bus); set('ckPm', st.pm); set('ckLv', st.level); set('ckLamp', Math.round(100 * st.n * (.65 + .35 * st.act))); set('ckSol', st.solar);
  if (mv.on) holos.forEach(h => drawHolo(h.material.map));
  if (sel) { const l = LM.find(q => q.id === sel); document.querySelectorAll('#cityCard [data-v]').forEach((e, i) => e.textContent = l.iot[i][1](st)); }
}

/* ---------- 카메라, 선택 ---------- */
const narrow = () => host.clientWidth / host.clientHeight < .8;
function home() { const nr = narrow(), k = nr ? 1.65 : 1, hx = HALL[0], hz = HALL[1]; return {p: [hx + 40 * k, 60 * k, hz + 116 * k], t: [hx - (nr ? 0 : 9), 3, hz - (nr ? 14 : 2)]}; }
function flyTo(p, t, d = 1.5) { zGoal = null; fly = {h: mv.on ? 0 : Math.min(36, cam.position.distanceTo(new THREE.Vector3(...p)) * .1), p0: cam.position.clone(), t0: ctl.target.clone(), p1: new THREE.Vector3(...p), t1: new THREE.Vector3(...t), k: 0, d: RM ? .01 : d}; ctl.autoRotate = false; }
function select(id, keepTour) {
  if (!keepTour) stopTour(); sel = id; const l = LM.find(q => q.id === id), card = $('#cityCard'); document.body.classList.toggle('csel', !!l);
  if (mv.on) { document.querySelectorAll('#cityList button').forEach(b => b.setAttribute('aria-current', String(b.dataset.id === id))); if (!l) { card.innerHTML = ''; return; } const pt = portals.find(q => q.l === l); if (pt && mv.pos.distanceTo(V.set(pt.x, mv.pos.y, pt.z)) > 6) { const d = new THREE.Vector3(pt.x - 2.5 - mv.pos.x, 0, pt.z + 2.5 - mv.pos.z); mv.pos.add(d); cam.position.add(d); mv.dest = null; } card.innerHTML = cardHTML(l); return; }
  document.querySelectorAll('#cityList button').forEach(b => b.setAttribute('aria-current', String(b.dataset.id === id))); pins.forEach(p => p.el.classList.toggle('on', p.l.id === id));
  if (!l) { card.innerHTML = ''; const hq = home(); flyTo(hq.p, hq.t); return; }
  const s = narrow() ? 1.55 : 1; flyTo([l.p[0] + l.v[0] * s, l.v[1] * s, l.p[1] + l.v[2] * s], [l.p[0], l.y * .5, l.p[1]]);
  card.innerHTML = cardHTML(l);
}
function cardHTML(l) { return `<small style="color:${l.c}">${esc(l.tag)}</small><h3>${esc(l.n)}</h3><p>${esc(l.t)}</p><ul class="cf">${l.f.map(f => `<li>${esc(f)}</li>`).join('')}</ul><h4>IoT 연결 <em>시뮬레이션</em></h4><dl>${l.iot.map(q => `<div><dt>${esc(q[0])}</dt><dd data-v>${esc(q[1](st))}</dd></div>`).join('')}</dl><div class="cb">${l.link ? `<a class="btn l" href="${l.link}">빌딩 안으로 →</a>` : ''}<button class="btn l alt" data-city="">${mv.on ? '닫기' : '도시 전체 보기'}</button></div>`;
}
function stopTour() { tourI = -1; const b = $('#cityTour'); if (b) b.textContent = '도시 둘러보기'; }
function tourStep() { tourI++; const order = ['hall', 'bridge', 'park', 'lake', 'gov', 'brt', 's51', 'msq']; if (tourI >= order.length) { stopTour(); select(null); return; } select(order[tourI], true); tourT = T + 6.5; }

/* ---------- 루프 ---------- */
function frame(now) {
  if (!running) return; const active = visible && !document.hidden && !document.body.classList.contains('tour') && !document.body.classList.contains('cadopen'); if (!active) { running = false; return; }
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; T += dt;
  if (playTime) { tod = (tod + dt * .9) % 24; const s = $('#cityTod'); if (s) s.value = tod; applyTime(); }
  if (fly) { fly.k = Math.min(1, fly.k + dt / fly.d); const e = fly.k < .5 ? 16 * fly.k ** 5 : 1 - (-2 * fly.k + 2) ** 5 / 2; cam.position.lerpVectors(fly.p0, fly.p1, e); cam.position.y += Math.sin(Math.PI * e) * fly.h; ctl.target.lerpVectors(fly.t0, fly.t1, e); if (fly.k >= 1) fly = null; }
  if (zGoal && !fly) { const d = cam.position.distanceTo(ctl.target), n2 = Math.abs(zGoal - d) < .04 ? zGoal : d + (zGoal - d) * (RM ? 1 : 1 - Math.exp(-dt * 9)); if (zHit && n2 < d) { V.copy(zHit).sub(ctl.target).multiplyScalar((1 - n2 / d) * .9).setY(0); ctl.target.add(V); cam.position.add(V); } cam.position.sub(ctl.target).multiplyScalar(n2 / d).add(ctl.target); if (n2 === zGoal) zGoal = null; }
  if (todGoal !== null && !playTime) { const d = ((todGoal - tod + 36) % 24) - 12; if (RM || Math.abs(d) < .02) { tod = todGoal; todGoal = null; sim(); } else tod = (tod + d * (1 - Math.exp(-dt * 2.6)) + 24) % 24; const sl = $('#cityTod'); if (sl) sl.value = tod; applyTime(); }
  { const tt = SEASON[seK].t; if (Math.abs(tt[0] - seT[0]) + Math.abs(tt[1] - seT[1]) + Math.abs(tt[2] - seT[2]) > .004) { const k = RM ? 1 : 1 - Math.exp(-dt * 2.2); for (let i = 0; i < 3; i++) seT[i] += (tt[i] - seT[i]) * k; applyTime(); } }
  for (const l of LAYERS) { const g = G[l.k], u = g.userData; if (u.a !== u.goal) { u.a = Math.abs(u.goal - u.a) < .01 || RM ? u.goal : u.a + (u.goal - u.a) * (1 - Math.exp(-dt * 6)); g.visible = u.a > .005; layerMats[l.k].forEach(m => m.opacity = m.userData.o * u.a); } }
  netU.uTime.value = T; netU.uA.value = G.hub.userData.a; coreRings.forEach((m, i) => { m.rotation.x += dt * (.5 + i * .23); m.rotation.y += dt * (.35 + i * .17); }); gwMesh.forEach((m, i) => { m.rotation.y = T * .8 + i; m.position.y += Math.sin(T * 1.4 + i) * .004; });
  if (mv.on) mvFrame(dt); ctl.update(); if (tourI >= 0 && T > tourT) tourStep();
  // 버스
  if (G.move.visible && D) { const nb = Math.min(16, Math.max(4, Math.round(st.bus / 2.4))); busM.count = nb; for (let i = 0; i < nb; i++) { const a = along(BUSL, i * 97.3 + (i % 2 ? 1 : -1) * T * 2.4, V); M4.compose(V.setY(.95), Q.setFromAxisAngle(E1.set(0, 1, 0), a), S1.set(1, 1, 1)); busM.setMatrixAt(i, M4); } busM.instanceMatrix.needsUpdate = true; } else if (G.move.visible) { const nb = Math.min(16, Math.max(4, Math.round(st.bus / 2.4))); busM.count = nb; for (let i = 0; i < nb; i++) { const dir = i % 2 ? 1 : -1, a = (i / nb * 360 + dir * T * 2.2) % 360, p = ring(a, RR + dir * .65); M4.compose(V.set(p[0], .95, p[1]), Q.setFromAxisAngle(E1.set(0, 1, 0), a * Math.PI / 180 + Math.PI / 2), S1.set(1, 1, 1)); busM.setMatrixAt(i, M4); } busM.instanceMatrix.needsUpdate = true; }
  // 보행
  if (G.walk.visible) { const p = pplPts.geometry.attributes.position, nShow = Math.round(20 + 130 * st.act); pplPts.geometry.setDrawRange(0, nShow); for (let i = 0; i < nShow; i++) { const d = pplData[i]; if (d.t === 0) { const a = d.a + T * d.s; p.setXYZ(i, BC[0] + (BR + d.o * .6) * Math.cos(a), 3.9, BC[1] + (BR + d.o * .6) * Math.sin(a)); } else p.setXYZ(i, d.x + Math.cos(d.a + T * .05 * d.s) * 6, 1, d.z + Math.sin(d.a + T * .07 * d.s) * 6); } p.needsUpdate = true; }
  // 데이터 패킷
  if (G.hub.visible) { const p = pkPts.geometry.attributes.position; let k = 0; arcs.forEach(a => { for (let j = 0; j < a.n; j++, k++) { a.c.getPoint((T * a.sp * .12 + j / a.n) % 1, V); p.setXYZ(k, V.x, V.y, V.z); } a.line.material.opacity = (sel && sel !== 'hall' ? (a.l.id === sel ? .95 : .12) : .5) * G.hub.userData.a; }); p.needsUpdate = true; G.hubRing.rotation.z = T * .6; }
  wN.offset.x += dt * .02; wN.offset.y += dt * .012;
  { const p = carPts.geometry.attributes.position; for (let i = 0; i < carData.length; i++) { const c = carData[i]; if (D) { along(CARL, c.a * 40 + c.d * T * 2.2 * c.s, V); p.setXYZ(i, V.x + c.d * .35, .7, V.z + c.d * .35); } else if (c.road === 0) { const q = ring((c.a + c.d * T * 1.6 * c.s) % 360, RR + c.d * .75); p.setXYZ(i, q[0], .75, q[1]); } else { const X = ((c.a / 360 * 380 + c.d * T * 3 * c.s) % 380 + 380) % 380 - 190; p.setXYZ(i, X, .6, rz(X) + RW + 12 + c.d * .5); } } p.needsUpdate = true; }
  if (wxMoving) { const T0 = WX[wxK], k = Math.min(1, dt * 1.8); let dd = 0; for (const f of ['sky', 'fn', 'ff', 'sun', 'rain', 'snow', 'wet', 'cov']) { const d = T0[f] - wx[f]; wx[f] += d * k; dd += Math.abs(d) / (f === 'fn' || f === 'ff' ? 300 : 1); } wx.c.lerp(col(T0.c), k); if (dd < .004) { Object.assign(wx, T0, {c: col(T0.c)}); wxMoving = false; } applyTime(); }
  if (rainL) { const tx = ctl.target.x, tz = ctl.target.z; rainL.visible = wx.rain > .03; snowP.visible = wx.snow > .03;
    if (rainL.visible) { const p = rainL.geometry.attributes.position, n = precip.length; for (let i = 0; i < n; i++) { const q = precip[i], y = 130 - ((q[1] + T * 95) % 130), x = tx + q[0] - y * .08, z = tz + q[2]; p.setXYZ(i * 2, x, y, z); p.setXYZ(i * 2 + 1, x - .35, y + 4.2, z); } p.needsUpdate = true; rainL.material.opacity = wx.rain * .75; }
    if (snowP.visible) { const p = snowP.geometry.attributes.position, n = precip.length; for (let i = 0; i < n; i++) { const q = precip[i], y = 110 - ((q[1] + T * 7 * (.7 + q[3] * .6)) % 110); p.setXYZ(i, tx + q[0] + Math.sin(T * .8 + q[3] * 40) * 2.2, y, tz + q[2] + Math.cos(T * .6 + q[3] * 31) * 2.2); } p.needsUpdate = true; snowP.material.opacity = wx.snow * .9; } }
  { const zd = cam.position.distanceTo(ctl.target), zc = !sel && !mv.on && (zd < 125 || zd > 520); if (zc !== frame.zc) { frame.zc = zc; document.body.classList.toggle('czoom', zc); } }
  ctl.target.x = Math.max(RGX ? RGX.X0 : -430, Math.min(RGX ? RGX.X1 : 430, ctl.target.x)); ctl.target.z = Math.max(RGX ? RGX.Z0 : -500, Math.min(RGX ? RGX.Z1 : 320, ctl.target.z));
  { const dd = cam.position.distanceTo(ctl.target), k = Math.max(1, dd / 240); scene.fog.near = wx.fn * k; scene.fog.far = wx.ff * (k > 1 ? k * 1.7 : 1); sky.position.copy(cam.position); sky.scale.setScalar(k * 1.3); starPts.position.copy(cam.position); starPts.scale.setScalar(k * 1.3); if (sunGlow.userData.b) { sunGlow.position.copy(sunGlow.userData.b).multiplyScalar(k * 1.2).add(cam.position); sunGlow.scale.setScalar(520 * k * 1.2); } const nn = mv.on ? .25 : Math.max(1, dd / 300); if (Math.abs(cam.near - nn) > nn * .05) { cam.near = nn; cam.updateProjectionMatrix(); } frame.far = dd > 520; frame.far2 = dd > 1500; } ctl.target.y = Math.max(0, Math.min(12, ctl.target.y));
  pulses.forEach(q => { q.ph = (q.ph + dt * q.sp) % 1; const s = .4 + q.max * q.ph; q.m.scale.set(s, s, 1); q.m.material.opacity = (1 - q.ph) * .85 * (q.m.parent.userData.a === undefined ? 1 : q.m.parent.userData.a); });
  if (G.safe.visible) sweeps.forEach(s => s.m.rotation.z = T * .7 + s.o);
  if (G.energy.visible) bars.forEach(b => { const z = b.i, peak = [13.5, 19.5, 13, 14, 20, 15][z], h = 3 + 24 * g(tod, peak, 3.4) + 5 * st.n * (z === 1 || z === 2) + .6 * noise(T, z); b.m.scale.y = h; b.m.position.y = h / 2; });
  G.asm.children[1].material.opacity = .05 + .05 * Math.sin(T * 1.6);
  mats.beacon.color.setScalar(.6 + .4 * Math.sin(T * 3)); mats.beacon.color.multiply(col('#60C8FF'));
  comp ? comp.render() : R.render(scene, cam);
  // 핀
  const w = host.clientWidth, hgt = host.clientHeight, nr = w < 700, UU = Math.min(1.35, Math.max(.86, Math.min(w / 1440, hgt / 800))); if (!mv.on) pins.forEach(p => { V.set(p.l.p[0], p.l.y + 1.5, p.l.p[1]).project(cam); const sx = (V.x + 1) / 2 * w, ok = (p.l.rg ? frame.far || sel === p.l.id : !frame.far2) && V.z < 1 && V.y > -.8 && V.y < .82 && (nr ? sx > 8 && sx < w - 90 && !(p.pr > 5 && !p.l.rg && sel !== p.l.id) && (V.y < .1 || sel === p.l.id) && V.y > -.3 : sx > (sel ? 470 : 380) * UU && sx < w - 340 * UU); p.el.classList.toggle('off', !ok); if (ok) p.el.style.transform = `translate(${((V.x + 1) / 2 * w).toFixed(1)}px,${((1 - V.y) / 2 * hgt).toFixed(1)}px)`; });
  admPins.forEach(p => { const ok = frame.far && !mv.on && !sel; if (ok) { V.set(p.x, 3, p.z).project(cam); } const on = ok && V.z < 1 && Math.abs(V.x) < .98 && V.y > -.85 && V.y < .8; p.el.classList.toggle('off', !on); if (on) p.el.style.transform = `translate(${((V.x + 1) / 2 * w).toFixed(1)}px,${((1 - V.y) / 2 * hgt).toFixed(1)}px)`; });
}
function start() { if (!R || running) return; running = true; last = performance.now(); requestAnimationFrame(frame); }
function resize() { if (!R) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; R.setSize(w, h, false); if (comp) { comp.setPixelRatio(R.getPixelRatio()); comp.setSize(w, h); } cam.aspect = w / h; cam.fov = w / h < .8 ? 46 : 40; cam.updateProjectionMatrix(); netU.uScale.value = h * R.getPixelRatio() / (2 * Math.tan(cam.fov * Math.PI / 360)); if (!userMoved && !sel && !fly) { const q = home(); cam.position.set(...q.p); ctl.target.set(...q.t); } }

function ui() {
  const renderList = () => { $('#cityList').innerHTML = LM.filter(l => scope === 'r' ? l.rg : !l.rg).map((l, i) => `<button data-id="${l.id}" aria-current="${sel === l.id}" style="--c:${l.c}"><b>${String(i + 1).padStart(2, '0')}</b>${esc(l.n)}</button>`).join(''); };
  renderList(); if (RG) { const tb = document.createElement('div'); tb.className = 'ctabs'; tb.innerHTML = '<button data-s="c" aria-pressed="true">도심</button><button data-s="r" aria-pressed="false">세종 전체</button>'; $('#cityList').before(tb); tb.onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; scope = b.dataset.s; tb.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); renderList(); if (scope === 'r') regionView(); else select(null); };
    const pc2 = $('#cityPins'); RG.adm.forEach(a => { if (!a[3]) return; const el = document.createElement('button'); el.className = 'cpin adm off'; el.innerHTML = `<span>${esc(a[0])}</span>`; const x = a[1] / 10, z = a[2] / 10; el.onclick = () => { userMoved = true; flyTo([x - 120, 330, z + 520], [x, 0, z], 1.6); }; pc2.appendChild(el); admPins.push({el, x, z}); });
    const ab = $('#cityAll'); if (ab) { ab.hidden = false; ab.onclick = () => { scope = 'r'; tb.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q.dataset.s === 'r')); renderList(); regionView(); }; } }
  $('#cityList').onclick = e => { const b = e.target.closest('[data-id]'); if (b) select(sel === b.dataset.id ? null : b.dataset.id); };
  $('#cityLayers').innerHTML = LAYERS.map(l => `<button data-k="${l.k}" aria-pressed="${l.on}">${l.n}</button>`).join('');
  $('#cityLayers').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const l = LAYERS.find(q => q.k === b.dataset.k); l.on = !l.on; b.setAttribute('aria-pressed', l.on); G[l.k].userData.goal = l.on ? 1 : 0; if (l.on) G[l.k].visible = true; const n = $('#cityNote'); n.textContent = l.on ? (l.k === 'hub' && netStat ? netStat + ' (시뮬레이션)' : l.note) : ''; n.classList.toggle('on', l.on); clearTimeout(ui.t); ui.t = setTimeout(() => n.classList.remove('on'), 3200); };
  const s = $('#cityTod'); s.value = tod; s.oninput = () => { todGoal = null; tod = +s.value; applyTime(); sim(); };
  $('#cityPlay').onclick = e => { playTime = !playTime; e.currentTarget.setAttribute('aria-pressed', playTime); e.currentTarget.textContent = playTime ? '❚❚' : '▶'; };
  const zoom = k => { const d = cam.position.clone().sub(ctl.target).multiplyScalar(k); if (d.length() < 26 || d.length() > 5600) return; flyTo(ctl.target.clone().add(d).toArray(), ctl.target.toArray(), .4); userMoved = true; };
  $('#cityZoomIn').onclick = () => zoom(.78); $('#cityZoomOut').onclick = () => zoom(1.28);
  $('#cityTour').onclick = e => { if (tourI >= 0) { stopTour(); select(null); } else { e.currentTarget.textContent = '둘러보기 멈춤'; tourI = -1; tourStep(); } };
  const pc = $('#cityPins'); LM.forEach((l, i) => { const el = document.createElement('button'); el.className = 'cpin'; el.style.setProperty('--c', l.c); el.innerHTML = `<i></i><span>${esc(l.n)}</span>`; el.onclick = () => select(sel === l.id ? null : l.id); pc.appendChild(el); pins.push({el, l, pr: i}); });
  const tb = $('#cityTouch'); if (COARSE) { tb.hidden = false; ctl.enabled = false; tb.onclick = () => { ctl.enabled = !ctl.enabled; tb.setAttribute('aria-pressed', ctl.enabled); tb.textContent = ctl.enabled ? '3D 조작 끄기' : '3D 조작하기'; R.domElement.style.touchAction = ctl.enabled ? 'none' : 'pan-y'; }; }
  document.addEventListener('click', e => { const b = e.target.closest('[data-city]'); if (!b) return; e.preventDefault(); const id = b.dataset.city || null; if (!b.closest('#top')) document.getElementById('top').scrollIntoView({behavior: RM ? 'auto' : 'smooth'}); setTimeout(() => select(id), b.closest('#top') ? 0 : 450); });
  R.domElement.addEventListener('pointerdown', () => { userMoved = true; ctl.autoRotate = false; stopTour(); if (fly && mv.on) fly = null; });
  const rc = new THREE.Raycaster(), gp = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), nd = new THREE.Vector2(), hit = new THREE.Vector3();
  R.domElement.addEventListener('wheel', e => { if (COARSE && !ctl.enabled) return; const out = e.deltaY > 0, d = cam.position.distanceTo(ctl.target), dmax = mv.on ? 70 : d > 700 ? 5600 : narrow() ? 520 : 340; if (out && d >= dmax - 1 && !mv.on) return; e.preventDefault();
    userMoved = true; ctl.autoRotate = false; stopTour(); fly = null; const f = Math.max(.8, Math.min(1.25, Math.pow(1.0016, e.deltaY))), n2 = Math.max(mv.on ? 2.5 : 24, Math.min(dmax, (zGoal || d) * f)), rect = R.domElement.getBoundingClientRect();
    nd.set((e.clientX - rect.left) / rect.width * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1); rc.setFromCamera(nd, cam); zHit = !mv.on && !out && rc.ray.intersectPlane(gp, hit) && hit.distanceTo(ctl.target) < 500 ? hit.clone() : null; zGoal = n2; }, {passive: false});
  R.domElement.addEventListener('contextmenu', e => e.preventDefault());
  { const tg = $('#mvTags'); for (let i = 0; i < 8; i++) { const el = document.createElement('div'); el.className = 'mvtag'; el.style.display = 'none'; tg.appendChild(el); mvTags.push(el); }
    let dn = null; R.domElement.addEventListener('pointerdown', e => dn = [e.clientX, e.clientY]); R.domElement.addEventListener('click', e => { if (!mv.on || !dn || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 6) return; const rect = R.domElement.getBoundingClientRect(); nd.set((e.clientX - rect.left) / rect.width * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1); rc.setFromCamera(nd, cam); if (rc.ray.intersectPlane(gp, hit) && hit.distanceTo(mv.pos) < 400) mv.dest = hit.clone(); });
    const typing = e => /input|textarea|select/i.test(e.target.tagName); addEventListener('keydown', e => { if (!mv.on || typing(e) || document.body.classList.contains('cadopen') || scrollY > innerHeight * .6) return; const k = e.key.toLowerCase(); if (k === 'escape') return mvExit(); if (k === 'e' || k === 'enter') { e.preventDefault(); return mvAct(); } if (/^(w|a|s|d|shift|arrowup|arrowdown|arrowleft|arrowright)$/.test(k)) { mv.keys[k] = true; if (k.startsWith('arrow')) e.preventDefault(); } }); addEventListener('keyup', e => { mv.keys[e.key.toLowerCase()] = false; }); addEventListener('blur', () => mv.keys = {});
    $('#mvEnter').onclick = mvEnter; $('#mvExit').onclick = mvExit; $('#mvPrompt').querySelector('button').onclick = mvAct; }
  const seg = (id, obj, cur) => { const el = $(id); if (!el) return; el.innerHTML = Object.entries(obj).map(([k, v]) => `<button data-k="${k}" aria-pressed="${k === cur}">${v.n}</button>`).join(''); return el; };
  const note = t => { const n = $('#cityNote'); n.textContent = t; n.classList.add('on'); clearTimeout(ui.t); ui.t = setTimeout(() => n.classList.remove('on'), 4200); };
  const wxEl = seg('#cityWx', WX, wxK); if (wxEl) wxEl.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; wxK = b.dataset.k; wxMoving = true; wxEl.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); note(WX[wxK].note); if (wxK === 'snow' && seK !== 'winter') $('#citySeason [data-k=winter]').click(); sim(); };
  const seEl = seg('#citySeason', SEASON, seK); if (seEl) seEl.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; seK = b.dataset.k; seEl.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); };
  const PRE = {dawn: {n: '새벽', h: 6.3}, noon: {n: '낮', h: 13}, dusk: {n: '노을', h: 18.4}, night: {n: '밤', h: 21.5}}, prEl = seg('#cityPreset', PRE, ''); if (prEl) prEl.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; todGoal = PRE[b.dataset.k].h; playTime = false; $('#cityPlay').setAttribute('aria-pressed', false); $('#cityPlay').textContent = '▶'; };
  setTimeout(() => note(COARSE ? '「3D 조작하기」를 누르면 두 손가락으로 확대할 수 있습니다' : '휠: 확대·축소 · 드래그: 회전 · 우클릭 드래그: 이동'), 2500);
}
function init() {
  V = new THREE.Vector3(); M4 = new THREE.Matrix4(); Q = new THREE.Quaternion(); S1 = new THREE.Vector3(); E1 = new THREE.Vector3();
  R = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance'}); R.setPixelRatio(Math.min(devicePixelRatio || 1, COARSE ? 1.5 : 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; host.appendChild(R.domElement); R.domElement.style.touchAction = 'pan-y';
  scene = new THREE.Scene(); scene.fog = new THREE.Fog('#0E2A66', 190, 600); cam = new THREE.PerspectiveCamera(40, 1, 1, 90000);
  ctl = new THREE.OrbitControls(cam, R.domElement); ctl.enableZoom = COARSE; ctl.enablePan = true; ctl.screenSpacePanning = false; ctl.minDistance = 24; ctl.maxDistance = 5600; ctl.zoomSpeed = .7; ctl.enableDamping = true; ctl.dampingFactor = .06; ctl.minPolarAngle = .35; ctl.maxPolarAngle = 1.4; ctl.rotateSpeed = .5; ctl.autoRotate = !RM; ctl.autoRotateSpeed = .22;
  wx = Object.assign({}, WX.clear, {c: col(WX.clear.c)});
  build();
  if (!/nobloom/.test(location.hash) && THREE.EffectComposer && THREE.UnrealBloomPass && THREE.RenderPass) { try { const sz = R.getDrawingBufferSize(new THREE.Vector2()), rt = R.capabilities.isWebGL2 && THREE.WebGLMultisampleRenderTarget ? new THREE.WebGLMultisampleRenderTarget(sz.x, sz.y, {format: THREE.RGBAFormat}) : undefined; comp = new THREE.EffectComposer(R, rt); comp.addPass(new THREE.RenderPass(scene, cam)); bloom = new THREE.UnrealBloomPass(new THREE.Vector2(sz.x / 2, sz.y / 2), .8, .55, .7); comp.addPass(bloom); } catch (e) { comp = null; bloom = null; } }
  ui(); applyTime(); sim(); resize(); addEventListener('resize', resize); setInterval(() => running && sim(), 1000);
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) start(); }, {threshold: .02}).observe(host);
  document.addEventListener('visibilitychange', () => !document.hidden && start()); new MutationObserver(() => start()).observe(document.body, {attributes: true, attributeFilter: ['class']}); start();
}
const ready = (async () => { try { if (window.metaBld) await window.metaBld.ready; } catch (e) {} if (!window.THREE || !THREE.OrbitControls) { host.classList.add('fail'); return false; }
  try { const q = await fetch('sec/sejong.json'); if (q.ok) D = await q.json(); } catch (e) { D = null; }
  if (D) { const set = (a, k) => { const v = D.lm[k]; if (v) { a[0] = v[0] / 10; a[1] = v[1] / 10; } }; BC[0] = 0; BC[1] = 0; set(HALL, 'hall'); HY = (D.lm.hall[2] || 26) / 10 + 1.2; set(PARK, 'park'); set(P_GOV, 'gov'); set(P_S51, 's51'); set(P_MSQ, 'msq'); set(P_LAKE, 'lake'); set(P_ARB, 'arbor'); set(P_LIB, 'lib'); set(P_ASM, 'asm');
    const b = LM.find(l => l.id === 'brt'); b.p = [D.lm.brt[0] / 10, D.lm.brt[1] / 10]; LM.find(l => l.id === 'hall').y = HY; LM.find(l => l.id === 'gov').y = 5; LM.find(l => l.id === 'lib').y = 3.5; }
  if (D) { try { const q = await fetch('sec/region.json'); if (q.ok) RG = await q.json(); } catch (e) { RG = null; } }
  if (RG) { const P = k => [RG.lm[k][0] / 10, RG.lm[k][1] / 10], add = (id, n, tag, c, t, f, iot) => LM.push({id, n, tag, c, p: P(id), y: 5, v: [-70, 110, 190], t, f, iot, rg: true});
    add('jochiwon', '조치원역', '조치원읍 · 철도 관문', '#FFB454', '경부선이 지나는 세종 북부의 철도 관문. 역 주변으로 전통시장과 대학가가 이어집니다.', ['세종 북부 생활권의 중심'], [['역 광장 혼잡도', s => Math.round(20 + 70 * s.act) + '%'], ['연계 버스 대기', s => Math.round(3 + 9 * (1 - s.act)) + '분'], ['전통시장 주차 여유', s => Math.round(160 - 120 * s.act) + '면']]);
    add('univ', '조치원 대학가', '조치원읍 · 대학 캠퍼스', '#8FB8FF', '고려대학교 세종캠퍼스와 홍익대학교 세종캠퍼스가 모여 있는 대학가. 통학 시간에 맞춰 버스와 가로등을 조절하는 구성입니다.', ['두 대학 캠퍼스가 가까이 자리'], [['통학 버스 혼잡', s => Math.round(15 + 75 * g(s.h, 8.7, 1.1) + 50 * g(s.h, 18, 1.4)) + '%'], ['캠퍼스 가로등', s => Math.round(100 * s.n) + '%']]);
    add('gobok', '고복저수지', '연서면 · 자연공원', '#3FB7FF', '세종 서북쪽의 저수지와 수변 산책로. 수위와 수질을 읽어 농업용수와 방문 안내에 쓰는 구성입니다.', ['저수지를 따라 이어진 수변길'], [['저수율', s => (71 + 6 * s.rainK + noise(s.T * .2, 11)).toFixed(1) + '%'], ['수온', s => (8 + 5 * g(s.h, 15, 4)).toFixed(1) + ' ℃'], ['산책로 방문', s => Math.round(20 + 420 * s.act) + '명']]);
    add('bear', '베어트리파크', '전동면 · 수목원', '#8BE05A', '전동면의 수목원. 온실과 정원의 환경을 센서로 읽는 구성으로 표현했습니다.', ['세종 북부의 수목원'], [['온실 온도', s => (22 + 2 * g(s.h, 14, 4)).toFixed(1) + ' ℃'], ['방문객', s => Math.round(30 + 900 * g(s.h, 13.5, 2.6)) + '명']]);
    add('unju', '운주산', '전동면 · 해발 약 460m', '#59D38C', '세종에서 가장 높은 축에 드는 산. 산불과 기상을 감시하는 센서 거점으로 설정했습니다.', ['정상부에 운주산성'], [['산불 감시 카메라', () => '정상 · 이상 없음'], ['정상 풍속', s => (3.2 + 2 * Math.abs(noise(s.T * .3, 12))).toFixed(1) + ' m/s'], ['정상 기온', s => (2 + 6 * g(s.h, 14, 4)).toFixed(1) + ' ℃']]);
    add('jeonui', '전의역', '전의면 · 철도', '#C9A2FF', '전의면의 경부선 역. 주변 산업단지와 묶어 물류·통근 흐름을 읽는 거점으로 설정했습니다.', ['세종 북서부의 철도역'], [['통근 버스 연계', s => Math.round(4 + 6 * (1 - s.act)) + '분 간격'], ['산단 전력', s => (6 + 14 * g(s.h, 13, 4)).toFixed(1) + ' MW']]);
    add('sojeong', '소정리역', '소정면 · 세종 최북단', '#A8C8FF', '세종 가장 북쪽 소정면의 역. 도시 신경망의 북쪽 끝 게이트웨이입니다.', ['세종 최북단 생활권'], [['마을버스 위치 공유', s => Math.round(2 + 3 * s.act) + '대'], ['농로 가로등', s => Math.round(100 * s.n) + '%']]);
    add('bugang', '부강역', '부강면 · 철도·산업', '#FF9A3C', '세종 동쪽 부강면의 철도역. 산업단지와 금강 수변을 함께 읽는 거점으로 설정했습니다.', ['세종 동부의 철도역'], [['화물 열차 통과', s => Math.round(2 + 4 * Math.abs(noise(s.T * .05, 13))) + '회/시'], ['산단 대기질', s => 'PM2.5 ' + (s.pm + 4) + ' ㎍/㎥']]);
    add('myeong', '명학산업단지', '연동면 · 산업단지', '#36D6C8', '연동면의 산업단지. 공장 전력과 대기 배출을 읽는 에너지·환경 거점으로 설정했습니다.', ['세종 동북부 산업 거점'], [['단지 전력', s => (18 + 30 * g(s.h, 13.5, 4.5)).toFixed(1) + ' MW'], ['지붕 태양광', s => (+s.solar * .6).toFixed(1) + ' MW']]);
    add('yp', '영평사', '장군면 · 산사', '#FFD166', '장군면 산자락의 사찰. 산불 감시와 문화재 환경 센서 거점으로 설정했습니다.', ['세종 서남부의 산사'], [['산불 감시', () => '이상 없음'], ['경내 습도', s => Math.round(52 + 8 * noise(s.T * .1, 14)) + '%']]);
    add('geum', '금강수목원', '금남면 · 휴양림', '#59D38C', '금남면 금강 남쪽의 수목원과 휴양림. 숲 환경과 방문객 흐름을 읽는 구성입니다.', ['세종 남부의 숲'], [['숲 미세먼지', s => Math.max(3, s.pm - 6) + ' ㎍/㎥'], ['휴양림 방문', s => Math.round(20 + 600 * g(s.h, 13.5, 2.8)) + '명']]);
    add('mirae', '세종미래산업단지', '전의면 · 산업단지', '#5B9BFF', '전의면의 산업단지. 물류와 전력, 통근 흐름을 읽는 거점으로 설정했습니다.', ['세종 북서부 산업 거점'], [['단지 전력', s => (12 + 22 * g(s.h, 13.5, 4.5)).toFixed(1) + ' MW'], ['화물차 진출입', s => Math.round(10 + 90 * g(s.h, 11, 4)) + '대/시']]); }
  try { const EX = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/', js = src => new Promise((res, rej) => { const e = document.createElement('script'); e.src = src; e.onload = res; e.onerror = rej; document.head.appendChild(e); }); for (const f of ['shaders/CopyShader.js', 'shaders/LuminosityHighPassShader.js', 'postprocessing/EffectComposer.js', 'postprocessing/RenderPass.js', 'postprocessing/ShaderPass.js', 'postprocessing/UnrealBloomPass.js']) await js(EX + f); } catch (e) {} try { init(); return true; } catch (e) { console.error(e); host.classList.add('fail'); return false; } })();
window.metaCity = {ready, select, LM, ZONES, enter: mvEnter, exit: mvExit, mv, st, region: () => { const b = $('#cityAll'); b && b.click(); }};

/* ---------- 기획도시 도식 + 거점 카드 ---------- */
(() => { const el = $('#cityPlan'); if (!el) return; const p = (a, r) => { const q = ring(a, r); return q[0].toFixed(1) + ' ' + q[1].toFixed(1); };
  let s = `<svg viewBox="-215 -285 430 430" role="img" aria-label="세종 환상형 도시구조 도식"><defs><linearGradient id="cpg" x1="0" x2="1"><stop offset="0" stop-color="#1E5BFF"/><stop offset=".5" stop-color="#2F8BFF"/><stop offset="1" stop-color="#19C3E6"/></linearGradient></defs>`;
  s += `<circle cx="${C.x}" cy="${C.z}" r="88" fill="rgba(89,211,140,.16)" stroke="rgba(89,211,140,.5)" stroke-dasharray="2 4"/>`;
  s += `<path d="M${Array.from({length: 73}, (_, i) => { const x = -215 + i * 6; return x + ' ' + rz(x).toFixed(1); }).join('L')}" fill="none" stroke="#3FB7FF" stroke-width="${RW * 1.2}" stroke-linecap="round" opacity=".5"/>`;
  ZONES.forEach(z => { s += `<path d="M${p(z.a[0] + 2, RR + 30)}A${RR + 30} ${RR + 30} 0 0 0 ${p(z.a[1] - 2, RR + 30)}" fill="none" stroke="${z.c}" stroke-width="42" opacity=".28"/><path d="M${p(z.a[0] + 2, RR + 30)}A${RR + 30} ${RR + 30} 0 0 0 ${p(z.a[1] - 2, RR + 30)}" fill="none" stroke="${z.c}" stroke-width="2.5" transform="translate(0 0)"/>`; const q = ring((z.a[0] + z.a[1]) / 2, RR + 30); s += `<text x="${q[0]}" y="${q[1] - 3}" class="zk">${z.k}</text><text x="${q[0]}" y="${q[1] + 11}" class="zf">${z.f}</text>`; });
  s += `<circle cx="${C.x}" cy="${C.z}" r="${RR}" fill="none" stroke="#FF9A3C" stroke-width="3" stroke-dasharray="1 5" stroke-linecap="round"/><text x="${C.x}" y="${C.z - 20}" class="zc">중앙녹지</text><text x="${C.x}" y="${C.z - 4}" class="zf">공원 · 호수 · 수목원</text>`;
  s += `<circle cx="${BC[0]}" cy="${BC[1]}" r="${BR}" fill="none" stroke="url(#cpg)" stroke-width="5"/><text x="${BC[0] + BR + 8}" y="${BC[1] + 4}" class="zl">이응다리</text>`;
  s += `<circle cx="${HALL[0]}" cy="${HALL[1]}" r="6" fill="#19C3E6"/><circle cx="${HALL[0]}" cy="${HALL[1]}" r="12" fill="none" stroke="#19C3E6" opacity=".6"><animate attributeName="r" values="7;18" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values=".8;0" dur="2.4s" repeatCount="indefinite"/></circle><text x="${HALL[0] - 12}" y="${HALL[1] + 5}" class="zl" text-anchor="end">세종시청</text>`;
  LM.filter(l => !['hall', 'bridge', 'brt', 'park'].includes(l.id)).forEach(l => { s += `<line x1="${l.p[0]}" y1="${l.p[1]}" x2="${HALL[0]}" y2="${HALL[1]}" stroke="${l.c}" stroke-width=".8" stroke-dasharray="3 3" opacity=".7"/><circle cx="${l.p[0]}" cy="${l.p[1]}" r="3.2" fill="${l.c}"/>`; });
  el.innerHTML = s + '</svg>';
  const zl = $('#cityZones'); if (zl) zl.innerHTML = ZONES.map(z => `<li style="--c:${z.c}"><b>${z.k}</b><span>${z.f}</span><em>${z.d}</em></li>`).join('');
  const cc = $('#cityCards'); if (cc) cc.innerHTML = LM.filter(l => l.id !== 'asm').map(l => `<button class="cc" data-city="${l.id}" style="--c:${l.c}"><small>${esc(l.tag)}</small><h3>${esc(l.n)}</h3><p>${esc(l.t)}</p><ul>${l.iot.slice(0, 3).map(q => `<li>${esc(q[0])}</li>`).join('')}</ul><span>3D에서 보기 →</span></button>`).join('');
})();
/* 스크롤에 맞춰 부드럽게 나타나기 */
(() => { if (RM || !('IntersectionObserver' in window)) return; const els = [...document.querySelectorAll('main section .wrap > *, .cplan .wrap > *, .byband .wrap > *, #cityCards > *, .cp3 > div')].filter(e => !e.closest('#cad,#sk') && getComputedStyle(e).position !== 'fixed');
  const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); setTimeout(() => x.target.classList.remove('rv', 'in'), 1500); } }), {threshold: .08, rootMargin: '0px 0px -6% 0px'});
  els.forEach(e => { const i = [...e.parentNode.children].indexOf(e); e.classList.add('rv'); e.style.setProperty('--rd', Math.min(i, 6) * 70 + 'ms'); io.observe(e); }); })();
/* 메타 스퀘어 3D는 화면에 보일 때만 그리기 */
(() => { const b = window.metaBld, sq = document.getElementById('square'); if (!b || !sq || !b.setActive) return; const orig = b.setActive; let want = true, vis = false; b.setActive = v => { want = v; orig(want && vis); };
  b.ready.then(() => { orig(false); new IntersectionObserver(es => { vis = es[0].isIntersecting; orig(want && vis); }, {threshold: .05}).observe(sq); }); })();
})();

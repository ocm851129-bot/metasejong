/* 인테리어 플랫폼: 제품 링크 → 가구 배치 → 최적화 → 3D·구매 목록 (메타인테리어) */
(() => {
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const A = () => window.metaCAD.api, M = () => A().getM(), G = () => A().geo;
const uid = () => Math.random().toString(36).slice(2, 9);
const won = n => '₩' + Math.round(n || 0).toLocaleString('ko-KR');
const P = (x, y) => ({x, y});

/* ---------- categories ---------- */
const CAT = {
  sofa: {n: '소파', front: 800, wall: 1, rt: ['living']},
  lounge: {n: '라운지 체어', front: 500, rt: ['living']},
  coffee: {n: '커피 테이블', rt: ['living']},
  tvstand: {n: 'TV 거실장', front: 1800, wall: 1, rt: ['living']},
  rug: {n: '러그', soft: 1, rt: ['living', 'bed']},
  bed: {n: '침대', front: 600, wall: 1, rt: ['bed']},
  side: {n: '협탁', rt: ['bed']},
  wardrobe: {n: '옷장', front: 700, wall: 1, tall: 1, rt: ['bed']},
  dining: {n: '식탁', front: 0, rt: ['kitchen', 'living']},
  dchair: {n: '식탁 의자', rt: ['kitchen', 'living']},
  desk: {n: '책상', front: 700, wall: 1, rt: ['study', 'bed']},
  shelf: {n: '책장', front: 600, wall: 1, tall: 1, rt: ['study', 'living', 'bed']},
  lamp: {n: '조명', rt: ['living', 'bed']},
  plant: {n: '화분', rt: ['living', 'kitchen']}};
const CATALOG = [
  {id: 'c1', name: '3인 패브릭 소파', cat: 'sofa', w: 2140, d: 920, h: 820, price: 890000, color: '#b8a690', mat: '패브릭 · 오크 다리'},
  {id: 'c2', name: '라운지 체어', cat: 'lounge', w: 780, d: 820, h: 760, price: 390000, color: '#8a5d3a', mat: '가죽 · 월넛'},
  {id: 'c3', name: '원목 커피 테이블', cat: 'coffee', w: 1100, d: 600, h: 400, price: 250000, color: '#a8794e', mat: '오크 원목'},
  {id: 'c4', name: '로우 TV 거실장', cat: 'tvstand', w: 1800, d: 420, h: 450, price: 350000, color: '#e9e4da', mat: '무광 화이트 · 오크'},
  {id: 'c5', name: '울 블렌드 러그', cat: 'rug', w: 2000, d: 1400, h: 10, price: 180000, color: '#d4c6ad', mat: '울 · 면'},
  {id: 'c6', name: '퀸 침대 프레임', cat: 'bed', w: 1640, d: 2140, h: 950, price: 790000, color: '#cbb89c', mat: '패브릭 헤드 · 원목'},
  {id: 'c7', name: '원목 협탁', cat: 'side', w: 450, d: 400, h: 500, price: 120000, color: '#a8794e', mat: '오크 원목'},
  {id: 'c8', name: '4도어 옷장', cat: 'wardrobe', w: 1600, d: 600, h: 2100, price: 1200000, color: '#efebe4', mat: '무광 도장'},
  {id: 'c9', name: '6인 원목 식탁', cat: 'dining', w: 1800, d: 900, h: 740, price: 980000, color: '#8f6440', mat: '월넛 원목'},
  {id: 'c10', name: '다이닝 체어', cat: 'dchair', w: 460, d: 520, h: 800, price: 150000, color: '#3a3836', mat: '스틸 · 패브릭'},
  {id: 'c11', name: '워크 데스크', cat: 'desk', w: 1400, d: 700, h: 740, price: 290000, color: '#c9a77e', mat: '오크 · 스틸'},
  {id: 'c12', name: '오픈 책장', cat: 'shelf', w: 900, d: 350, h: 1900, price: 220000, color: '#d9cdb8', mat: '애쉬 원목'},
  {id: 'c13', name: '플로어 스탠드', cat: 'lamp', w: 400, d: 400, h: 1600, price: 90000, color: '#2b2b2b', mat: '스틸 · 린넨 갓'},
  {id: 'c14', name: '대형 올리브 화분', cat: 'plant', w: 520, d: 520, h: 1500, price: 70000, color: '#6d8b5a', mat: '테라코타'}];
let LIB = []; try { LIB = JSON.parse(localStorage.getItem('mi_furn_lib') || '[]'); } catch (_) { LIB = []; }
const saveLib = () => { try { localStorage.setItem('mi_furn_lib', JSON.stringify(LIB.map(p => ({...p, img: p.img && p.img.length < 180000 ? p.img : ''})))); } catch (_) {} };
const allP = () => [...LIB, ...CATALOG];
const prod = id => allP().find(p => p.id === id) || (M().prods || []).find(p => p.id === id);
const items = () => { const m = M(); if (!m.items) m.items = []; return m.items; };

/* ---------- geometry ---------- */
function quad(it, pad = 0) { const p = prod(it.pid); if (!p) return []; const a = it.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), w = p.w / 2 + pad, d = p.d / 2 + pad;
  return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, y]) => P(it.x + x * c - y * s, it.y + x * s + y * c)); }
function frontZone(it, depth) { const p = prod(it.pid); const a = it.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), w = p.w / 2, y0 = p.d / 2 + 20, y1 = p.d / 2 + depth;
  return [[-w, y0], [w, y0], [w, y1], [-w, y1]].map(([x, y]) => P(it.x + x * c - y * s, it.y + x * s + y * c)); }
function sat(A1, B1) { for (const Q of [A1, B1]) for (let i = 0; i < Q.length; i++) { const p1 = Q[i], p2 = Q[(i + 1) % Q.length], nx = p2.y - p1.y, ny = p1.x - p2.x; let a0 = 1e18, a1 = -1e18, b0 = 1e18, b1 = -1e18;
    for (const v of A1) { const t = v.x * nx + v.y * ny; a0 = Math.min(a0, t); a1 = Math.max(a1, t); } for (const v of B1) { const t = v.x * nx + v.y * ny; b0 = Math.min(b0, t); b1 = Math.max(b1, t); } if (a1 <= b0 + 1 || b1 <= a0 + 1) return false; } return true; }
function wallQuads() { const g = G(), out = []; M().walls.forEach(w => g.pieces(w).sol.forEach(([a, b]) => out.push(g.wallRect(w, a, b)))); return out; }
function doorZones() { const g = G(), out = []; M().ops.forEach(o => { if (o.type !== 'door') return; const h = g.hostOf(o); if (!h) return; const d = g.dir(h.w), n = P(-d.y, d.x), wd = h.t1 - h.t0, a = P(h.w.a.x + d.x * h.t0, h.w.a.y + d.y * h.t0), b = P(h.w.a.x + d.x * h.t1, h.w.a.y + d.y * h.t1);
  // swing side drawn toward -n; keep both sides clear lightly on the swing side
  out.push([a, b, P(b.x - n.x * wd, b.y - n.y * wd), P(a.x - n.x * wd, a.y - n.y * wd)]); }); return out; }
function winZones() { const g = G(), out = []; M().ops.forEach(o => { if (o.type !== 'window') return; const h = g.hostOf(o); if (!h) return; const d = g.dir(h.w), n = P(-d.y, d.x), e = h.w.t / 2 + 350, a = P(h.w.a.x + d.x * h.t0, h.w.a.y + d.y * h.t0), b = P(h.w.a.x + d.x * h.t1, h.w.a.y + d.y * h.t1);
  out.push([P(a.x + n.x * e, a.y + n.y * e), P(b.x + n.x * e, b.y + n.y * e), P(b.x - n.x * e, b.y - n.y * e), P(a.x - n.x * e, a.y - n.y * e)]); }); return out; }
function roomOf(pt) { const g = G(); return M().rooms.find(r => g.inPoly(pt, r.poly)); }
function check() { const WQ = wallQuads(), DZ = doorZones(), WZ = winZones(), its = items(); const issues = [];
  its.forEach((it, i) => { const p = prod(it.pid); it.bad = []; if (!p) return; const q = quad(it), soft = CAT[p.cat] && CAT[p.cat].soft;
    if (!soft) { if (WQ.some(w => sat(q, w))) it.bad.push('벽과 겹침'); its.forEach((o, j) => { if (j !== i && !(CAT[prod(o.pid)?.cat] || {}).soft && sat(q, quad(o))) { if (!(p.cat === 'dchair' && prod(o.pid)?.cat === 'dining') && !(p.cat === 'dining' && prod(o.pid)?.cat === 'dchair')) it.bad.push('가구와 겹침'); } }); }
    if (!soft && DZ.some(z => sat(q, z))) it.bad.push('문 열림 방해');
    if (p.h > 1100 && WZ.some(z => sat(q, z))) it.bad.push('창 가림');
    const fr = (CAT[p.cat] || {}).front; if (fr) { const z = frontZone(it, fr); if (WQ.some(w => sat(z, w)) || its.some((o, j) => j !== i && !(CAT[prod(o.pid)?.cat] || {}).soft && !['coffee', 'dchair', 'side', 'rug'].includes(prod(o.pid)?.cat) && sat(z, quad(o)))) it.bad.push('앞 동선 부족'); }
    const c = quad(it).every(v => roomOf(v)); if (!c && !soft) it.bad.push('실 밖으로 나감');
    it.bad = [...new Set(it.bad)]; it.bad.forEach(b => issues.push(b)); });
  return issues; }
function score() { const its = items(); if (!its.length) return null; check(); const n = its.length, ok = its.filter(i => !i.bad.length).length;
  const fronts = its.filter(i => (CAT[prod(i.pid)?.cat] || {}).front), fOK = fronts.filter(i => !i.bad.includes('앞 동선 부족')).length;
  const foot = its.reduce((s, i) => { const p = prod(i.pid); return s + (p && !(CAT[p.cat] || {}).soft ? p.w * p.d : 0); }, 0), area = M().rooms.reduce((s, r) => s + G().area(r.poly), 0);
  const tot = its.reduce((s, i) => s + (prod(i.pid)?.price || 0), 0);
  const count = k => its.filter(i => i.bad.includes(k)).length;
  const sc = Math.max(0, Math.round(100 - count('벽과 겹침') * 15 - count('가구와 겹침') * 12 - count('문 열림 방해') * 10 - count('창 가림') * 6 - (fronts.length - fOK) * 6 - count('실 밖으로 나감') * 12 - Math.max(0, foot / Math.max(1, area) - .35) * 120));
  return {sc, n, ok, flow: fronts.length ? fOK / fronts.length : 1, occ: foot / Math.max(1, area), tot, col: count('벽과 겹침') + count('가구와 겹침'), door: count('문 열림 방해'), win: count('창 가림')}; }

/* ---------- SVG ---------- */
function shade(hex, f) { const n = parseInt((hex || '#999999').slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; const t = f < 0 ? 0 : 255, k = Math.abs(f); r = Math.round(r + (t - r) * k); g = Math.round(g + (t - g) * k); b = Math.round(b + (t - b) * k); return `rgb(${r},${g},${b})`; }
function topView(p) { const w = p.w, d = p.d, c = p.color || '#b9a48b', dk = shade(c, -.28), lt = shade(c, .25), sw = 'vector-effect="non-scaling-stroke"';
  const R = (x, y, ww, hh, f, r = 40, st = dk) => `<rect x="${x}" y="${y}" width="${ww}" height="${hh}" rx="${r}" fill="${f}" stroke="${st}" stroke-width="1" ${sw}/>`;
  const hw = w / 2, hd = d / 2;
  switch (p.cat) {
    case 'sofa': return R(-hw, -hd, w, d, c, 90) + R(-hw, -hd, w, d * .24, dk, 60) + R(-hw, -hd, 140, d, dk, 60) + R(hw - 140, -hd, 140, d, dk, 60) + `<line x1="0" y1="${-hd + d * .24}" x2="0" y2="${hd - 60}" stroke="${dk}" ${sw}/>`;
    case 'bed': return R(-hw, -hd, w, d, lt, 40) + R(-hw, -hd, w, 90, dk, 20) + R(-hw + 70, -hd + 140, w / 2 - 110, 360, '#fbf8f2', 80) + R(40, -hd + 140, w / 2 - 110, 360, '#fbf8f2', 80) + R(-hw + 30, -hd + d * .36, w - 60, d * .62, c, 40);
    case 'rug': return `<rect x="${-hw}" y="${-hd}" width="${w}" height="${d}" rx="30" fill="${c}" fill-opacity=".55" stroke="${dk}" stroke-dasharray="40 30" stroke-width="1" ${sw}/>`;
    case 'lamp': return `<circle r="${hw}" fill="${lt}" stroke="${dk}" ${sw}/><circle r="${hw * .35}" fill="#ffe2a8" stroke="${dk}" ${sw}/>`;
    case 'plant': return `<circle r="${hw}" fill="#c9774b" stroke="#8a4a2a" ${sw}/><circle r="${hw * .85}" fill="${c}" fill-opacity=".9"/><circle cx="${-hw * .3}" cy="${-hw * .2}" r="${hw * .45}" fill="${shade(c, .2)}"/><circle cx="${hw * .3}" cy="${hw * .25}" r="${hw * .4}" fill="${shade(c, -.15)}"/>`;
    case 'lounge': case 'dchair': return R(-hw, -hd, w, d, c, 80) + R(-hw, -hd, w, d * .26, dk, 60);
    case 'wardrobe': case 'shelf': case 'tvstand': { let s = R(-hw, -hd, w, d, c, 10); const n = p.cat === 'wardrobe' ? 4 : p.cat === 'shelf' ? 3 : 2; for (let i = 1; i < n; i++) s += `<line x1="${-hw + w * i / n}" y1="${-hd}" x2="${-hw + w * i / n}" y2="${hd}" stroke="${dk}" ${sw}/>`; if (p.cat === 'tvstand') s += `<rect x="${-hw * .7}" y="${-hd + 40}" width="${w * .7}" height="60" fill="#1d1d1f"/>`; return s; }
    default: return R(-hw, -hd, w, d, c, p.cat === 'dining' || p.cat === 'coffee' ? 60 : 20) + `<rect x="${-hw + 60}" y="${-hd + 60}" width="${Math.max(10, w - 120)}" height="${Math.max(10, d - 120)}" rx="30" fill="none" stroke="${lt}" stroke-width="1" ${sw}/>`; } }
let fsel = null, fdrag = null;
function svg(k, o = {}) { const its = items(); if (!its.length) return ''; check(); const out = ['<g class="furn">'];
  const order = its.map((it, i) => ({it, i, p: prod(it.pid)})).filter(x => x.p).sort((a, b) => ((CAT[a.p.cat] || {}).soft ? -1 : 0) - ((CAT[b.p.cat] || {}).soft ? -1 : 0));
  order.forEach(({it, i, p}) => { const bad = it.bad && it.bad.length, on = fsel === i && !o.k;
    out.push(`<g transform="translate(${it.x} ${it.y}) rotate(${it.rot})" opacity="${on ? 1 : .96}">${topView(p)}${bad ? `<rect x="${-p.w / 2 - 30}" y="${-p.d / 2 - 30}" width="${p.w + 60}" height="${p.d + 60}" rx="50" fill="rgba(226,64,48,.08)" stroke="#e24030" stroke-width="2" stroke-dasharray="7 5" vector-effect="non-scaling-stroke"/>` : ''}${on ? `<rect x="${-p.w / 2 - 50}" y="${-p.d / 2 - 50}" width="${p.w + 100}" height="${p.d + 100}" rx="60" fill="none" stroke="#0A7FCB" stroke-width="2.2" vector-effect="non-scaling-stroke"/><line x1="0" y1="${p.d / 2 + 50}" x2="0" y2="${p.d / 2 + 50 + 26 * k}" stroke="#0A7FCB" stroke-width="2" vector-effect="non-scaling-stroke"/><circle cx="0" cy="${p.d / 2 + 50 + 34 * k}" r="${8 * k}" fill="#fff" stroke="#0A7FCB" stroke-width="2" vector-effect="non-scaling-stroke"/>` : ''}</g>`);
    if (!o.k && k < 9) out.push(`<text x="${it.x}" y="${it.y}" font-size="${10.5 * k}" text-anchor="middle" dominant-baseline="middle" fill="#0E1B33" font-weight="700" font-family="Pretendard Variable,sans-serif" paint-order="stroke" stroke="rgba(255,255,255,.75)" stroke-width="${3 * k}">${esc(p.name.length > 9 ? p.name.slice(0, 9) + '…' : p.name)}</text>`); });
  out.push('</g>'); return out.join(''); }
function hitItem(p) { const its = items(); for (let i = its.length - 1; i >= 0; i--) { const it = its[i], pr = prod(it.pid); if (!pr) continue; const a = -it.rot * Math.PI / 180, dx = p.x - it.x, dy = p.y - it.y, lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a); if (Math.abs(lx) <= pr.w / 2 + 30 && Math.abs(ly) <= pr.d / 2 + 30) return i; } return -1; }
function down(p, e) { const its = items(); const k = A().K();
  if (fsel != null && its[fsel]) { const it = its[fsel], pr = prod(it.pid), a = it.rot * Math.PI / 180, hy = pr.d / 2 + 50 + 34 * k; const hx = it.x - Math.sin(a) * hy, hyy = it.y + Math.cos(a) * hy; if (Math.hypot(p.x - hx, p.y - hyy) < 14 * k) { A().push(); fdrag = {type: 'rot', it}; return true; } }
  const i = hitItem(p); if (i < 0) { if (fsel != null) { fsel = null; panel(); } return false; }
  fsel = i; A().sel(null); A().push(); fdrag = {type: 'move', it: its[i], dx: p.x - its[i].x, dy: p.y - its[i].y, moved: false}; panel(); return true; }
function move(p, e) { if (!fdrag) return false; const it = fdrag.it;
  if (fdrag.type === 'rot') { let r = Math.atan2(-(p.x - it.x), p.y - it.y) * 180 / Math.PI; if (!e.shiftKey) r = Math.round(r / 15) * 15; it.rot = (r + 360) % 360; return true; }
  it.x = p.x - fdrag.dx; it.y = p.y - fdrag.dy; fdrag.moved = true; if (!e.shiftKey && $('#fSnap') && $('#fSnap').checked) snapWall(it); return true; }
function up() { if (fdrag) { if (fdrag.type === 'move' && !fdrag.moved) A().getM(); fdrag = null; panel(); } }
function snapWall(it) { const p = prod(it.pid); if (!p || (CAT[p.cat] || {}).soft || ['coffee', 'dining', 'dchair', 'lamp', 'plant'].includes(p.cat)) return; const g = G(); let best = null, bd = 1e9;
  M().walls.forEach(w => { const d = g.dir(w), n = P(-d.y, d.x), t = Math.max(0, Math.min(1, g.projT(w, it))); const q = P(w.a.x + (w.b.x - w.a.x) * t, w.a.y + (w.b.y - w.a.y) * t); const side = Math.sign((it.x - q.x) * n.x + (it.y - q.y) * n.y) || 1;
    const gap = Math.hypot(it.x - q.x, it.y - q.y) - w.t / 2 - p.d / 2; if (gap < 260 && gap < bd) { bd = gap; best = {q, n: P(n.x * side, n.y * side), w}; } });
  if (!best) return; const n = best.n, off = best.w.t / 2 + p.d / 2 + 15; it.x = best.q.x + n.x * off; it.y = best.q.y + n.y * off; it.rot = (Math.round(Math.atan2(-n.x, n.y) * 180 / Math.PI) + 360) % 360; }
function del() { if (fsel == null) return false; A().push(); items().splice(fsel, 1); fsel = null; A().draw(); return true; }
function rot(d) { if (fsel == null) return false; A().push(); const it = items()[fsel]; it.rot = (it.rot + d + 360) % 360; A().draw(); return true; }
function count() { return items().length; }

/* ---------- placement ---------- */
function addItem(pid, at) { const p = prod(pid); if (!p) return; const m = M(); if (!m.prods) m.prods = []; if (!m.prods.find(x => x.id === pid)) m.prods.push({...p, img: ''});
  const room = pickRoom(p.cat) || m.rooms[0]; let c = at || (room ? G().centroid(room.poly) : P(0, 0)); A().push(); const it = {id: uid(), pid, x: c.x, y: c.y, rot: 0}; items().push(it); fsel = items().length - 1;
  if (!at && !placeOne(it, true)) { it.x = c.x; it.y = c.y; } A().draw(); toastF(`${p.name}을(를) 놓았습니다. 끌어서 옮기고, 둥근 손잡이로 돌리세요.`); }
const rtype = n => /욕실|화장실|파우더/.test(n) ? 'bath' : /현관|복도|다용도|창고|드레스/.test(n) ? 'util' : /주방|식당|다이닝|키친/.test(n) ? 'kitchen' : /거실|리빙|라운지/.test(n) ? 'living' : /서재|작업|공부/.test(n) ? 'study' : /안방|침실|방$|룸$/.test(n) ? 'bed' : 'other';
function pickRoom(cat, used) { const rs = M().rooms, ar = r => G().area(r.poly); const pref = (CAT[cat] || {}).rt || ['living'];
  for (const t of pref) { let c = rs.filter(r => rtype(r.name) === t).sort((a, b) => ar(b) - ar(a));
    if (t === 'bed' && (cat === 'bed' || cat === 'wardrobe' || cat === 'side')) c.sort((a, b) => (/안방/.test(b.name) ? 1 : 0) - (/안방/.test(a.name) ? 1 : 0) || ar(b) - ar(a));
    if (t === 'bed' && (cat === 'desk' || cat === 'shelf')) { const nb = c.filter(r => !/안방/.test(r.name) && !(used || []).includes(r)); c = nb.length ? nb : c.filter(r => !(used || []).includes(r)); }
    if (c.length) return c[0]; }
  return [...rs].sort((a, b) => ar(b) - ar(a)).find(r => !['bath', 'util'].includes(rtype(r.name))) || rs[0]; }
function edges(room) { const g = G(), out = [], pl = room.poly; for (let i = 0; i < pl.length; i++) { const a = pl[i], b = pl[(i + 1) % pl.length], L = Math.hypot(b.x - a.x, b.y - a.y); if (L < 400) continue; const d = P((b.x - a.x) / L, (b.y - a.y) / L); let n = P(-d.y, d.x);
  const mid = P((a.x + b.x) / 2 + n.x * 30, (a.y + b.y) / 2 + n.y * 30); if (!g.inPoly(mid, pl)) n = P(-n.x, -n.y); out.push({a, b, L, d, n}); } return out; }
function ok(it, strict = true) { check(); const b = it.bad.filter(x => strict || x !== '앞 동선 부족'); return !b.length; }
function placeOne(it, quick) { const p = prod(it.pid); const room = roomOf(it) || pickRoom(p.cat); if (!room) return false; const cat = CAT[p.cat] || {}; const g = G(); let best = null;
  const doors = M().ops.filter(o => o.type === 'door').map(o => P((o.a.x + o.b.x) / 2, (o.a.y + o.b.y) / 2)); const wins = winZones();
  const its = items(); const partner = cat2 => its.find(o => o !== it && prod(o.pid)?.cat === cat2 && roomOf(o) === room);
  const tryAt = (x, y, rot, bonus = 0) => { it.x = x; it.y = y; it.rot = rot; check(); const bad = it.bad; const hard = bad.filter(b => b !== '앞 동선 부족').length; if (hard) return; let s = bonus - (bad.length ? 25 : 0);
    if (p.cat === 'bed' && wins.some(z => sat(quad(it, 150), z))) s -= 45;
    if (p.cat === 'bed') s += Math.min(...doors.map(d => Math.hypot(d.x - x, d.y - y)).concat([9999])) / 120;
    if (p.cat === 'desk' && wins.some(z => sat(quad(it, 400), z))) s += 30;
    if (p.cat === 'sofa') { const tv = partner('tvstand'); if (tv) { const ta = tv.rot * Math.PI / 180, sa = rot * Math.PI / 180; const face = -(Math.sin(ta) * Math.sin(sa) + Math.cos(ta) * Math.cos(sa)); const dd = Math.hypot(tv.x - x, tv.y - y); s += face * 90 - Math.abs(dd - 3000) / 150; } }
    if (p.cat === 'tvstand') { const so = partner('sofa'); if (so) { const ta = rot * Math.PI / 180, sa = so.rot * Math.PI / 180; s += -(Math.sin(ta) * Math.sin(sa) + Math.cos(ta) * Math.cos(sa)) * 40; } else if (wins.some(z => sat(quad(it, 200), z))) s -= 15; }
    if (cat.tall && wins.some(z => sat(quad(it, 300), z))) s -= 50;
    if (!best || s > best.s) best = {s, x, y, rot}; };
  const nearWall = pt => M().walls.some(w => g.segDist(w, pt) < w.t / 2 + 90);
  const halfT = pt => { let t = 75; M().walls.forEach(w => { if (g.segDist(w, pt) < w.t / 2 + 90) t = Math.max(t, w.t / 2); }); return t; };
  if (cat.wall) { edges(room).forEach(e => { if (e.L < p.w + 120) return; const rot = (Math.round(Math.atan2(-e.n.x, e.n.y) * 180 / Math.PI) + 360) % 360, off = halfT(P((e.a.x + e.b.x) / 2, (e.a.y + e.b.y) / 2)) + p.d / 2 + 15;
      for (let s = p.w / 2 + 60; s <= e.L - p.w / 2 - 60; s += quick ? 300 : 150) if ([0, -1, 1].every(k => nearWall(P(e.a.x + e.d.x * (s + k * (p.w / 2 - 60)), e.a.y + e.d.y * (s + k * (p.w / 2 - 60)))))) tryAt(e.a.x + e.d.x * s + e.n.x * off, e.a.y + e.d.y * s + e.n.y * off, rot, -Math.abs(s - e.L / 2) / 400); }); }
  else if (p.cat === 'coffee' || p.cat === 'rug' || p.cat === 'lounge' || p.cat === 'lamp') { const so = partner('sofa'); if (so) { const sp = prod(so.pid), a = so.rot * Math.PI / 180, fx = -Math.sin(a), fy = Math.cos(a), rx = Math.cos(a), ry = Math.sin(a);
      if (p.cat === 'coffee') tryAt(so.x + fx * (sp.d / 2 + 420 + p.d / 2), so.y + fy * (sp.d / 2 + 420 + p.d / 2), so.rot, 50);
      if (p.cat === 'rug') { it.x = so.x + fx * (sp.d / 2 + p.d / 2 - 250); it.y = so.y + fy * (sp.d / 2 + p.d / 2 - 250); it.rot = so.rot; return true; }
      if (p.cat === 'lamp') [1, -1].forEach(sd => tryAt(so.x + rx * sd * (sp.w / 2 + 300), so.y + ry * sd * (sp.w / 2 + 300) - 0, so.rot, 40));
      if (p.cat === 'lounge') [1, -1].forEach(sd => { const d = sp.d / 2 + 1100; tryAt(so.x + fx * d + rx * sd * (sp.w / 2 + 250), so.y + fy * d + ry * sd * (sp.w / 2 + 250), (so.rot + 180 - sd * 35 + 360) % 360, 30); }); } }
  else if (p.cat === 'side' || (p.cat === 'lamp' && partner('bed'))) { const bd = partner('bed'); if (bd) { const bp = prod(bd.pid), a = bd.rot * Math.PI / 180, fx = -Math.sin(a), fy = Math.cos(a), rx = Math.cos(a), ry = Math.sin(a);
      [1, -1].forEach(sd => tryAt(bd.x + rx * sd * (bp.w / 2 + p.w / 2 + 40) - fx * (bp.d / 2 - p.d / 2 - 10), bd.y + ry * sd * (bp.w / 2 + p.w / 2 + 40) - fy * (bp.d / 2 - p.d / 2 - 10), bd.rot, 40)); } }
  else if (p.cat === 'dining') { const c = g.centroid(room.poly); const xs = room.poly.map(q => q.x), ys = room.poly.map(q => q.y); const horiz = Math.max(...xs) - Math.min(...xs) >= Math.max(...ys) - Math.min(...ys);
    for (let dx = -900; dx <= 900; dx += 300) for (let dy = -900; dy <= 900; dy += 300) tryAt(c.x + dx, c.y + dy, horiz ? 0 : 90, -Math.hypot(dx, dy) / 100); }
  else if (p.cat === 'dchair') { const t = partner('dining'); if (t) { const tp = prod(t.pid), a = t.rot * Math.PI / 180, fx = -Math.sin(a), fy = Math.cos(a), rx = Math.cos(a), ry = Math.sin(a);
      const n = its.filter(o => prod(o.pid)?.cat === 'dchair' && o !== it && roomOf(o) === room).length; const slots = []; [-1, 1].forEach(side => [-.3, .3, 0].forEach(u => slots.push({side, u})));
      slots.forEach(({side, u}, k) => { const along = u * tp.w, out = tp.d / 2 + p.d / 2 - 60; tryAt(t.x + rx * along + fx * side * out, t.y + ry * along + fy * side * out, (t.rot + (side > 0 ? 180 : 0)) % 360, 20 - k * 2); }); } }
  if (!best && p.cat === 'plant' || (!best && !cat.wall)) { const pl = room.poly; pl.forEach(v => { const c = g.centroid(pl); const dx = c.x - v.x, dy = c.y - v.y, L = Math.hypot(dx, dy); [450, 700, 1000].forEach(o => tryAt(v.x + dx / L * o, v.y + dy / L * o, 0, 10)); }); }
  if (!best && cat.wall) { const c = g.centroid(room.poly); for (let dx = -2000; dx <= 2000; dx += 400) for (let dy = -2000; dy <= 2000; dy += 400) [0, 90, 180, 270].forEach(r => tryAt(c.x + dx, c.y + dy, r, -50)); }
  if (best) { it.x = best.x; it.y = best.y; it.rot = best.rot; return true; } return false; }
const ORDER = ['bed', 'wardrobe', 'tvstand', 'sofa', 'dining', 'desk', 'shelf', 'side', 'coffee', 'rug', 'dchair', 'lounge', 'lamp', 'plant'];
function optimize() { const its = items(); if (!its.length) { toastF('먼저 제품을 담아 주세요. "추천 세트 담기"로 시작해도 됩니다.'); return; } A().push();
  its.forEach(it => { it.x = -1e7; it.y = -1e7; });
  const sorted = [...its].sort((a, b) => ORDER.indexOf(prod(a.pid)?.cat) - ORDER.indexOf(prod(b.pid)?.cat));
  const roomFor = new Map(); const used = [];
  sorted.forEach(it => { const p = prod(it.pid); let room = pickRoom(p.cat, used); if (p.cat === 'desk' || p.cat === 'shelf') used.push(room);
    const anchor = {side: 'bed', coffee: 'sofa', rug: 'sofa', lounge: 'sofa', dchair: 'dining'}[p.cat]; if (anchor) { const a = its.find(o => prod(o.pid)?.cat === anchor && o.x > -1e6); if (a) room = roomOf(a) || room; }
    if (p.cat === 'lamp') { const s = its.find(o => prod(o.pid)?.cat === 'sofa' && o.x > -1e6); if (s) room = roomOf(s) || room; }
    const c = G().centroid(room.poly); it.x = c.x; it.y = c.y; placeOne(it, false) || (() => { it.x = c.x; it.y = c.y; })(); });
  fsel = null; A().draw(); const s = score(); toastF(`최적 배치를 마쳤습니다. 점수 ${s.sc}점 · 동선 확보 ${Math.round(s.flow * 100)}%`); }
function starter() { const rs = M().rooms; if (!rs.length) { toastF('먼저 도면을 만들거나 예시 아파트를 불러오세요.'); return; } A().push();
  const want = []; const has = re => rs.some(r => re.test(r.name)); const beds = rs.filter(r => rtype(r.name) === 'bed').length;
  if (has(/거실|리빙/)) want.push('c1', 'c3', 'c4', 'c5', 'c13', 'c14', 'c2'); if (beds) want.push('c6', 'c7', 'c7', 'c8'); if (rs.some(r => rtype(r.name) === 'kitchen')) want.push('c9', 'c10', 'c10', 'c10', 'c10'); if (beds > 1 || has(/서재|작업/)) want.push('c11', 'c12');
  const m = M(); if (!m.prods) m.prods = []; want.forEach(id => { const p = prod(id); if (!m.prods.find(x => x.id === id)) m.prods.push({...p}); items().push({id: uid(), pid: id, x: 0, y: 0, rot: 0}); });
  optimize(); }

/* ---------- 3D ---------- */
function build3d(Gp, MT) { const T = THREE, mm = 1 / 1000; items().forEach(it => { const p = prod(it.pid); if (!p) return; const g = new T.Group(); g.position.set(it.x * mm, 0, it.y * mm); g.rotation.y = -it.rot * Math.PI / 180; Gp.add(g);
  const col = new T.Color(p.color || '#b9a48b'); const mat = new T.MeshStandardMaterial({color: col, roughness: .75}), dark = new T.MeshStandardMaterial({color: col.clone().multiplyScalar(.6), roughness: .7}), wood = new T.MeshStandardMaterial({color: '#7a5235', roughness: .55}), metal = new T.MeshStandardMaterial({color: '#2b2b2b', roughness: .35, metalness: .6}), white = new T.MeshStandardMaterial({color: '#f6f3ee', roughness: .5});
  const B = (w, h, d, x, y, z, m) => { const o = new T.Mesh(new T.BoxGeometry(w * mm, h * mm, d * mm), m); o.position.set(x * mm, y * mm, z * mm); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const C = (rt, rb, h, x, y, z, m, seg = 20) => { const o = new T.Mesh(new T.CylinderGeometry(rt * mm, rb * mm, h * mm, seg), m); o.position.set(x * mm, y * mm, z * mm); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const w = p.w, d = p.d, h = p.h, legs = (lh, m, inset = 60, r = 22) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => C(r, r * .8, lh, sx * (w / 2 - inset), lh / 2, sz * (d / 2 - inset), m, 10));
  switch (p.cat) {
    case 'sofa': legs(110, wood, 90); B(w, 220, d, 0, 220, 0, mat); B(w, h - 330, d * .24, 0, 330 + (h - 330) / 2, -d / 2 + d * .12, mat); B(150, 330, d, -w / 2 + 75, 495, 0, mat); B(150, 330, d, w / 2 - 75, 495, 0, mat); [-1, 1].forEach(s => B(w / 2 - 170, 140, d * .7, s * (w / 4 - 20), 400, d * .1, mat)); break;
    case 'lounge': legs(300, wood, 80, 18); B(w, 120, d, 0, 360, 0, mat); B(w, h - 360, 140, 0, 360 + (h - 360) / 2, -d / 2 + 70, mat); break;
    case 'coffee': case 'dining': case 'desk': case 'side': { const top = p.cat === 'side' ? h : 35; legs(h - 35, p.cat === 'desk' ? metal : wood, 60, p.cat === 'dining' ? 32 : 22); B(w, 35, d, 0, h - 17, 0, mat); if (p.cat === 'side') B(w - 40, h - 120, d - 40, 0, (h - 120) / 2 + 80, 0, mat); if (p.cat === 'desk') B(w * .32, 140, d - 60, w * .3, h - 110, 0, mat); break; }
    case 'dchair': legs(450, metal, 40, 14); B(w, 40, d, 0, 465, 0, mat); B(w, 360, 40, 0, 640, -d / 2 + 20, mat); break;
    case 'bed': B(w, 300, d, 0, 150, 0, wood); B(w - 40, 220, d - 60, 0, 410, 20, white); B(w + 40, h, 90, 0, h / 2, -d / 2 + 45, mat); B(w - 60, 60, d * .62, 0, 545, d * .17, mat); [-1, 1].forEach(s => B(w / 2 - 120, 120, 380, s * (w / 4), 570, -d / 2 + 300, white)); break;
    case 'wardrobe': B(w, h, d, 0, h / 2, 0, mat); for (let i = 1; i < 4; i++) B(8, h - 60, 6, -w / 2 + w * i / 4, h / 2, d / 2 + 2, dark); [-.38, -.12, .12, .38].forEach(u => B(14, 300, 14, u * w + (u < 0 ? 40 : -40), h / 2, d / 2 + 10, metal)); break;
    case 'shelf': B(w, h, 30, 0, h / 2, -d / 2 + 15, mat); [-w / 2 + 15, w / 2 - 15].forEach(x => B(30, h, d, x, h / 2, 0, mat)); for (let i = 0; i < 5; i++) { const y = 30 + i * (h - 60) / 4; B(w, 25, d, 0, y, 0, mat); if (i < 4) for (let k = 0; k < 6; k++) B(50 + (k % 3) * 15, 220 + (k % 2) * 50, d * .7, -w / 2 + 80 + k * 120, y + 130, 0, new T.MeshStandardMaterial({color: ['#8b3a3a', '#2f4858', '#c9a96e', '#5a6b4f', '#e5ddd0', '#33302d'][k], roughness: .8})); } break;
    case 'tvstand': B(w, h - 80, d, 0, (h - 80) / 2 + 80, 0, mat); legs(80, wood, 60, 18); B(w * .72, w * .72 * .5625, 40, 0, h + 30 + w * .72 * .5625 / 2, -d / 4, new T.MeshStandardMaterial({color: '#0e0e10', roughness: .15, metalness: .4})); break;
    case 'rug': B(w, 12, d, 0, 6, 0, new T.MeshStandardMaterial({color: col, roughness: 1})); break;
    case 'lamp': C(170, 190, 30, 0, 15, 0, metal); C(14, 14, h - 300, 0, (h - 300) / 2, 0, metal); C(150, 210, 300, 0, h - 150, 0, new T.MeshStandardMaterial({color: '#f3e7cf', emissive: '#ffd9a0', emissiveIntensity: .6, roughness: .8, side: T.DoubleSide}), 24); break;
    case 'plant': C(w / 2 * .8, w / 2 * .6, 420, 0, 210, 0, new T.MeshStandardMaterial({color: '#b86a44', roughness: .9})); for (let k = 0; k < 6; k++) { const m = new T.Mesh(new T.IcosahedronGeometry((180 + k * 20) * mm, 1), new T.MeshStandardMaterial({color: col.clone().offsetHSL(0, 0, (k % 3 - 1) * .06), roughness: .9, flatShading: true})); m.position.set(Math.cos(k * 1.7) * 140 * mm, (650 + k * 140) * mm, Math.sin(k * 1.7) * 140 * mm); m.castShadow = true; g.add(m); } C(12, 12, h - 500, 0, 420 + (h - 500) / 2, 0, wood, 6); break;
    default: B(w, h, d, 0, h / 2, 0, mat); } }); }

/* ---------- UI ---------- */
let dl = null; (async () => { try { dl = await window.claude?.use?.('downloads'); } catch (_) {} })();
let smp = null; (async () => { try { smp = await window.claude?.use?.('sample'); } catch (_) {} })();
function toastF(t) { const e = $('#cToast'); if (!e) return; e.textContent = t; e.classList.add('on'); clearTimeout(toastF.t); toastF.t = setTimeout(() => e.classList.remove('on'), 4200); }
let fcat = 'all', fq = '';
function libRender() { const box = $('#fLib'); if (!box) return; const list = allP().filter(p => (fcat === 'all' || p.cat === fcat) && (!fq || (p.name + p.mat + (CAT[p.cat] || {}).n).includes(fq)));
  box.innerHTML = list.map(p => `<article class="fp"><div class="th" style="--c:${esc(p.color || '#ccc')}">${p.img ? `<img src="${esc(p.img)}" alt="">` : `<svg viewBox="${-p.w / 2 - 80} ${-p.d / 2 - 80} ${p.w + 160} ${p.d + 160}" preserveAspectRatio="xMidYMid meet">${topView(p)}</svg>`}</div>
    <div class="in"><b>${esc(p.name)}</b><span>${esc((CAT[p.cat] || {}).n || '')} · ${p.w}×${p.d}×${p.h}</span><span class="pr">${won(p.price)}${p.src ? ` · ${esc(p.src)}` : p.url ? '' : ' · 예시 상품'}</span></div>
    <div class="ac"><button class="btn l" data-add="${esc(p.id)}">배치</button>${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener" aria-label="제품 페이지 열기">링크</a>` : ''}${p.id.startsWith('u') ? `<button class="x" data-rm="${esc(p.id)}" aria-label="라이브러리에서 빼기">×</button>` : ''}</div></article>`).join('') || '<p class="hlp">조건에 맞는 제품이 없습니다.</p>'; }
function panel() { const box = $('#fPlaced'); if (!box) return; const its = items(); const s = score();
  const agg = {}; its.forEach(it => { const p = prod(it.pid); if (!p) return; (agg[p.id] = agg[p.id] || {p, n: 0}).n++; });
  $('#fScore').innerHTML = s ? `<div class="sc"><b style="--v:${s.sc}">${s.sc}</b><span>배치 점수</span></div><dl><dt>동선 확보</dt><dd>${Math.round(s.flow * 100)}%</dd><dt>바닥 점유</dt><dd>${Math.round(s.occ * 100)}%</dd><dt>충돌·문·창</dt><dd class="${s.col + s.door + s.win ? 'bad' : ''}">${s.col} · ${s.door} · ${s.win}</dd><dt>가구 예산</dt><dd>${won(s.tot)}</dd></dl>` : '<p class="hlp">제품을 담으면 동선·충돌·예산을 계산합니다.</p>';
  box.innerHTML = Object.values(agg).map(({p, n}) => `<div class="fl"><i style="background:${esc(p.color)}"></i><span><b>${esc(p.name)}</b>${n > 1 ? ` × ${n}` : ''}</span><em>${won(p.price * n)}</em>${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">구매</a>` : '<small>예시</small>'}</div>`).join('');
  const S = $('#fSel'); if (fsel != null && its[fsel]) { const it = its[fsel], p = prod(it.pid); S.hidden = false; S.innerHTML = `<b>${esc(p.name)}</b><span>${p.w}×${p.d}×${p.h}mm · ${won(p.price)}</span>${it.bad && it.bad.length ? `<p class="bad">${it.bad.map(esc).join(' · ')}</p>` : '<p class="good">문제 없음</p>'}<div class="r"><button data-r="-90">↺ 90°</button><button data-r="90">↻ 90°</button><button data-dup>복제</button><button data-del>빼기</button></div>`; } else S.hidden = true;
  const cnt = $('#fCount'); if (cnt) cnt.textContent = its.length ? `${its.length}개` : ''; }
function openLib(v) { $('#fDrawer').classList.toggle('on', v); if (v) libRender(); }

/* product from link */
function host(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (_) { return ''; } }
async function fromLink() { const u = $('#fUrl').value.trim(); const st = $('#fLinkSt'); if (!/^https?:\/\//.test(u)) { st.textContent = 'http로 시작하는 제품 주소를 붙여 넣어 주세요.'; return; }
  const h = host(u); $('#fForm').hidden = false; $('#fSrc').value = h; let slug = decodeURIComponent(u.split('?')[0].split('/').filter(Boolean).pop() || '').replace(/[-_]+/g, ' ');
  if (!$('#fName').value) $('#fName').value = slug.slice(0, 40);
  const lim = smp && smp.limits ? await smp.limits().catch(() => ({})) : {};
  if (!smp) { st.textContent = '이 화면에서는 AI로 제품 정보를 찾을 수 없습니다. 아래 칸에 이름·치수·가격을 직접 넣어 주세요.'; return; }
  st.textContent = 'AI가 제품 정보를 찾는 중입니다…'; $('#fFetch').disabled = true;
  try { const cats = Object.entries(CAT).map(([k, v]) => `${k}=${v.n}`).join(', ');
    const J = await smp.json(`A shopper pasted this furniture product URL: ${u}\nFind this exact product (search the web by the shop "${h}" and the product name or id in the URL). Return ONLY JSON: {"name":"Korean product name, short","category":"one key of: ${cats}","w":width_mm,"d":depth_mm,"h":height_mm,"price":price_in_KRW_number,"color":"#hex main colour","material":"short Korean","confidence":"high|medium|low","source_url":"page you used"}. Width is the longest horizontal side. If you cannot find it, infer from the URL text and set confidence low.`, {webSearch: !!lim.webSearch, modelTier: 'default'});
    if (J) { if (J.name) $('#fName').value = J.name; if (J.category && CAT[J.category]) $('#fCat').value = J.category; ['w', 'd', 'h'].forEach(k => { if (+J[k] > 0) $('#f' + k.toUpperCase()).value = Math.round(J[k]); }); if (+J.price > 0) $('#fPrice').value = Math.round(J.price); if (/^#[0-9a-f]{6}$/i.test(J.color || '')) $('#fColor').value = J.color; if (J.material) $('#fMat').value = J.material;
      st.textContent = J.confidence === 'low' ? '정확한 정보를 찾지 못해 주소로 추정했습니다. 치수와 가격을 꼭 확인해 주세요.' : '제품 정보를 채웠습니다. 치수와 가격이 맞는지 확인한 뒤 추가하세요.'; } }
  catch (e) { st.textContent = e && e.code === 'rate_limited' ? '요청이 많습니다. 잠시 뒤 다시 시도하거나 직접 입력해 주세요.' : '정보를 찾지 못했습니다. 직접 입력해 주세요.'; }
  finally { $('#fFetch').disabled = false; } }
function addFromForm() { const g = id => $(id).value.trim(); const w = +g('#fW'), d = +g('#fD'), h = +g('#fH'); if (!g('#fName') || !(w > 0 && d > 0)) { $('#fLinkSt').textContent = '이름과 가로·깊이(mm)는 꼭 넣어 주세요.'; return; }
  const p = {id: 'u' + uid(), name: g('#fName').slice(0, 40), cat: g('#fCat'), w, d, h: h || 800, price: +g('#fPrice') || 0, color: g('#fColor'), mat: g('#fMat'), url: /^https?:\/\//.test(g('#fUrl')) ? g('#fUrl') : '', src: g('#fSrc'), img: $('#fImgP').dataset.img || ''};
  LIB.unshift(p); saveLib(); ['#fUrl', '#fName', '#fW', '#fD', '#fH', '#fPrice', '#fMat', '#fSrc'].forEach(id => $(id).value = ''); $('#fImgP').dataset.img = ''; $('#fImgP').innerHTML = ''; $('#fForm').hidden = true; $('#fLinkSt').textContent = `${p.name}을(를) 라이브러리에 추가했습니다.`; fcat = 'all'; libRender(); addItem(p.id); }
function photo(file) { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'), s = Math.min(1, 320 / Math.max(im.width, im.height)); c.width = im.width * s; c.height = im.height * s; const x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height);
  const dt = x.getImageData(0, 0, c.width, c.height).data; let R = 0, Gg = 0, Bb = 0, n = 0; for (let i = 0; i < dt.length; i += 16) { const r2 = dt[i], g2 = dt[i + 1], b2 = dt[i + 2]; if (r2 + g2 + b2 > 690 || r2 + g2 + b2 < 30) continue; R += r2; Gg += g2; Bb += b2; n++; } if (n) $('#fColor').value = '#' + [R, Gg, Bb].map(v => Math.round(v / n).toString(16).padStart(2, '0')).join('');
  const url = c.toDataURL('image/jpeg', .82); $('#fImgP').dataset.img = url; $('#fImgP').innerHTML = `<img src="${url}" alt="">`; }; im.src = r.result; }; r.readAsDataURL(file); }

/* AI placement */
async function aiPlace() { const its = items(); if (!its.length) { toastF('먼저 제품을 담아 주세요.'); return; } if (!smp) { optimize(); toastF('이 화면에서는 AI를 쓸 수 없어 규칙 기반 최적 배치를 적용했습니다.'); return; }
  const b = $('#fAI'); b.disabled = true; b.textContent = 'AI 배치 중…';
  const data = {rooms: M().rooms.map(r => ({name: r.name, poly: r.poly.map(p => [Math.round(p.x), Math.round(p.y)])})), doors: M().ops.filter(o => o.type === 'door').map(o => [[Math.round(o.a.x), Math.round(o.a.y)], [Math.round(o.b.x), Math.round(o.b.y)]]), windows: M().ops.filter(o => o.type === 'window').map(o => [[Math.round(o.a.x), Math.round(o.a.y)], [Math.round(o.b.x), Math.round(o.b.y)]]),
    items: its.map((it, i) => { const p = prod(it.pid); return {i, kind: p.cat, name: p.name, w: p.w, d: p.d, h: p.h}; })};
  try { const J = await smp.json(`You are a senior interior designer. Arrange the furniture in this Korean apartment plan for the best daily use. Units are millimetres, y grows downward. Each item is a rectangle w (local x) by d (local y) centred at (x,y), rotated by rot degrees clockwise; its FRONT faces local +y after rotation (rot=0 front faces +y/down, rot=180 faces up). Rules: backs of sofas, beds, wardrobes, TV stands, desks, shelves against walls; keep 800 mm walkways in front of sofas, beds and wardrobes; never block door swings; tall items (h>1100) away from windows; sofa faces TV stand 2.4–3.5 m apart; coffee table 400–450 mm in front of sofa; bedside tables beside the bed head; dining chairs around the dining table; rugs under the sofa front. Plan: ${JSON.stringify(data)}\nReturn ONLY JSON {"placements":[{"i":index,"x":mm,"y":mm,"rot":deg}],"notes":["up to 3 short Korean sentences explaining the layout"]}.`, {modelTier: 'complex'});
    if (J && Array.isArray(J.placements)) { A().push(); J.placements.forEach(pl => { const it = its[pl.i]; if (it && isFinite(pl.x) && isFinite(pl.y)) { it.x = +pl.x; it.y = +pl.y; it.rot = ((Math.round(+pl.rot / 5) * 5) % 360 + 360) % 360; } });
      its.forEach(it => { check(); if (it.bad.some(x => x !== '앞 동선 부족')) placeOne(it, false); }); fsel = null; A().draw(); const s = score(); toastF(`AI 배치를 적용했습니다. 점수 ${s.sc}점`); if (J.notes) { const m = M(); m.notes = [...J.notes.map(String).slice(0, 3), ...(m.notes || []).slice(0, 3)]; A().draw(); } }
    else { optimize(); } }
  catch (e) { optimize(); toastF('AI 배치를 받지 못해 규칙 기반 최적 배치를 적용했습니다.'); }
  finally { b.disabled = false; b.textContent = 'AI 디자이너 배치'; } }

/* CSV */
async function csv() { const its = items(); if (!its.length) { toastF('구매 목록이 비어 있습니다.'); return; } const agg = {}; its.forEach(it => { const p = prod(it.pid); (agg[p.id] = agg[p.id] || {p, n: 0}).n++; });
  const rows = [['제품', '분류', '가로', '깊이', '높이', '수량', '단가', '금액', '링크']].concat(Object.values(agg).map(({p, n}) => [p.name, (CAT[p.cat] || {}).n, p.w, p.d, p.h, n, p.price, p.price * n, p.url || '예시 상품']));
  const t = '\ufeff' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n'); const name = 'metainterior-furniture.csv';
  if (dl) { try { await dl.save({filename: name, data: new Blob([t], {type: 'text/csv'})}); toastF('구매 목록 저장을 요청했습니다.'); return; } catch (e) { if (e && e.code === 'cancelled') return; } }
  try { await navigator.clipboard.writeText(t); toastF('파일 저장이 막혀 있어 구매 목록을 클립보드에 복사했습니다.'); } catch (_) { toastF('저장할 수 없습니다.'); } }

/* demo apartment */
const APT = {walls: [
  {a: {x: 0, y: 0}, b: {x: 10800, y: 0}, t: 250, ext: true}, {a: {x: 10800, y: 0}, b: {x: 10800, y: 8400}, t: 250, ext: true}, {a: {x: 10800, y: 8400}, b: {x: 0, y: 8400}, t: 250, ext: true}, {a: {x: 0, y: 8400}, b: {x: 0, y: 0}, t: 250, ext: true},
  {a: {x: 6000, y: 0}, b: {x: 6000, y: 8400}, t: 150, ext: false}, {a: {x: 6000, y: 4200}, b: {x: 10800, y: 4200}, t: 150, ext: false}, {a: {x: 6000, y: 2600}, b: {x: 10800, y: 2600}, t: 150, ext: false}, {a: {x: 8400, y: 2600}, b: {x: 8400, y: 4200}, t: 150, ext: false}],
  ops: [{type: 'door', a: {x: 6300, y: 4200}, b: {x: 7200, y: 4200}}, {type: 'door', a: {x: 9000, y: 2600}, b: {x: 9900, y: 2600}}, {type: 'door', a: {x: 8400, y: 3000}, b: {x: 8400, y: 3800}}, {type: 'door', a: {x: 6000, y: 2750}, b: {x: 6000, y: 3650}}, {type: 'door', a: {x: 10800, y: 2900}, b: {x: 10800, y: 3900}},
    {type: 'window', a: {x: 600, y: 8400}, b: {x: 5400, y: 8400}}, {type: 'window', a: {x: 6700, y: 8400}, b: {x: 10200, y: 8400}}, {type: 'window', a: {x: 1000, y: 0}, b: {x: 3200, y: 0}}, {type: 'window', a: {x: 6800, y: 0}, b: {x: 9800, y: 0}}],
  rooms: [{name: '거실', poly: [{x: 0, y: 3600}, {x: 6000, y: 3600}, {x: 6000, y: 8400}, {x: 0, y: 8400}]}, {name: '주방·식당', poly: [{x: 0, y: 0}, {x: 6000, y: 0}, {x: 6000, y: 3600}, {x: 0, y: 3600}]},
    {name: '안방', poly: [{x: 6000, y: 4200}, {x: 10800, y: 4200}, {x: 10800, y: 8400}, {x: 6000, y: 8400}]}, {name: '침실', poly: [{x: 6000, y: 0}, {x: 10800, y: 0}, {x: 10800, y: 2600}, {x: 6000, y: 2600}]},
    {name: '욕실', poly: [{x: 6000, y: 2600}, {x: 8400, y: 2600}, {x: 8400, y: 4200}, {x: 6000, y: 4200}]}, {name: '현관', poly: [{x: 8400, y: 2600}, {x: 10800, y: 2600}, {x: 10800, y: 4200}, {x: 8400, y: 4200}]}]};
function demo(withFurn = true) { window.metaCAD.open(); setTimeout(() => { A().setModel(APT, ['예시 아파트(약 27평형) 평면입니다. 치수는 벽 중심선 기준입니다.']); if (withFurn) starter(); }, 120); }

/* wire */
const bind = () => {
  $('#fOpen').onclick = () => openLib(true); $('#fClose').onclick = () => openLib(false);
  $('#fStarter').onclick = starter; $('#fOpt').onclick = optimize; $('#fAI').onclick = aiPlace; $('#fCsv').onclick = csv; $('#fDemo').onclick = () => demo(true);
  $('#fClear').onclick = () => { if (!items().length) return; A().push(); M().items = []; fsel = null; A().draw(); toastF('배치한 가구를 모두 뺐습니다. 되돌리기로 복구할 수 있습니다.'); };
  $('#fFetch').onclick = fromLink; $('#fUrl').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); fromLink(); } e.stopPropagation(); });
  $('#fManual').onclick = () => { $('#fForm').hidden = false; $('#fName').focus(); }; $('#fAdd').onclick = addFromForm; $('#fImg').addEventListener('change', e => { const f = e.target.files[0]; if (f) photo(f); });
  $('#fForm').addEventListener('keydown', e => e.stopPropagation());
  $('#fSearch').addEventListener('input', e => { fq = e.target.value.trim(); libRender(); }); $('#fSearch').addEventListener('keydown', e => e.stopPropagation());
  $('#fCats').innerHTML = `<button data-c="all" aria-pressed="true">전체</button>` + Object.entries(CAT).map(([k, v]) => `<button data-c="${k}" aria-pressed="false">${v.n}</button>`).join('');
  $('#fCats').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; fcat = b.dataset.c; document.querySelectorAll('#fCats button').forEach(x => x.setAttribute('aria-pressed', x === b)); libRender(); });
  $('#fLib').addEventListener('click', e => { const a = e.target.closest('[data-add]'); if (a) { if (!M().rooms.length && !M().walls.length) { toastF('도면이 없어 예시 아파트를 먼저 불러옵니다.'); A().setModel(APT, []); } addItem(a.dataset.add); return; }
    const r = e.target.closest('[data-rm]'); if (r) { LIB = LIB.filter(p => p.id !== r.dataset.rm); saveLib(); libRender(); } });
  $('#fSel').addEventListener('click', e => { const its = items(); if (fsel == null) return; const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.r) rot(+b.dataset.r); if (b.hasAttribute('data-del')) del(); if (b.hasAttribute('data-dup')) { A().push(); const it = its[fsel]; its.push({...it, id: uid(), x: it.x + 300, y: it.y + 300}); fsel = its.length - 1; A().draw(); } });
  document.querySelectorAll('[data-fdemo]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); demo(true); }));
  libRender(); panel(); };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();
window.metaFurn = {svg, down, move, up, del, rot, count, build3d, panel, optimize, starter, demo};
})();

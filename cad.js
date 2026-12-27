/* 도면 AI — 이미지 → 건물 구조 → CAD (메타인테리어) */
(() => {
const $ = s => document.querySelector(s);
const cad = $('#cad'), svg = $('#cSvg'), view = $('#cView'), v3 = $('#c3dv');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
const ROOMC = ['#C8DCFF','#C9EEF8','#FFD9B8','#C6E4FF','#D2F2DE','#FFEAAE','#DAE8FF'];
const H_WALL = 2700, DOOR_H = 2100, SILL = 900;

let M = {walls: [], ops: [], rooms: [], notes: []};
let IMG = null;               // {url, w, h, s(mm per px), name}
let tool = 'select', sel = null, draft = null, calPts = [], drag = null, space = false;
let vb = {x: -1500, y: -1500, w: 16000, h: 10000};
let undoS = [], redoS = [];
let kind = 'plan';
const opt = {img: true, grid: true, dim: true, len: false, names: true, ortho: true, snap: true, op: .45, ext: false};

/* ---------- geometry ---------- */
const P = (x, y) => ({x, y});
const sub = (a, b) => P(a.x - b.x, a.y - b.y), add = (a, b) => P(a.x + b.x, a.y + b.y), mul = (a, k) => P(a.x * k, a.y * k);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const dir = w => { const L = dist(w.a, w.b) || 1; return P((w.b.x - w.a.x) / L, (w.b.y - w.a.y) / L); };
function projT(w, p) { const d = sub(w.b, w.a), L2 = d.x * d.x + d.y * d.y || 1; return ((p.x - w.a.x) * d.x + (p.y - w.a.y) * d.y) / L2; }
function segDist(w, p) { const t = Math.max(0, Math.min(1, projT(w, p))); return dist(p, add(w.a, mul(sub(w.b, w.a), t))); }
function wallRect(w, s0 = 0, s1 = null) { const d = dir(w), n = P(-d.y, d.x), L = dist(w.a, w.b), h = w.t / 2;
  if (s1 == null) { s0 = -h; s1 = L + h; }
  const a = add(w.a, mul(d, s0)), b = add(w.a, mul(d, s1));
  return [add(a, mul(n, h)), add(b, mul(n, h)), sub(b, mul(n, h)), sub(a, mul(n, h))]; }
function hostOf(o) { const m = mul(add(o.a, o.b), .5); let best = null, bd = 1e9;
  M.walls.forEach((w, i) => { const d = segDist(w, m); const od = dir({a: o.a, b: o.b}), wd = dir(w); const par = Math.abs(od.x * wd.x + od.y * wd.y);
    const score = d + (par < .8 ? 5000 : 0); if (score < bd) { bd = score; best = i; } });
  if (best == null || bd > 600) return null;
  const w = M.walls[best], L = dist(w.a, w.b); let t0 = projT(w, o.a) * L, t1 = projT(w, o.b) * L; if (t0 > t1) [t0, t1] = [t1, t0];
  return {w, i: best, t0: Math.max(0, t0), t1: Math.min(L, t1), L}; }
function area(poly) { let s = 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; s += a.x * b.y - b.x * a.y; } return Math.abs(s) / 2; }
function centroid(poly) { let x = 0, y = 0, a = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], c = p.x * q.y - q.x * p.y; a += c; x += (p.x + q.x) * c; y += (p.y + q.y) * c; }
  if (Math.abs(a) < 1e-6) return poly.reduce((s, p) => P(s.x + p.x / poly.length, s.y + p.y / poly.length), P(0, 0)); a *= 3; return P(x / a, y / a); }
function inPoly(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; }
function bbox() { const pts = []; M.walls.forEach(w => wallRect(w).forEach(p => pts.push(p))); M.rooms.forEach(r => r.poly.forEach(p => pts.push(p)));
  if (!pts.length) return null; const xs = pts.map(p => p.x), ys = pts.map(p => p.y); return {x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys)}; }
function pieces(w) { // solid spans along wall, and openings on it
  const L = dist(w.a, w.b), h = w.t / 2; const os = M.ops.map(o => ({o, h: hostOf(o)})).filter(x => x.h && x.h.w === w).map(x => ({type: x.o.type, t0: x.h.t0, t1: x.h.t1, o: x.o})).sort((a, b) => a.t0 - b.t0);
  const sol = []; let c = -h; os.forEach(o => { if (o.t0 > c) sol.push([c, o.t0]); c = Math.max(c, o.t1); }); if (L + h > c) sol.push([c, L + h]); return {sol, os}; }
const fmt = n => Math.round(n).toLocaleString('ko-KR');
const m2 = a => a / 1e6;

/* ---------- history ---------- */
const snap = () => JSON.stringify({M, s: IMG && IMG.s});
function push() { undoS.push(snap()); if (undoS.length > 80) undoS.shift(); redoS = []; }
function restore(s) { const o = JSON.parse(s); M = o.M; if (IMG && o.s) IMG.s = o.s; sel = null; draw(); }
function undo() { if (!undoS.length) return; redoS.push(snap()); restore(undoS.pop()); }
function redo() { if (!redoS.length) return; undoS.push(snap()); restore(redoS.pop()); }

/* ---------- view ---------- */
const K = () => vb.w / Math.max(1, view.clientWidth); // mm per screen px
function toMM(e) { const r = svg.getBoundingClientRect(); return P(vb.x + (e.clientX - r.left) / r.width * vb.w, vb.y + (e.clientY - r.top) / r.height * vb.h); }
function setAspect() { const r = view.getBoundingClientRect(); if (!r.width) return; vb.h = vb.w * r.height / r.width; }
function fit() { const b = bbox() || (IMG ? {x0: 0, y0: 0, x1: IMG.w * IMG.s, y1: IMG.h * IMG.s} : {x0: 0, y0: 0, x1: 12000, y1: 9000});
  const r = view.getBoundingClientRect(), pad = 1800, w = b.x1 - b.x0 + pad * 2, h = b.y1 - b.y0 + pad * 2; const ar = r.width / Math.max(1, r.height);
  if (w / h > ar) { vb.w = w; vb.h = w / ar; } else { vb.h = h; vb.w = h * ar; } vb.x = (b.x0 + b.x1) / 2 - vb.w / 2; vb.y = (b.y0 + b.y1) / 2 - vb.h / 2; draw(); }

/* ---------- snapping ---------- */
function snapP(p, ref) { const k = K();
  if (opt.snap) { let best = null, bd = 12 * k; M.walls.forEach(w => [w.a, w.b].forEach(q => { const d = dist(p, q); if (d < bd) { bd = d; best = q; } })); if (best) return P(best.x, best.y); }
  let q = opt.snap ? P(Math.round(p.x / 50) * 50, Math.round(p.y / 50) * 50) : P(p.x, p.y);
  if (ref && opt.ortho) { if (Math.abs(q.x - ref.x) > Math.abs(q.y - ref.y)) q.y = ref.y; else q.x = ref.x; }
  return q; }

/* ---------- render ---------- */
function svgString(o = {}) {
  const k = o.k || K(), V = o.vb || vb, out = [];
  out.push(`<defs><pattern id="gS" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" stroke="rgba(12,65,154,.06)" vector-effect="non-scaling-stroke"/></pattern><pattern id="gL" width="1000" height="1000" patternUnits="userSpaceOnUse"><rect width="1000" height="1000" fill="url(#gS)"/><path d="M1000 0H0V1000" fill="none" stroke="rgba(12,65,154,.16)" vector-effect="non-scaling-stroke"/></pattern>
<pattern id="hx" width="160" height="160" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="160" height="160" fill="#0A2050"/><path d="M0 0V160" stroke="#2A5AA8" stroke-width="40"/></pattern></defs>`);
  out.push(`<rect x="${V.x}" y="${V.y}" width="${V.w}" height="${V.h}" fill="${o.bg || '#FAFCFF'}"/>`);
  if (opt.grid && !o.noGrid) out.push(`<rect x="${V.x}" y="${V.y}" width="${V.w}" height="${V.h}" fill="url(#gL)"/>`);
  if (IMG && opt.img && !o.noImg) out.push(`<image href="${IMG.url}" x="0" y="0" width="${IMG.w * IMG.s}" height="${IMG.h * IMG.s}" opacity="${opt.op}" preserveAspectRatio="none"/>`);
  M.rooms.forEach((r, i) => out.push(`<polygon points="${r.poly.map(p => p.x + ',' + p.y).join(' ')}" fill="${ROOMC[i % ROOMC.length]}" fill-opacity="${IMG && opt.img && !o.noImg ? .28 : .42}" stroke="${sel && sel.k === 'r' && sel.i === i ? '#0A7FCB' : 'none'}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-dasharray="6 4"/>`));
  M.walls.forEach((w, i) => { const pc = pieces(w);
    pc.sol.forEach(([s0, s1]) => out.push(`<polygon points="${wallRect(w, s0, s1).map(p => p.x + ',' + p.y).join(' ')}" fill="${w.ext ? 'url(#hx)' : '#4A6A9A'}"/>`)); });
  M.ops.forEach((op, i) => { const h = hostOf(op); if (!h) return; const w = h.w, d = dir(w), n = P(-d.y, d.x), t = w.t, a = add(w.a, mul(d, h.t0)), b = add(w.a, mul(d, h.t1)), wd = h.t1 - h.t0;
    const S = sel && sel.k === 'o' && sel.i === i ? '#0A7FCB' : '#2A1C12';
    if (op.type === 'door') { const tip = add(a, mul(n, -wd)); const sw = 1.4;
      out.push(`<line x1="${a.x}" y1="${a.y}" x2="${tip.x}" y2="${tip.y}" stroke="${S}" stroke-width="${sw * 1.6}" vector-effect="non-scaling-stroke"/>`);
      out.push(`<path d="M${tip.x} ${tip.y} A${wd} ${wd} 0 0 1 ${b.x} ${b.y}" fill="none" stroke="${S}" stroke-width="1" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>`);
    } else { [-.5, 0, .5].forEach(f => { const o1 = add(a, mul(n, t * f)), o2 = add(b, mul(n, t * f)); out.push(`<line x1="${o1.x}" y1="${o1.y}" x2="${o2.x}" y2="${o2.y}" stroke="${f ? S : '#5a8fb0'}" stroke-width="${f ? 1.3 : 1.6}" vector-effect="non-scaling-stroke"/>`); });
      [a, b].forEach(e => { const e1 = add(e, mul(n, t / 2)), e2 = sub(e, mul(n, t / 2)); out.push(`<line x1="${e1.x}" y1="${e1.y}" x2="${e2.x}" y2="${e2.y}" stroke="${S}" stroke-width="1.3" vector-effect="non-scaling-stroke"/>`); }); }
  });
  const fs = 13 * k;
  if (window.metaFurn) out.push(window.metaFurn.svg(k, o));
  if (opt.names) M.rooms.forEach(r => { const c = centroid(r.poly), a = m2(area(r.poly));
    out.push(`<text x="${c.x}" y="${c.y - fs * .2}" font-size="${fs * 1.15}" text-anchor="middle" font-weight="800" fill="#0E1B33" font-family="Pretendard Variable,sans-serif">${esc(r.name)}</text><text x="${c.x}" y="${c.y + fs * 1.1}" font-size="${fs * .9}" text-anchor="middle" fill="#0C419A" font-family="Pretendard Variable,sans-serif">${a.toFixed(1)}㎡ · ${(a / 3.3058).toFixed(1)}평</text>`); });
  const dimLine = (a, b, off, label) => { const d = dir({a, b}), n = P(-d.y, d.x), a2 = add(a, mul(n, off)), b2 = add(b, mul(n, off)), m = mul(add(a2, b2), .5), tk = 5 * k;
    const ang = Math.atan2(d.y, d.x) * 180 / Math.PI; const fl = ang > 90 || ang < -90 ? ang + 180 : ang;
    return `<g stroke="#0C419A" stroke-width="1" vector-effect="non-scaling-stroke"><line x1="${a.x}" y1="${a.y}" x2="${a2.x + n.x * tk}" y2="${a2.y + n.y * tk}" stroke-opacity=".45" vector-effect="non-scaling-stroke"/><line x1="${b.x}" y1="${b.y}" x2="${b2.x + n.x * tk}" y2="${b2.y + n.y * tk}" stroke-opacity=".45" vector-effect="non-scaling-stroke"/><line x1="${a2.x}" y1="${a2.y}" x2="${b2.x}" y2="${b2.y}" vector-effect="non-scaling-stroke"/>
<line x1="${a2.x - tk}" y1="${a2.y + tk}" x2="${a2.x + tk}" y2="${a2.y - tk}" stroke-width="1.6" vector-effect="non-scaling-stroke"/><line x1="${b2.x - tk}" y1="${b2.y + tk}" x2="${b2.x + tk}" y2="${b2.y - tk}" stroke-width="1.6" vector-effect="non-scaling-stroke"/></g>
<text x="${m.x + n.x * fs * .55}" y="${m.y + n.y * fs * .55}" font-size="${fs * .92}" text-anchor="middle" dominant-baseline="middle" fill="#0C419A" font-weight="700" transform="rotate(${fl} ${m.x + n.x * fs * .55} ${m.y + n.y * fs * .55})" font-family="Archivo,sans-serif">${label}</text>`; };
  const B = bbox();
  if (opt.dim && B) { out.push(dimLine(P(B.x0, B.y0), P(B.x1, B.y0), -34 * k, fmt(B.x1 - B.x0))); out.push(dimLine(P(B.x0, B.y1), P(B.x0, B.y0), -34 * k, fmt(B.y1 - B.y0))); }
  M.walls.forEach((w, i) => { if (opt.len || (sel && sel.k === 'w' && sel.i === i && !o.k)) out.push(dimLine(w.a, w.b, (w.t / 2) + 16 * k, fmt(dist(w.a, w.b)))); });
  if (!o.k) {
    if (sel && sel.k === 'w' && M.walls[sel.i]) { const w = M.walls[sel.i]; out.push(`<polygon points="${wallRect(w).map(p => p.x + ',' + p.y).join(' ')}" fill="none" stroke="#0A7FCB" stroke-width="2" vector-effect="non-scaling-stroke"/>`);
      [w.a, w.b].forEach(p => out.push(`<circle cx="${p.x}" cy="${p.y}" r="${6 * k}" fill="#FBF4E2" stroke="#0A7FCB" stroke-width="2" vector-effect="non-scaling-stroke"/>`)); }
    if (draft && draft.type === 'wall' && draft.a && draft.p) { const g = {a: draft.a, b: draft.p, t: opt.ext ? 250 : 150}; out.push(`<polygon points="${wallRect(g).map(p => p.x + ',' + p.y).join(' ')}" fill="#0A7FCB" fill-opacity=".45"/>`); out.push(dimLine(g.a, g.b, g.t / 2 + 16 * k, fmt(dist(g.a, g.b)))); }
    if (draft && (draft.type === 'door' || draft.type === 'window') && draft.a && draft.p) out.push(`<line x1="${draft.a.x}" y1="${draft.a.y}" x2="${draft.p.x}" y2="${draft.p.y}" stroke="#0A7FCB" stroke-width="6" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`);
    if (draft && draft.type === 'room' && draft.pts.length) { const pts = [...draft.pts, draft.p].filter(Boolean); out.push(`<polyline points="${pts.map(p => p.x + ',' + p.y).join(' ')}" fill="rgba(10,127,203,.15)" stroke="#0A7FCB" stroke-width="2" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"/>`);
      draft.pts.forEach((p, i) => out.push(`<circle cx="${p.x}" cy="${p.y}" r="${(i ? 4 : 7) * k}" fill="#0A7FCB"/>`)); }
    if (calPts.length) { calPts.forEach(p => out.push(`<circle cx="${p.x}" cy="${p.y}" r="${6 * k}" fill="#2b7bb9"/>`)); const e = calPts[1] || (draft && draft.type === 'cal' && draft.p);
      if (e) out.push(`<line x1="${calPts[0].x}" y1="${calPts[0].y}" x2="${e.x}" y2="${e.y}" stroke="#2b7bb9" stroke-width="2" stroke-dasharray="8 5" vector-effect="non-scaling-stroke"/>`); }
  }
  return out.join('');
}
function draw() { setAspect(); svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`); svg.innerHTML = svgString(); panels(); if (three.on) three.build(); }

/* ---------- panels ---------- */
function stats() { const ext = M.walls.filter(w => w.ext), int = M.walls.filter(w => !w.ext); const sum = a => a.reduce((s, w) => s + dist(w.a, w.b), 0);
  const B = bbox(); const rooms = M.rooms.reduce((s, r) => s + m2(area(r.poly)), 0);
  const doors = M.ops.filter(o => o.type === 'door'), wins = M.ops.filter(o => o.type === 'window');
  const opA = doors.reduce((s, o) => s + dist(o.a, o.b) * DOOR_H, 0) + wins.reduce((s, o) => s + dist(o.a, o.b) * 1200, 0);
  const finish = Math.max(0, (sum(int) * 2 + sum(ext)) * H_WALL - opA * 1.5) / 1e6;
  return {ext: sum(ext) / 1000, int: sum(int) / 1000, B, rooms, doors: doors.length, wins: wins.length, finish}; }
function panels() { const s = stats();
  $('#cSum').innerHTML = [['외곽 크기', s.B ? `${((s.B.x1 - s.B.x0) / 1000).toFixed(2)} × ${((s.B.y1 - s.B.y0) / 1000).toFixed(2)} m` : '–'],
    ['실 면적 합계', s.rooms ? `${s.rooms.toFixed(1)}㎡ (${(s.rooms / 3.3058).toFixed(1)}평)` : '–'], ['외벽 / 내벽', `${s.ext.toFixed(1)} m / ${s.int.toFixed(1)} m`],
    ['문 / 창', `${s.doors}개 / ${s.wins}개`], ['벽 마감 면적', s.finish ? `약 ${s.finish.toFixed(0)}㎡` : '–']].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
  $('#cRooms').innerHTML = M.rooms.length ? M.rooms.map((r, i) => `<div class="rm${sel && sel.k === 'r' && sel.i === i ? ' on' : ''}" data-i="${i}"><i style="background:${ROOMC[i % ROOMC.length]}"></i><input value="${esc(r.name)}" data-i="${i}" aria-label="실 이름"><span>${m2(area(r.poly)).toFixed(1)}㎡</span><button data-del="${i}" aria-label="삭제">×</button></div>`).join('') : '<p class="hlp">실 도구로 영역을 그리거나 AI 분석을 실행하세요.</p>';
  const S = $('#cSel'); if (!sel) { S.innerHTML = '<p class="hlp">도면에서 벽, 문, 창, 실을 눌러 선택하세요.</p>'; }
  else if (sel.k === 'w') { const w = M.walls[sel.i]; S.innerHTML = `<label>길이(mm)<input id="sLen" inputmode="numeric" value="${Math.round(dist(w.a, w.b))}"></label><label>두께(mm)<input id="sT" inputmode="numeric" value="${w.t}"></label><label class="ck"><input type="checkbox" id="sExt" ${w.ext ? 'checked' : ''}> 외벽(구조벽 추정)</label><button class="btn l alt2" id="sDel">벽 삭제</button>`; }
  else if (sel.k === 'o') { const o = M.ops[sel.i]; S.innerHTML = `<label>종류<select id="sTy"><option value="door" ${o.type === 'door' ? 'selected' : ''}>문</option><option value="window" ${o.type === 'window' ? 'selected' : ''}>창</option></select></label><label>폭(mm)<input id="sW" inputmode="numeric" value="${Math.round(dist(o.a, o.b))}"></label><button class="btn l alt2" id="sDel">삭제</button>`; }
  else if (sel.k === 'r') { const r = M.rooms[sel.i]; S.innerHTML = `<label>실 이름<input id="sN" value="${esc(r.name)}"></label><p class="hlp">${m2(area(r.poly)).toFixed(2)}㎡ · 꼭짓점 ${r.poly.length}개</p><button class="btn l alt2" id="sDel">실 삭제</button>`; }
  if (window.metaFurn) window.metaFurn.panel();
  $('#cNotes').innerHTML = M.notes.length ? M.notes.map(n => `<li>${esc(n)}</li>`).join('') : '<li class="hlp">AI 분석을 실행하면 구조 관련 관찰이 여기에 나옵니다.</li>';
  $('#cEmpty').hidden = !!(M.walls.length || IMG);
  document.querySelectorAll('#tools [data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === tool));
  $('#cUndo').disabled = !undoS.length; $('#cRedo').disabled = !redoS.length; }
$('#cRooms').addEventListener('change', e => { const i = e.target.dataset.i; if (i != null && e.target.tagName === 'INPUT') { push(); M.rooms[+i].name = e.target.value || '실'; draw(); } });
$('#cRooms').addEventListener('click', e => { const d = e.target.closest('[data-del]'); if (d) { push(); M.rooms.splice(+d.dataset.del, 1); sel = null; draw(); return; }
  const r = e.target.closest('.rm'); if (r && e.target.tagName !== 'INPUT') { sel = {k: 'r', i: +r.dataset.i}; draw(); } });
$('#cSel').addEventListener('change', e => { if (!sel) return; const id = e.target.id; push();
  if (sel.k === 'w') { const w = M.walls[sel.i];
    if (id === 'sLen') { const L = +e.target.value; if (L > 0) { const d = dir(w); const old = P(w.b.x, w.b.y); w.b = add(w.a, mul(d, L)); M.walls.forEach(x => { if (x !== w) ['a', 'b'].forEach(k => { if (dist(x[k], old) < 1) x[k] = P(w.b.x, w.b.y); }); }); } }
    if (id === 'sT') w.t = Math.max(50, +e.target.value || w.t); if (id === 'sExt') w.ext = e.target.checked; }
  if (sel.k === 'o') { const o = M.ops[sel.i]; if (id === 'sTy') o.type = e.target.value; if (id === 'sW') { const W = +e.target.value; if (W > 0) { const m = mul(add(o.a, o.b), .5), d = dir(o); o.a = sub(m, mul(d, W / 2)); o.b = add(m, mul(d, W / 2)); } } }
  if (sel.k === 'r' && id === 'sN') M.rooms[sel.i].name = e.target.value || '실';
  draw(); });
$('#cSel').addEventListener('click', e => { if (e.target.id === 'sDel') delSel(); });
function delSel() { if (!sel) return; push(); if (sel.k === 'w') { const w = M.walls[sel.i]; M.ops = M.ops.filter(o => { const h = hostOf(o); return !h || h.w !== w; }); M.walls.splice(sel.i, 1); }
  if (sel.k === 'o') M.ops.splice(sel.i, 1); if (sel.k === 'r') M.rooms.splice(sel.i, 1); sel = null; draw(); }

/* ---------- tools & pointer ---------- */
function setTool(t) { tool = t; draft = null; if (t !== 'cal') calPts = calPts.length === 2 ? calPts : []; view.dataset.tool = t;
  const tips = {select: '벽 끝점을 끌어 고치고, 벽을 끌어 옮깁니다. Delete로 삭제.', wall: '클릭으로 벽을 이어 그립니다. 두 번 클릭 또는 Esc로 끝. Shift를 누르면 직교 해제.', door: '벽 위에서 끌어 문 폭을 지정합니다.', window: '벽 위에서 끌어 창 폭을 지정합니다.', room: '꼭짓점을 차례로 찍고 첫 점을 누르거나 두 번 클릭해 닫습니다.', cal: '길이를 아는 두 점을 찍고 왼쪽에 실제 길이를 넣으세요.', pan: '끌어서 화면을 옮깁니다. 휠로 확대·축소.'};
  $('#cTip').textContent = tips[t]; draw(); }
$('#tools').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) setTool(b.dataset.t); });
function hit(p) { const k = K();
  for (let i = M.ops.length - 1; i >= 0; i--) { const o = M.ops[i], h = hostOf(o); if (h && segDist({a: o.a, b: o.b}, p) < Math.max(h.w.t / 2, 7 * k)) return {k: 'o', i}; }
  for (let i = M.walls.length - 1; i >= 0; i--) { const w = M.walls[i]; if (segDist(w, p) < w.t / 2 + 4 * k) return {k: 'w', i}; }
  for (let i = M.rooms.length - 1; i >= 0; i--) if (inPoly(p, M.rooms[i].poly)) return {k: 'r', i};
  return null; }
function nearestWallPoint(p) { let best = null, bd = 30 * K() + 400; M.walls.forEach(w => { const d = segDist(w, p); if (d < bd) { bd = d; best = w; } }); if (!best) return null;
  const t = Math.max(0, Math.min(1, projT(best, p))); let q = add(best.a, mul(sub(best.b, best.a), t)); if (opt.snap) { const L = dist(best.a, best.b), s = Math.round(t * L / 50) * 50; q = add(best.a, mul(dir(best), s)); } return {w: best, q}; }
svg.addEventListener('pointerdown', e => { if (three.on) return; svg.setPointerCapture(e.pointerId); const p = toMM(e);
  if (e.button === 1 || tool === 'pan' || space) { drag = {type: 'pan', sx: e.clientX, sy: e.clientY, vx: vb.x, vy: vb.y}; return; }
  if (e.button === 2) { draft = null; draw(); return; }
  if (tool === 'select' && window.metaFurn && window.metaFurn.down(p, e)) { draw(); return; }
  if (tool === 'select') { const k = K();
    if (sel && sel.k === 'w') { const w = M.walls[sel.i]; for (const end of ['a', 'b']) if (dist(p, w[end]) < 10 * k) { push(); const old = P(w[end].x, w[end].y); const linked = []; M.walls.forEach(x => ['a', 'b'].forEach(kk => { if (x !== w && dist(x[kk], old) < 1) linked.push([x, kk]); })); drag = {type: 'end', w, end, linked}; return; } }
    sel = hit(p); if (sel && sel.k === 'w') { push(); const w = M.walls[sel.i]; drag = {type: 'move', w, p0: p, a: P(w.a.x, w.a.y), b: P(w.b.x, w.b.y), moved: false}; }
    else if (sel && sel.k === 'o') { push(); const o = M.ops[sel.i]; drag = {type: 'mop', o, p0: p, a: P(o.a.x, o.a.y), b: P(o.b.x, o.b.y)}; }
    draw(); return; }
  if (tool === 'wall') { const q = snapP(p, draft && draft.a && !e.shiftKey ? draft.a : null); if (!draft || !draft.a) draft = {type: 'wall', a: q, p: q};
    else { if (dist(draft.a, q) > 50) { push(); M.walls.push({id: uid(), a: draft.a, b: q, t: opt.ext ? 250 : 150, ext: opt.ext}); } draft.a = q; } draw(); return; }
  if (tool === 'door' || tool === 'window') { const n = nearestWallPoint(p); if (n) { draft = {type: tool, w: n.w, a: n.q, p: n.q}; } return; }
  if (tool === 'room') { const q = snapP(p); if (!draft) draft = {type: 'room', pts: [], p: q};
    if (draft.pts.length >= 3 && dist(q, draft.pts[0]) < 14 * K()) { closeRoom(); return; } draft.pts.push(q); draw(); return; }
  if (tool === 'cal') { const q = snapP(p); if (calPts.length >= 2) calPts = []; calPts.push(q); draft = {type: 'cal', p: q}; if (calPts.length === 2) { draft = null; $('#cCalS').textContent = `찍은 두 점 사이: 현재 ${fmt(dist(calPts[0], calPts[1]))} mm`; $('#cCalV').focus(); } draw(); return; }
});
function closeRoom() { if (!draft || draft.pts.length < 3) return; push(); M.rooms.push({id: uid(), name: `실 ${M.rooms.length + 1}`, poly: draft.pts}); sel = {k: 'r', i: M.rooms.length - 1}; draft = null; draw(); const n = $('#sN'); if (n) { n.focus(); n.select(); } }
svg.addEventListener('dblclick', e => { if (tool === 'wall') { draft = null; draw(); } if (tool === 'room' && draft) { draft.pts.pop(); closeRoom(); } });
svg.addEventListener('contextmenu', e => e.preventDefault());
svg.addEventListener('pointermove', e => { const p = toMM(e); $('#cCoord').textContent = `X ${fmt(p.x)}  Y ${fmt(p.y)} mm`; if (window.metaFurn && window.metaFurn.move(p, e)) { draw(); return; }
  if (drag) { if (drag.type === 'pan') { const k = K(); vb.x = drag.vx - (e.clientX - drag.sx) * k; vb.y = drag.vy - (e.clientY - drag.sy) * k; draw(); return; }
    if (drag.type === 'end') { const other = drag.end === 'a' ? drag.w.b : drag.w.a; const q = snapP(p, e.shiftKey ? null : other); drag.w[drag.end] = q; drag.linked.forEach(([x, kk]) => x[kk] = P(q.x, q.y)); draw(); return; }
    if (drag.type === 'move') { let d = sub(p, drag.p0); if (opt.snap) d = P(Math.round(d.x / 50) * 50, Math.round(d.y / 50) * 50); drag.w.a = add(drag.a, d); drag.w.b = add(drag.b, d); drag.moved = true; draw(); return; }
    if (drag.type === 'mop') { const h = hostOf({a: drag.a, b: drag.b}); if (!h) return; const wd = dir(h.w); const s = (p.x - drag.p0.x) * wd.x + (p.y - drag.p0.y) * wd.y; const sr = opt.snap ? Math.round(s / 50) * 50 : s; drag.o.a = add(drag.a, mul(wd, sr)); drag.o.b = add(drag.b, mul(wd, sr)); draw(); return; } }
  if (draft) { if (draft.type === 'wall' && draft.a) draft.p = snapP(p, e.shiftKey ? null : draft.a);
    else if ((draft.type === 'door' || draft.type === 'window') && draft.w) { const w = draft.w, t = Math.max(0, Math.min(1, projT(w, p))), L = dist(w.a, w.b); const s = opt.snap ? Math.round(t * L / 50) * 50 : t * L; draft.p = add(w.a, mul(dir(w), s)); }
    else draft.p = snapP(p, draft.type === 'room' && draft.pts.length ? draft.pts[draft.pts.length - 1] : null);
    draw(); } });
svg.addEventListener('pointerup', e => { if (window.metaFurn) window.metaFurn.up(); if (draft && (draft.type === 'door' || draft.type === 'window')) { if (dist(draft.a, draft.p) > 250) { push(); M.ops.push({id: uid(), type: draft.type, a: draft.a, b: draft.p}); sel = {k: 'o', i: M.ops.length - 1}; } draft = null; draw(); }
  if (drag && drag.type === 'move' && !drag.moved) undoS.pop(); drag = null; });
svg.addEventListener('wheel', e => { e.preventDefault(); const p = toMM(e), f = Math.exp(e.deltaY * (e.deltaMode ? 0.05 : 0.0015)); const nw = Math.min(200000, Math.max(800, vb.w * f)), r = nw / vb.w;
  vb.x = p.x - (p.x - vb.x) * r; vb.y = p.y - (p.y - vb.y) * r; vb.w = nw; vb.h *= r; draw(); }, {passive: false});
// touch pinch
const tp = new Map(); let pinch = null;
svg.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; tp.set(e.pointerId, e); if (tp.size === 2) { const [a, b] = [...tp.values()]; pinch = {d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), vb: {...vb}}; drag = null; draft = draft && draft.type === 'room' ? draft : null; } });
svg.addEventListener('pointermove', e => { if (!tp.has(e.pointerId)) return; tp.set(e.pointerId, e); if (pinch && tp.size === 2) { const [a, b] = [...tp.values()]; const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); const r = pinch.d / d; const cx = pinch.vb.x + pinch.vb.w / 2, cy = pinch.vb.y + pinch.vb.h / 2; vb.w = pinch.vb.w * r; vb.h = pinch.vb.h * r; vb.x = cx - vb.w / 2; vb.y = cy - vb.h / 2; draw(); } });
const tpEnd = e => { tp.delete(e.pointerId); if (tp.size < 2) pinch = null; };
svg.addEventListener('pointerup', tpEnd); svg.addEventListener('pointercancel', tpEnd);

addEventListener('keydown', e => { if (!cad.classList.contains('on')) return; if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); redo(); return; }
  if (e.key === 'Escape') { e.stopImmediatePropagation(); if ($('#cMenu').classList.contains('on')) { $('#cMenu').classList.remove('on'); return; } if (draft) { draft = null; draw(); return; } if (sel) { sel = null; draw(); return; } close(); return; }
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); if (window.metaFurn && window.metaFurn.del()) return; delSel(); return; }
  if (k === 'q' && window.metaFurn && window.metaFurn.rot(-90)) return; if (k === 'e' && !e.ctrlKey && window.metaFurn && window.metaFurn.rot(90)) return;
  if (e.key === ' ') { space = true; view.dataset.tool = 'pan'; e.preventDefault(); return; }
  const map = {v: 'select', w: 'wall', d: 'door', n: 'window', r: 'room', c: 'cal', h: 'pan'}; if (map[k] && !e.ctrlKey && !e.metaKey) setTool(map[k]);
  if (k === 'f') fit(); }, true);
addEventListener('keyup', e => { if (e.key === ' ') { space = false; view.dataset.tool = tool; } });

/* ---------- options ---------- */
document.querySelectorAll('#cOpts input').forEach(i => { i.addEventListener('input', () => { const k = i.dataset.o; opt[k] = i.type === 'checkbox' ? i.checked : +i.value / 100; draw(); }); });
$('#cKind').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; kind = b.dataset.k; document.querySelectorAll('#cKind button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
$('#cCalB').onclick = () => { const v = +$('#cCalV').value; if (calPts.length !== 2 || !(v > 0)) { $('#cCalS').textContent = '먼저 보정 도구로 두 점을 찍어 주세요.'; setTool('cal'); return; }
  const f = v / dist(calPts[0], calPts[1]); push(); const sc = p => P(p.x * f, p.y * f);
  M.walls.forEach(w => { w.a = sc(w.a); w.b = sc(w.b); }); M.ops.forEach(o => { o.a = sc(o.a); o.b = sc(o.b); }); M.rooms.forEach(r => r.poly = r.poly.map(sc)); if (IMG) IMG.s *= f;
  calPts = []; $('#cCalS').textContent = `축척을 ${f.toFixed(3)}배로 맞췄습니다.`; $('#cCalV').value = ''; fit(); };
$('#cUndo').onclick = undo; $('#cRedo').onclick = redo; $('#cFit').onclick = fit;

/* ---------- image input ---------- */
async function loadImage(blob, name, scale) { const url = URL.createObjectURL(blob); const im = new Image(); im.src = url; await im.decode();
  const w = im.naturalWidth, h = im.naturalHeight; IMG = {url, w, h, s: scale || 12000 / w, name, blob}; push(); M = {walls: [], ops: [], rooms: [], notes: []}; sel = null; opt.img = true; $('#oImg').checked = true;
  $('#cImgN').textContent = `${name} · ${w}×${h}px`; $('#cSt').textContent = 'AI 분석을 누르면 벽·문·창·실을 읽어 도면으로 만듭니다.'; fit(); }
$('#cFile').addEventListener('change', e => { const f = e.target.files[0]; if (f && f.type.startsWith('image/')) loadImage(f, f.name); e.target.value = ''; });
const drop = $('#cDrop'); ['dragover', 'dragenter'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('hov'); }));
['dragleave', 'drop'].forEach(t => drop.addEventListener(t, () => drop.classList.remove('hov')));
drop.addEventListener('drop', e => { e.preventDefault(); const f = [...e.dataTransfer.files].find(f => f.type.startsWith('image/')); if (f) loadImage(f, f.name); });
view.addEventListener('dragover', e => e.preventDefault()); view.addEventListener('drop', e => { e.preventDefault(); const f = [...e.dataTransfer.files].find(f => f.type.startsWith('image/')); if (f) loadImage(f, f.name); });

/* demo: example bakery plan, traced by hand (normalized 0–1000 on a 16:9 image) */
const DEMO = {spanMm: 24300, walls: [
  [[253, 94], [747, 94], 250, 1], [[747, 94], [747, 472], 250, 1], [[747, 472], [711, 472], 250, 1], [[711, 389], [711, 722], 250, 1], [[711, 722], [690, 775], 250, 1],
  [[690, 775], [253, 775], 250, 1], [[253, 775], [253, 94], 250, 1],
  [[461, 94], [461, 300], 150, 0], [[441, 389], [711, 389], 150, 0], [[444, 389], [444, 775], 150, 0], [[253, 450], [378, 450], 150, 0]],
  openings: [['door', [453, 775], [509, 775]], ['window', [306, 775], [446, 775]], ['window', [516, 775], [652, 775]], ['window', [253, 489], [253, 711]], ['window', [253, 283], [253, 333]], ['door', [444, 540], [444, 650]]],
  rooms: [['작업실', [[253, 94], [461, 94], [461, 389], [444, 389], [444, 450], [253, 450]]], ['오븐실', [[461, 94], [747, 94], [747, 472], [711, 472], [711, 389], [461, 389]]],
    ['창가석', [[253, 450], [444, 450], [444, 775], [253, 775]]], ['매장·카운터', [[444, 389], [711, 389], [711, 722], [690, 775], [444, 775]]]],
  notes: ['예시 평면도를 사람이 따라 그린 결과입니다. AI 분석을 누르면 같은 이미지를 AI가 다시 읽습니다.', '외곽 벽(빗금)을 구조벽으로 가정했습니다. 철거 전 구조 검토가 필요합니다.', '전면은 통유리 진열창 두 칸과 양여닫이 출입문입니다.', '작업실과 오븐실 사이는 넓은 개구부로 연결됩니다.']};
function applyAI(J, w, h, square) { const s = J.spanMm > 0 ? J.spanMm : 12000; const ky = square ? s : s * h / w; const cv = q => P(Math.round(q[0] / 1000 * s), Math.round(q[1] / 1000 * ky));
  const walls = (J.walls || []).filter(x => x && x.a && x.b).map(x => ({id: uid(), a: cv(x.a), b: cv(x.b), t: clampT(x.t, x.ext), ext: !!x.ext})).filter(x => dist(x.a, x.b) > 100);
  // weld near endpoints
  const pts = []; walls.forEach(x => pts.push(x.a, x.b)); pts.forEach((p, i) => pts.forEach((q, j) => { if (j > i && dist(p, q) < 180) { q.x = p.x; q.y = p.y; } }));
  M = {walls, ops: (J.openings || []).filter(o => o && o.a && o.b).map(o => ({id: uid(), type: o.type === 'window' ? 'window' : 'door', a: cv(o.a), b: cv(o.b)})),
    rooms: (J.rooms || []).filter(r => r && r.poly && r.poly.length >= 3).map(r => ({id: uid(), name: String(r.name || '실').slice(0, 20), poly: r.poly.map(cv)})),
    notes: (J.notes || []).map(String).slice(0, 6)};
  if (IMG) IMG.s = square ? IMG.s : s / w; }
const clampT = (t, ext) => Math.max(80, Math.min(600, +t || (ext ? 250 : 150)));
$('#cDemo').onclick = async () => { const r = await fetch('sec/n0_base.webp'); const b = await r.blob(); await loadImage(b, '예시 평면도 (베이커리 카페)');
  applyAI({spanMm: DEMO.spanMm, walls: DEMO.walls.map(([a, b, t, e]) => ({a, b, t, ext: !!e})), openings: DEMO.openings.map(([type, a, b]) => ({type, a, b})), rooms: DEMO.rooms.map(([name, poly]) => ({name, poly})), notes: DEMO.notes}, IMG.w, IMG.h, false);
  $('#cSt').textContent = '예시 평면도를 따라 그린 도면입니다. 직접 고치거나 AI 분석으로 다시 읽어 보세요.'; fit(); };

/* ---------- AI analysis ---------- */
let sample = null; (async () => { try { sample = await window.claude?.use?.('sample'); } catch (_) { sample = null; } const ok = sample && (await sample.limits?.().catch(() => ({})))?.images;
  if (!ok) { $('#cAI').disabled = false; $('#cAI').dataset.na = '1'; } })();
const KIND = {plan: 'The image is a floor plan drawing, scan, screenshot or architectural model viewed from above.', sketch: 'The image is a hand-drawn floor plan sketch on white paper. Heavier strokes are exterior walls, single strokes are walls, quarter-circle arcs with a straight leaf are doors (the opening spans the arc radius on the wall), three short parallel strokes across a wall are windows. Handwritten Korean words name rooms; handwritten numbers next to lines with end ticks are dimensions in mm (e.g. 9,600 = 9600 mm) and should set spanMm. Straighten wobbly lines into clean orthogonal walls.', photo: 'The image is an interior PHOTO, not a plan. Infer an approximate top-down floor plan of the visible room. Use a SQUARE plan coordinate system where x and y are both fractions of spanMm (0-1000), and draw the room so it fits.'};
let HINT = '';
const prompt = k => `You are an expert architectural drafter. ${KIND[k]} Extract the building structure and return ONLY one JSON object, no prose:
{"spanMm":number,"walls":[{"a":[x,y],"b":[x,y],"t":mm,"ext":boolean}],"openings":[{"type":"door"|"window","a":[x,y],"b":[x,y]}],"rooms":[{"name":string,"poly":[[x,y],...]}],"notes":[string]}
Rules:
- x and y are integers 0-1000. ${k === 'photo' ? 'Both are fractions of spanMm on a square plan.' : 'x is the fraction of the image WIDTH, y the fraction of the image HEIGHT, origin top-left. Coordinates must sit on the walls as they appear in the image.'}
- walls are wall CENTERLINES as straight segments. Snap to exactly horizontal or vertical when the drawing is orthogonal. Connecting walls share identical endpoints. Draw a wall through door and window openings (do not break it).
- t is wall thickness in mm: exterior 200-300, interior 100-150. ext=true only for the outer envelope.
- openings: endpoints lying on a wall centerline, spanning the opening width. Doors ~800-1000 mm unless clearly double doors.
- rooms: closed polygons following wall centerlines, names in Korean (거실, 주방, 침실, 욕실, 현관, 드레스룸, 다용도실, 매장, 주방, 창고, 사무실 등).
- spanMm: best estimate of the real width in millimetres of ${k === 'photo' ? 'the square plan' : 'the FULL image width'}. Use printed dimensions if visible; otherwise doors (~900 mm), furniture and fixtures.
- notes: up to 5 short Korean sentences about structure: likely load-bearing walls, columns, wet areas, what to verify on site, uncertainty.
${HINT ? '\n' + HINT : ''}
If the image does not show a building or room, return {"error":"한국어로 짧은 이유"}.`;
async function shrink(blob) { const im = await createImageBitmap(blob); const m = 1568, r = Math.min(1, m / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * r); c.height = Math.round(im.height * r);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); return new Promise(res => c.toBlob(res, 'image/jpeg', .9)); }
let aiBusy = null;
async function runAI() { const st = $('#cSt');
  if (aiBusy) { aiBusy.abort(); return; }
  if (!IMG) { st.textContent = '먼저 이미지를 올리거나 예시 평면도를 불러오세요.'; return; }
  if (!sample) { st.textContent = '이 화면에서는 AI 분석을 쓸 수 없습니다. 벽·문·창·실 도구로 이미지 위에 직접 그려 도면을 만들 수 있습니다.'; return; }
  aiBusy = new AbortController(); const b = $('#cAI'); b.textContent = '분석 중… (누르면 취소)'; st.textContent = '이미지에서 벽 중심선, 문, 창, 실 영역을 찾고 있습니다. 30초 정도 걸릴 수 있습니다.'; cad.classList.add('busy');
  try { const img = await shrink(IMG.blob); const J = await sample.json(prompt(kind), {images: [img], modelTier: 'complex', signal: aiBusy.signal});
    if (!J || J.error) { st.textContent = J && J.error ? 'AI: ' + J.error : 'AI가 도면을 읽지 못했습니다.'; }
    else { push(); applyAI(J, IMG.w, IMG.h, kind === 'photo'); if (kind === 'photo') { opt.img = false; $('#oImg').checked = false; } sel = null; fit();
      st.textContent = `벽 ${M.walls.length}개, 문·창 ${M.ops.length}개, 실 ${M.rooms.length}개를 읽었습니다. AI 추정이므로 보정 도구로 실제 치수를 맞추고 어긋난 벽을 고쳐 주세요.`; } }
  catch (err) { st.textContent = err && err.code === 'rate_limited' ? '요청이 많습니다. 잠시 뒤 다시 시도해 주세요.' : err && err.code === 'not_granted' ? 'AI 사용이 허용되지 않았습니다. 직접 그리기 도구를 써 주세요.' : err && err.name === 'AbortError' ? '분석을 취소했습니다.' : 'AI 분석에 실패했습니다. 이미지를 바꾸거나 다시 시도해 주세요.'; }
  finally { aiBusy = null; b.textContent = 'AI로 벽·문·창 읽기'; cad.classList.remove('busy'); } }
$('#cAI').onclick = () => { HINT = ''; runAI(); };

/* ---------- 3D rendering ---------- */
const STYLES = {
  meta: {name: '세종 블루', wall: '#F2F6FA', ext: '#E0E8F2', floor: 'plank', fA: '#C9B8A0', fB: '#A88E72', tile: 2.4, trim: '#0C419A', door: '#12305C', frame: '#0C1E40', ceil: '#FFFFFF'},
  cream: {name: '파리 크림', wall: '#efe3cc', ext: '#e0cfb0', floor: 'parquet', fA: '#a8774e', fB: '#7f5435', tile: 1.2, trim: '#5a3418', door: '#6b4a32', frame: '#3b2414', ceil: '#f6efe0'},
  white: {name: '모던 화이트', wall: '#f3f2ef', ext: '#e6e4df', floor: 'plank', fA: '#d6c2a3', fB: '#bfa47f', tile: 2.4, trim: '#fafafa', door: '#e9e7e2', frame: '#2b2b2b', ceil: '#ffffff'},
  indus: {name: '인더스트리얼', wall: '#cdc9c2', ext: '#8e8a84', floor: 'concrete', fA: '#a3a09b', fB: '#85827d', tile: 3, trim: '#2a2a2a', door: '#33302d', frame: '#1d1d1d', ceil: '#9a9792'},
  nordic: {name: '노르딕 타일', wall: '#eef0ee', ext: '#dde2df', floor: 'tile', fA: '#ebe7df', fB: '#d2ccc0', tile: 1.2, trim: '#9aa79f', door: '#c8b89c', frame: '#6f7d74', ceil: '#fbfbf9'}};
const TIMES = {
  day: {name: '낮', sun: '#fff2dc', si: 1.9, el: 52, az: 140, sky: '#d6e6f2', hemi: .5, hc: '#eaf2ff', exp: 1.0, lamp: .35, ground: '#d9d0bd'},
  eve: {name: '노을', sun: '#ffa463', si: 1.5, el: 11, az: 250, sky: '#f1c29a', hemi: .3, hc: '#ffd6b0', exp: 1.08, lamp: 1.1, ground: '#c9b89c'},
  night: {name: '밤', sun: '#8aa2d6', si: .14, el: 45, az: 200, sky: '#151b29', hemi: .07, hc: '#40507a', exp: 1.3, lamp: 2.6, ground: '#2c2c30'}};
const R3 = {style: 'meta', time: 'day', furn: true, view: 'aerial'};
function ctex(kind, A, B, seed = 1) { const T = THREE, n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d');
  let s = seed * 9301 + 49297; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const mix = (a, b, t) => { const p = x => parseInt(x.slice(1), 16), A2 = p(a), B2 = p(b); const ch = k => Math.round(((A2 >> k) & 255) * (1 - t) + ((B2 >> k) & 255) * t); return `rgb(${ch(16)},${ch(8)},${ch(0)})`; };
  g.fillStyle = A; g.fillRect(0, 0, n, n);
  const plank = (x, y, w, h) => { g.fillStyle = mix(A, B, rnd()); g.fillRect(x, y, w, h); g.globalAlpha = .12; for (let i = 0; i < 6; i++) { g.fillStyle = rnd() > .5 ? '#000' : '#fff'; const v = w > h; v ? g.fillRect(x, y + rnd() * h, w, 1) : g.fillRect(x + rnd() * w, y, 1, h); } g.globalAlpha = 1; g.strokeStyle = 'rgba(40,24,12,.55)'; g.lineWidth = 1.5; g.strokeRect(x + .5, y + .5, w - 1, h - 1); };
  if (kind === 'parquet') { const cell = 128, pw = cell / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) (i + j) % 2 ? plank(i * cell, j * cell + k * pw, cell, pw) : plank(i * cell + k * pw, j * cell, pw, cell); }
  else if (kind === 'plank') { const h = n / 8; for (let r = 0; r < 8; r++) { let x = -rnd() * n; while (x < n) { const w = n * (.45 + rnd() * .5); plank(x, r * h, w, h); x += w; } } }
  else if (kind === 'tile') { const t = n / 2; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = mix(A, B, rnd() * .35); g.fillRect(i * t + 3, j * t + 3, t - 6, t - 6); } g.fillStyle = mix(B, '#7a7266', .4); [0, t, n].forEach(v => { g.fillRect(v - 3, 0, 6, n); g.fillRect(0, v - 3, n, 6); }); }
  else if (kind === 'concrete') { for (let i = 0; i < 2600; i++) { g.globalAlpha = .05 + rnd() * .08; g.fillStyle = rnd() > .5 ? A : B; const r = 4 + rnd() * 40; g.beginPath(); g.arc(rnd() * n, rnd() * n, r, 0, 7); g.fill(); } g.globalAlpha = .35; g.fillStyle = mix(B, '#555', .3); g.fillRect(0, 0, n, 2); g.fillRect(0, 0, 2, n); g.globalAlpha = 1; }
  else { for (let i = 0; i < 9000; i++) { g.globalAlpha = .035; g.fillStyle = rnd() > .5 ? '#000' : '#fff'; g.fillRect(rnd() * n, rnd() * n, 2, 2); } g.globalAlpha = 1; }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; }
const three = {on: false, ready: null, r: null, scene: null, cam: null, ctl: null, grp: null, raf: 0, lamps: [], ceil: [], rendering: false,
  load() { if (this.ready) return this.ready; if (window.THREE && THREE.OrbitControls) return (this.ready = Promise.resolve()); const js = s => new Promise((res, rej) => { const e = document.createElement('script'); e.src = s; e.onload = res; e.onerror = rej; document.head.appendChild(e); });
    this.ready = js('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js').then(() => js('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js')); return this.ready; },
  init() { const T = THREE; const r = this.r = new T.WebGLRenderer({antialias: true, preserveDrawingBuffer: true}); r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.physicallyCorrectLights = false;
    v3.prepend(r.domElement); const s = this.scene = new T.Scene(); s.fog = new T.Fog('#d6e6f2', 60, 160);
    this.cam = new T.PerspectiveCamera(40, 1, .05, 500); this.ctl = new T.OrbitControls(this.cam, r.domElement); this.ctl.enableDamping = true; this.ctl.maxPolarAngle = Math.PI * .495;
    this.hemi = new T.HemisphereLight('#eaf2ff', '#8a6a52', .5); s.add(this.hemi);
    const d = this.sun = new T.DirectionalLight('#fff2dc', 1.9); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); d.shadow.bias = -.0004; d.shadow.normalBias = .02; s.add(d); s.add(d.target);
    this.ground = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshStandardMaterial({color: '#d9d0bd', roughness: 1})); this.ground.rotation.x = -Math.PI / 2; this.ground.position.y = -.012; this.ground.receiveShadow = true; s.add(this.ground);
    this.ctl.addEventListener('start', () => this.stopHQ());
    new ResizeObserver(() => this.size()).observe(v3); },
  size() { if (!this.r) return; const w = v3.clientWidth, h = v3.clientHeight; if (!w) return; this.r.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); },
  mats() { const T = THREE, st = STYLES[R3.style]; const plaster = ctex('plaster', st.wall, st.wall, 3); const M2 = (o) => new T.MeshStandardMaterial(o);
    const fl = ctex(st.floor, st.fA, st.fB, 7);
    return {wall: M2({color: st.wall, roughness: .92, map: plaster}), ext: M2({color: st.ext, roughness: .88, map: plaster}), trim: M2({color: st.trim, roughness: .5}), door: M2({color: st.door, roughness: .55}), frame: M2({color: st.frame, roughness: .4, metalness: .3}),
      glass: M2({color: '#a9cbe0', transparent: true, opacity: .28, roughness: .05, metalness: .2}), floor: fl, ceil: M2({color: st.ceil, roughness: 1, side: T.DoubleSide}),
      fabric: M2({color: '#b9a48b', roughness: 1}), wood: M2({color: '#8a5d3a', roughness: .6}), stone: M2({color: '#efeae2', roughness: .25}), metal: M2({color: '#3a3836', roughness: .35, metalness: .7}),
      steel: M2({color: '#c3c6c9', roughness: .3, metalness: .8}), white: M2({color: '#f5f3ee', roughness: .3}), rug: M2({color: '#c7b8a0', roughness: 1}), shade: M2({color: '#f3d59a', emissive: '#ffcf86', emissiveIntensity: 0, roughness: .4}), green: M2({color: '#6d8b5a', roughness: .9})}; },
  build() { if (!this.r) return; const T = THREE; if (this.grp) { this.scene.remove(this.grp); this.grp.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    const G = this.grp = new T.Group(), mm = 1 / 1000, MT = this.mat = this.mats(), st = STYLES[R3.style]; this.lamps = []; this.ceil = []; this.shades = [];
    const shadow = m => { m.castShadow = m.receiveShadow = true; return m; };
    const box = (w, s0, s1, y0, y1, mat, thick, cast = true) => { const L = s1 - s0; if (L <= 1 || y1 <= y0) return; const d = dir(w), c = add(w.a, mul(d, (s0 + s1) / 2)); const m = new T.Mesh(new T.BoxGeometry(L * mm, (y1 - y0) * mm, (thick || w.t) * mm), mat);
      m.position.set(c.x * mm, (y0 + y1) / 2 * mm, c.y * mm); m.rotation.y = -Math.atan2(d.y, d.x); m.castShadow = cast; m.receiveShadow = true; G.add(m); };
    M.walls.forEach(w => { const pc = pieces(w), mat = w.ext ? MT.ext : MT.wall;
      pc.sol.forEach(([a, b]) => { box(w, a, b, 0, H_WALL, mat); box(w, a, b, 0, 90, MT.trim, w.t + 18); });
      pc.os.forEach(o => { const top = o.type === 'door' ? DOOR_H : 2100; box(w, o.t0, o.t1, top, H_WALL, mat); box(w, o.t0 - 40, o.t1 + 40, top, top + 60, MT.frame, w.t + 20);
        if (o.type === 'window') { box(w, o.t0, o.t1, 0, SILL, mat); box(w, o.t0 - 40, o.t1 + 40, SILL - 40, SILL, MT.frame, w.t + 40); box(w, o.t0, o.t1, SILL, 2100, MT.glass, 16, false); box(w, (o.t0 + o.t1) / 2 - 20, (o.t0 + o.t1) / 2 + 20, SILL, 2100, MT.frame, 50); }
        else { box(w, o.t0 + 30, o.t1 - 30, 0, DOOR_H - 10, MT.door, 44); [o.t0, o.t1].forEach(e => box(w, e - 30, e + 30, 0, DOOR_H, MT.frame, w.t + 20)); } }); });
    M.rooms.forEach((r, i) => { const sh = new T.Shape(r.poly.map(p => new T.Vector2(p.x * mm, -p.y * mm)));
      const fm = new T.MeshStandardMaterial({map: MT.floor.clone(), roughness: st.floor === 'tile' ? .35 : .6, color: '#ffffff'}); fm.map.needsUpdate = true; fm.map.repeat.set(1 / st.tile, 1 / st.tile);
      const f = new T.Mesh(new T.ShapeGeometry(sh), fm); f.rotation.x = -Math.PI / 2; f.position.y = .004; f.receiveShadow = true; G.add(f);
      const cl = new T.Mesh(new T.ShapeGeometry(sh), MT.ceil); cl.rotation.x = -Math.PI / 2; cl.position.y = H_WALL * mm; cl.receiveShadow = true; cl.castShadow = true; cl.visible = R3.view !== 'aerial' && R3.view !== 'top'; G.add(cl); this.ceil.push(cl);
      const c = centroid(r.poly); const L = new T.PointLight('#ffd49a', 0, 9, 2); L.position.set(c.x * mm, 2.35, c.y * mm); G.add(L); this.lamps.push(L);
      const sd = new T.Mesh(new T.CylinderGeometry(.12, .26, .22, 24, 1, true), MT.shade); sd.position.set(c.x * mm, 2.42, c.y * mm); G.add(sd); this.shades.push(sd);
      const cord = new T.Mesh(new T.CylinderGeometry(.006, .006, .16, 6), MT.frame); cord.position.set(c.x * mm, 2.62, c.y * mm); G.add(cord);
      if (R3.furn && !(window.metaFurn && window.metaFurn.count())) furnish(G, r, MT); });
    if (window.metaFurn) window.metaFurn.build3d(G, MT);
    this.scene.add(G); const B = bbox() || {x0: 0, y0: 0, x1: 10000, y1: 8000}; this.cx = (B.x0 + B.x1) / 2 * mm; this.cz = (B.y0 + B.y1) / 2 * mm; this.R = Math.max(B.x1 - B.x0, B.y1 - B.y0) * mm;
    this.applyTime(); if (!this.framed) { this.setView(R3.view); this.framed = true; } viewList(); },
  applyTime() { if (!this.r) return; const T = THREE, t = TIMES[R3.time], R = this.R || 12, cx = this.cx || 0, cz = this.cz || 0;
    this.scene.background = new T.Color(t.sky); this.scene.fog.color = new T.Color(t.sky); this.hemi.color.set(t.hc); this.hemi.intensity = t.hemi; this.ground.material.color.set(t.ground);
    const el = t.el * Math.PI / 180, az = t.az * Math.PI / 180; this.sunDir = new T.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
    this.sun.color.set(t.sun); this.sun.intensity = t.si; this.placeSun(0, 0); const sc = this.sun.shadow.camera; sc.left = sc.bottom = -R * .85; sc.right = sc.top = R * .85; sc.near = .5; sc.far = R * 6; sc.updateProjectionMatrix();
    this.lamps.forEach(L => L.intensity = t.lamp); if (this.mat) this.mat.shade.emissiveIntensity = t.lamp > .5 ? 1.4 : .15; this.r.toneMappingExposure = t.exp; this.stopHQ(); },
  placeSun(jx, jz) { const R = this.R || 12, d = this.sunDir; this.sun.position.set(this.cx + d.x * R * 2 + jx, d.y * R * 2, this.cz + d.z * R * 2 + jz); this.sun.target.position.set(this.cx, 0, this.cz); },
  setView(v) { R3.view = v; const R = this.R || 12, cx = this.cx, cz = this.cz, c = this.cam, k = this.ctl; this.ceil.forEach(m => m.visible = !(v === 'aerial' || v === 'top'));
    k.enablePan = true; k.minDistance = .5; k.maxDistance = 200; k.enableZoom = true; c.fov = 40;
    if (v === 'aerial') { const D = R * 1.8 / Math.min(1, c.aspect || 1); c.position.set(cx + D * .45, D * .78, cz + D * .62); k.target.set(cx, 0, cz); }
    else if (v === 'top') { c.position.set(cx, R * 2.1 / Math.min(1, c.aspect || 1), cz + .001); k.target.set(cx, 0, cz); }
    else { const r = M.rooms[+v]; if (!r) return this.setView('aerial'); const p = centroid(r.poly), xs = r.poly.map(q => q.x), ys = r.poly.map(q => q.y); const bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys), horiz = bw >= bh;
      const LU = horiz ? bw : bh, SV = horiz ? bh : bw, at = (u, w2) => horiz ? P(p.x + u, p.y + w2) : P(p.x + w2, p.y + u);
      let e = at(-(LU / 2 - 450), -(SV / 2 - 450)); if (!inPoly(e, r.poly)) e = at(-(LU / 2 - 600), 0); if (!inPoly(e, r.poly)) e = p;
      const dx = p.x - e.x, dz = p.y - e.y, dl = Math.hypot(dx, dz) || 1; c.fov = 66; c.position.set(e.x / 1000, 1.5, e.y / 1000); k.target.set((e.x + dx / dl * 300) / 1000, 1.38, (e.y + dz / dl * 300) / 1000); k.enablePan = false; k.enableZoom = false; k.minDistance = k.maxDistance = .3; }
    c.updateProjectionMatrix(); k.update(); this.stopHQ(); document.querySelectorAll('#r3View option').forEach(o => o.selected = o.value === String(v)); },
  loop() { if (!this.on) return; if (!this.rendering) { this.ctl.update(); this.r.render(this.scene, this.cam); } this.raf = requestAnimationFrame(() => this.loop()); },
  /* progressive soft render: jittered sun + sub-pixel camera, averaged */
  hq() { if (!this.r) return; const out = $('#r3Out'), ctx = out.getContext('2d'), N = 64; const W = v3.clientWidth, H = v3.clientHeight, pr = Math.min(2, devicePixelRatio * 1.25);
    this.rendering = true; this.r.setPixelRatio(pr); this.r.setSize(W, H); this.sun.shadow.mapSize.set(4096, 4096); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    const gl = this.r.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight; out.width = w; out.height = h; $('#r3Box').classList.add('on'); $('#r3Save').disabled = true;
    const buf = new Uint8Array(w * h * 4), acc = new Float32Array(w * h * 4), img = ctx.createImageData(w, h), R = this.R || 12; let i = 0;
    const hal = (b, n) => { let f = 1, r = 0; while (n > 0) { f /= b; r += f * (n % b); n = Math.floor(n / b); } return r; };
    const show = () => { const d = img.data, inv = 1 / i, row = w * 4; for (let y = 0; y < h; y++) { const so = (h - 1 - y) * row, dO = y * row; for (let x = 0; x < row; x++) d[dO + x] = acc[so + x] * inv; } ctx.putImageData(img, 0, 0); };
    const step = () => { if (!this.rendering) return; const t0 = performance.now();
      while (i < N && performance.now() - t0 < 40) { const a = hal(2, i + 1) * 6.283, rr = Math.sqrt(hal(3, i + 1)) * R * .05; this.placeSun(Math.cos(a) * rr, Math.sin(a) * rr);
        this.lamps.forEach(L => { L.position.y = 2.35 + (hal(5, i + 1) - .5) * .12; });
        this.cam.setViewOffset(w, h, hal(2, i + 7) - .5, hal(3, i + 7) - .5, w, h); this.r.render(this.scene, this.cam); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
        for (let j = 0; j < buf.length; j++) acc[j] += buf[j]; i++; }
      show(); $('#r3P').textContent = i < N ? `렌더링 ${Math.round(i / N * 100)}%` : '렌더 완료';
      if (i < N) this.hqRaf = requestAnimationFrame(step); else { this.cam.clearViewOffset(); this.placeSun(0, 0); $('#r3Save').disabled = false; } };
    step(); },
  stopHQ() { if (!this.rendering) return; this.rendering = false; cancelAnimationFrame(this.hqRaf); this.cam.clearViewOffset(); this.placeSun(0, 0); this.sun.shadow.mapSize.set(2048, 2048); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    this.r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); this.size(); $('#r3Box').classList.remove('on'); },
  async toggle(v) { this.on = v; $('#c3d').setAttribute('aria-pressed', v); cad.classList.toggle('v3', v);
    if (v) { $('#cTip').textContent = '3D 불러오는 중…'; try { await this.load(); } catch (_) { $('#cTip').textContent = '3D 라이브러리를 불러오지 못했습니다.'; this.on = false; cad.classList.remove('v3'); return; }
      if (!this.r) this.init(); this.framed = false; this.size(); this.build(); $('#cTip').textContent = '끌어서 돌리고 휠로 확대합니다. 오른쪽에서 스타일·시간대·시점을 바꾸고 고품질 렌더를 누르세요.'; this.loop(); }
    else { this.stopHQ(); cancelAnimationFrame(this.raf); setTool(tool); } } };
function furnish(G, r, MT) { const T = THREE, mm = 1 / 1000, xs = r.poly.map(p => p.x), ys = r.poly.map(p => p.y); const bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys);
  const c = centroid(r.poly), horiz = bw >= bh, LU = horiz ? bw : bh, SV = horiz ? bh : bw; if (SV < 1500) return; const n = r.name || '';
  const at = (u, v) => horiz ? P(c.x + u, c.y + v) : P(c.x + v, c.y + u);
  const fbox = (u, v, w, d, h, y0, mat) => { const p = at(u, v); if (!inPoly(p, r.poly)) return; const g = new T.BoxGeometry((horiz ? w : d) * mm, h * mm, (horiz ? d : w) * mm); const m = new T.Mesh(g, mat); m.position.set(p.x * mm, (y0 + h / 2) * mm, p.y * mm); m.castShadow = m.receiveShadow = true; G.add(m); };
  const fcyl = (u, v, rt, rb, h, y0, mat) => { const p = at(u, v); if (!inPoly(p, r.poly)) return; const m = new T.Mesh(new T.CylinderGeometry(rt * mm, rb * mm, h * mm, 28), mat); m.position.set(p.x * mm, (y0 + h / 2) * mm, p.y * mm); m.castShadow = m.receiveShadow = true; G.add(m); };
  const table = (u, v) => { fcyl(u, v, 380, 380, 30, 720, MT.stone); fcyl(u, v, 40, 40, 720, 0, MT.metal); fcyl(u, v, 220, 220, 20, 0, MT.metal); [-620, 620].forEach(dv => { fcyl(u, v + dv, 210, 200, 40, 440, MT.wood); fcyl(u, v + dv, 25, 25, 440, 0, MT.metal); fbox(u, v + dv + Math.sign(dv) * 190, 380, 30, 420, 470, MT.wood); }); };
  const plant = (u, v) => { fcyl(u, v, 180, 150, 380, 0, MT.white); const p = at(u, v); if (!inPoly(p, r.poly)) return; const m = new T.Mesh(new T.SphereGeometry(.38, 18, 14), MT.green); m.position.set(p.x * mm, .78, p.y * mm); m.scale.y = 1.25; m.castShadow = true; G.add(m); };
  const sv = SV / 2 - 500, lu = LU / 2 - 500;
  if (/침실|안방|게스트|아이방|방$/.test(n)) { fbox(-lu + 1000, 0, 2000, 1600, 450, 0, MT.white); fbox(-lu + 1000, 0, 1980, 1580, 120, 450, MT.fabric); fbox(-lu - 30, 0, 80, 1700, 1050, 0, MT.wood); fbox(-lu + 250, -500, 300, 500, 120, 570, MT.white); fbox(-lu + 250, 500, 300, 500, 120, 570, MT.white); fbox(-lu + 250, 1100, 450, 450, 550, 0, MT.wood); }
  else if (/거실|라운지|리빙/.test(n)) { fbox(0, -sv + 450, 2300, 900, 420, 0, MT.fabric); fbox(0, -sv + 100, 2300, 200, 820, 0, MT.fabric); fbox(-1150, -sv + 450, 160, 900, 620, 0, MT.fabric); fbox(1150, -sv + 450, 160, 900, 620, 0, MT.fabric); fbox(0, -sv + 1700, 2600, 1800, 8, 0, MT.rug); fbox(0, -sv + 1700, 1100, 600, 380, 0, MT.wood); fbox(0, sv - 200, 1800, 400, 500, 0, MT.wood); plant(lu - 300, -sv + 300); }
  else if (/주방|키친|부엌/.test(n)) { fbox(0, 0, Math.min(2600, LU * .6), 900, 880, 0, MT.white); fbox(0, 0, Math.min(2640, LU * .6 + 40), 940, 30, 880, MT.stone); fbox(0, -sv - 150, Math.min(LU - 600, 3600), 600, 880, 0, MT.wood); fbox(0, -sv - 150, Math.min(LU - 600, 3600), 620, 30, 880, MT.stone); }
  else if (/매장|카운터|홀|상점|쇼룸/.test(n)) { fbox(0, -sv * .2, Math.min(3200, LU * .55), 750, 1000, 0, MT.stone); fbox(Math.min(1000, LU * .15), -sv * .2, 1100, 600, 420, 1000, MT.glass); fbox(0, -sv + 50, Math.min(3000, LU * .5), 400, 2000, 0, MT.wood); [400, 900, 1400].forEach(y => fbox(0, -sv + 50, Math.min(3000, LU * .5), 420, 25, y, MT.metal)); plant(lu - 200, sv - 200); }
  else if (/창가|카페|식당|다이닝|라운지/.test(n)) { table(-LU * .18, 0); table(LU * .18, 0); plant(lu - 150, sv - 150); }
  else if (/작업|공방|제빵/.test(n)) { fbox(0, 0, Math.min(2600, LU * .6), 1200, 900, 0, MT.wood); fbox(0, 0, Math.min(2600, LU * .6), 1200, 20, 300, MT.wood); fbox(-lu + 300, sv - 100, 900, 450, 1800, 0, MT.metal); fbox(lu - 500, sv - 100, 900, 450, 1800, 0, MT.metal); }
  else if (/오븐|설비|베이킹/.test(n)) { fbox(0, -sv + 150, 1700, 1000, 1850, 0, MT.metal); fbox(0, -sv + 150, 1900, 1100, 120, 1850, MT.metal); [-1500, -800].forEach(u => fbox(u, -sv + 250, 600, 500, 1750, 0, MT.steel)); fbox(lu - 600, sv - 150, 1600, 700, 880, 0, MT.wood); }
  else if (/욕실|화장실|욕조/.test(n)) { fbox(-lu + 750, sv - 375, 1500, 750, 550, 0, MT.white); fbox(lu - 300, -sv + 250, 600, 450, 850, 0, MT.white); }
  else if (/사무|오피스|서재|회의/.test(n)) { fbox(-LU * .18, 0, 1400, 700, 740, 0, MT.wood); fbox(LU * .18, 0, 1400, 700, 740, 0, MT.wood); fbox(-LU * .18, 520, 500, 500, 450, 0, MT.fabric); fbox(LU * .18, 520, 500, 500, 450, 0, MT.fabric); }
}
function viewList() { const s = $('#r3View'); if (!s) return; const cur = String(R3.view); s.innerHTML = `<option value="aerial">조감 (지붕 없이)</option><option value="top">위에서</option>` + M.rooms.map((r, i) => `<option value="${i}">실내: ${esc(r.name)}</option>`).join(''); s.value = [...s.options].some(o => o.value === cur) ? cur : 'aerial'; }
$('#c3d').onclick = () => three.toggle(!three.on);
$('#r3Style').innerHTML = Object.entries(STYLES).map(([k, s]) => `<option value="${k}">${s.name}</option>`).join('');
$('#r3Style').onchange = e => { R3.style = e.target.value; three.build(); };
$('#r3Time').addEventListener('click', e => { const b = e.target.closest('[data-tm]'); if (!b) return; R3.time = b.dataset.tm; document.querySelectorAll('#r3Time button').forEach(x => x.setAttribute('aria-pressed', x === b)); three.applyTime(); });
$('#r3View').onchange = e => three.setView(e.target.value);
$('#r3Furn').onchange = e => { R3.furn = e.target.checked; three.build(); };
$('#r3HQ').onclick = () => three.hq();
$('#r3Close').onclick = () => three.stopHQ();
$('#r3Save').onclick = () => $('#r3Out').toBlob(b => save(base() + '-render.png', b, 'image/png'), 'image/png');


/* ---------- export ---------- */
let dl = null; (async () => { try { dl = await window.claude?.use?.('downloads'); } catch (_) { dl = null; } })();
const u16 = s => String(s).replace(/[^\x20-\x7e]/g, c => '\\U+' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
function dxf() { const L = []; const p = (c, v) => L.push(c, typeof v === 'number' ? (Number.isInteger(v) ? v : v.toFixed(3)) : v);
  const LAY = [['WALL_EXT', 1], ['WALL_INT', 8], ['DOOR', 3], ['WINDOW', 5], ['ROOM', 2], ['TEXT', 7], ['DIM', 6]];
  p(0, 'SECTION'); p(2, 'HEADER'); p(9, '$ACADVER'); p(1, 'AC1009'); p(9, '$INSUNITS'); p(70, 4); p(0, 'ENDSEC');
  p(0, 'SECTION'); p(2, 'TABLES'); p(0, 'TABLE'); p(2, 'LAYER'); p(70, LAY.length); LAY.forEach(([n, c]) => { p(0, 'LAYER'); p(2, n); p(70, 0); p(62, c); p(6, 'CONTINUOUS'); }); p(0, 'ENDTAB'); p(0, 'ENDSEC');
  p(0, 'SECTION'); p(2, 'ENTITIES');
  const line = (l, a, b) => { p(0, 'LINE'); p(8, l); p(10, a.x); p(20, -a.y); p(30, 0); p(11, b.x); p(21, -b.y); p(31, 0); };
  const poly = (l, pts) => { p(0, 'POLYLINE'); p(8, l); p(66, 1); p(10, 0); p(20, 0); p(30, 0); p(70, 1); pts.forEach(q => { p(0, 'VERTEX'); p(8, l); p(10, q.x); p(20, -q.y); p(30, 0); }); p(0, 'SEQEND'); p(8, l); };
  const text = (l, q, h, s) => { p(0, 'TEXT'); p(8, l); p(10, q.x); p(20, -q.y); p(30, 0); p(40, h); p(1, u16(s)); p(72, 1); p(11, q.x); p(21, -q.y); p(31, 0); };
  const arc = (l, c, r, a0, a1) => { p(0, 'ARC'); p(8, l); p(10, c.x); p(20, -c.y); p(30, 0); p(40, r); p(50, a0); p(51, a1); };
  M.walls.forEach(w => pieces(w).sol.forEach(([s0, s1]) => poly(w.ext ? 'WALL_EXT' : 'WALL_INT', wallRect(w, s0, s1))));
  M.ops.forEach(o => { const h = hostOf(o); if (!h) return; const w = h.w, d = dir(w), n = P(-d.y, d.x), a = add(w.a, mul(d, h.t0)), b = add(w.a, mul(d, h.t1)), wd = h.t1 - h.t0;
    if (o.type === 'door') { const tip = add(a, mul(n, -wd)); line('DOOR', a, tip); const A = q => Math.atan2(-(q.y - a.y), q.x - a.x) * 180 / Math.PI; let a0 = A(tip), a1 = A(b); if (((a1 - a0) % 360 + 360) % 360 > 180) [a0, a1] = [a1, a0]; arc('DOOR', a, wd, a0, a1); }
    else { [-.5, 0, .5].forEach(f => line('WINDOW', add(a, mul(n, w.t * f)), add(b, mul(n, w.t * f)))); [a, b].forEach(e => line('WINDOW', add(e, mul(n, w.t / 2)), sub(e, mul(n, w.t / 2)))); } });
  M.rooms.forEach(r => { poly('ROOM', r.poly); const c = centroid(r.poly), a = m2(area(r.poly)); text('TEXT', P(c.x, c.y - 120), 250, r.name); text('TEXT', P(c.x, c.y + 260), 160, `${a.toFixed(1)}m2 (${(a / 3.3058).toFixed(1)}PY)`); });
  const B = bbox(); if (B) { const off = 900; line('DIM', P(B.x0, B.y0 - off), P(B.x1, B.y0 - off)); line('DIM', P(B.x0, B.y0), P(B.x0, B.y0 - off - 150)); line('DIM', P(B.x1, B.y0), P(B.x1, B.y0 - off - 150)); text('DIM', P((B.x0 + B.x1) / 2, B.y0 - off - 220), 200, fmt(B.x1 - B.x0).replace(/,/g, ''));
    line('DIM', P(B.x0 - off, B.y0), P(B.x0 - off, B.y1)); line('DIM', P(B.x0, B.y0), P(B.x0 - off - 150, B.y0)); line('DIM', P(B.x0, B.y1), P(B.x0 - off - 150, B.y1)); text('DIM', P(B.x0 - off - 450, (B.y0 + B.y1) / 2), 200, fmt(B.y1 - B.y0).replace(/,/g, '')); }
  p(0, 'ENDSEC'); p(0, 'EOF'); return L.join('\r\n') + '\r\n'; }
function exportSVG() { const B = bbox() || {x0: 0, y0: 0, x1: 10000, y1: 8000}; const pad = 1600; const V = {x: B.x0 - pad, y: B.y0 - pad, w: B.x1 - B.x0 + pad * 2, h: B.y1 - B.y0 + pad * 2}; const k = V.w / 1400;
  const ss = sel, ds = draft, cs = calPts; sel = null; draft = null; calPts = []; const inner = svgString({k, vb: V, noImg: true, noGrid: true, bg: '#ffffff'}); sel = ss; draft = ds; calPts = cs;
  return {s: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${V.x} ${V.y} ${V.w} ${V.h}" width="1400" height="${Math.round(1400 * V.h / V.w)}">${inner}</svg>`, w: 1400, h: Math.round(1400 * V.h / V.w)}; }
async function save(filename, data, type) { const blob = data instanceof Blob ? data : new Blob([data], {type});
  if (dl) { try { await dl.save({filename, data: blob}); toast(`${filename} 저장을 요청했습니다.`); return; } catch (e) { if (e && e.code === 'cancelled') return; } }
  if (typeof data === 'string') { try { await navigator.clipboard.writeText(data); toast(`이 화면에서는 파일 저장이 막혀 있어 ${filename} 내용을 클립보드에 복사했습니다. 메모장에 붙여 넣고 같은 이름으로 저장하세요.`); return; } catch (_) {} }
  toast('이 화면에서는 파일을 저장할 수 없습니다.'); }
function toast(t) { const e = $('#cToast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 5200); }
const base = () => 'metainterior-plan-' + new Date().toLocaleDateString('sv').replace(/-/g, '');
$('#cExp').onclick = e => { e.stopPropagation(); $('#cMenu').classList.toggle('on'); };
document.addEventListener('click', e => { if (!e.target.closest('#cMenu,#cExp')) $('#cMenu').classList.remove('on'); });
$('#cMenu').addEventListener('click', async e => { const b = e.target.closest('[data-x]'); if (!b) return; $('#cMenu').classList.remove('on'); const x = b.dataset.x;
  if (!M.walls.length && x !== 'json') { toast('내보낼 벽이 없습니다. 먼저 도면을 만들어 주세요.'); return; }
  if (x === 'dxf') save(base() + '.dxf', dxf(), 'application/dxf');
  if (x === 'svg') save(base() + '.svg', exportSVG().s, 'image/svg+xml');
  if (x === 'json') save(base() + '.json', JSON.stringify({unit: 'mm', ...M}, null, 1), 'application/json');
  if (x === 'png') { const {s, w, h} = exportSVG(); const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); await im.decode(); const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const g = c.getContext('2d'); g.scale(2, 2); g.drawImage(im, 0, 0); c.toBlob(bl => save(base() + '.png', bl, 'image/png'), 'image/png'); }
  if (x === 'copy') { try { await navigator.clipboard.writeText(dxf()); toast('DXF 내용을 복사했습니다. 메모장에 붙여 넣고 .dxf로 저장하면 CAD에서 열립니다.'); } catch (_) { toast('복사하지 못했습니다.'); } } });

/* ---------- open / close / handoff ---------- */
function open() { if (cad.classList.contains('on')) return; cad.classList.add('on'); cad.setAttribute('aria-hidden', 'false'); document.body.classList.add('cadopen'); if (location.hash !== '#cad') history.replaceState(null, '', '#cad');
  requestAnimationFrame(() => { if (!M.walls.length && !IMG) { setAspect(); vb = {x: -1500, y: -1500, w: 16000, h: 16000 * view.clientHeight / Math.max(1, view.clientWidth)}; } setTool(tool); }); }
function close() { cad.classList.remove('on'); cad.setAttribute('aria-hidden', 'true'); document.body.classList.remove('cadopen'); if (three.on) three.toggle(false); if (location.hash === '#cad') history.replaceState(null, '', location.pathname + location.search); }
$('#cX').onclick = close;
$('#cAsk').onclick = () => { const s = stats(); const lines = ['[도면 AI에서 보낸 도면 요약]', s.B ? `외곽 ${((s.B.x1 - s.B.x0) / 1000).toFixed(2)} × ${((s.B.y1 - s.B.y0) / 1000).toFixed(2)} m` : '', s.rooms ? `실 면적 합계 ${s.rooms.toFixed(1)}㎡ (${(s.rooms / 3.3058).toFixed(1)}평)` : '', M.rooms.length ? '실: ' + M.rooms.map(r => `${r.name} ${m2(area(r.poly)).toFixed(1)}㎡`).join(', ') : '', `문 ${s.doors}개, 창 ${s.wins}개`].filter(Boolean).join('\n');
  close(); if (window.metaSite) window.metaSite.toContact(lines, s.rooms ? Math.round(s.rooms / 3.3058) : ''); };
addEventListener('hashchange', () => { if (location.hash === '#cad') open(); });
document.addEventListener('click', e => { const a = e.target.closest('a[href="#cad"]'); if (a) { e.preventDefault(); open(); } });
if (location.hash === '#cad') open();
addEventListener('resize', () => { if (cad.classList.contains('on') && !three.on) draw(); });
window.metaCAD = {open, _t: three, _dxf: dxf, api: {loadImage, runAI, fit, draw, push, K, getM: () => M, sel: v => { if (v !== undefined) sel = v; return sel; }, geo: {dir, wallRect, pieces, hostOf, inPoly, centroid, area, dist, projT, segDist}, three: () => three,
  setModel: (m, notes) => { push(); M = {walls: m.walls.map(w => ({id: uid(), ...w})), ops: (m.ops || []).map(o => ({id: uid(), ...o})), rooms: (m.rooms || []).map(r => ({id: uid(), ...r})), notes: notes || [], items: m.items || []}; IMG = null; opt.img = false; sel = null; fit(); },
  status: t => { $('#cSt').textContent = t; }, setHint: h => { HINT = h || ''; },
  setKind: k => { kind = k; document.querySelectorAll('#cKind button').forEach(x => x.setAttribute('aria-pressed', x.dataset.k === k)); },
  setWalls: (ws, notes) => { push(); M = {walls: ws.map(w => ({id: uid(), ...w})), ops: [], rooms: [], notes: notes || []}; sel = null; fit(); }}};
})();

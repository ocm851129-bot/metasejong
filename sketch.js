/* 손으로 그리기 → AI 도면 (메타인테리어 도면 AI) */
(() => {
const $ = s => document.querySelector(s);
const VW = 1600, VH = 1000;                       // virtual drawing size
const sk = $('#sk'), cv = $('#skCv'), ctx = cv.getContext('2d'), wrap = $('#skWrap');
let strokes = [], redoS = [], tool = 'pen', heavy = false, cur = null, textBox = null;
const PEN = "'Nanum Pen Script','Pretendard Variable',cursive";

/* ---------- layout ---------- */
let S = 1, OX = 0, OY = 0, DPR = 1;
function layout() { const r = wrap.getBoundingClientRect(); if (!r.width) return; DPR = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(r.width * DPR); cv.height = Math.round(r.height * DPR);
  S = Math.min(r.width / VW, r.height / VH); OX = (r.width - VW * S) / 2; OY = (r.height - VH * S) / 2; draw(); }
const toV = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - OX) / S, (e.clientY - r.top - OY) / S]; };

/* ---------- drawing ---------- */
function paint(g, k, ox, oy, paper) {
  if (paper) { g.fillStyle = '#efe3c8'; g.fillRect(0, 0, g.canvas.width, g.canvas.height); }
  g.save(); g.translate(ox, oy); g.scale(k, k);
  g.fillStyle = '#fffdf6'; g.fillRect(0, 0, VW, VH);
  if (paper) { g.strokeStyle = 'rgba(90,120,160,.13)'; g.lineWidth = 1 / k; for (let x = 0; x <= VW; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, VH); g.stroke(); } for (let y = 0; y <= VH; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(VW, y); g.stroke(); } }
  g.restore();
  const lay = document.createElement('canvas'); lay.width = g.canvas.width; lay.height = g.canvas.height; const l = lay.getContext('2d');
  l.translate(ox, oy); l.scale(k, k); l.lineCap = l.lineJoin = 'round';
  for (const s of strokes) { if (s.k === 'text') { l.globalCompositeOperation = 'source-over'; l.fillStyle = '#1d2a44'; l.font = `${s.size}px ${PEN}`; l.textBaseline = 'middle'; l.fillText(s.t, s.x, s.y); continue; }
    l.globalCompositeOperation = s.k === 'erase' ? 'destination-out' : 'source-over';
    l.strokeStyle = '#1d2a44'; l.lineWidth = s.w; const p = s.pts; if (!p.length) continue; l.beginPath(); l.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length - 1; i++) { const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2; l.quadraticCurveTo(p[i][0], p[i][1], mx, my); }
    if (p.length > 1) l.lineTo(p[p.length - 1][0], p[p.length - 1][1]); else l.lineTo(p[0][0] + .1, p[0][1]); l.stroke(); }
  g.drawImage(lay, 0, 0); }
function draw() { ctx.setTransform(1, 0, 0, 1, 0, 0); paint(ctx, S * DPR, OX * DPR, OY * DPR, true);
  $('#skUndo').disabled = !strokes.length; $('#skRedo').disabled = !redoS.length; $('#skHint').hidden = strokes.length > 0; }

/* ---------- input ---------- */
cv.addEventListener('pointerdown', e => { if (e.button !== 0 && e.pointerType === 'mouse') return; commitText();
  const [x, y] = toV(e);
  if (tool === 'text') { openText(x, y); return; }
  cv.setPointerCapture(e.pointerId); cur = {k: tool === 'erase' ? 'erase' : 'pen', w: tool === 'erase' ? 34 : heavy ? 7 : 4, pts: [[x, y]]}; strokes.push(cur); redoS = []; draw(); });
cv.addEventListener('pointermove', e => { if (!cur) return; const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
  for (const ev of evs) { const [x, y] = toV(ev), l = cur.pts[cur.pts.length - 1]; if (Math.hypot(x - l[0], y - l[1]) > 1.5) cur.pts.push([x, y]); } draw(); });
const end = () => { cur = null; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
function openText(x, y) { const r = cv.getBoundingClientRect(), wr = wrap.getBoundingClientRect(); const inp = document.createElement('input'); inp.className = 'sktext'; inp.placeholder = '실 이름 또는 치수';
  inp.style.left = (r.left - wr.left + OX + x * S) + 'px'; inp.style.top = (r.top - wr.top + OY + y * S - 22) + 'px'; inp.style.fontSize = Math.max(18, 44 * S) + 'px'; wrap.appendChild(inp); textBox = {inp, x, y}; setTimeout(() => inp.focus(), 0);
  inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') commitText(); if (ev.key === 'Escape') { inp.remove(); textBox = null; } ev.stopPropagation(); }); }
function commitText() { if (!textBox) return; const t = textBox.inp.value.trim(); if (t) { strokes.push({k: 'text', t, x: textBox.x, y: textBox.y, size: 44}); redoS = []; } textBox.inp.remove(); textBox = null; draw(); }
function setTool(t) { commitText(); tool = t; document.querySelectorAll('#skTools [data-s]').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === tool)); cv.dataset.tool = t; }
$('#skTools').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) setTool(b.dataset.s); });
$('#skHeavy').onclick = () => { heavy = !heavy; $('#skHeavy').setAttribute('aria-pressed', heavy); };
$('#skUndo').onclick = () => { commitText(); if (strokes.length) { redoS.push(strokes.pop()); draw(); } };
$('#skRedo').onclick = () => { if (redoS.length) { strokes.push(redoS.pop()); draw(); } };
$('#skClear').onclick = () => { commitText(); if (!strokes.length) return; redoS = strokes.reverse(); strokes = []; draw(); msg('모두 지웠습니다. 되돌리려면 "다시"를 누르세요.'); };
addEventListener('keydown', e => { if (!sk.classList.contains('on') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  const k = e.key.toLowerCase(); if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.stopImmediatePropagation(); e.shiftKey ? $('#skRedo').click() : $('#skUndo').click(); return; }
  if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); return; }
  const m = {p: 'pen', e: 'erase', t: 'text'}; if (m[k]) { e.stopImmediatePropagation(); setTool(m[k]); } }, true);

/* ---------- example sketch ---------- */
function rnd(seed) { let s = seed; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }
function handLine(a, b, r, w = 4) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(6, Math.round(L / 18)), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L; const bow = (r() - .5) * L * .012; const pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n, j = (r() - .5) * 2.2 + Math.sin(t * Math.PI) * bow; pts.push([a[0] + (b[0] - a[0]) * t + nx * j, a[1] + (b[1] - a[1]) * t + ny * j]); }
  pts[0][0] += (r() - .5) * 8; pts[0][1] += (r() - .5) * 8; return {k: 'pen', w, pts}; }
function handArc(c, R, a0, a1, r) { const pts = []; for (let i = 0; i <= 14; i++) { const a = a0 + (a1 - a0) * i / 14, j = (r() - .5) * 2; pts.push([c[0] + Math.cos(a) * (R + j), c[1] + Math.sin(a) * (R + j)]); } return {k: 'pen', w: 3, pts}; }
function example() { const r = rnd(7); const L = 230, T = 170, Rr = 1370, B = 850, X1 = 860, Y1 = 520, X2 = 1100;
  const out = [];
  // exterior walls drawn heavier
  [[[L, T], [Rr, T]], [[Rr, T], [Rr, B]], [[Rr, B], [L, B]], [[L, B], [L, T]]].forEach(([a, b]) => out.push(handLine(a, b, r, 7)));
  // interior walls
  out.push(handLine([X1, T], [X1, B], r)); out.push(handLine([X1, Y1], [Rr, Y1], r)); out.push(handLine([X2, Y1], [X2, B], r));
  // doors (arcs + leaf)
  const door = (h, R, a0, a1) => { out.push(handArc(h, R, a0, a1, r)); out.push(handLine(h, [h[0] + Math.cos(a1) * R, h[1] + Math.sin(a1) * R], r, 3)); };
  door([X1, 250], 95, -Math.PI / 2, 0);            // 거실 → 침실 (on X1 wall, swings into bedroom)
  door([X1, 610], 85, Math.PI / 2, 0);             // 거실 → 욕실
  door([X2 + 140, B], 100, -Math.PI, -Math.PI / 2); // 현관문 (bottom exterior)
  door([X2, 600], 80, Math.PI / 2, Math.PI);       // 욕실 ↔ 현관
  // windows: three short parallel marks across exterior walls
  const win = (a, b, horiz) => [-10, 0, 10].forEach(o => out.push(handLine(horiz ? [a[0], a[1] + o] : [a[0] + o, a[1]], horiz ? [b[0], b[1] + o] : [b[0] + o, b[1]], r, 2.5)));
  win([400, T], [700, T], true); win([L, 450], [L, 700], false); win([1000, T], [1250, T], true);
  // dimension lines
  out.push(handLine([L, 100], [Rr, 100], r, 2.5)); out.push(handLine([L, 85], [L, 118], r, 2.5)); out.push(handLine([Rr, 85], [Rr, 118], r, 2.5));
  out.push(handLine([150, T], [150, B], r, 2.5)); out.push(handLine([135, T], [168, T], r, 2.5)); out.push(handLine([135, B], [168, B], r, 2.5));
  const txt = (t, x, y, size = 50) => out.push({k: 'text', t, x, y, size});
  txt('거실·주방', 440, 520); txt('침실', 1060, 340); txt('욕실', 920, 700, 44); txt('현관', 1180, 700, 44);
  txt('9,600', 740, 70, 44); txt('5,800', 40, 510, 44);
  strokes = out; redoS = []; draw(); $('#skW').value = '9.6'; msg('예시 스케치입니다. 이대로 AI에 보내거나 고쳐서 써 보세요.'); }
$('#skEx').onclick = example;

/* ---------- export image ---------- */
function sketchBlob() { const c = document.createElement('canvas'); c.width = VW; c.height = VH; const g = c.getContext('2d'); paint(g, 1, 0, 0, false); return new Promise(res => c.toBlob(res, 'image/png')); }
function extent() { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; strokes.forEach(s => { if (s.k !== 'pen') return; s.pts.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }); }); return x1 > x0 ? {x0, y0, x1, y1} : null; }

/* ---------- local straightening (no AI) ---------- */
function rdp(p, eps) { if (p.length < 3) return p; let dm = 0, idx = 0; const a = p[0], b = p[p.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  for (let i = 1; i < p.length - 1; i++) { const d = Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / L; if (d > dm) { dm = d; idx = i; } }
  if (dm > eps) { const l = rdp(p.slice(0, idx + 1), eps), r = rdp(p.slice(idx), eps); return l.slice(0, -1).concat(r); } return [a, b]; }
function vectorize() { const E = extent(); if (!E) return null; const segs = [];
  strokes.forEach(s => { if (s.k !== 'pen' || s.w < 3.5) return; const p = rdp(s.pts, 9);
    for (let i = 0; i < p.length - 1; i++) { let a = [...p[i]], b = [...p[i + 1]]; const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 40) continue; const sn = Math.abs(dy) / L;
      if (sn < .27) { const y = (a[1] + b[1]) / 2; a[1] = b[1] = y; if (a[0] > b[0]) [a, b] = [b, a]; segs.push({h: 1, a, b}); }
      else if (sn > .96) { const x = (a[0] + b[0]) / 2; a[0] = b[0] = x; if (a[1] > b[1]) [a, b] = [b, a]; segs.push({h: 0, a, b}); }
      else if (L > 160) segs.push({h: -1, a, b}); } });
  // merge collinear axis segments
  const merge = (list, h) => { const k = h ? 1 : 0, o = h ? 0 : 1; list.sort((p, q) => p.a[k] - q.a[k]); const out = [];
    for (const s of list) { const m = out.find(t => Math.abs(t.a[k] - s.a[k]) < 16 && s.a[o] <= t.b[o] + 28 && s.b[o] >= t.a[o] - 28);
      if (m) { const n1 = m.len || (m.b[o] - m.a[o]), n2 = s.b[o] - s.a[o]; const c = (m.a[k] * n1 + s.a[k] * n2) / (n1 + n2); m.a[o] = Math.min(m.a[o], s.a[o]); m.b[o] = Math.max(m.b[o], s.b[o]); m.a[k] = m.b[k] = c; m.len = n1 + n2; }
      else out.push({h, a: [...s.a], b: [...s.b]}); } return out; };
  let H = merge(segs.filter(s => s.h === 1), 1), V = merge(segs.filter(s => s.h === 0), 0); const D = segs.filter(s => s.h === -1);
  // close corners and T-junctions: extend/trim endpoints to nearby perpendicular lines
  const T = 30; H.forEach(h => V.forEach(v => { const x = v.a[0], y = h.a[1]; if (y < v.a[1] - T || y > v.b[1] + T || x < h.a[0] - T || x > h.b[0] + T) return;
    if (Math.abs(h.a[0] - x) < T) h.a[0] = x; if (Math.abs(h.b[0] - x) < T) h.b[0] = x; if (Math.abs(v.a[1] - y) < T) v.a[1] = y; if (Math.abs(v.b[1] - y) < T) v.b[1] = y; }));
  const all = [...H, ...V, ...D].filter(s => Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) > 50);
  const X0 = Math.min(...all.map(s => Math.min(s.a[0], s.b[0]))), X1 = Math.max(...all.map(s => Math.max(s.a[0], s.b[0]))), Y0 = Math.min(...all.map(s => Math.min(s.a[1], s.b[1]))), Y1 = Math.max(...all.map(s => Math.max(s.a[1], s.b[1])));
  const ext = s => s.h === 1 ? (Math.abs(s.a[1] - Y0) < 24 || Math.abs(s.a[1] - Y1) < 24) : s.h === 0 ? (Math.abs(s.a[0] - X0) < 24 || Math.abs(s.a[0] - X1) < 24) : true;
  const heavyS = strokes.filter(st => st.k === 'pen' && st.w >= 6); const near = (x, y) => heavyS.some(st => st.pts.some(q => Math.hypot(q[0] - x, q[1] - y) < 16));
  const thick = s => [.3, .5, .7].every(t => near(s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t));
  return {segs: all.map(s => ({a: s.a, b: s.b, ext: ext(s) || thick(s)})), span: X1 - X0}; }
function segDist(s, x, y) { const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], L2 = dx * dx + dy * dy || 1; const t = Math.max(0, Math.min(1, ((x - s.a[0]) * dx + (y - s.a[1]) * dy) / L2)); return Math.hypot(x - s.a[0] - t * dx, y - s.a[1] - t * dy); }

/* ---------- actions ---------- */
function msg(t) { $('#skMsg').textContent = t; }
const api = () => window.metaCAD && window.metaCAD.api;
function widthMm() { const v = parseFloat(String($('#skW').value).replace(',', '.')); return v > 0 ? v * 1000 : 0; }
$('#skLocal').onclick = async () => { commitText(); const A = api(); const R = vectorize(); if (!R || !R.segs.length) { msg('정리할 선이 없습니다. 벽을 곧게 이어 그려 주세요.'); return; }
  const k = (widthMm() || 12000) / Math.max(1, R.span); const blob = await sketchBlob(); await A.loadImage(blob, '손 스케치', k);
  A.setWalls(R.segs.map(s => ({a: {x: s.a[0] * k, y: s.a[1] * k}, b: {x: s.b[0] * k, y: s.b[1] * k}, t: s.ext ? 250 : 150, ext: s.ext})),
    ['AI 없이 손 선을 직선 벽으로 정리했습니다. 문·창·실 이름은 왼쪽 도구로 추가하세요.', widthMm() ? `전체 가로를 ${widthMm() / 1000}m로 맞췄습니다.` : '전체 가로 길이를 몰라 12m로 가정했습니다. 보정 도구로 맞춰 주세요.']);
  A.status(`손 스케치에서 벽 ${R.segs.length}개를 정리했습니다.`); close(); };
$('#skAI').onclick = async () => { commitText(); const A = api(); if (!extent() && !strokes.some(s => s.k === 'text')) { msg('먼저 스케치를 그려 주세요.'); return; }
  const blob = await sketchBlob(); const E = extent(); const w = widthMm();
  A.setHint(w && E ? `The person says the drawn building is about ${Math.round(w)} mm wide; it spans roughly x=${Math.round(E.x0 / VW * 1000)} to x=${Math.round(E.x1 / VW * 1000)} of the image width, so spanMm ≈ ${Math.round(w / ((E.x1 - E.x0) / VW))}. Prefer handwritten dimensions if they disagree.` : '');
  await A.loadImage(blob, '손 스케치'); A.setKind('sketch'); close(); A.runAI(); };
function open() { sk.classList.add('on'); sk.setAttribute('aria-hidden', 'false'); requestAnimationFrame(layout); }
function close() { commitText(); sk.classList.remove('on'); sk.setAttribute('aria-hidden', 'true'); }
$('#skOpen').onclick = open; $('#skX').onclick = close;
new ResizeObserver(() => { if (sk.classList.contains('on')) layout(); }).observe(wrap);
if (document.fonts && document.fonts.load) document.fonts.load(`44px 'Nanum Pen Script'`).then(() => draw()).catch(() => {});
window.metaSketch = {open, example};
})();

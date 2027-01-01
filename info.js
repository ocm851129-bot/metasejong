/* 메타세종: 고객문의(메일 앱으로 보내기)와 찾아오시는 길 약도 */
(() => {
const $ = s => document.querySelector(s);
const f = $('#qForm'); if (f) f.addEventListener('submit', e => { e.preventDefault(); const v = id => ($(id).value || '').trim();
  const body = ['이름: ' + v('#qName'), '연락처: ' + v('#qTel'), '이메일: ' + v('#qMail'), '문의 유형: ' + v('#qType'), '', v('#qMemo')].join('\n');
  const url = 'mailto:ocm@metaict.kr?subject=' + encodeURIComponent('[메타세종 문의] ' + v('#qType') + ' - ' + v('#qName')) + '&body=' + encodeURIComponent(body);
  const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
  $('#qMsg').textContent = '메일 앱이 열렸습니다. 메일을 보내야 접수됩니다. 메일 앱이 열리지 않으면 ocm@metaict.kr 로 직접 보내 주세요.'; });
const HR = [[[205,767],[266,736],[386,673],[443,641]],[[231,816],[228,810],[205,767],[165,691],[144,651],[141,647]],[[469,690],[466,684],[443,641],[404,567],[383,527],[380,523]],[[165,691],[224,660],[345,597],[404,567]]];
const cv = $('#locMap'); if (!cv) return; let done = false;
const draw = D => { const x = cv.getContext('2d'), W = cv.width, H = cv.height, X0 = -620, X1 = 880, Z0 = 60, Z1 = Z0 + (X1 - X0) * H / W, k = W / (X1 - X0), px = v => (v - X0) * k, pz = v => (v - Z0) * k;
  const path = (p, o) => { x.beginPath(); for (let i = o; i < p.length; i += 2) i === o ? x.moveTo(px(p[i]), pz(p[i + 1])) : x.lineTo(px(p[i]), pz(p[i + 1])); };
  x.fillStyle = '#0a1a36'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#123a2c'; (D.g || []).forEach(p => { path(p, Array.isArray(p[0]) ? 0 : (p.length % 2 ? 1 : 0)); x.closePath(); x.fill(); });
  x.fillStyle = '#1b5fb8'; (D.w || []).forEach(p => { path(p, p.length % 2 ? 1 : 0); x.closePath(); x.fill(); });
  x.lineCap = x.lineJoin = 'round'; (D.rd || []).forEach(q => { path(q, 2); x.strokeStyle = q[0] <= 1 ? 'rgba(190,210,235,.75)' : 'rgba(150,175,205,.45)'; x.lineWidth = q[0] <= 1 ? 7 : q[0] === 2 ? 4.5 : 2.5; x.stroke(); });
  x.fillStyle = 'rgba(120,150,190,.5)'; (D.b || []).forEach(b => { path(b, 2); x.closePath(); x.fill(); });
  x.shadowColor = '#19BDE8'; x.shadowBlur = 22; x.strokeStyle = '#8DEBFF'; x.lineWidth = 9; HR.forEach(w => { x.beginPath(); w.forEach((p, i) => i ? x.lineTo(px(p[0]), pz(p[1])) : x.moveTo(px(p[0]), pz(p[1]))); x.stroke(); }); x.shadowBlur = 0;
  const tag = (t, X, Z, c, big) => { x.font = `800 ${big ? 34 : 26}px "Pretendard Variable",sans-serif`; const w = x.measureText(t).width + 28, h = big ? 52 : 42, cx = px(X), cz = pz(Z); x.fillStyle = 'rgba(4,12,30,.82)'; x.strokeStyle = c; x.lineWidth = 2; x.beginPath(); x.roundRect ? x.roundRect(cx - w / 2, cz - h / 2, w, h, 10) : x.rect(cx - w / 2, cz - h / 2, w, h); x.fill(); x.stroke(); x.fillStyle = c; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, cx, cz + 1); };
  x.fillStyle = '#fff'; x.beginPath(); x.arc(px(-240), pz(500), 11, 0, 7); x.fill(); tag('세종시청', -240, 430, '#ffffff'); tag('금강', 330, 150, '#7FC8FF'); tag('이응다리', 0, 110, '#7FC8FF');
  let mx = 0, mz = 0, n = 0; HR.forEach(w => w.forEach(p => { mx += p[0]; mz += p[1]; n++; })); tag('호려울로', mx / n + 190, mz / n, '#8DEBFF', true);
  x.strokeStyle = 'rgba(234,243,255,.8)'; x.fillStyle = 'rgba(234,243,255,.8)'; x.lineWidth = 3; const sx = W - 60 - 200 * k, sy = H - 46; x.beginPath(); x.moveTo(sx, sy - 8); x.lineTo(sx, sy); x.lineTo(sx + 200 * k, sy); x.lineTo(sx + 200 * k, sy - 8); x.stroke(); x.font = '700 22px "Pretendard Variable",sans-serif'; x.textAlign = 'center'; x.fillText('200m', sx + 100 * k, sy - 22); x.fillText('N ↑', W - 70, 50); };
/* 브이월드(V-World) 실지도: 타일을 받을 수 있는 환경에서만 약도 대신 보여 준다 */
const VK = 'F6EE5145-A01E-4877-9A75-1CFF017CB802', VW = 'https://api.vworld.kr/req/wmts/1.0.0/' + VK + '/', LL = [[[36.47676,127.288017],[36.477043,127.288693],[36.477608,127.29003],[36.477901,127.290674]],[[36.476322,127.288305],[36.476373,127.288271],[36.47676,127.288017],[36.477454,127.287566],[36.477809,127.28733],[36.477851,127.287302]],[[36.477459,127.290966],[36.477515,127.290929],[36.477901,127.290674],[36.478569,127.290233],[36.478929,127.289996],[36.478967,127.289971]],[[36.477454,127.287566],[36.477728,127.288225],[36.478296,127.28958],[36.478569,127.290233]]];
const load = (tag, at) => new Promise((ok, no) => { const e = document.createElement(tag); Object.assign(e, at); e.onload = ok; e.onerror = no; document.head.appendChild(e); });
const vmap = () => { const z = 15, n = 2 ** z, la = 36.4777 * Math.PI / 180, tx = Math.floor((127.2891 + 180) / 360 * n), ty = Math.floor((1 - Math.log(Math.tan(la) + 1 / Math.cos(la)) / Math.PI) / 2 * n), im = new Image();
  im.onload = async () => { if (im.naturalWidth < 8) return; try { const C = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.'; await Promise.all([load('link', {rel: 'stylesheet', href: C + 'css'}), load('script', {src: C + 'js'})]); const L = window.L; if (!L) return;
      const d = document.createElement('div'); d.id = 'locLive'; cv.parentNode.insertBefore(d, cv); cv.style.display = 'none';
      const base = L.tileLayer(VW + 'Base/{z}/{y}/{x}.png', {maxZoom: 19, minZoom: 7, attribution: '© 브이월드(V-World) · 국토교통부'}), sat = L.layerGroup([L.tileLayer(VW + 'Satellite/{z}/{y}/{x}.jpeg', {maxZoom: 19, minZoom: 7, attribution: '© 브이월드(V-World) · 국토교통부'}), L.tileLayer(VW + 'Hybrid/{z}/{y}/{x}.png', {maxZoom: 19, minZoom: 7})]);
      const m = L.map(d, {center: [36.4777, 127.2891], zoom: 16, layers: [base], scrollWheelZoom: false}); L.control.layers({'일반 지도': base, '위성 사진': sat}, null, {collapsed: false}).addTo(m); L.control.scale({imperial: false}).addTo(m);
      const g = L.featureGroup(LL.map(w => L.polyline(w, {color: '#00A0C6', weight: 8, opacity: .9}))).addTo(m); g.bindTooltip('호려울로', {permanent: true, direction: 'right', className: 'loctip'}); m.fitBounds(g.getBounds().pad(.9));
      const sm = cv.parentNode.querySelector('small'); if (sm) sm.textContent = '지도 © 브이월드(V-World) · 국토교통부. 파란 선이 호려울로입니다. +/− 버튼으로 확대할 수 있습니다.'; } catch (e) { const d = document.getElementById('locLive'); if (d) d.remove(); cv.style.display = ''; } };
  im.src = VW + 'Base/' + z + '/' + ty + '/' + tx + '.png'; };
const go = () => { if (done) return; done = true; fetch('sec/sejong.json').then(r => r.json()).then(draw).catch(() => { done = false; }); vmap(); };
if ('IntersectionObserver' in window) new IntersectionObserver((e, o) => { if (e.some(q => q.isIntersecting)) { o.disconnect(); go(); } }, {rootMargin: '600px'}).observe(cv); else go();
})();

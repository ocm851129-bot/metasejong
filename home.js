/* META SQUARE 메인: 히어로 캐러셀, 이슈 다이어리, 팝업 캘린더, 모먼츠 (메타인테리어) */
(() => {
const $ = s => document.querySelector(s);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const site = () => window.metaSite || {};
const bld = () => window.metaBld;
const toTop = () => document.getElementById('square').scrollIntoView({behavior: RM ? 'auto' : 'smooth'});
const floor = i => { toTop(); setSlide(0, true); bld() && bld().ready.then(ok => ok && setTimeout(() => bld().select(i), 500)); };
const night = () => { toTop(); setSlide(0, true); bld() && bld().ready.then(ok => { if (!ok) return; bld().select(null); const s = $('#bldTod'); s.value = 21; s.dispatchEvent(new Event('input')); }); };
const walk = n => site().enterTour && site().enterTour(n);
const ACT = {f2: () => floor(2), f8: () => floor(8), f10: () => floor(10), night, cal: () => $('#calendar').scrollIntoView({behavior: RM ? 'auto' : 'smooth'}), iot: () => $('#iot').scrollIntoView({behavior: RM ? 'auto' : 'smooth'}), w2: () => walk(2), w3: () => walk(3), w4: () => walk(4), w5: () => walk(5), w6: () => walk(6), light: () => $('#lighting').scrollIntoView({behavior: RM ? 'auto' : 'smooth'})};

/* ---------- hero carousel ---------- */
const vids = [$('#hvA'), $('#hvB')], LIST = ['clip/c2.mp4', 'clip/c3.mp4', 'clip/c4.mp4', 'clip/c5.mp4'];
let slide = 0, vi = 0, cur = 0, timer = 0, hold = false, played = false;
function loadInto(v, k) { v.src = LIST[k]; v.load(); }
function startFilm() { if (played) { vids[cur].play().catch(() => {}); return; } played = true; vi = 0; cur = 0; loadInto(vids[0], 0); loadInto(vids[1], 1); vids[0].classList.add('on'); vids[1].classList.remove('on'); vids[0].play().catch(() => {}); }
vids.forEach((v, k) => v.addEventListener('ended', () => { if (k !== cur) return; const nx = vi + 1;
  if (nx >= LIST.length) { $('#hs2').classList.add('dip'); setTimeout(() => { vi = 0; cur = 0; loadInto(vids[0], 0); loadInto(vids[1], 1); vids[0].classList.add('on'); vids[1].classList.remove('on'); vids[0].play().catch(() => {}); $('#hs2').classList.remove('dip'); if (!hold) setSlide(0); }, 600); return; }
  const o = 1 - k; vids[o].classList.add('on'); v.classList.remove('on'); vids[o].play().catch(() => {}); cur = o; vi = nx; if (nx + 1 < LIST.length) setTimeout(() => loadInto(v, nx + 1), 300); }));
function setSlide(s, byUser) { if (slide === 1 && s === 0) { document.body.classList.add('s2out'); clearTimeout(setSlide.o); setSlide.o = setTimeout(() => document.body.classList.remove('s2out'), 950); } slide = s; if (byUser) { hold = true; clearTimeout(timer); timer = setTimeout(() => { hold = false; schedule(); }, 40000); }
  document.body.classList.toggle('s2', s === 1); document.querySelectorAll('#hind button').forEach(b => b.setAttribute('aria-current', String(+b.dataset.s === s)));
  if (bld()) bld().setActive && bld().setActive(s === 0);
  if (s === 1) startFilm(); else vids.forEach(v => v.pause());
  if (!byUser) schedule(); }
function schedule() { clearTimeout(timer); if (hold || RM) return; if (slide === 0) timer = setTimeout(() => { if (!hold && Math.abs(document.getElementById('square').getBoundingClientRect().top) < innerHeight * .5 && !document.body.classList.contains('bsel')) setSlide(1); else schedule(); }, 15000); }
$('#hind').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) setSlide(+b.dataset.s, true); });
$('#bldHost').addEventListener('pointerdown', () => { hold = true; clearTimeout(timer); timer = setTimeout(() => { hold = false; schedule(); }, 30000); });
$('#hs2Walk').onclick = () => walk(2);
// keyword stack
const kws = [...document.querySelectorAll('#kw li')]; let kk = 0; if (!RM) setInterval(() => { kws.forEach((l, i) => l.classList.toggle('on', i === kk)); kk = (kk + 1) % kws.length; }, 1600); kws[0] && kws[0].classList.add('on');
setSlide(0); schedule();

/* ---------- issue diary ---------- */
const DIARY = [
  {k: 'NIGHT VIEW', t: '불 켜진 이응다리와 금강', d: '해가 지면 다리 조명이 켜지고 보행자가 가장 많아집니다. 위층은 걷는 길, 아래층은 자전거 길입니다.', img: 'sec/c_bridge.webp', c: 'bridge', b: '이응다리로 가기'},
  {k: 'CONTROL HUB', t: '세종시청으로 모이는 데이터', d: '건물 옥상 센서에서 엣지 게이트웨이를 거쳐 시청 관제 허브까지, 도시 전체의 신경망을 한 화면에서 봅니다.', img: 'sec/c_hall.webp', c: 'hall', b: '시청으로 가기'},
  {k: 'RAINY NIGHT', t: '비 오는 밤의 도시', d: '비가 오면 보행자가 줄고 금강 수위가 오릅니다. 날씨에 따라 도시가 어떻게 반응하는지 바꿔 보세요.', img: 'sec/c_bridge_rain.webp', ai: '비 오는 밤에 이응다리 보여줘', b: '비 오는 밤 보기'},
  {k: 'GREEN CORE', t: '도시 한가운데의 녹지', d: '중앙공원과 호수, 수목원이 도시의 중심을 채웁니다. 어느 생활권에서나 녹지가 가깝습니다.', img: 'sec/c_park.webp', c: 'park', b: '중앙공원으로 가기'},
  {k: 'SMART DISTRICT', t: '5-1 스마트시티', d: '자율주행과 에너지, 도시 데이터를 처음부터 설계에 넣는 생활권을 빛나는 윤곽으로 표현했습니다.', img: 'sec/c_s51.webp', c: 's51', b: '5-1 생활권으로 가기'}];
const dg = $('#diaryList'); dg.innerHTML = DIARY.map((x, i) => `<article class="dcard"><div class="ph"><img src="${x.img}" alt="" loading="lazy"><span>${i + 1} / ${DIARY.length}</span></div><small>${x.k}</small><h3>${esc(x.t)}</h3><p>${esc(x.d)}</p><button ${x.c ? `data-city="${x.c}"` : x.ai ? `data-ai="${esc(x.ai)}"` : `data-a="${x.a}"`}>${x.b} →</button></article>`).join('');
const dStep = d => { const w = dg.firstElementChild.getBoundingClientRect().width + 20; dg.scrollBy({left: d * w, behavior: RM ? 'auto' : 'smooth'}); };
$('#dPrev').onclick = () => dStep(-1); $('#dNext').onclick = () => dStep(1);
dg.addEventListener('scroll', () => { const w = dg.firstElementChild.getBoundingClientRect().width + 20; $('#dCount').textContent = `${Math.min(DIARY.length, Math.round(dg.scrollLeft / w) + 1)} / ${DIARY.length}`; }, {passive: true});
dg.addEventListener('keydown', e => { if (e.key === 'ArrowRight') dStep(1); if (e.key === 'ArrowLeft') dStep(-1); });

/* ---------- pop-up calendar ---------- */
const EV = [
  {s: '2026-12-19', e: '2026-12-31', t: '이응다리 윈터 라이트', p: '예시 · 이응다리 · 매일 18:00–22:00', c: '#19BDE8'},
  {s: '2026-12-22', e: '2027-01-04', t: '호수공원 겨울 빛 산책', p: '예시 · 세종호수공원', c: '#4D94FF'},
  {s: '2026-12-26', e: '2027-01-08', t: '스마트시티 체험 주간', p: '예시 · 메타세종 메타버스 모드', c: '#8DEBFF'},
  {s: '2026-12-27', e: '2026-12-28', t: '키즈 메이커 클래스: IoT 무드등 만들기', p: '예시 · 메타 스퀘어 6F · 예약제', c: '#7fe0c2'},
  {s: '2026-12-31', e: '2026-12-31', t: '새해 카운트다운', p: '예시 · 이응다리 남측 광장 · 23:00', c: '#FFB454'},
  {s: '2027-01-02', e: '2027-01-15', t: '수목원 온실 야간 개장', p: '예시 · 국립세종수목원', c: '#8BE05A'},
  {s: '2027-01-09', e: '2027-01-18', t: 'BRT로 도시 한 바퀴 스탬프 투어', p: '예시 · BRT 환상 링', c: '#FF9A3C'},
  {s: '2027-01-16', e: '2027-01-25', t: '기획도시 세종 이야기 전시', p: '예시 · 메타 스퀘어 6F 컬처홀', c: '#4D94FF'}];
const pad = n => String(n).padStart(2, '0'), ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = new Date(); let cy = today.getFullYear(), cm = today.getMonth(), csel = ymd(today);
const on = day => EV.filter(e => e.s <= day && day <= e.e);
function cal() { $('#cMonth').textContent = `${cy}.${pad(cm + 1)}`; const first = new Date(cy, cm, 1), start = first.getDay(), days = new Date(cy, cm + 1, 0).getDate(); let h = '';
  ['일', '월', '화', '수', '목', '금', '토'].forEach((d, i) => h += `<b class="${i === 0 ? 'sun' : ''}">${d}</b>`);
  for (let i = 0; i < start; i++) h += '<span></span>';
  for (let d = 1; d <= days; d++) { const key = `${cy}-${pad(cm + 1)}-${pad(d)}`, ev = on(key), dow = (start + d - 1) % 7;
    h += `<button data-d="${key}" class="${key === ymd(today) ? 'today' : ''}${key === csel ? ' sel' : ''}${dow === 0 ? ' sun' : ''}" aria-label="${cm + 1}월 ${d}일, 일정 ${ev.length}개"><span>${d}</span><i>${ev.slice(0, 4).map(e => `<em style="background:${e.c}"></em>`).join('')}</i></button>`; }
  $('#cGrid').innerHTML = h; list(); }
function list() { const ev = on(csel); const [y, m, d] = csel.split('-'); $('#cDay').textContent = `${+m}월 ${+d}일`;
  $('#cList').innerHTML = ev.length ? ev.map(e => `<li><i style="background:${e.c}"></i><div><b>${esc(e.t)}</b><span>${esc(e.p)} · ${e.s.slice(5).replace('-', '.')}–${e.e.slice(5).replace('-', '.')}</span></div></li>`).join('') : '<li class="none">이날은 예정된 팝업이 없습니다.</li>'; }
$('#cGrid').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; csel = b.dataset.d; cal(); });
$('#cPrev').onclick = () => { cm--; if (cm < 0) { cm = 11; cy--; } cal(); }; $('#cNext').onclick = () => { cm++; if (cm > 11) { cm = 0; cy++; } cal(); };
cal();

/* ---------- moments ---------- */
const MOM = [['sec/c_bridge.webp', '노을의 이응다리'], ['sec/c_hall.webp', '시청 관제 허브'], ['sec/c_net.webp', 'IoT 신경망'], ['sec/c_bridge_rain.webp', '비 오는 밤'], ['sec/c_snow.webp', '눈 내린 세종'], ['sec/c_lake.webp', '새벽의 호수공원'],
  ['sec/c_park.webp', '중앙공원'], ['sec/c_arbor.webp', '수목원 가는 길'], ['sec/c_msq.webp', '메타 스퀘어 주변'], ['sec/c_s51.webp', '5-1 스마트시티'], ['sec/c_lib.webp', '금강과 이응다리'], ['sec/c_gov.webp', '호수 건너 정부청사 방면']];
$('#momGrid').innerHTML = MOM.map(([s, c]) => `<figure><img src="${s}" alt="${esc(c)}" loading="lazy"><figcaption>${esc(c)}</figcaption></figure>`).join('');

/* ---------- actions ---------- */
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && ACT[b.dataset.a]) { e.preventDefault(); ACT[b.dataset.a](); } });
})();

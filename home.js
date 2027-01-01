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
const CM = 'https://commons.wikimedia.org/wiki/File:';
const DIARY = [
  {k: 'CITY HALL', t: '세종시청, 도시의 관제 허브', d: '보람동 금강 남쪽에 자리한 세종특별자치시청. 메타세종에서는 도시 전체의 센서 데이터가 이곳으로 모입니다. (2015년 촬영)', img: 'sec/r_hall.webp', c: 'hall', b: '시청으로 가기', by: 'Minseong Kim', lic: 'CC BY-SA 4.0', src: CM + 'Sejong_City_Hall_Iso.jpg'},
  {k: 'NIGHT VIEW', t: '한누리대로의 밤', d: '도로 가운데로 BRT 전용차로가 지나는 세종의 간선도로. 밤에도 버스와 차량 흐름이 이어집니다. (2019년 촬영)', img: 'sec/r_hannuri.webp', c: 'brt', b: 'BRT 노선 보기', by: 'Minseong Kim', lic: 'CC BY-SA 4.0', src: CM + 'Hannuridaero_at_night.jpg'},
  {k: 'GOVERNMENT', t: '길게 이어진 정부세종청사', d: '건물들이 하나로 이어지고 그 위로 옥상정원이 놓인 정부세종청사. 1생활권 중앙행정의 중심입니다. (2015년 촬영)', img: 'sec/r_gov.webp', c: 'gov', b: '정부청사로 가기', by: 'Minseong Kim', lic: 'CC BY-SA 4.0', src: CM + 'Government_Complex_Sejong_(N).jpg'},
  {k: 'LAKE PARK', t: '세종호수공원의 오후', d: '도시 한가운데 녹지를 이루는 호수공원. 수변 광장과 분수, 산책로가 호수를 따라 이어집니다. (2019년 촬영)', img: 'sec/r_lake.webp', c: 'lake', b: '호수공원으로 가기', by: '*Youngjin', lic: 'CC BY-SA 3.0', src: CM + 'Sejong_lake_park_190609_05.jpg'},
  {k: 'ARBORETUM', t: '국립세종수목원의 한국 정원', d: '중앙녹지에 자리한 도심 수목원. 전통 정원과 온실이 함께 있습니다. (2020년 촬영)', img: 'sec/r_arbor.webp', c: 'arbor', b: '수목원으로 가기', by: '파란색 하늘', lic: 'CC BY-SA 3.0', src: CM + encodeURIComponent('국립세종수목원3.jpg')}];
const dg = $('#diaryList'); dg.innerHTML = DIARY.map((x, i) => `<article class="dcard"><div class="ph"><img src="${x.img}" alt="" loading="lazy"><span>${i + 1} / ${DIARY.length}</span></div><small>${x.k}</small><h3>${esc(x.t)}</h3><p>${esc(x.d)}</p>${x.by ? `<a class="dcred" href="${x.src}" target="_blank" rel="noopener">사진: ${esc(x.by)} · ${x.lic} · Wikimedia Commons</a>` : ''}<button ${x.c ? `data-city="${x.c}"` : x.ai ? `data-ai="${esc(x.ai)}"` : `data-a="${x.a}"`}>${x.b} →</button></article>`).join('');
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
const MOM = [['m_fountain', '호수공원 분수', 'Sejong_lake_park_190609_02.jpg'], ['m_stage', '호수 위 무대섬', 'Sejong_lake_park_190609_07.jpg'], ['m_shore', '호수공원 물가', 'Sejong_lake_park_190609_10.jpg'], ['m_pavilion', '호수공원 정자', 'Sejong_lake_park_190609_16.jpg'], ['m_deck', '호수공원 습지 데크길', 'Sejong_lake_park_190609_14.jpg'], ['m_arbsign', '국립세종수목원 입구', '국립세종수목원2.jpg'],
  ['m_wetland', '수목원의 겨울 습지', '국립세종수목원4.jpg'], ['m_lib', '국립세종도서관', 'Sejong_National_Library.jpg'], ['m_libhall', '도서관 로비', 'Sejong_National_Library(Main_Hall).jpg'], ['m_govgate', '정부세종청사 정문', 'Government_Complex_Sejong_20190611_Main_Entrance.jpg'], ['m_gov', '정부세종청사', 'Government_Complex_Sejong_20190611_03.jpg'], ['m_hannuri', '한누리대로', 'Hannuridaero_BRT.jpg']];
$('#momGrid').innerHTML = MOM.map(([f, c, src]) => `<figure><a href="${CM + encodeURIComponent(src)}" target="_blank" rel="noopener"><img src="sec/${f}.webp" alt="${esc(c)}" loading="lazy"></a><figcaption>${esc(c)}</figcaption></figure>`).join('');

/* ---------- actions ---------- */
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && ACT[b.dataset.a]) { e.preventDefault(); ACT[b.dataset.a](); } });
})();

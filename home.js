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
  {k: 'TASTY SQUARE', t: '지하 1층 푸드홀에 문 연 베이커리 팝업', d: '천연 발효 빵과 커피를 파는 예시 매장 메종 르뱅. 대리석 카운터 앞까지 걸어 들어가 볼 수 있습니다.', img: 'sec/n3_base.webp', a: 'w3', b: '카운터로 가기'},
  {k: 'MORNING ROUND', t: '아침 일곱 시, 문 열기 전의 거리', d: '가로등이 꺼지고 오븐이 먼저 켜지는 시간. 목재 프레임 파사드와 통유리 쇼윈도가 거리를 향해 열립니다.', img: 'sec/s_street.webp', a: 'w2', b: '입구로 가기'},
  {k: 'WEEKLY POP-UP', t: '이번 주 팝업과 클래스', d: '연말 팝업, 키즈 IoT 클래스, 카운트다운 루프탑 라이트까지 이번 주 일정을 모았습니다.', img: 'sec/s_front.webp', a: 'cal', b: '캘린더 보기'},
  {k: 'AFTER DARK', t: '조명이 꺼진 뒤의 쇼윈도', d: '실내 조명을 끄면 가로등과 진열장 빛만 남습니다. 조명 계획이 공간의 밤을 어떻게 바꾸는지 비교해 보세요.', img: 'sec/s_front_dark.webp', a: 'light', b: '조명 비교 보기'},
  {k: 'SLOW TABLE', t: '아치창 아래, 한 시간의 여유', d: '두 사람 자리의 비스트로 테이블과 벽을 따라 놓인 벤치. 창밖 거리를 보며 머무는 자리입니다.', img: 'sec/s_window2.webp', a: 'w4', b: '창가석으로 가기'}];
const dg = $('#diaryList'); dg.innerHTML = DIARY.map((x, i) => `<article class="dcard"><div class="ph"><img src="${x.img}" alt="" loading="lazy"><span>${i + 1} / ${DIARY.length}</span></div><small>${x.k}</small><h3>${esc(x.t)}</h3><p>${esc(x.d)}</p><button data-a="${x.a}">${x.b} →</button></article>`).join('');
const dStep = d => { const w = dg.firstElementChild.getBoundingClientRect().width + 20; dg.scrollBy({left: d * w, behavior: RM ? 'auto' : 'smooth'}); };
$('#dPrev').onclick = () => dStep(-1); $('#dNext').onclick = () => dStep(1);
dg.addEventListener('scroll', () => { const w = dg.firstElementChild.getBoundingClientRect().width + 20; $('#dCount').textContent = `${Math.min(DIARY.length, Math.round(dg.scrollLeft / w) + 1)} / ${DIARY.length}`; }, {passive: true});
dg.addEventListener('keydown', e => { if (e.key === 'ArrowRight') dStep(1); if (e.key === 'ArrowLeft') dStep(-1); });

/* ---------- pop-up calendar ---------- */
const EV = [
  {s: '2026-12-19', e: '2026-12-31', t: '윈터 라이트 미디어 파사드 쇼', p: '외관 · 매일 18:00–22:00', c: '#c9a96e'},
  {s: '2026-12-22', e: '2027-01-04', t: '메종 르뱅 크리스마스 팝업', p: 'B1 푸드홀', c: '#e9a15a'},
  {s: '2026-12-26', e: '2027-01-08', t: '스마트홈 겨울 체험전', p: '7F 리빙·스마트홈 쇼룸', c: '#b4a3e3'},
  {s: '2026-12-27', e: '2026-12-28', t: '키즈 메이커 클래스: IoT 무드등 만들기', p: '6F 컬처홀 · 예약제', c: '#f2cf6b'},
  {s: '2026-12-31', e: '2026-12-31', t: '카운트다운 루프탑 라이트', p: 'RF 루프탑 가든 · 23:00', c: '#7fb069'},
  {s: '2027-01-02', e: '2027-01-15', t: '뉴이어 리빙 마켓', p: '7F', c: '#b4a3e3'},
  {s: '2027-01-09', e: '2027-01-18', t: '아웃도어 윈터 기어 위크', p: '5F 스포츠·아웃도어', c: '#8cc79b'},
  {s: '2027-01-16', e: '2027-01-25', t: '워치 살롱 전시', p: '2F 럭셔리 부티크', c: '#c9a96e'}];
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
const MOM = [['sec/s_street.webp', '아침의 거리'], ['sec/s_front.webp', '메종 르뱅 파사드'], ['sec/s_door.webp', '문을 열고 들어서면'], ['sec/n3_base.webp', '대리석 카운터'], ['sec/s_counter2.webp', '블라썸과 진열장'], ['sec/s_window2.webp', '아치창 비스트로 테이블'],
  ['sec/n4_base.webp', '창가석과 벤치'], ['sec/s_dough.webp', '작업실 오크 테이블'], ['sec/n6_base.webp', '벽돌 오븐'], ['sec/s_front_dark.webp', '조명을 끈 쇼윈도'], ['sec/s_window_dark.webp', '해 진 뒤의 창가'], ['sec/s_oven_dark.webp', '불 켜진 오븐']];
$('#momGrid').innerHTML = MOM.map(([s, c]) => `<figure><img src="${s}" alt="${esc(c)}" loading="lazy"><figcaption>${esc(c)}</figcaption></figure>`).join('');

/* ---------- actions ---------- */
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && ACT[b.dataset.a]) { e.preventDefault(); ACT[b.dataset.a](); } });
})();

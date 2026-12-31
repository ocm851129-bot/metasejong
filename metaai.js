/* 메타AI — 사이트 전체 안내 도우미 (말로 시키면 화면을 움직이고, 도시를 구경시켜 줍니다) */
(() => {
const $ = s => document.querySelector(s), RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const city = () => window.metaCity || null;
const css = `
#maiFab{position:fixed;left:max(16px,calc(56*var(--u)));bottom:calc(18px + var(--sb,0px));z-index:60;height:52px;padding:0 20px 0 14px;border-radius:99px;display:flex;align-items:center;gap:10px;color:#fff;font:800 15px/1 "Pretendard Variable",sans-serif;background:linear-gradient(100deg,#0C419A,#0A7FCB 55%,#00A0C6);box-shadow:0 14px 40px -12px rgba(0,120,200,.8),inset 0 0 0 1px rgba(255,255,255,.25);transition:transform .35s cubic-bezier(.16,.8,.2,1),opacity .3s}
#maiFab:hover{transform:translateY(-2px)}#maiFab i{width:30px;height:30px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#8DEBFF 45%,#19BDE8);display:grid;place-items:center;position:relative}#maiFab i::after{content:"";position:absolute;inset:-5px;border-radius:50%;border:2px solid rgba(141,235,255,.6);animation:maiP 2.4s ease-out infinite}
@keyframes maiP{from{transform:scale(.8);opacity:.9}to{transform:scale(1.5);opacity:0}}
body.tour #maiFab,body.cadopen #maiFab,body.tour #mai,body.cadopen #mai{display:none}body.cmv #maiFab{left:calc(max(24px,56*var(--u)) + 196*var(--u))}body.maiOpen #maiFab{opacity:0;pointer-events:none}
#mai{position:fixed;left:max(16px,calc(56*var(--u)));bottom:calc(18px + var(--sb,0px));z-index:61;width:min(390px,calc(100vw - 24px));height:min(560px,calc(100vh - 110px));display:flex;flex-direction:column;border-radius:22px;overflow:hidden;color:#fff;background:rgba(6,16,38,.86);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);box-shadow:inset 0 0 0 1px rgba(127,200,255,.3),0 30px 80px -20px rgba(0,0,0,.7);opacity:0;transform:translateY(16px) scale(.98);pointer-events:none;transition:opacity .35s ease,transform .45s cubic-bezier(.16,.8,.2,1)}
body.maiOpen #mai{opacity:1;transform:none;pointer-events:auto}body.cmv #mai{left:calc(max(24px,56*var(--u)) + 196*var(--u))}
#mai header{display:flex;align-items:center;gap:10px;padding:14px 14px 12px 18px;border-bottom:1px solid rgba(127,200,255,.18)}#mai header b{font:900 16px/1 "Pretendard Variable",sans-serif}#mai header span{font-size:12px;color:rgba(255,255,255,.6);flex:1}#mai header button{width:32px;height:32px;border-radius:50%;background:rgba(255,255,255,.1);color:#fff;font-size:16px}
#maiLog{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:8px;scrollbar-width:thin}
.mm{max-width:86%;padding:10px 13px;border-radius:16px;font-size:14px;line-height:1.55;white-space:pre-wrap;word-break:keep-all;animation:maiIn .4s cubic-bezier(.16,.8,.2,1) both}@keyframes maiIn{from{opacity:0;transform:translateY(8px)}}
.mm.b{align-self:flex-start;background:rgba(255,255,255,.09);border-bottom-left-radius:4px}.mm.u{align-self:flex-end;background:linear-gradient(100deg,#0C419A,#0A7FCB);border-bottom-right-radius:4px}.mm.w{opacity:.6;font-style:italic}.mm small{display:block;margin-top:4px;font-size:11.5px;color:rgba(255,255,255,.55)}
#maiChips{display:flex;gap:6px;overflow-x:auto;padding:0 14px 10px;scrollbar-width:none}#maiChips button{flex:none;height:32px;padding:0 12px;border-radius:99px;font:700 12.5px/1 "Pretendard Variable",sans-serif;color:#cfefff;background:rgba(25,189,232,.14);box-shadow:inset 0 0 0 1px rgba(127,200,255,.3)}#maiChips button:hover{background:rgba(25,189,232,.3)}
#maiForm{display:flex;gap:8px;padding:10px 12px 12px;border-top:1px solid rgba(127,200,255,.18)}#maiIn{flex:1;height:44px;border-radius:99px;padding:0 16px;background:rgba(255,255,255,.1);color:#fff;font-size:16px;border:0;outline:0}#maiIn::placeholder{color:rgba(255,255,255,.45)}#maiIn:focus{box-shadow:0 0 0 2px #19BDE8}#maiForm button{width:44px;height:44px;border-radius:50%;background:linear-gradient(100deg,#0A7FCB,#00A0C6);color:#fff;font-size:18px}
@media (min-width:821px){body.maiOpen .ccard{left:calc(max(16px,56*var(--u)) + 410px)}}
@media (max-width:820px){#maiFab{left:auto;right:12px;bottom:auto;top:64px;height:40px;padding:0 14px 0 8px;font-size:13px}#maiFab i{width:24px;height:24px}body.cmv #maiFab{left:auto}#mai,body.cmv #mai{left:12px;right:12px;width:auto;bottom:calc(12px + var(--sb,0px));height:min(66vh,520px)}}
@media (prefers-reduced-motion:reduce){#maiFab i::after{animation:none}}`;
document.head.appendChild(Object.assign(document.createElement('style'), {textContent: css}));
document.body.insertAdjacentHTML('beforeend', `<button id="maiFab" aria-label="메타AI 열기"><i></i>메타AI</button>
<section id="mai" aria-label="메타AI 안내 도우미"><header><b>메타AI</b><span id="maiMode">세종 안내 도우미</span><button id="maiX" aria-label="닫기">×</button></header><div id="maiLog" aria-live="polite"></div><div id="maiChips"></div><form id="maiForm"><input id="maiIn" autocomplete="off" placeholder="예: 비 오는 밤에 이응다리 보여줘" aria-label="메타AI에게 말하기"><button aria-label="보내기">➤</button></form></section>`);
const log = $('#maiLog'), hist = [];
const say = (t, who = 'b', note) => { const d = document.createElement('div'); d.className = 'mm ' + who; d.textContent = t; if (note) { const s = document.createElement('small'); s.textContent = note; d.appendChild(s); } log.appendChild(d); log.scrollTop = log.scrollHeight; if (who !== 'w') hist.push((who === 'u' ? '사용자: ' : '메타AI: ') + t); return d; };
const chips = a => { $('#maiChips').innerHTML = ''; a.forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => ask(t); $('#maiChips').appendChild(b); }); };
const BASE = ['세종 구경시켜줘', '세종 전체 보여줘', '조치원역 보여줘', '비 오는 밤 이응다리', '메타버스 입장', '뭘 할 수 있어?'];

/* ---------- 화면 조작 ---------- */
const toTop = () => { if (scrollY > innerHeight * .4) document.getElementById('top').scrollIntoView({behavior: RM ? 'auto' : 'smooth'}); };
const click = sel => { const e = $(sel); if (e) e.click(); return !!e; };
const WXN = {clear: '맑음', cloud: '흐림', rain: '비', snow: '눈', fog: '안개', dust: '미세먼지'}, SEN = {spring: '봄', summer: '여름', autumn: '가을', winter: '겨울'}, PRN = {dawn: '새벽', noon: '낮', dusk: '노을', night: '밤'}, LYN = {hub: 'IoT 신경망', move: '교통', walk: '보행', env: '환경', energy: '에너지', safe: '안전'};
const SEC = {square: ['#square', '메타 스퀘어 빌딩'], platform: ['#platform', '인테리어 플랫폼'], plan: ['#city', '기획도시 세종'], services: ['#services', '메타인테리어 서비스'], contact: ['#contact', '상담 문의'], floors: ['#floors', '층별 콘셉트'], works: ['#works', '시공 예시']};
const ACT = {
  goto(a) { const c = city(), l = c && c.LM.find(q => q.id === a.id); if (!l) return ''; toTop(); if (c.mv.on && a.id) c.select(a.id); else setTimeout(() => c.select(a.id), scrollY > innerHeight * .4 ? 500 : 0); return l.n + '(으)로 이동'; },
  region() { const c = city(); if (!c || !c.region) return ''; toTop(); setTimeout(() => c.region(), scrollY > innerHeight * .4 ? 500 : 0); return '세종 전체 보기'; },
  overview() { const c = city(); if (!c) return ''; toTop(); if (c.mv.on) c.exit(); c.select(null); return '도시 전체 보기'; },
  weather(a) { return WXN[a.k] && (toTop(), click(`#cityWx [data-k=${a.k}]`)) ? '날씨 ' + WXN[a.k] : ''; },
  season(a) { return SEN[a.k] && click(`#citySeason [data-k=${a.k}]`) ? '계절 ' + SEN[a.k] : ''; },
  time(a) { if (PRN[a.k]) return click(`#cityPreset [data-k=${a.k}]`) ? '시간 ' + PRN[a.k] : ''; const h = +a.h, s = $('#cityTod'); if (!s || !(h >= 0 && h < 24)) return ''; s.value = h; s.dispatchEvent(new Event('input')); return '시간 ' + Math.floor(h) + '시'; },
  layer(a) { const b = $(`#cityLayers [data-k=${a.k}]`); if (!b || !LYN[a.k]) return ''; const on = b.getAttribute('aria-pressed') === 'true', want = a.on !== false; if (on !== want) b.click(); return LYN[a.k] + (want ? ' 켜기' : ' 끄기'); },
  metaverse(a) { const c = city(); if (!c) return ''; toTop(); if (a.on === false) { c.exit(); return '메타버스 나가기'; } setTimeout(() => c.enter(), scrollY > innerHeight * .4 ? 500 : 0); return '메타버스 입장'; },
  section(a) { const s = SEC[a.k]; if (!s || !$(s[0])) return ''; const c = city(); if (c && c.mv.on) c.exit(); $(s[0]).scrollIntoView({behavior: RM ? 'auto' : 'smooth'}); return s[1] + ' 섹션으로 이동'; },
  cad() { return click('a[href="#cad"]') ? '도면 AI 열기' : ''; },
  furnish() { if (!window.metaFurn) return ''; window.metaFurn.demo(true); return '예시 아파트에 가구 최적 배치'; },
  showroom() { if (!(window.metaSite && window.metaSite.enterTour)) return ''; const c = city(); if (c && c.mv.on) c.exit(); window.metaSite.enterTour(2); return '매장 워크스루 시작'; },
  consult(a) { if (!(window.metaSite && window.metaSite.toContact)) return ''; window.metaSite.toContact(String(a.memo || '메타AI에서 넘어온 상담 요청').slice(0, 300)); return '상담 문의로 이동'; },
  tour() { startTour(); return '도시 구경 시작'; }
};
const run = acts => acts.map(a => { try { return ACT[a.type] ? ACT[a.type](a) : ''; } catch (e) { return ''; } }).filter(Boolean);

/* ---------- 구경 (안내 투어) ---------- */
let tourT = null, tourI = 0; const STOPS = ['hall', 'bridge', 'park', 'lake', 'gov', 's51', 'msq'];
function stopTour(q) { if (tourT) { clearTimeout(tourT); tourT = null; if (!q) say('구경을 멈췄습니다. 이어서 보고 싶은 곳을 말씀해 주세요.'); } }
function startTour() { const c = city(); if (!c) return say('3D 도시를 불러오지 못해 구경을 시작할 수 없습니다.'); stopTour(true); if (c.mv.on) c.exit(); toTop(); tourI = 0; say('세종을 한 바퀴 구경시켜 드릴게요. 시청에서 출발해 이응다리, 공원, 호수, 정부청사, 스마트시티를 거쳐 메타 스퀘어까지 갑니다. 멈추려면 "멈춰"라고 하세요.'); chips(['멈춰', '밤으로 바꿔줘', '눈 오게 해줘']); tourT = setTimeout(step, 1800); }
function step() { const c = city(); if (!c) return; if (tourI >= STOPS.length) { tourT = null; c.select(null); say('구경이 끝났습니다. 이제 직접 걸어 보거나, 건물 안과 방 안으로 들어가 볼 수 있어요.'); chips(['메타버스 입장', '메타 스퀘어 보여줘', '가구 배치 해 보기', '매장 워크스루']); return; }
  const l = c.LM.find(q => q.id === STOPS[tourI]); c.select(l.id, true); let v = ''; try { v = `\n지금 ${l.iot[0][0]}: ${l.iot[0][1](c.st)}`; } catch (e) {} say(`${tourI + 1}/${STOPS.length} ${l.n}\n${l.t}${v}`, 'b', v ? 'IoT 수치는 시뮬레이션' : ''); tourI++; tourT = setTimeout(step, RM ? 5000 : 8500); }

/* ---------- 말 알아듣기 (규칙) ---------- */
const LMK = [['hall', /시청|관제/], ['bridge', /이응|보행교|금강 ?다리|(^|\s)다리/], ['lake', /호수/], ['park', /중앙 ?공원|공원/], ['arbor', /수목원|온실/], ['gov', /청사|정부/], ['lib', /도서관/], ['brt', /BRT|버스|환상 ?링/i], ['s51', /5-?1|스마트 ?시티|합강/], ['asm', /국회|의사당/], ['msq', /메타 ?스퀘어|백화점/], ['jochiwon', /조치원(?!.*대학)/], ['univ', /대학가|고려대|홍익대|캠퍼스/], ['gobok', /고복/], ['bear', /베어트리/], ['unju', /운주/], ['jeonui', /전의/], ['sojeong', /소정/], ['bugang', /부강/], ['myeong', /명학/], ['yp', /영평사/], ['geum', /금강 ?수목원|휴양림/], ['mirae', /미래 ?산업|미래산단/]];
function parse(t) {
  const A = [], has = r => r.test(t);
  if (has(/멈춰|그만|정지|스톱/)) return {stop: true};
  if (has(/구경|둘러|투어|안내해|소개해|한 ?바퀴/) && !has(/매장|쇼룸|베이커리/)) A.push({type: 'tour'});
  if (has(/미세먼지|황사/) && has(/바꿔|해 ?줘|만들|보여|상태|날씨로/)) A.push({type: 'weather', k: 'dust'});
  else if (has(/비 ?(가|오|내리|와)|우천|빗|소나기/)) A.push({type: 'weather', k: 'rain'});
  else if (has(/눈 ?(이|오|내리|와)|설경|폭설/)) A.push({type: 'weather', k: 'snow'});
  else if (has(/안개/)) A.push({type: 'weather', k: 'fog'});
  else if (has(/흐림|흐린|구름/)) A.push({type: 'weather', k: 'cloud'});
  else if (has(/맑은|맑게|맑음|화창|개인/)) A.push({type: 'weather', k: 'clear'});
  if (has(/봄|벚꽃/)) A.push({type: 'season', k: 'spring'}); else if (has(/여름/)) A.push({type: 'season', k: 'summer'}); else if (has(/가을|단풍/)) A.push({type: 'season', k: 'autumn'}); else if (has(/겨울/)) A.push({type: 'season', k: 'winter'});
  const hm = t.match(/(오전|오후|저녁|밤|새벽)?\s*(\d{1,2})\s*시/);
  if (hm) { let h = +hm[2]; if (/오후|저녁|밤/.test(hm[1] || '') && h < 12) h += 12; A.push({type: 'time', h: h % 24}); }
  else if (has(/새벽|아침|일출|해 ?뜰/)) A.push({type: 'time', k: 'dawn'}); else if (has(/노을|해 ?질|석양|저녁/)) A.push({type: 'time', k: 'dusk'}); else if (has(/밤|야경|심야/)) A.push({type: 'time', k: 'night'}); else if (has(/낮|점심|오후|대낮/)) A.push({type: 'time', k: 'noon'});
  const off = has(/꺼|끄|숨겨|없애/); [['hub', /신경망|IoT ?망|관제 ?연결|네트워크/i], ['move', /교통/], ['walk', /보행 ?(레이어|흐름)|사람 ?흐름/], ['env', /환경|대기질 ?센서/], ['energy', /에너지|전력/], ['safe', /안전|CCTV/i]].forEach(q => { if (q[1].test(t) && has(/켜|꺼|끄|보여|숨겨|레이어|없애/)) A.push({type: 'layer', k: q[0], on: !off}); });
  if (has(/메타버스|아바타|걸어 ?(다니|보|서)|직접 ?걷/)) A.push({type: 'metaverse', on: !has(/나가|종료|끝/)});
  if (has(/도면|캐드|CAD|평면도/i)) A.push({type: 'cad'});
  else if (has(/가구|배치|우리 ?집|아파트/)) A.push({type: 'furnish'});
  if (has(/매장|쇼룸|베이커리|워크스루/)) A.push({type: 'showroom'});
  if (has(/상담|견적|문의|연락/)) A.push({type: 'consult', memo: t});
  if (has(/세종 ?(시 ?)?전체|전역|읍 ?면|세종 ?전부|넓게/)) A.push({type: 'region'}); else if (has(/전체 ?보기|처음으로|도시 ?전체|도심|멀리서/)) A.push({type: 'overview'});
  if (has(/인테리어 ?플랫폼/) && !A.some(a => a.type === 'furnish')) A.push({type: 'section', k: 'platform'});
  if (has(/기획 ?도시|환상형|생활권/)) A.push({type: 'section', k: 'plan'});
  if (has(/층별|매장 ?구성/)) A.push({type: 'section', k: 'floors'});
  let lm = null; for (const q of LMK) if (q[1].test(t)) { lm = q[0]; break; }
  const view = has(/보여|가 ?줘|가자|이동|데려|보고 ?싶|가 ?볼|로 ?가|확대|에서$|보기/), q = has(/뭐|무엇|어때|알려|설명|얼마|몇|왜|어디|\?|인가|인지|있어/);
  if (lm && !A.some(a => a.type === 'tour')) { if (lm === 'msq' && has(/안으로|들어가|빌딩|층/)) A.push({type: 'section', k: 'square'}); else if (view || !q || A.length) A.push({type: 'goto', id: lm}); }
  return {A, lm, q};
}
function info(id) { const c = city(), l = c && c.LM.find(q => q.id === id); if (!l) return ''; let v = ''; try { v = '\n' + l.iot.map(q => `· ${q[0]} ${q[1](c.st)}`).join('\n'); } catch (e) {} return `${l.n} (${l.tag})\n${l.t}\n${l.f.map(f => '· ' + f).join('\n')}${v}`; }
const HELP = '이런 걸 말로 시킬 수 있어요.\n· "세종 구경시켜줘" — 거점을 돌며 설명\n· "이응다리 보여줘", "시청 알려줘"\n· "비 오는 밤으로", "가을 노을", "아침 7시"\n· "환경 레이어 켜줘", "신경망 꺼줘"\n· "메타버스 입장" — 아바타로 걷기\n· "메타 스퀘어 안으로", "매장 워크스루"\n· "가구 배치 해 보기", "도면 AI 열어줘"\n· "상담 문의하고 싶어"';

/* ---------- AI 답변 (claude.ai 안에서만) ---------- */
let smp = null, aiOK = false; (async () => { try { smp = await window.claude?.use?.('sample'); aiOK = !!(smp && smp.json); } catch (e) { smp = null; } $('#maiMode').textContent = aiOK ? '세종 안내 도우미 · AI 답변 켜짐' : '세종 안내 도우미 · 기본 안내'; })();
function ctx() { const c = city(); if (!c) return ''; return '거점: ' + c.LM.map(l => `${l.id}=${l.n}(${l.tag}): ${l.t} ${l.f.join('; ')}`).join('\n') + '\n생활권: ' + c.ZONES.map(z => `${z.k} ${z.f}`).join(', '); }
async function llm(t) {
  const p = `너는 "메타세종" 홈페이지의 안내 도우미 "메타AI"다. 메타세종은 메타인테리어가 만든 세종 스마트시티 3D 플랫폼이다(실제 지도 기반 3D 도시, IoT 신경망 시각화, 날씨·계절·시간 전환, 아바타로 걷는 메타버스 모드, 가상의 콘셉트 백화점 "메타 스퀘어", 매장 워크스루, 도면 AI, 가구 최적 배치 플랫폼, 상담 문의).
규칙: 한국어 존댓말로 3문장 이내. 아래 자료에 없는 사실은 지어내지 말고 모른다고 말한다. IoT 수치와 시청 관제 허브는 시뮬레이션·콘셉트임을 필요할 때 밝힌다. 화면을 움직이면 도움이 될 때만 actions를 넣는다.
actions 종류: {"type":"goto","id":거점id} {"type":"overview"} {"type":"region"}(세종 전체 보기) {"type":"tour"} {"type":"weather","k":"clear|cloud|rain|snow|fog|dust"} {"type":"season","k":"spring|summer|autumn|winter"} {"type":"time","k":"dawn|noon|dusk|night"} {"type":"layer","k":"hub|move|walk|env|energy|safe","on":true|false} {"type":"metaverse","on":true|false} {"type":"section","k":"square|platform|plan|services|contact|floors|works"} {"type":"cad"} {"type":"furnish"} {"type":"showroom"} {"type":"consult","memo":"요약"}
자료:\n${ctx()}
최근 대화:\n${hist.slice(-6).join('\n')}
사용자: ${t}
JSON만 출력: {"reply":"...","actions":[...]}`;
  const J = await smp.json(p); return {reply: String(J && J.reply || '').slice(0, 600), acts: Array.isArray(J && J.actions) ? J.actions.slice(0, 5) : []};
}
let busy = false;
async function ask(t) {
  t = String(t || '').trim().slice(0, 300); if (!t || busy) return; say(t, 'u'); $('#maiIn').value = '';
  const r = parse(t); if (r.stop) { stopTour(); chips(BASE); return; } if (tourT && !/밤|낮|노을|새벽|비|눈|맑|안개|가을|봄|여름|겨울/.test(t)) stopTour(true);
  if (/뭘|무엇을|뭐 ?할|도움|사용법|할 수 있/.test(t) && !r.A.length) { say(HELP); chips(BASE); return; }
  if (r.A.length) { const done = run(r.A), isTour = r.A.some(a => a.type === 'tour'), went = r.lm && r.A.some(a => a.type === 'goto');
    if (!isTour) { say(done.length ? done.join(' · ') + (went ? '\n\n' + info(r.lm) : '') : '요청하신 화면을 찾지 못했습니다.', 'b', went ? 'IoT 수치는 시뮬레이션' : ''); chips(['세종 구경시켜줘', '밤으로 바꿔줘', '메타버스 입장', '도시 전체 보기']); } return; }
  if (r.lm) { say(info(r.lm), 'b', 'IoT 수치는 시뮬레이션'); chips([city().LM.find(l => l.id === r.lm).n + ' 보여줘', '세종 구경시켜줘']); return; }
  if (aiOK) { busy = true; const w = say('생각하는 중…', 'w'); try { const o = await llm(t); w.remove(); const done = run(o.acts); say(o.reply || (done.length ? done.join(' · ') : '답을 만들지 못했습니다.'), 'b', done.length ? '실행: ' + done.join(' · ') : ''); } catch (e) { w.remove(); say('AI 답변을 받지 못했습니다. 잠시 뒤 다시 물어보시거나, 아래 예시처럼 말씀해 주세요.\n\n' + HELP); } busy = false; chips(BASE); return; }
  say('그 질문은 제가 가진 안내 자료에 없습니다. 대신 이런 건 바로 해 드릴 수 있어요.\n\n' + HELP); chips(BASE);
}
/* ---------- 열고 닫기 ---------- */
let greeted = false;
const open = () => { document.body.classList.add('maiOpen'); if (!greeted) { greeted = true; say('안녕하세요, 메타AI입니다. 말로 시키면 화면을 대신 움직여 드리고, 세종을 구경시켜 드려요.'); chips(BASE); } if (!matchMedia('(pointer: coarse)').matches) setTimeout(() => $('#maiIn').focus(), 300); };
$('#maiFab').onclick = open; $('#maiX').onclick = () => document.body.classList.remove('maiOpen');
$('#maiForm').onsubmit = e => { e.preventDefault(); ask($('#maiIn').value); };
$('#mai').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') document.body.classList.remove('maiOpen'); });
$('#mai').addEventListener('keyup', e => e.stopPropagation()); $('#mai').addEventListener('wheel', e => e.stopPropagation(), {passive: true});
document.addEventListener('click', e => { const b = e.target.closest('[data-ai]'); if (!b) return; e.preventDefault(); open(); ask(b.dataset.ai); });
window.metaAI = {ask, open};
})();

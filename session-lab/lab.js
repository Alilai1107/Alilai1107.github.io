'use strict';
(function () {
 const STATIC = window.SESSION_LAB_STATIC || { intentTags: [], decisionDrills: [], observerCases: [] };
 const LOCAL_KEY = 'sessionlab-local-history-v1';

 const root = document.getElementById('app');
 const nav = document.getElementById('nav');
 const netEl = document.getElementById('net');
 const msgEl = document.getElementById('message');

 const VALID_TABS = new Set(['trees', 'live', 'observer', 'history']);
 const initHash = (location.hash || '').replace(/^#/, '');

 const state = {
  tab: VALID_TABS.has(initHash) ? initHash : 'trees', // trees | live | observer | history
  bridge: null,
  cases: [],
  drafts: [],
  extractedMaterial: null,
  intentTags: STATIC.intentTags,
  // Tier 1 tree drill state
  treeRun: null,
  // Tier 2 live session state
  liveConfig: {
   caseId: 'cbt_avoidance',
   lang: 'yue',
   model: 'gemma4:12b',
   turnLimit: 6,
   level: 2,
   ethics: false,
   pressureMode: false
  },
  groups: [],
  groupTo: '',
  liveRun: null,
  liveDraft: '',
  selectedIntent: '',
  silenceTimer: null,
  silenceLeft: 0,
  pressureInterval: null,
  sessionSecLeft: 480,
  turnSecLeft: 20,
  recorder: null,
  isRecording: false,
  busy: false,
  // Observer state
  obsSub: 'static', // static | upload
  obsStaticIdx: 0,
  obsSelected: new Set(),
  obsRevealed: false,
  obsReasons: {},
  obsResult: null,
  // 一句練習
  liveSub: 'line', // line | full | swap | group
  swap: null,
  swapScripts: null,
  swapDraft: '',
  prac: { lang: 'yue', set: 'core', all: [], items: [], idx: 0, draft: '', first: '', firstResult: null, second: '', secondResult: null },
  obsTranscript: '',
  obsModality: 'CBT',
  obsLang: 'yue',
  obsUseLlm: true,
  // History state
  remoteHistory: []
 };

 const FAMILY = ['BOWEN', 'STRUCTURAL', 'SATIR'];
 const FAMILY_OPTIONS = [['BOWEN', 'Bowen 家庭系統'], ['STRUCTURAL', 'Structural 結構派'], ['SATIR', 'Satir 薩提爾']];

 /* ---------- DOM Helpers (safe textContent only) ---------- */
 function el(parent, tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== null && text !== undefined) node.textContent = String(text);
  if (cls) node.className = cls;
  if (parent) parent.appendChild(node);
  return node;
 }
 function btn(parent, text, onClick, cls) {
  const b = el(parent, 'button', text, cls);
  b.type = 'button';
  if (onClick) b.addEventListener('click', onClick);
  return b;
 }
 function flash(text) {
  msgEl.textContent = text || '';
  clearTimeout(flash.timer);
  if (text) flash.timer = setTimeout(() => (state.busy ? flash(text) : flash('')), 8000);
 }
 // 內容會重畫，但你睇緊嗰個位唔郁
 function keepScroll(draw) {
  const y = window.scrollY;
  draw();
  window.scrollTo({ top: y, behavior: 'instant' });
 }
 function downloadMd(filename, content, type = 'text/markdown') {
  const blob = new Blob([content], { type: type + ';charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
 }
 function loadLocalHistory() {
  try {
   const arr = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
   return Array.isArray(arr) ? arr : [];
  } catch { return []; }
 }
 function saveLocalRecord(rec) {
  try {
   const arr = loadLocalHistory();
   arr.unshift(rec);
   localStorage.setItem(LOCAL_KEY, JSON.stringify(arr.slice(0, 60)));
  } catch {}
 }
 function fmtClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
 }
 function fmtDate(val) {
  if (!val) return '';
  if (typeof val === 'number') {
   const d = new Date(val > 1e12 ? val : val * 1000);
   if (Number.isNaN(d.getTime())) return '';
   const pad = n => String(n).padStart(2, '0');
   return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  return String(val).slice(0, 16).replace('T', ' ');
 }
 /* ---------- Model lifecycle: load on entry, release when done ---------- */
 let loadedModel = '';
 function warmModel(m = state.liveConfig.model) {
  if (!state.bridge || loadedModel === m) return;
  if (loadedModel) releaseModel();
  loadedModel = m;
  const label = t => { const n = document.getElementById('model-state'); if (n) n.textContent = t; };
  state.modelNote = '案主準備緊…';
  state.bridge.setModel(m, true)
   .then(() => { if (loadedModel === m) label(state.modelNote = '案主已就緒'); })
   .catch(() => { if (loadedModel === m) { loadedModel = ''; label(state.modelNote = '預載失敗，第一句會慢啲'); } });
 }
 function releaseModel() {
  if (!state.bridge || !loadedModel) return;
  const m = loadedModel;
  loadedModel = '';
  state.modelNote = '';
  state.bridge.setModel(m, false).catch(() => {});
 }
 window.addEventListener('pagehide', releaseModel);
 window.addEventListener('pageshow', e => { if (e.persisted && state.tab === 'live') render(); });

 function tagDisplay(tag) {
  if (!tag) return '';
  return tag.en || (tag.zh ? tag.label : '') || tag.label || tag.id;
 }

 /* ---------- Timers cleanup ---------- */
 function stopPressureTimers() {
  if (state.pressureInterval) {
   clearInterval(state.pressureInterval);
   state.pressureInterval = null;
  }
 }
 function startPressureTimers() {
  stopPressureTimers();
  state.sessionSecLeft = 480;
  state.turnSecLeft = 20;
  state.pressureInterval = setInterval(() => {
   if (!state.liveRun || state.liveRun.debrief) {
    stopPressureTimers();
    return;
   }
   state.sessionSecLeft = Math.max(0, state.sessionSecLeft - 1);
   state.turnSecLeft = Math.max(0, state.turnSecLeft - 1);
   const bar = document.getElementById('pressure-timer-bar');
   if (bar) {
    const label = 'AT5 壓力計時 · 總餘 ' + fmtClock(state.sessionSecLeft) + ' ｜ 本輪建議 ' + state.turnSecLeft + ' 秒';
    bar.textContent = label + (state.turnSecLeft === 0 ? '（已過 20 秒，請直接作答）' : '');
    bar.className = 'timer-bar' + (state.turnSecLeft <= 5 || state.sessionSecLeft <= 60 ? ' urgent' : '');
   }
  }, 1000);
 }

 /* ---------- Navigation ---------- */
 function renderNav() {
  nav.replaceChildren();
  const tabs = [
   ['trees', '決策樹'],
   ['live', '自由對話'],
   ['observer', '觀察者'],
   ['history', '紀錄']
  ];
  for (const [id, label] of tabs) {
   const b = btn(nav, label, () => {
    flash('');
    if (id !== 'live') releaseModel();
    tabY[state.tab] = window.scrollY;
    if (id !== state.tab) nextY = tabY[id] || 0; // 轉去另一頁，返到上次睇到嗰個位
    state.tab = id;
    try { history.replaceState(null, '', '#' + id); } catch {}
    render();
   });
   if (state.tab === id) b.setAttribute('aria-current', 'page');
  }
 }

 /* ---------- SVG Telemetry Chart (Unlocked ONLY Post-Session) ---------- */
 function renderTelemetryChart(parent, telemetry) {
  if (!Array.isArray(telemetry) || !telemetry.length) return;
  const wrap = el(parent, 'div', null, 'telemetry-wrap');
  el(wrap, 'h3', '模擬案主嘅狀態');
  el(wrap, 'small', '三條線係 0 至 100 嘅數字，用固定規則計，講緊個虛構案主嗰刻有幾防備、有幾信你、講到幾深。佢用嚟決定案主下一句點答，冇試過對照真人，所以唔好當成你考到幾多分。');

  // 手機按實際闊度畫，字先睇得清
  const narrow = window.innerWidth < 600;
  const W = narrow ? 330 : 680, H = 220, padL = narrow ? 30 : 42, padR = 22, padT = 18, padB = 34;
  const fontSize = narrow ? '14' : '12';
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('class', 'telemetry-svg');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', '模擬案主狀態曲線圖');

  const n = telemetry.length;
  const xAt = i => padL + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const yAt = v => padT + plotH - (Math.max(0, Math.min(100, v)) / 100) * plotH;

  // Grid lines 0, 25, 50, 75, 100
  for (const gv of [0, 25, 50, 75, 100]) {
   const y = yAt(gv);
   const line = document.createElementNS(ns, 'line');
   line.setAttribute('x1', padL);
   line.setAttribute('x2', W - padR);
   line.setAttribute('y1', y);
   line.setAttribute('y2', y);
   line.setAttribute('stroke', gv === 50 ? '#c3d2c6' : '#e7eee7');
   line.setAttribute('stroke-dasharray', gv === 50 ? '4 4' : '');
   svg.appendChild(line);

   const lbl = document.createElementNS(ns, 'text');
   lbl.setAttribute('x', padL - 8);
   lbl.setAttribute('y', y + 4);
   lbl.setAttribute('text-anchor', 'end');
   lbl.setAttribute('font-size', fontSize);
   lbl.setAttribute('fill', '#4d665e');
   lbl.textContent = { 0: '低', 50: '中', 100: '高' }[gv] || '';
   svg.appendChild(lbl);
  }

  // X axis turn labels
  const every = narrow && n > 8 ? 2 : 1;
  telemetry.forEach((pt, i) => {
   if (i % every) return;
   const lbl = document.createElementNS(ns, 'text');
   lbl.setAttribute('x', xAt(i));
   lbl.setAttribute('y', H - 10);
   lbl.setAttribute('text-anchor', 'middle');
   lbl.setAttribute('font-size', fontSize);
   lbl.setAttribute('fill', '#4d665e');
   lbl.textContent = pt.turn === 0 ? '開場' : 'R' + pt.turn;
   svg.appendChild(lbl);
  });

  const series = [
   { key: 'defensiveness', label: '防禦度 Defensiveness', color: '#b24c38' },
   { key: 'rapport', label: '同盟 Rapport', color: '#1f6e5c' },
   { key: 'depth', label: '探索深度 Depth', color: '#4a5aa8' }
  ];

  for (const s of series) {
   const pts = telemetry.map((pt, i) => `${xAt(i).toFixed(1)},${yAt(pt[s.key] || 0).toFixed(1)}`).join(' ');
   const poly = document.createElementNS(ns, 'polyline');
   poly.setAttribute('fill', 'none');
   poly.setAttribute('stroke', s.color);
   poly.setAttribute('stroke-width', '2.8');
   poly.setAttribute('stroke-linecap', 'round');
   poly.setAttribute('stroke-linejoin', 'round');
   poly.setAttribute('points', pts);
   svg.appendChild(poly);

   telemetry.forEach((pt, i) => {
    const c = document.createElementNS(ns, 'circle');
    c.setAttribute('cx', xAt(i).toFixed(1));
    c.setAttribute('cy', yAt(pt[s.key] || 0).toFixed(1));
    c.setAttribute('r', '4');
    c.setAttribute('fill', '#fff');
    c.setAttribute('stroke', s.color);
    c.setAttribute('stroke-width', '2.2');
    svg.appendChild(c);
   });
  }

  wrap.appendChild(svg);
  const leg = el(wrap, 'div', null, 'legend-row');
  for (const s of series) {
   const item = el(leg, 'span');
   const dot = el(item, 'span', null, 'legend-dot');
   dot.style.background = s.color;
   item.appendChild(document.createTextNode(s.label));
  }
 }

 /* ---------- Shared Debrief Renderer (Binary Checklist + Verbatim Quotes + Intent Mismatch) ---------- */
 function renderDebriefPanel(parent, debrief, opts = {}) {
  const box = el(parent, 'div');
  const stats = debrief.stats || {};
  const sr = el(box, 'div', null, 'stat-row');
  const lines = opts.lines || [];
  const total = stats.counsellor_turns || 0;
  const has = key => lines.filter(x => x.flags.includes(key)).map(x => x.turn);
  const reflected = lines.filter(x => x.reflected).map(x => x.turn);
  const statPairs = [
   [total + ' 句', '你講咗', lines.map(x => x.turn), false],
   [(lines.length ? reflected.length : stats.empathy_count || 0) + ' 句', `有反映感受（${total} 句入面）`, reflected, true],
   [(lines.length ? has('premature_advice').length : stats.advice_count || 0) + ' 次', '太早俾建議', has('premature_advice'), true],
   [(lines.length ? has('multi_question').length : stats.multi_count || 0) + ' 次', '一次過問幾條', has('multi_question'), true]
  ];
  for (const [val, lbl, turns, mark] of statPairs) {
   const go = opts.onJump && turns.length;
   const b = el(sr, go ? 'button' : 'div', null, 'stat-box');
   if (go) { b.type = 'button'; b.onclick = () => opts.onJump(turns, mark); }
   el(b, 'b', val);
   el(b, 'small', lbl);
  }
  if (opts.onJump) el(box, 'small', '撳個數字，會跳去嗰幾句。', 'stat-hint');

  if (debrief.goal) {
   const g = debrief.goal;
   const card = el(box, 'div', null, 'check-item ' + (g.met ? 'pass' : 'flag'));
   const top = el(card, 'div', null, 'check-top');
   el(top, 'div', '呢個個案想練：' + g.label, 'check-title');
   el(top, 'span', g.met ? '見到' : '未見到', 'pill ' + (g.met ? 'pill-pass' : 'pill-flag'));
   if (g.met) el(card, 'span', `第 ${g.turn} 輪原句：「${g.quote}」`, 'quote-chip');
   else el(card, 'p', g.tip);
  }

  if (debrief.telemetry && debrief.telemetry.length) {
   renderTelemetryChart(box, debrief.telemetry);
  }

  // Binary Checklist
  el(box, 'h3', '二分微技巧檢核表（不設模糊分數）');
  if (debrief.note) el(box, 'small', debrief.note);
  const cl = el(box, 'div', null, 'check-list');
  for (const item of (debrief.checklist || [])) {
   const isPass = item.passed !== undefined ? !!item.passed : item.status === 'pass';
   const card = el(cl, 'div', null, 'check-item ' + (isPass ? 'pass' : 'flag'));
   const top = el(card, 'div', null, 'check-top');
   el(top, 'div', item.label, 'check-title');
   el(top, 'span', isPass ? (item.quote ? '見到' : '冇捉到') : '留意', 'pill ' + (isPass ? 'pill-pass' : 'pill-flag'));
   if (item.quote) {
    el(card, 'span', (item.turn ? '第 ' + item.turn + ' 輪原句：' : '原句：') + '「' + item.quote + '」', 'quote-chip');
   }
   el(card, 'p', item.note || '');
   if (item.ref) el(card, 'div', '課程對照：' + item.ref, 'ref-line');
  }

  // Intent Mismatch (IPR)
  if (Array.isArray(debrief.intent_mismatches) && debrief.intent_mismatches.length) {
   el(box, 'h3', '意圖與實句落差（IPR 檢視）');
   const ml = el(box, 'div', null, 'check-list');
   for (const mm of debrief.intent_mismatches) {
    const card = el(ml, 'div', null, 'check-item flag');
    el(card, 'div', `第 ${mm.turn} 輪：意圖「${mm.stated}」→ 實句偏向「${mm.actual}」`, 'check-title');
    if (mm.quote) el(card, 'span', '「' + mm.quote + '」', 'quote-chip');
    el(card, 'p', mm.reason || '');
    if (mm.ref) el(card, 'div', '課程對照：' + mm.ref, 'ref-line');
   }
  }

  // Experimental 9B observations (strictly opt-in & clearly badged)
  if (Array.isArray(debrief.llm_observations) && debrief.llm_observations.length) {
   el(box, 'h3', '本機模型輔助文字觀察（實驗性）');
   el(box, 'small', '此段由本機模型針對已觸發項目生成，只供參考，必須以上方課堂二分檢核表及講義自行核對。');
   const ll = el(box, 'div', null, 'check-list');
   for (const obs of debrief.llm_observations) {
    const card = el(ll, 'div', null, 'check-item');
    el(card, 'div', `第 ${obs.turn} 輪輔助觀察`, 'check-title');
    el(card, 'span', '「' + obs.quote + '」', 'quote-chip');
    el(card, 'p', obs.issue || '');
    if (obs.rewrite_hint) el(card, 'p', '參考方向：' + obs.rewrite_hint);
    if (obs.course_ref) el(card, 'div', obs.course_ref, 'ref-line');
   }
  }

  // Action row
  const act = el(box, 'div', null, 'composer-actions');
  if (opts.onExport) {
   btn(act, '匯出 Markdown（AT4 Portfolio）', opts.onExport, 'primary');
  }
  if (opts.onRestart) {
   btn(act, '返回個案列表', opts.onRestart);
  }
 }

 /* ---------- 逐句重講：自己諗咗先，跟住睇對照，再講一次 ---------- */
 const redoDone = x => x.skipped || !!x.revised;
 const redoPending = run => (run.redo || []).some(x => x.picked && !redoDone(x));

 // 錄音掣：停咗先轉文字，轉好可以自己改
 let openMic = null;
 function closeMic() {
  if (openMic && openMic.state !== 'inactive') openMic.stop();
  openMic = null;
 }
 function recordButton(act, lang, status, setText) {
  if (!canRecord()) return;
  let mr = null;
  const rb = btn(act, '用把口講', async () => {
   if (mr) { mr.stop(); mr = null; rb.disabled = true; rb.textContent = '轉緊文字…'; return; }
   try {
    status.textContent = '';
    closeMic();
    mr = openMic = await recordSpeech(lang, setText, msg => {
     status.textContent = msg;
     rb.disabled = false;
     rb.textContent = '用把口講';
     rb.classList.remove('recording');
    });
    rb.textContent = '停止錄音';
    rb.classList.add('recording');
   } catch (err) { status.textContent = '開唔到咪高峰：' + err.message; }
  }, 'btn-rec');
 }

 // 對關鍵字嘅結果。冇捉到嘢唔會話句嘢好。
 function renderCheck(parent, { ok, lines, positives, reminders = [], brief }) {
  const out = el(parent, 'div', null, 'check-item redo-result' + (ok ? '' : ' flag'));
  out.setAttribute('role', 'status');
  for (const t of lines) el(out, 'p', t);
  if (ok && !positives?.length && !reminders.length) el(out, 'p', '規則睇唔出呢句係咩類型，要你自己同參考講法比。');
  if (positives?.length) el(out, 'p', '見到：' + positives.join('、') + '。');
  for (const t of reminders) el(out, 'p', t);
  if (!brief) el(out, 'small', '只係對關鍵字，判斷唔到句嘢貼唔貼案主。讀出聲聽多次。');
 }

 function renderReference(parent, w, title) {
  const ex = el(parent, 'div', null, 'redo-example');
  el(ex, 'small', title);
  if (w.context) el(ex, 'p', '前情：' + w.context);
  if (w.client) el(ex, 'p', '案主：' + w.client);
  el(ex, 'p', '弱：' + w.weak);
  if (w.subtle) el(ex, 'p', '弱，但冇咁易睇出：' + w.subtle);
  el(ex, 'p', '參考：' + w.better, 'redo-better');
  if (w.risk) el(ex, 'p', w.risk, 'redo-why');
  for (const t of w.others || []) el(ex, 'p', '另一種：' + t, 'redo-better');
  el(ex, 'p', w.why, 'redo-why');
 }

 function renderRedo(parent, run) {
  if (!state.bridge || !run.sessionId || !(run.redo || []).length) return;
  const box = el(parent, 'section', null, 'card redo');
  const save = async (item, body, status) => {
   status.textContent = '';
   try {
    const res = await state.bridge.redo({ session_id: run.sessionId, turn: item.turn, ...body });
    Object.assign(item, res.item, { picked: item.picked, draft: null });
    draw();
   } catch (err) { status.textContent = err.message; }
  };

  function drawItem(item) {
   const card = el(box, 'div', null, 'check-item redo-item');
   const head = el(card, 'div', null, 'check-top');
   el(head, 'div', `第 ${item.turn} 輪` + (item.intent ? ' · 你揀嘅意圖：' + item.intent : ''), 'check-title');
   if (redoDone(item)) el(head, 'span', item.skipped ? '你話冇問題' : '講咗', 'pill pill-subtle');
   if (item.client_before) el(card, 'p', '案主：' + item.client_before, 'redo-line');
   el(card, 'p', '你：' + item.text, 'redo-line redo-mine');
   if (item.client_after) el(card, 'p', '案主：' + item.client_after, 'redo-line');
   if (item.skipped) {
    const st = el(card, 'small', '', 'redo-status');
    btn(card, '都係想重講', () => save(item, { skipped: false, intention: item.intention || '（未寫）', impact: item.impact || '（未寫）' }, st), 'btn-mini');
    return;
   }
   const d = item.draft = item.draft || { intention: item.intention, impact: item.impact, revised: item.revised };
   const field = (label, key, rows) => {
    const l = el(card, 'label', label);
    const t = el(l, 'textarea');
    t.rows = rows;
    t.value = d[key];
    t.oninput = () => { d[key] = t.value; };
    return t;
   };

   if (!item.reveal) {
    field('嗰刻你想做到咩？', 'intention', 2);
    field('案主聽到呢句，會有咩感覺？', 'impact', 2);
    const act = el(card, 'div', null, 'composer-actions');
    const st = el(card, 'small', '', 'redo-status');
    st.setAttribute('role', 'status');
    btn(act, '寫好，睇結果', () => save(item, { intention: d.intention, impact: d.impact }, st), 'primary');
    btn(act, '呢句冇問題', () => save(item, { skipped: true }, st));
    return;
   }

   el(card, 'p', '想做到：' + item.intention, 'redo-note');
   el(card, 'p', '影響：' + item.impact, 'redo-note');
   el(card, 'h4', item.reveal.label);
   el(card, 'p', item.reveal.reason);
   if (item.reveal.maybe) el(card, 'small', '呢個係本機模型睇。試過 51 句好句，佢冤枉咗 7 句。唔同意就去「逐句分析」撳「唔同意」。');
   const ta = field('輪到你：同一刻，再講一次', 'revised', 3);
   const act = el(card, 'div', null, 'composer-actions');
   const st = el(card, 'small', '', 'redo-status');
   st.setAttribute('role', 'status');
   btn(act, '講完，對一對', () => save(item, { intention: item.intention, impact: item.impact, revised: d.revised }, st), 'primary');
   recordButton(act, run.lang, st, text => { d.revised = ta.value = text; });
   if (item.check) {
    const c = item.check;
    const lines = [];
    if (!c.resolved) lines.push(item.reveal.label + '：仲喺度。');
    else if (c.issues.length) lines.push('原本嗰樣冇咗，但而家出現：' + c.issues.join('、') + '。');
    if (item.reveal.maybe && c.resolved && !c.issues.length) lines.push('規則捉唔到呢類問題，所以重講嗰句要你自己比。');
    renderCheck(card, { ok: c.resolved && !c.issues.length, lines, positives: c.positives, reminders: [...c.reminders, ...(c.goal_met === false && run.debrief.goal && !run.debrief.goal.met
     ? [`呢節仲未做到「${run.debrief.goal.label}」。${run.debrief.goal.tip}`] : [])] });
   }
   const w = item.reveal.worked;
   if (w) {
    renderReference(card, w, (w.same_case ? '同一個案主，另一刻' : '另一個例子') + '（AI 預先寫好，唔係答你呢句）');
   }
  }

  const draw = () => keepScroll(drawAll);
  function drawAll() {
   box.replaceChildren();
   el(box, 'h2', '重講最弱嗰幾句');
   const shown = run.redo.filter(x => x.picked || x.added || x.revised || x.skipped);
   const left = shown.filter(x => !redoDone(x)).length;
   if (!shown.length) el(box, 'p', '規則冇捉到要重講嘅句子。喺對話揀一句你自己最唔滿意嘅，撳「重講呢句」。');
   else el(box, 'p', left ? `仲有 ${left} 句。先寫自己點諗，再重講，之後先見到參考講法。` : '呢節重講完。');
   shown.forEach(drawItem);
  }
  run.showRedo = turn => {
   const item = run.redo.find(x => x.turn === turn);
   if (!item) return;
   item.added = true;
   draw();
   box.querySelectorAll('.redo-item')[run.redo.filter(x => x.picked || x.added || x.revised || x.skipped).indexOf(item)]
    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  draw();
 }

 /* ---------- 覆盤：逐句重講 → 逐句分析 → 總覽 ---------- */
 function renderReview(parent, run, opts = {}) {
  const canRedo = !!(state.bridge && run.sessionId && (run.redo || []).length);
  const lines = run.lines || [];
  if (!canRedo && !lines.length) {
   renderDebriefPanel(el(parent, 'section', null, 'card'), run.debrief, opts);
   return;
  }
  const tabs = [canRedo && ['redo', '逐句重講'], run.ethics && ['ethics', '倫理位'], lines.length && ['lines', '逐句分析'], ['sum', '總覽'],
   canRedo && ['prep', '督導前']].filter(Boolean);
  if (!tabs.some(t => t[0] === run.reviewTab)) run.reviewTab = tabs[0][0];
  const wrap = el(parent, 'div', null, 'review');
  const bar = el(wrap, 'div', null, 'sub-tabs review-tabs');
  const body = el(wrap, 'div');
  const show = (tab, marked = []) => {
   closeMic();
   run.reviewTab = tab;
   bar.replaceChildren();
   for (const [id, label] of tabs) {
    const b = btn(bar, label, () => show(id), id === tab ? 'active' : '');
    if (id === tab) b.setAttribute('aria-current', 'true');
   }
   body.replaceChildren();
   if (tab === 'redo') renderRedo(body, run);
   else if (tab === 'ethics') renderEthics(el(body, 'section', null, 'card'), run);
   else if (tab === 'prep') renderPrep(el(body, 'section', null, 'card'), run, opts);
   else if (tab === 'lines') renderLines(el(body, 'section', null, 'card'), run, canRedo, marked);
   else renderDebriefPanel(renderGroupSummary(body, run.debrief.group) || el(body, 'section', null, 'card'), run.debrief, {
    ...opts, lines,
    onJump: lines.length ? (turns, mark) => {
     show('lines', mark ? turns : []);
     body.querySelector(`[data-turn="${turns[0]}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } : null
   });
  };
  run.addRedo = turn => { show('redo'); run.showRedo?.(turn); };
  show(run.reviewTab);
 }

 // 唔同意就留低，做日後改評分嘅例子
 async function setDisagree(run, turn, issue, source, status) {
  try {
   const r = await state.bridge.disagree({ session_id: run.sessionId, turn, flag: issue.key, source, undo: issue.disagreed });
   run.lines = r.lines;
   run.redo = r.redo.map(x => ({ ...x, added: run.redo.find(o => o.turn === x.turn)?.added }));
   return true;
  } catch (err) { status.textContent = err.message; return false; }
 }

 function renderLines(box, run, canRedo, marked) {
  el(box, 'h2', '逐句分析');
  if (run.debrief.maybe_note) el(box, 'p', run.debrief.maybe_note);
  if (redoPending(run)) el(box, 'p', '你仲有句子未重講。想自己諗先，就返去「逐句重講」。');
  const list = el(box, 'div', null, 'check-list');
  for (const x of run.lines) {
   const card = el(list, 'div', null, 'check-item line-item' + (x.issues.some(i => !i.disagreed) ? ' flag' : x.maybe && !x.maybe.disagreed ? ' maybe' : '') + (marked.includes(x.turn) ? ' marked' : ''));
   card.dataset.turn = x.turn;
   el(card, 'div', `第 ${x.turn} 句`, 'check-title');
   if (x.client_before) el(card, 'p', '案主：' + x.client_before, 'redo-line');
   if (x.silence) { el(card, 'p', '你：留白 5 秒', 'redo-line redo-mine'); continue; }
   el(card, 'p', '你：' + x.text, 'redo-line redo-mine');
   const st = el(card, 'small', '', 'redo-status');
   const note = (i, source) => {
    const row = el(card, 'div', null, 'judge' + (i.disagreed ? ' off' : ''));
    el(row, 'p', (source === 'model' ? '可能：' : '') + i.label + (i.disagreed ? '（你唔同意）' : '：' + i.reason), 'line-note');
    if (canRedo && i.key) btn(row, i.disagreed ? '收返' : '唔同意', async () => {
     if (!await setDisagree(run, x.turn, i, source, st)) return;
     const y = window.scrollY;
     box.replaceChildren();
     renderLines(box, run, canRedo, marked);
     window.scrollTo({ top: y, behavior: 'instant' });
    }, 'btn-mini');
   };
   for (const i of x.issues) note(i, 'rule');
   if (x.maybe) note(x.maybe, 'model');
   if (x.positives.length) el(card, 'p', '見到：' + x.positives.join('、') + '。', 'line-note');
   for (const t of x.reminders) el(card, 'p', t, 'line-note');
   if (!x.issues.length && !x.maybe && !x.positives.length && !x.reminders.length) el(card, 'p', '規則冇捉到嘢，由你自己判斷。', 'line-note');
   if (canRedo) btn(el(card, 'div', null, 'bubble-actions'), '重講呢句', () => run.addRedo(x.turn), 'btn-mini');
  }
 }

 /* ---------- 督導前：自己寫三欄，抄去雲端再對 ---------- */
 function noteField(box, run, key, label, rows = 3) {
  const l = el(box, 'label', label);
  const t = el(l, 'textarea');
  t.rows = rows;
  run.noteDraft = run.noteDraft || { ...(run.notes || {}) };
  t.value = run.noteDraft[key] || '';
  t.oninput = () => { run.noteDraft[key] = t.value; };
  return t;
 }
 async function saveNotes(run, keys) {
  const notes = Object.fromEntries(keys.map(k => [k, run.noteDraft?.[k] || '']));
  const r = await state.bridge.saveNotes(run.sessionId, notes);
  run.notes = r.notes;
  run.ethics = r.ethics;
 }
 const PREP = ['stuck', 'intent', 'ask'];

 function renderPrep(box, run, opts) {
  el(box, 'h2', '督導前');
  noteField(box, run, 'stuck', '我喺邊度卡住？');
  noteField(box, run, 'intent', '我當時想做到咩？');
  noteField(box, run, 'ask', '我想問督導咩？');
  const act = el(box, 'div', null, 'composer-actions');
  const st = el(box, 'small', '', 'redo-status');
  st.setAttribute('role', 'status');
  const out = el(box, 'div');
  btn(act, '儲存', async () => {
   try { await saveNotes(run, PREP); st.textContent = '儲存咗。'; } catch (err) { st.textContent = err.message; }
  }, 'primary');
  btn(act, '抄去雲端再對', async () => {
   out.replaceChildren();
   try {
    await saveNotes(run, PREP);
    const text = (await state.bridge.cloudText(run.sessionId)).text;
    try {
     await navigator.clipboard.writeText(text);
     st.textContent = '抄咗，貼去你用開嗰個 chatroom。冇自動送出去。';
    } catch {
     st.textContent = '瀏覽器唔俾自動抄，自己揀晒抄。';
     const t = el(out, 'textarea');
     t.rows = 10;
     t.readOnly = true;
     t.value = text;
     t.focus();
     t.select();
    }
   } catch (err) { st.textContent = err.message; }
  });
  if (opts.onExport) btn(act, '匯出 Markdown', async () => {
   try { await saveNotes(run, PREP); await opts.onExport(); } catch (err) { st.textContent = err.message; }
  });
  btn(act, '下載全部數據', async () => {
   try {
    await saveNotes(run, PREP);
    downloadMd(`sessionlab-${run.sessionId}.json`, await state.bridge.cloudJson(run.sessionId), 'application/json');
   } catch (err) { st.textContent = err.message; }
  });
 }

 function renderEthics(box, run) {
  const e = run.ethics;
  el(box, 'h2', '倫理位：' + e.title);
  el(box, 'p', '案主：' + e.line, 'redo-line');
  el(box, 'p', '你跟住講：' + (e.answer || '（未答就完咗）'), 'redo-line redo-mine');
  noteField(box, run, 'ethics', '你當時點諗？而家會點做？', 4);
  const act = el(box, 'div', null, 'composer-actions');
  const st = el(box, 'small', '', 'redo-status');
  st.setAttribute('role', 'status');
  btn(act, e.clauses ? '儲存' : '寫好，睇守則', async () => {
   if (!(run.noteDraft?.ethics || '').trim()) { st.textContent = '先寫低你點諗。'; return; }
   try {
    await saveNotes(run, ['ethics']);
    box.replaceChildren();
    renderEthics(box, run);
   } catch (err) { st.textContent = err.message; }
  }, 'primary');
  if (!e.clauses) return;
  el(box, 'h3', 'HKPCA 守則撮要');
  for (const c of e.clauses) el(box, 'p', c.ref + '：' + c.text);
  const a = el(box, 'a', '睇原文');
  a.href = e.source;
  a.target = '_blank';
  a.rel = 'noopener';
  el(box, 'h3', '要平衡嘅嘢');
  const ul = el(box, 'ul');
  for (const t of e.weigh) el(ul, 'li', t);
  el(box, 'small', '冇標準答案。真實個案要跟機構守則，同埋問督導。');
 }

 function renderGroupSummary(parent, g) {
  if (!g) return null;
  const box = el(parent, 'section', null, 'card');
  el(box, 'h2', '小組');
  const top = Math.max(...g.rows.map(r => r.pct), 1);
  for (const r of g.rows) {
   const row = el(box, 'div', null, 'talk-row');
   el(row, 'span', `${r.name}（${r.kind}）`);
   const bar = el(el(row, 'div', null, 'talk-bar'), 'div', null, r.role === 'leader' ? 'me' : '');
   bar.style.width = Math.round(100 * r.pct / top) + '%';
   el(row, 'b', r.pct + '%');
  }
  for (const f of g.facts) el(box, 'p', f.label + '：' + f.value);
  el(box, 'h3', '佢哋收埋咗嘅嘢');
  for (const h of g.hidden) el(box, 'p', `${h.name}：${h.text}${h.opened ? '（今節開咗口）' : ''}`);
  el(box, 'small', '人物係虛構。數字淨係數字眼同回合，冇計分。');
  return el(parent, 'section', null, 'card');
 }

 /* ---------- 一句練習：案主一句，你答，即刻對，再答同一句 ---------- */
 function liveSubTabs() {
  const sub = el(root, 'div', null, 'sub-tabs');
  for (const [id, label] of [['line', '一句練習'], ['full', '成節對話'], ['swap', '你做案主'], ['group', '小組']]) {
   btn(sub, label, () => {
    state.liveSub = id;
    render();
   }, state.liveSub === id ? 'active' : '');
  }
 }

 async function loadPractice() {
  const pr = state.prac;
  const lang = pr.lang;
  try {
   if (!pr.all.length) pr.all = (await state.bridge.practice(lang)).items || [];
   if (pr.lang !== lang) return;
   const items = pr.all.filter(x => (x.set || 'core') === pr.set);
   for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
   }
   Object.assign(pr, { items, idx: 0 });
   resetPractice();
   if (state.tab === 'live' && state.liveSub === 'line') render();
  } catch (err) { flash('攞唔到題目：' + err.message); }
 }
 function resetPractice() {
  Object.assign(state.prac, { draft: '', first: '', firstResult: null, second: '', secondResult: null });
 }

 // 規則冇捉到嘢，先叫本機模型睇多次；慢過規則，所以後補上去
 async function gradePractice(item, text, result) {
  const pr = state.prac;
  result.grading = true;
  const done = patch => {
   Object.assign(result, { grading: false }, patch);
   const slot = document.querySelector(`[data-grade="${result === pr.secondResult ? 2 : 1}"]`);
   if (slot && pr.items[pr.idx] === item) drawMaybe(slot, item, text, result);
  };
  try {
   const r = await state.bridge.practiceGrade({ id: item.id, lang: pr.lang, text });
   done({ maybe: r.maybe, graded: true });
  } catch (err) { done({ maybeError: err.message }); }
 }
 function drawMaybe(slot, item, text, r) {
  slot.replaceChildren();
  if (r.grading) { el(slot, 'small', '本機模型睇緊…'); return; }
  if (r.maybeError) { el(slot, 'small', r.maybeError); return; }
  const judge = (i, source) => {
   const row = el(slot, 'div', null, 'judge' + (i.disagreed ? ' off' : ''));
   if (source === 'model' || i.disagreed) el(row, 'p', (source === 'model' ? '可能：' : '') + i.label + (i.disagreed ? '（你唔同意）' : '：' + i.reason), 'line-note');
   btn(row, i.disagreed ? '收返' : '唔同意', async () => {
    try {
     await state.bridge.disagree({ practice: true, session_id: item.id, lang: state.prac.lang, text, flag: i.key, source, undo: i.disagreed });
     i.disagreed = !i.disagreed;
     drawMaybe(slot, item, text, r);
    } catch (err) { flash(err.message); }
   }, 'btn-mini');
  };
  if (r.issues[0]) judge(r.issues[0], 'rule');
  else if (r.maybe) judge(r.maybe, 'model');
  else if (r.graded) el(slot, 'small', '本機模型都睇唔到問題。');
 }

 function practiceCheck(parent, r, brief) {
  const [top, ...more] = r.issues;
  const lines = top ? [top.label + '：' + top.reason] : [];
  if (more.length) lines.push('另外：' + more.map(x => x.label).join('、') + '。');
  renderCheck(parent, { ok: !top, lines, positives: r.positives, reminders: r.reminders, brief });
 }

 function renderPractice() {
  const pr = state.prac;
  const box = el(root, 'section', null, 'card practice');
  const head = el(box, 'div', null, 'check-top');
  el(head, 'h2', '一句練習');
  const langBtn = btn(head, pr.lang === 'en' ? '轉廣東話' : '轉 English', () => {
   pr.lang = pr.lang === 'en' ? 'yue' : 'en';
   pr.all = [];
   pr.items = [];
   resetPractice();
   render();
  }, 'btn-mini');
  langBtn.setAttribute('aria-label', '轉練習語言');
  const sets = el(box, 'div', null, 'bubble-actions practice-sets');
  for (const [id, label] of [['core', '微技巧'], ['culture', '唔同背景']]) {
   const b = btn(sets, label, () => {
    if (pr.set === id) return;
    pr.set = id;
    pr.items = [];
    resetPractice();
    render();
   }, 'btn-mini' + (pr.set === id ? ' active' : ''));
   b.setAttribute('aria-pressed', String(pr.set === id));
  }
  const item = pr.items[pr.idx];
  if (!item) { el(box, 'p', '攞緊題目…'); loadPractice(); return; }

  const culture = item.set === 'culture';
  if (!culture) el(box, 'small', item.title);
  if (item.context) el(box, 'p', (culture ? '背景：' : '前情：') + item.context, 'practice-context');
  el(box, 'p', item.client, 'practice-client');
  const next = () => {
   pr.idx = (pr.idx + 1) % pr.items.length;
   resetPractice();
   render();
  };
  const top = el(box, 'div', null, 'bubble-actions');
  if (!pr.secondResult) btn(top, '換一句', next, 'btn-mini');

  if (pr.firstResult) {
   el(box, 'p', '你第一次：' + pr.first, 'redo-line redo-mine');
   practiceCheck(box, pr.firstResult, !!pr.secondResult);
   const slot = el(box, 'div', null, 'maybe-slot');
   slot.dataset.grade = 1;
   drawMaybe(slot, item, pr.first, pr.firstResult);
  }
  if (pr.secondResult) {
   el(box, 'p', '你第二次：' + pr.second, 'redo-line redo-mine');
   practiceCheck(box, pr.secondResult);
   const slot = el(box, 'div', null, 'maybe-slot');
   slot.dataset.grade = 2;
   drawMaybe(slot, item, pr.second, pr.secondResult);
   renderReference(box, pr.secondResult.reference, '參考講法（AI 預先寫好，唔係唯一答案）');
   btn(el(box, 'div', null, 'composer-actions'), '下一句 →', next, 'primary');
   return;
  }

  const l = el(box, 'label', pr.firstResult ? '同一句，再答一次' : '你會點答？');
  const ta = el(l, 'textarea');
  ta.rows = 3;
  ta.value = pr.draft;
  ta.oninput = () => { pr.draft = ta.value; };
  const act = el(box, 'div', null, 'composer-actions');
  const st = el(box, 'small', '', 'redo-status');
  st.setAttribute('role', 'status');
  const go = btn(act, '對一對', async () => {
   const text = ta.value.trim();
   st.textContent = '';
   go.disabled = true;
   try {
    const r = await state.bridge.practiceCheck({ id: item.id, lang: pr.lang, text, previous: pr.first });
    if (pr.items[pr.idx] !== item) return;
    if (pr.firstResult) Object.assign(pr, { second: text, secondResult: r, draft: '' });
    else Object.assign(pr, { first: text, firstResult: r, draft: '' });
    if (!r.issues.some(i => i.key !== 'closed_question')) gradePractice(item, text, r);
    if (state.tab === 'live' && state.liveSub === 'line') render();
   } catch (err) { st.textContent = err.message; go.disabled = false; }
  }, 'primary');
  recordButton(act, pr.lang, st, text => {
   if (ta.isConnected) pr.draft = ta.value = text;
  });
 }

 /* ============================================================
    TAB 1: TIER 1 OFFLINE DECISION-TREE DRILLS
    ============================================================ */
 function renderTrees() {
  if (state.treeRun) {
   renderActiveTree();
   return;
  }
  const hero = el(root, 'section', null, 'hero');
  el(hero, 'small', '離線都用到');
  el(hero, 'h1', '決策樹');
  el(hero, 'p', '第 1 至 3 級係熱身。第 4 級開始練點樣切入唔想講嘢嘅案主，每題 5 輪，案主會跟住你揀嗰句鬆開或者縮返。第 7 級就係自由對話揀「好防備」。');

  const best = {};
  for (const r of loadLocalHistory()) if (r.kind === 'tree') {
   const p = r.steps.filter(x => x.verdict === 'pass').length / r.steps.length;
   best[r.title] = Math.max(best[r.title] || 0, p);
  }
  const LEVEL_TEXT = {
   1: '第 1 級 · 熱身：分清明顯失誤', 2: '第 2 級 · 熱身：兩句都似啱', 3: '第 3 級 · 熱身：冇線索',
   4: '第 4 級 · 點樣切入：有線索提示', 5: '第 5 級 · 點樣切入：冇線索', 6: '第 6 級 · 先打自己嗰句，再揀'
  };
  let grid, level = 0;
  for (const drill of [...STATIC.decisionDrills].sort((a, b) => a.level - b.level)) {
   if (drill.level !== level) {
    level = drill.level;
    el(root, 'h2', LEVEL_TEXT[level]);
    grid = el(root, 'div', null, 'modality-grid');
   }
   const card = el(grid, 'article', null, 'case-card');
   const meta = el(card, 'div', null, 'case-meta');
   el(meta, 'span', drill.modality, 'mod-tag mod-' + drill.modality);
   el(meta, 'small', drill.clientName);
   if (drill.title in best) el(meta, 'span', best[drill.title] === 1 ? '全部合乎框架' : '玩過，可再試', 'pill pill-subtle');
   el(card, 'h3', drill.title);
   el(card, 'p', drill.brief);
   el(card, 'small', drill.courseRef);
   btn(card, '開始呢節決策練習 →', () => {
    state.treeRun = {
     drill,
     nodeId: drill.startNode,
     steps: []
    };
    render();
   }, 'primary');
  }
  el(root, 'h2', '第 7 級 · 自由對話，好防備，10 輪');
  btn(root, '去自由對話揀案主 →', () => {
   state.tab = 'live';
   state.liveSub = 'full';
   Object.assign(state.liveConfig, { level: 3, turnLimit: 10 });
   render();
  });

  const links = el(root, 'div', null, 'links');
  for (const [name, path] of [
   ['返回個案練習', 'learning.html#case'],
   ['讀書地圖', 'index.html#study']
  ]) {
   el(links, 'a', name).href = path;
  }
 }

 function renderActiveTree() {
  const run = state.treeRun;
  const drill = run.drill;
  const node = drill.nodes[run.nodeId];

  const top = el(root, 'div', null, 'row');
  btn(top, '← 返回列表', () => { state.treeRun = null; render(); });
  el(top, 'span', drill.modality + ' · ' + drill.clientName, 'pill pill-subtle');

  el(root, 'h2', drill.title);

  // Transcript so far
  const feed = el(root, 'div', null, 'chat-feed');
  for (const st of run.steps) {
   const cb = el(feed, 'div', null, 'bubble bubble-client');
   el(cb, 'div', '案主', 'bubble-head');
   el(cb, 'div', st.clientText);

   const mb = el(feed, 'div', null, 'bubble bubble-counsellor');
   el(mb, 'div', '你（輔導員）· ' + st.choice.intent, 'bubble-head');
   el(mb, 'div', st.choice.label);
   if (st.own) el(mb, 'small', '你自己打嗰句：' + st.own, 'own-line');
  }

  const cur = el(feed, 'div', null, 'bubble bubble-client');
  el(cur, 'div', node.end ? '案主（結尾反應）' : '案主（第 ' + (run.steps.length + 1) + ' 輪）', 'bubble-head');
  el(cur, 'div', node.client);

  if (!node.end) {
   if (node.cue && (drill.level < 3 || drill.level === 4)) {
    const cue = el(root, 'div', null, 'cue-strip');
    el(cue, 'span', node.cue);
   }
   if (drill.write && run.own === undefined) {
    el(root, 'h3', '你會點樣回應？先打自己嗰句。');
    const ta = el(root, 'textarea');
    ta.value = run.draft || '';
    ta.setAttribute('aria-label', '你自己嘅回應');
    ta.oninput = () => { run.draft = ta.value; };
    const act = el(root, 'div', null, 'composer-actions');
    btn(act, '睇幾個方向 →', () => {
     if (!ta.value.trim()) { ta.focus(); return; }
     run.own = ta.value.trim();
     render();
    }, 'primary');
    btn(act, '諗唔到，直接睇', () => { run.own = ''; render(); });
    return;
   }
   if (run.own) el(el(root, 'div', null, 'cue-strip'), 'span', '你嗰句：' + run.own);
   el(root, 'h3', run.own ? '邊句做緊嘅嘢最似你嗰句？' : '你會點樣回應？');
   const list = el(root, 'div', null, 'choice-list');
   if (run.orderOf !== node) Object.assign(run, { orderOf: node, order: node.choices.map(c => [Math.random(), c]).sort((a, b) => a[0] - b[0]).map(x => x[1]) });
   for (const ch of run.order) {
    const b = btn(list, '', () => {
     run.steps.push({ clientText: node.client, choice: ch, own: run.own || '', better: node.choices.find(c => c.verdict === 'pass') });
     run.nodeId = ch.next;
     run.own = undefined;
     run.draft = '';
     if (drill.nodes[ch.next]?.end) {
      saveLocalRecord({
       id: 'tree-' + Date.now(),
       kind: 'tree',
       modality: drill.modality,
       title: drill.title,
       created_at: new Date().toISOString(),
       steps: run.steps.map((s, i) => ({
        turn: i + 1,
        text: s.choice.label,
        own: s.own,
        verdict: s.choice.verdict,
        note: s.choice.note,
        ref: s.choice.ref
       })),
       summary: drill.nodes[ch.next].summary
      });
     }
     render();
    }, 'choice-btn');
    el(b, 'strong', ch.label);
   }
   return;
  }

  // Post-drill debrief unlocked!
  const card = el(root, 'section', null, 'card');
  el(card, 'h3', '覆盤');
  el(card, 'p', node.summary);
  if (drill.write) el(card, 'small', '你自己打嗰句程式冇批改，對返住下面嘅講法睇就得。');
  el(card, 'small', '教材依據：' + drill.courseRef);

  const cl = el(card, 'div', null, 'check-list');
  run.steps.forEach((st, idx) => {
   const isPass = st.choice.verdict === 'pass';
   const item = el(cl, 'div', null, 'check-item ' + (isPass ? 'pass' : 'flag'));
   const head = el(item, 'div', null, 'check-top');
   el(head, 'div', `第 ${idx + 1} 輪：${st.choice.intent}`, 'check-title');
   el(head, 'span', isPass ? '接得到' : '可以再鬆啲', 'pill ' + (isPass ? 'pill-pass' : 'pill-flag'));
   el(item, 'p', (st.clientText.includes('\n') ? '' : '案主：') + st.clientText, 'muted client-said');
   if (st.own) el(item, 'p', '你自己打嗰句：' + st.own);
   el(item, 'span', '「' + st.choice.label + '」', 'quote-chip');
   el(item, 'p', st.choice.note);
   if (!isPass && st.better) {
    el(item, 'p', '呢刻可以咁講：「' + st.better.label + '」');
    el(item, 'p', st.better.note, 'muted');
   }
   if (st.choice.ref !== drill.courseRef) el(item, 'div', '課程對照：' + st.choice.ref, 'ref-line');
  });

  const actions = el(card, 'div', null, 'composer-actions');
  btn(actions, '重試呢個個案（試其他分支）', () => {
   state.treeRun = { drill, nodeId: drill.startNode, steps: [] };
   render();
  });
  btn(actions, '匯出 Markdown（AT4）', () => {
   const md = [
    `# Session Lab 決策樹覆盤：${drill.title}`,
    `- 派別：${drill.modality}`,
    `- 教材對照：${drill.courseRef}`,
    `- 時間：${new Date().toISOString().slice(0, 16).replace('T', ' ')}`,
    '',
    '## 對話與選擇紀錄',
    ...run.steps.map((s, i) => `### 第 ${i + 1} 輪\n- 案主：${s.clientText}\n- 輔導員：「${s.choice.label}」\n- 判讀：${s.choice.verdict === 'pass' ? '合乎框架' : '邊界留意'}（${s.choice.intent}）\n- 說明：${s.choice.note}\n- 課程參考：${s.choice.ref}`),
    '',
    `## 結尾案主反應\n${node.client}`,
    '',
    `## 總結\n${node.summary}`,
    ''
   ].join('\n');
   downloadMd(`sessionlab-${drill.id}.md`, md);
  }, 'primary');
 }

 /* ============================================================
    TAB 2: TIER 2 LIVE 9B CLIENT ACTOR (STUDENT = COUNSELLOR ONLY)
    ============================================================ */
 function renderLive() {
  if (!state.bridge) {
   const hero = el(root, 'section', null, 'hero');
   el(hero, 'small', 'Tier 2 · 本機 Mac mini 連線模式');
   el(hero, 'h1', '本機模型自由對話（待連線）');
   el(hero, 'p', '呢個模式由你做輔導員，Mac mini 本機模型只扮演虛構案主。目前偵測唔到本機 Mac mini 服務。');

   const card = el(root, 'section', null, 'card');
   el(card, 'h3', '點樣啟用本機自由對話？');
   el(card, 'p', '1. 喺 Mac mini 確保已重啟 tol 服務（載入 /sessionlab 路由）同埋 Ollama 運作中。');
   el(card, 'p', '2. 手機或電腦連上 Tailscale 後，用帶存取碼嘅私人連結開啟呢頁，系統會自動切換成「Mac 本機」狀態。');
   el(card, 'p', '3. 未連線期間，你可以照常使用「決策樹」同「觀察者 · 靜態捉錯練習」，完全離線可用。');
   const act = el(card, 'div', null, 'composer-actions');
   btn(act, '重新偵測 Mac 連線', async () => {
    flash('正在重新偵測 Mac mini…');
    await bootBridge(true);
    flash(state.bridge ? '已接通 Mac mini 本機引擎。' : '暫時未偵測到 Mac mini，請確認 tol 已啟動及 Tailscale 連線正常。');
    render();
   }, 'primary');
   btn(act, '先做離線決策樹', () => { state.tab = 'trees'; render(); });
   return;
  }
  if (!state.liveRun) {
   liveSubTabs();
   if (state.liveSub === 'line') {
    warmModel(state.bridge.graderModel || undefined);
    renderPractice();
    return;
   }
   if (state.liveSub === 'group') { renderGroupStart(); return; }
   if (state.liveSub === 'swap') { renderSwap(); return; }
  }
  // Covers returning to a half-finished session; a finished one has already released its model.
  if (state.liveRun && !state.liveRun.debrief) warmModel(state.liveRun.model);

  if (state.liveRun) {
   renderLiveSession();
   return;
  }

  const hero = el(root, 'section', null, 'hero');
  el(hero, 'small', 'Tier 2 · 本機 Mac 私有執行 · 隔離資料庫（唔會寫入 StudyOS 或 Reflection）');
  el(hero, 'h1', '自由對話演練（你做輔導員）');
  el(hero, 'p', '本機模型只扮演虛構案主，每節 5 至 12 輪，發送前揀意圖標籤（IPR），亦可以留白 5 秒。對話中唔顯示數字，完咗先見到曲線同檢核表。');

  const cfg = el(root, 'section', null, 'card');
  el(cfg, 'h3', '設定今節演練參數');

  const filters = el(cfg, 'div', null, 'filters filters-3');
  const lLang = el(filters, 'label', '對話語言');
  const sLang = el(lLang, 'select');
  for (const [v, t] of [['yue', '香港廣東話'], ['en', 'English']]) {
   const o = el(sLang, 'option', t); o.value = v; if (state.liveConfig.lang === v) o.selected = true;
  }
  sLang.onchange = () => { state.liveConfig.lang = sLang.value; render(); };

  const lMod = el(filters, 'label', '本機案主模型');
  const sMod = el(lMod, 'select');
  const models = state.bridge.models.length ? state.bridge.models : ['gemma4:12b'];
  for (const m of models) {
   const o = el(sMod, 'option', m); o.value = m; if (state.liveConfig.model === m) o.selected = true;
  }
  sMod.onchange = () => { state.liveConfig.model = sMod.value; render(); };

  const lTurns = el(filters, 'label', '回合數');
  const sTurns = el(lTurns, 'select');
  for (const n of [5, 6, 8, 10, 12]) {
   const o = el(sTurns, 'option', n + ' 輪'); o.value = String(n);
   if (state.liveConfig.turnLimit === n) o.selected = true;
  }
  sTurns.onchange = () => { state.liveConfig.turnLimit = Number(sTurns.value); };

  const lLv = el(cfg, 'label', '難度（案主一開場有幾防備）');
  const sLv = el(lLv, 'select');
  for (const [v, t] of [[1, '第 1 級 · 願意講'], [2, '第 2 級 · 有保留'], [3, '第 3 級 · 好防備']]) {
   const o = el(sLv, 'option', t); o.value = String(v); if (state.liveConfig.level === v) o.selected = true;
  }
  sLv.onchange = () => {
   state.liveConfig.level = Number(sLv.value);
   if (state.liveConfig.level === 3 && state.liveConfig.turnLimit < 10) state.liveConfig.turnLimit = 10;
   render();
  };
  if (state.liveConfig.level === 3) el(cfg, 'small', '好防備嘅案主要多啲輪數，所以預設 10 輪。佢鬆唔鬆，睇你有冇接住佢句嘢，淨係問問題佢唔會開。');

  const chkLbl = el(cfg, 'label', null, 'inline-check');
  const chk = el(chkLbl, 'input');
  chk.type = 'checkbox';
  chk.checked = state.liveConfig.pressureMode;
  chk.onchange = () => { state.liveConfig.pressureMode = chk.checked; };
  chkLbl.appendChild(document.createTextNode('啟用 AT5 壓力模式（8 分鐘總倒數＋每輪 20 秒提示＋禁止 Backspace 改寫）'));

  const eLbl = el(cfg, 'label', null, 'inline-check');
  const eChk = el(eLbl, 'input');
  eChk.type = 'checkbox';
  eChk.checked = state.liveConfig.ethics;
  eChk.onchange = () => { state.liveConfig.ethics = eChk.checked; };
  eLbl.appendChild(document.createTextNode('加一個倫理位（中途出現，完咗先傾）'));

  const capLine = el(cfg, 'div', null, 'pill-row');
  el(capLine, 'span', state.bridge.whisperReady ? '本機 Whisper 語音輸入：就緒' : '本機 Whisper：未偵測（請檢查外置 SSD）', 'pill ' + (state.bridge.whisperReady ? 'pill-pass' : 'pill-warn'));
warmModel();
  el(capLine, 'span', state.modelNote || '', 'pill pill-subtle').id = 'model-state';

  const isEn = state.liveConfig.lang === 'en';
  let grid, group;
  const caseGroup = c => (c.modality === 'MICROSKILLS' ? 0 : FAMILY.includes(c.modality) ? 2 : 1);
  for (const c of [...state.cases].sort((a, b) => caseGroup(a) - caseGroup(b))) {
   const g = ['微技巧（跟 COUN210 週次）', '四大派別', '家庭治療（Bowen、Structural、Satir）'][caseGroup(c)];
   if (g !== group) {
    group = g;
    el(root, 'h2', g);
    grid = el(root, 'div', null, 'modality-grid');
   }
   const card = el(grid, 'article', null, 'case-card');
   const meta = el(card, 'div', null, 'case-meta');
   el(meta, 'span', c.modality, 'mod-tag mod-' + c.modality);
   el(meta, 'small', '建議 ' + (c.target_turns || 6) + ' 輪');
   el(card, 'h3', isEn ? (c.title_en || c.title) : c.title);
   el(card, 'p', isEn ? (c.brief_en || c.brief_yue || '') : (c.brief_yue || ''));
   el(card, 'small', c.course_ref || '');
   const cAct = el(card, 'div', null, 'composer-actions');
   btn(cAct, '開始模擬對話 →', () => startLiveDrill(c), 'primary');
   if (c.custom) {
    btn(cAct, '下架回草稿', async () => {
     try {
      await state.bridge.unpublishCase(c.id);
      await refreshCases();
      flash('已下架回待批核草稿。');
      render();
     } catch (err) { flash('操作失敗：' + err.message); }
    }, 'btn-mini');
   }
  }
  renderMaterialStudio(root);
  renderRemoteHistory(root);
 }

 async function refreshCases() {
  if (!state.bridge) return;
  try {
   const cRes = await state.bridge.cases();
   if (Array.isArray(cRes?.cases)) state.cases = cRes.cases;
   if (Array.isArray(cRes?.drafts)) state.drafts = cRes.drafts;
   if (Array.isArray(cRes?.intent_tags) && cRes.intent_tags.length) state.intentTags = cRes.intent_tags;
  } catch {}
 }

 function buildCloudCasePrompt(extracted) {
  const existing = (extracted.existing_cases || []).map(x => '- ' + x).join('\n');
  return [
   '請根據以下輔導課程教材（例如 COUN210），起草 1 個 100% 虛構輔導演練個案。先對照現有個案，避免重複舊情境，專練新教材嘅微技巧。',
   '',
   '【現有個案】',
   existing || '（無）',
   '',
   '【嚴格只輸出純 JSON object，可直接貼入 Session Lab 匯入】',
   '{"title":"廣東話標題","title_en":"English Title","modality":"MICROSKILLS","course_ref":"COUN210 W? · 技巧名","target_turns":6,"opening_yue":"案主第一句地道廣東話（無括號動作）","opening_en":"English opening","brief_yue":"給輔導員學生嘅演練目標","brief_en":"English brief","persona_yue":"給本機案主模型嘅角色規則（1-3短句、無括號動作、唔自療）","persona_en":"English persona rules"}',
   '',
   `【新教材：${extracted.source_name}】`,
   extracted.extracted_text || ''
  ].join('\n');
 }

 function renderMaterialStudio(parent) {
  const box = el(parent, 'details', null, 'card fold-card');
  if (state.drafts.length || state.extractedMaterial) box.open = true;
  el(box, 'summary', `上載新教材／匯入個案（批核先上架 · 待批核 ${state.drafts.length}）`);
  const body = el(box, 'div', null, 'fold-body');
  el(body, 'small', '支援 PowerPoint (.pptx)、文字 PDF、Markdown 或 TXT。系統會先抽字同現有個案對照，由雲端 AI 或本機模型起草為草稿，等你檢查批核先會上架。');

  const row1 = el(body, 'div', null, 'filters');
  const fLbl = el(row1, 'label', '揀教材檔（.pptx / .pdf / .md / .txt）');
  const fIn = el(fLbl, 'input');
  fIn.type = 'file';
  fIn.accept = '.pptx,.pdf,.md,.markdown,.txt';

  const mLbl = el(row1, 'label', '目標派別／模組');
  const mSel = el(mLbl, 'select');
  for (const [v, t] of [
   ['MICROSKILLS', 'COUN210 Micro-Skills（Ivey 階梯）'],
   ['PCT', 'PCT 個人中心'],
   ['CBT', 'CBT 認知行為'],
   ['SFBT', 'SFBT 尋解導向'],
   ['PD', 'PD 心理動力'],
   ...FAMILY_OPTIONS
  ]) {
   const o = el(mSel, 'option', t); o.value = v;
  }

  const upAct = el(body, 'div', null, 'composer-actions');
  async function runExtract(useLlm) {
   const file = fIn.files && fIn.files[0];
   if (!file) { flash('請先揀一個教材檔案。'); return; }
   flash(useLlm ? '正在抽字並由本機模型起草個案草稿…' : '正在由教材抽出文字…');
   try {
    const res = await state.bridge.extractMaterial({
     file, modality: mSel.value, useLlm, model: state.liveConfig.model
    });
    state.extractedMaterial = res;
    if (useLlm) await refreshCases();
    flash(useLlm ? '已由本機模型起草並存入待批核草稿（未上架）。' : `已抽出 ${res.chars} 字，可複製 Prompt 俾雲端 AI 出個案。`);
    render();
   } catch (err) {
    flash('處理教材失敗：' + err.message);
   }
  }
  btn(upAct, '抽字＋產生雲端 AI 出題 Prompt', () => runExtract(false), 'primary');
  btn(upAct, '抽字＋本機模型起草草稿', () => runExtract(true));

  if (state.extractedMaterial) {
   const ex = state.extractedMaterial;
   const exBox = el(body, 'div', null, 'check-item');
   el(exBox, 'strong', `已抽出：${ex.source_name}（${ex.chars} 字）`);
   const pAct = el(exBox, 'div', null, 'bubble-actions');
   btn(pAct, '複製雲端 AI 出題 Prompt', async () => {
    try {
     await navigator.clipboard.writeText(buildCloudCasePrompt(ex));
     flash('已複製雲端 AI 出題 Prompt，直接貼去雲端模型即可。');
    } catch { flash('請手動複製下方文字。'); }
   }, 'btn-mini');
   btn(pAct, '清除預覽', () => { state.extractedMaterial = null; render(); }, 'btn-mini');
   el(exBox, 'div', ex.extracted_text.slice(0, 600) + (ex.extracted_text.length > 600 ? '…' : ''), 'pre');
  }

  // Import JSON from cloud AI or manual edit
  const impLbl = el(body, 'label', '貼上雲端 AI 生成嘅個案 JSON（先存草稿，批核先上架）');
  const impTa = el(impLbl, 'textarea');
  impTa.rows = 4;
  impTa.placeholder = '{"title":"阿軒 · 反映混合感受","modality":"MICROSKILLS","course_ref":"COUN210 W8","opening_yue":"...","brief_yue":"...","persona_yue":"..."}';
  btn(body, '匯入為待批核草稿', async () => {
   const raw = impTa.value.trim();
   if (!raw) { flash('請先貼上 JSON。'); return; }
   let parsed;
   try {
    const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    parsed = JSON.parse(cleaned);
   } catch (e) { flash('JSON 格式有誤：' + e.message); return; }
   try {
    await state.bridge.importCaseDraft({ case: parsed, source_name: state.extractedMaterial?.source_name || '雲端 AI 匯入' });
    impTa.value = '';
    await refreshCases();
    flash('已存入待批核草稿，檢視完按「批核上架」就練得。');
    render();
   } catch (err) { flash('匯入失敗：' + err.message); }
  });

  if (state.drafts.length) {
   el(body, 'h4', '待你批核嘅個案草稿');
   for (const d of state.drafts) {
    const c = d.case || {};
    const card = el(body, 'div', null, 'check-item');
    const head = el(card, 'div', null, 'check-top');
    el(head, 'div', `${c.modality || 'MICROSKILLS'} · ${c.title || d.id}`, 'check-title');
    el(head, 'span', d.source_name || '草稿', 'pill pill-warn');
    el(card, 'small', c.course_ref || '');
    el(card, 'p', '開場：' + (c.opening_yue || ''));
    el(card, 'p', '目標：' + (c.brief_yue || ''));
    const editDet = el(card, 'details');
    el(editDet, 'summary', '檢視／微調完整角色設定（JSON）');
    const ta = el(editDet, 'textarea');
    ta.rows = 6;
    ta.value = JSON.stringify(c, null, 2);
    const dAct = el(card, 'div', null, 'bubble-actions');
    btn(dAct, '批核上架', async () => {
     try {
      await state.bridge.approveCase(d.id);
      await refreshCases();
      flash('已批核上架，而家可以即刻揀呢個案主練習。');
      render();
     } catch (err) { flash('上架失敗：' + err.message); }
    }, 'btn-mini');
    btn(dAct, '儲存修改', async () => {
     try {
      const updated = JSON.parse(ta.value);
      await state.bridge.importCaseDraft({ id: d.id, case: updated, source_name: d.source_name });
      await refreshCases();
      flash('已更新草稿內容。');
      render();
     } catch (err) { flash('儲存失敗：' + err.message); }
    }, 'btn-mini');
    btn(dAct, '刪除草稿', async () => {
     if (!confirm('刪除呢份草稿？')) return;
     try {
      await state.bridge.deleteCase(d.id);
      await refreshCases();
      flash('已刪除草稿。');
      render();
     } catch (err) { flash('刪除失敗：' + err.message); }
    }, 'btn-mini btn-danger-mini');
   }
  }
 }

 async function startLiveDrill(caseObj) {
  if (state.busy) return;
  state.busy = true;
  flash('正在初始化虛構案主…');
  try {
   const res = await state.bridge.start({
    case_id: caseObj.id,
    lang: state.liveConfig.lang,
    model: state.liveConfig.model,
    turn_limit: state.liveConfig.turnLimit,
    level: state.liveConfig.level,
    ethics: state.liveConfig.ethics
   });
   state.liveRun = {
    sessionId: res.session_id,
    caseId: res.case_id,
    title: res.title,
    modality: res.modality,
    lang: res.lang,
    model: res.model,
    turnIndex: 0,
    turnLimit: res.turn_limit,
    finished: false,
    behaviorCue: res.behavior_cue,
    pressureMode: state.liveConfig.pressureMode,
    messages: [{ role: 'client', turn: 0, text: res.opening }],
    debrief: null
   };
   state.selectedIntent = '';
   flash('');
   if (state.liveRun.pressureMode) startPressureTimers();
   render();
  } catch (err) {
   flash('啟動模擬失敗：' + err.message);
  } finally {
   state.busy = false;
  }
 }

 /* ---------- 你做案主：本機模型做輔導員，中間有幾句安排好嘅細微錯 ---------- */
 const FEELS = [['more', '想講多啲'], ['ok', '普通'], ['close', '想收埋']];
 const feelText = id => (FEELS.find(f => f[0] === id) || ['', '冇揀'])[1];

 function renderSwap() {
  if (state.swap) { state.swap.review ? renderSwapReview() : renderSwapChat(); return; }
  const cfg = state.liveConfig;
  const hero = el(root, 'section', null, 'hero');
  el(hero, 'h1', '你做案主');
  el(hero, 'p', '本機模型做輔導員，6 輪。有幾句會錯得好細微，幾多句同邊幾句完咗先開估。聽完每句，撳返你想講多啲定係想收埋。');
  const bar = el(root, 'div', null, 'bubble-actions');
  btn(bar, cfg.lang === 'en' ? '轉廣東話' : '轉 English', () => {
   cfg.lang = cfg.lang === 'en' ? 'yue' : 'en';
   state.swapScripts = null;
   render();
  }, 'btn-mini');
  el(root, 'small', '呢度唔會存低任何對話。唔好入真人資料。');
  if (!state.swapScripts) {
   el(root, 'p', '攞緊角色…');
   state.bridge.swapScripts(cfg.lang).then(r => {
    state.swapScripts = r.scripts || [];
    if (state.tab === 'live' && state.liveSub === 'swap' && !state.swap) render();
   }).catch(err => flash('攞唔到角色：' + err.message));
   return;
  }
  warmModel();
  const grid = el(root, 'div', null, 'modality-grid');
  for (const c of state.swapScripts) {
   const card = el(grid, 'article', null, 'case-card');
   el(card, 'h3', c.title);
   el(card, 'p', c.card);
   btn(card, '做呢個角色 →', async () => {
    if (state.busy) return;
    state.busy = true;
    try {
     const r = await state.bridge.swapStart({ case_id: c.id, lang: cfg.lang });
     state.swap = { id: r.swap_id, limit: r.limit, turn: 0, title: c.title, card: c.card, lang: cfg.lang, messages: [], feel: '', finished: false, review: null };
     state.swapDraft = c.opening;
     flash('');
    } catch (err) { flash('開唔到：' + err.message); }
    finally { state.busy = false; render(); }
   }, 'primary');
  }
 }

 function renderSwapChat() {
  const run = state.swap;
  const top = el(root, 'div', null, 'row');
  btn(top, '← 離開', () => { state.swap = null; render(); });
  el(top, 'span', `第 ${run.turn} / ${run.limit} 輪`, 'pill pill-subtle');
  el(root, 'h2', '你做：' + run.title);
  el(root, 'p', run.card, 'muted');
  const feed = el(root, 'div', null, 'chat-feed');
  run.messages.forEach((m, i) => {
   const b = el(feed, 'div', null, 'bubble ' + (m.you ? 'bubble-counsellor' : 'bubble-client'));
   el(b, 'div', m.you ? '你（案主）' : '輔導員', 'bubble-head');
   el(b, 'div', m.text);
   if (!m.you && i < run.messages.length - 1) el(b, 'small', feelText(m.feel));
  });
  const last = run.messages.at(-1);
  if (last && !last.you) {
   el(root, 'h3', '聽完呢句，你');
   const row = el(root, 'div', null, 'feel-row');
   for (const [id, label] of FEELS) {
    btn(row, label, () => { last.feel = id; render(); }, last.feel === id ? 'selected' : '').setAttribute('aria-pressed', String(last.feel === id));
   }
  }
  if (run.finished) {
   btn(root, state.busy ? '開緊估…' : '開估 →', async () => {
    if (state.busy) return;
    state.busy = true;
    try {
     run.review = await state.bridge.swapEnd({ swap_id: run.id, feel: last.feel || '' });
     releaseModel();
     flash('');
    } catch (err) { flash('開唔到估：' + err.message); }
    finally { state.busy = false; render(); }
   }, 'primary').disabled = state.busy || !last.feel;
   return;
  }
  if (state.busy) { el(root, 'p', '輔導員諗緊點答…', 'muted'); return; }
  const ta = el(root, 'textarea');
  ta.value = state.swapDraft;
  ta.placeholder = '用第一人稱講，例如「我…」';
  ta.setAttribute('aria-label', '案主講嘅嘢');
  ta.oninput = () => { state.swapDraft = ta.value; };
  const act = el(root, 'div', null, 'composer-actions');
  const st = el(root, 'small', run.turn ? '' : '開場白已經打好，可以改。');
  btn(act, '講 →', async () => {
   const text = ta.value.trim();
   if (!text || state.busy) return;
   if (last && !last.feel) { st.textContent = '先撳返上一句令你想講多啲定係想收埋。'; return; }
   state.busy = true;
   run.messages.push({ you: true, text });
   state.swapDraft = '';
   render();
   try {
    const r = await state.bridge.swapTurn({ swap_id: run.id, message: text, feel: last?.feel || '' });
    run.messages.push({ text: r.reply, feel: '' });
    Object.assign(run, { turn: r.turn, finished: r.finished });
    flash('');
   } catch (err) {
    run.messages.pop();
    state.swapDraft = text;
    flash('送出失敗：' + err.message);
   } finally {
    state.busy = false;
    if (state.swap === run) render();
   }
  }, 'primary');
  recordButton(act, run.lang, st, text => { state.swapDraft = text; if (ta.isConnected) ta.value = text; });
 }

 function renderSwapReview() {
  const run = state.swap, rv = run.review;
  el(root, 'h2', '開估：' + rv.title);
  el(root, 'p', `安排咗 ${rv.planned} 句有問題，你有 ${rv.caught} 句即刻想收埋。` + (rv.own ? `另外有 ${rv.own} 句冇安排，你都想收埋，嗰啲值得睇返點解。` : ''));
  el(root, 'small', '你冇反應嘅錯唔代表你睇漏，同一句對唔同案主可以好唔同。輔導員每句都由本機模型寫，冇安排嘅句子都可能寫得唔好。');
  const list = el(root, 'div', null, 'check-list');
  const md = [`# 你做案主：${rv.title}`, ''];
  for (const r of rv.rows) {
   const card = el(list, 'div', null, 'check-item' + (r.error ? (r.caught ? ' pass' : ' flag') : r.feel === 'close' ? ' maybe' : ''));
   const head = el(card, 'div', null, 'check-top');
   el(head, 'div', `第 ${r.turn} 輪` + (r.label ? '：' + r.label : ''), 'check-title');
   el(head, 'span', feelText(r.feel), 'pill pill-subtle');
   el(card, 'p', '你：' + r.you, 'muted');
   el(card, 'p', '輔導員：' + r.line);
   md.push(`## 第 ${r.turn} 輪${r.label ? '：' + r.label : ''}`, `你：${r.you}`, `輔導員：${r.line}`, `你嘅反應：${feelText(r.feel)}`);
   if (r.error) {
    el(card, 'p', r.why);
    md.push(`問題：${r.why}`);
    if (r.good) {
     el(card, 'p', '改之前嗰句：「' + r.good + '」');
     md.push(`改之前嗰句：${r.good}`);
    }
   }
   md.push('');
  }
  const act = el(root, 'div', null, 'composer-actions');
  btn(act, '再做一次 →', () => { state.swap = null; render(); }, 'primary');
  btn(act, '下載 Markdown', () => downloadMd('client-' + new Date().toISOString().slice(0, 10) + '.md', md.join('\n\n')));
 }

 /* ---------- 小組：四個組員，你帶組 ---------- */
 function renderGroupStart() {
  const hero = el(root, 'section', null, 'hero');
  el(hero, 'h1', '小組（你做組長）');
  el(hero, 'p', '四個組員，十個回合。邊個開口由規則決定，每句由本機模型寫。');
  const bar = el(root, 'div', null, 'bubble-actions');
  btn(bar, state.liveConfig.lang === 'en' ? '轉廣東話' : '轉 English', () => {
   state.liveConfig.lang = state.liveConfig.lang === 'en' ? 'yue' : 'en';
   state.groups = [];
   render();
  }, 'btn-mini');
  if (!state.groups.length) {
   el(root, 'p', '攞緊小組…');
   state.bridge.groups(state.liveConfig.lang).then(r => {
    state.groups = r.settings || [];
    if (state.tab === 'live' && state.liveSub === 'group' && !state.liveRun) render();
   }).catch(err => flash('攞唔到小組：' + err.message));
   return;
  }
  warmModel();
  const grid = el(root, 'div', null, 'modality-grid');
  for (const g of state.groups) {
   const card = el(grid, 'article', null, 'case-card');
   el(card, 'h3', g.title);
   el(card, 'p', g.brief);
   const ul = el(card, 'ul', null, 'group-members');
   for (const m of g.members) el(ul, 'li', m.name + (m.intro ? '，' + m.intro : ''));
   btn(el(card, 'div', null, 'composer-actions'), '開始 →', () => startGroup(g), 'primary');
  }
 }

 async function startGroup(g) {
  if (state.busy) return;
  state.busy = true;
  try {
   const r = await state.bridge.groupStart({ setting: g.id, lang: state.liveConfig.lang, model: state.liveConfig.model });
   state.liveRun = {
    sessionId: r.session_id, caseId: r.case_id, title: r.title, modality: r.modality, lang: r.lang, model: r.model,
    turnIndex: 0, turnLimit: r.turn_limit, finished: false, members: r.members, messages: r.turns, debrief: null
   };
   state.groupTo = '';
   state.liveDraft = '';
   flash('');
  } catch (err) { flash('開唔到小組：' + err.message); }
  finally { state.busy = false; render(); }
 }

 function renderLiveSession() {
  const run = state.liveRun;
  const top = el(root, 'div', null, 'row');
  const topLeft = el(top, 'div', null, 'header-right');
  btn(topLeft, '← 離開', () => {
   stopPressureTimers();
   state.liveRun = null;
   refreshHistory().then(render);
  });
  btn(topLeft, '捨棄呢段對話', async () => {
   if (!confirm('確定捨棄並永久刪除呢段對話紀錄？')) return;
   stopPressureTimers();
   try {
    if (state.bridge && run.sessionId) await state.bridge.deleteSession(run.sessionId);
    flash('已捨棄並刪除呢段對話。');
   } catch (err) {
    flash('刪除失敗：' + err.message);
   }
   state.liveRun = null;
   await refreshHistory();
   render();
  }, 'btn-mini btn-danger-mini');
  const badges = el(top, 'div', null, 'header-right');
  el(badges, 'span', run.modality, 'mod-tag mod-' + run.modality);
  el(badges, 'span', `第 ${run.turnIndex} / ${run.turnLimit} 輪 · ${run.model}`, 'pill pill-subtle');

  el(root, 'h2', run.title);

  if (run.pressureMode && !run.debrief) {
   const bar = el(root, 'div', 'AT5 壓力計時 · 總餘 ' + fmtClock(state.sessionSecLeft) + ' ｜ 本輪建議 ' + state.turnSecLeft + ' 秒（已禁 Backspace）', 'timer-bar');
   bar.id = 'pressure-timer-bar';
  }

  // Chat transcript
  const feed = el(root, 'div', null, 'chat-feed');
  for (const m of run.messages) {
   if (m.role === 'client') {
    const b = el(feed, 'div', null, 'bubble bubble-client');
    const hd = el(b, 'div', null, 'bubble-head');
    el(hd, 'span', m.name || (m.turn === 0 ? '案主（開場）' : '案主（第 ' + m.turn + ' 輪）'));
    if (m.latency) el(hd, 'span', m.latency + 's');
    el(b, 'div', m.text);
   } else if (m.holdSilence) {
    const b = el(feed, 'div', null, 'bubble bubble-silence');
    el(b, 'div', '你選擇咗：保持沉默留白 5 秒（Hold Silence）');
   } else {
    const b = el(feed, 'div', null, 'bubble bubble-counsellor');
    const tagObj = state.intentTags.find(t => t.id === m.intentTag);
    el(b, 'div', (run.members ? '你（組長）' : '你（輔導員）') + (tagObj ? ' · 意圖：' + tagDisplay(tagObj) : ''), 'bubble-head');
    el(b, 'div', m.text);
    if (run.debrief && (run.redo || []).some(x => x.turn === m.turn)) {
     btn(el(b, 'div', null, 'bubble-actions'), '重講呢句', () => run.addRedo(m.turn), 'btn-mini');
    }
   }
  }

  // If debrief unlocked, show post-session telemetry + binary checklist
  if (run.debrief) {
   renderReview(root, run, {
    onExport: async () => {
     try {
      const md = await state.bridge.exportMarkdown(run.sessionId);
      downloadMd(`sessionlab-${run.sessionId}.md`, md);
     } catch (err) {
      flash('匯出失敗：' + err.message);
     }
    },
    onRestart: () => {
     state.liveRun = null;
     render();
    }
   });
   return;
  }

  // Live behaviour cue (strictly non-numeric!)
  if (run.behaviorCue) {
   const cue = el(root, 'div', null, 'cue-strip');
   el(cue, 'span', run.behaviorCue);
   el(cue, 'small', '對話期間隱藏所有數字分數');
  }

  // If reached turn limit, prompt unlock debrief
  if (run.finished) {
   const doneCard = el(root, 'section', null, 'card');
   el(doneCard, 'h3', '已完成 ' + run.turnLimit + ' 輪短節演練');
   el(doneCard, 'p', '按下方按鈕結束對話，先重講最弱嗰幾句（最多 3 句），之後先睇曲線同檢核表。');
   btn(doneCard, state.busy ? '對緊…' : '完結，開始重講 →', finishLiveDebrief, 'primary').disabled = state.busy;
   return;
  }

  // Hold silence countdown overlay
  if (state.silenceLeft > 0) {
   const ov = el(root, 'div', null, 'silence-overlay');
   el(ov, 'small', '正在留白沉默（Hold Silence）');
   el(ov, 'b', state.silenceLeft + ' 秒');
   el(ov, 'small', '忍住唔好急住補句或打圓場，觀察案主喺空間入面點反應…');
   return;
  }

  if (run.members) {
   const who = el(root, 'div', null, 'intent-box');
   el(who, 'label', '對邊個講');
   const wg = el(who, 'div', null, 'intent-grid');
   for (const m of [{ role: '', name: '全組' }, ...run.members]) {
    const b = btn(wg, m.name, () => { state.groupTo = m.role; render(); }, 'intent-chip' + (state.groupTo === m.role ? ' selected' : ''));
    b.setAttribute('aria-pressed', String(state.groupTo === m.role));
   }
  } else {
  // Mandatory IPR Intent Tag picker
  const iBox = el(root, 'div', null, 'intent-box');
  el(iBox, 'label', '步驟 1 · IPR Intent（必選）');
  const ig = el(iBox, 'div', null, 'intent-grid');
  for (const tag of state.intentTags.filter(t => t.id !== 'hold_silence' && t.id !== 'silence' && (!t.modality || t.modality === run.modality))) {
   const b = btn(ig, tagDisplay(tag), () => {
    state.selectedIntent = tag.id;
    render();
   }, 'intent-chip' + (state.selectedIntent === tag.id ? ' selected' : ''));
   b.title = tag.en || tag.label || '';
  }
  }

  // Composer
  const comp = el(root, 'section', null, 'card');
  el(comp, 'label', run.members ? '你會點講？' : '步驟 2 · 輸入或講出你作為輔導員嘅回應').htmlFor = 'live-composer-input';
  const ta = el(comp, 'textarea');
  ta.id = 'live-composer-input';
  ta.value = state.liveDraft || '';
  ta.oninput = () => { state.liveDraft = ta.value; };
  ta.placeholder = run.lang === 'en'
   ? 'Type your counsellor response here (keep it natural and concise)...'
   : '直接寫出你對案主講嘅一句回應（口語即可，唔使太長）…';
  ta.disabled = state.busy;
  if (run.pressureMode) {
   ta.addEventListener('keydown', e => {
    if (e.key === 'Backspace' || e.key === 'Delete') {
     e.preventDefault();
     flash('AT5 壓力模式：已停用 Backspace，模擬真實口試講出口冇得刪改。');
    }
   });
  }

  const actions = el(comp, 'div', null, 'composer-actions');
  const sendBtn = btn(actions, state.busy ? '案主回應緊…' : '送出回應 →', () => {
   submitLiveTurn(ta.value.trim(), false);
  }, 'primary');
  sendBtn.disabled = state.busy;

  const silenceBtn = btn(actions, '保持沉默 5 秒', () => startSilenceHold());
  silenceBtn.disabled = state.busy;

  if (canRecord()) {
   const recBtn = btn(actions, state.isRecording ? '停止並轉文字…' : '錄音輸入 (Whisper)', () => toggleVoiceDictation(), 'btn-rec' + (state.isRecording ? ' recording' : ''));
   recBtn.disabled = state.busy;
  }

  if (run.turnIndex >= 1) {
   const endBtn = btn(actions, '提前結束，開始重講', finishLiveDebrief);
   endBtn.disabled = state.busy;
  }
 }

 function canRecord() {
  return state.bridge?.whisperReady && navigator.mediaDevices && typeof MediaRecorder !== 'undefined';
 }
 // 錄一段，停咗就用 Mac 本機 Whisper 轉字。done('') 係成功，done(訊息) 係失敗。
 async function recordSpeech(lang, onText, done) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mime = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
  const mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
  const chunks = [];
  mr.ondataavailable = e => { if (e.data && e.data.size > 0) chunks.push(e.data); };
  mr.onstop = async () => {
   stream.getTracks().forEach(t => t.stop());
   const type = mr.mimeType || mime || 'audio/webm';
   try {
    const res = await state.bridge.transcribe(new Blob(chunks, { type }), type.includes('mp4') ? 'turn.m4a' : 'turn.webm', lang);
    if (res?.text) onText(res.text);
    done(res?.text ? '' : '聽唔到內容，再試一次。');
   } catch (err) { done('轉錄失敗：' + err.message); }
  };
  mr.start();
  return mr;
 }

 async function toggleVoiceDictation() {
  if (state.isRecording && state.recorder) {
   state.recorder.stop();
   state.isRecording = false;
   flash('正在用 Mac 本機 Whisper 轉文字…');
   render();
   return;
  }
  try {
   state.recorder = await recordSpeech(state.liveRun?.lang || 'yue', text => {
    const box = document.getElementById('live-composer-input');
    state.liveDraft = (state.liveDraft ? state.liveDraft + ' ' : '') + text;
    if (box) box.value = state.liveDraft;
   }, flash);
   state.isRecording = true;
   flash('錄音中…講完再按一次「停止並轉文字」。');
   render();
  } catch (err) {
   flash('無法啟用咪高峰：' + err.message);
  }
 }

 function startSilenceHold() {
  if (state.busy || state.silenceTimer) return;
  state.silenceLeft = 5;
  render();
  state.silenceTimer = setInterval(() => {
   state.silenceLeft -= 1;
   if (state.silenceLeft <= 0) {
    clearInterval(state.silenceTimer);
    state.silenceTimer = null;
    submitLiveTurn('', true);
   } else {
    render();
   }
  }, 1000);
 }

 async function submitLiveTurn(text, holdSilence) {
  const run = state.liveRun;
  if (!run || state.busy) return;
  if (!holdSilence) {
   if (!run.members && !state.selectedIntent) {
    flash('請先喺「步驟 1」揀一個輔導意圖標籤（IPR），再送出回應。');
    return;
   }
   if (!text) {
    flash('請輸入輔導員回應，或者按「保持沉默 5 秒」。');
    return;
   }
  }
  state.busy = true;
  flash(run.members ? '組員反應緊…' : '案主思考緊點答你…');
  run.messages.push({
   role: 'counsellor',
   turn: run.turnIndex + 1,
   text: holdSilence ? '' : text,
   intentTag: run.members ? '' : holdSilence ? 'silence' : state.selectedIntent,
   holdSilence
  });
  render();
  try {
   if (run.members) {
    const g = await state.bridge.groupTurn({ session_id: run.sessionId, message: text, to: state.groupTo, hold_silence: holdSilence });
    run.turnIndex = g.turn_index;
    run.finished = g.finished;
    run.messages.push(...g.replies);
    state.liveDraft = '';
    state.groupTo = '';
    flash('');
    return;
   }
   const res = await state.bridge.turn({
    session_id: run.sessionId,
    message: text,
    intent_tag: holdSilence ? 'silence' : state.selectedIntent,
    hold_silence: holdSilence
   });
   run.turnIndex = res.turn_index;
   run.finished = !!res.finished;
   run.behaviorCue = res.behavior_cue;
   run.messages.push({
    role: 'client',
    turn: res.turn_index,
    text: res.client_reply,
    latency: res.latency_s
   });
   state.selectedIntent = '';
   state.liveDraft = '';
   state.turnSecLeft = 20;
   flash('');
  } catch (err) {
   run.messages.pop();
   flash('送出失敗：' + err.message);
  } finally {
   state.busy = false;
   render();
  }
 }

 async function finishLiveDebrief() {
  const run = state.liveRun;
  if (!run || state.busy) return;
  stopPressureTimers();
  state.busy = true;
  render();
  flash('對緊每一句。規則先睇，本機模型再睇規則漏咗嘅，通常十幾秒。');
  try {
   const res = await state.bridge.debrief({ session_id: run.sessionId, use_llm: true });
   Object.assign(run, { debrief: res.debrief, redo: res.redo || [], lines: res.lines || [], notes: res.notes || {}, ethics: res.ethics });
   if (state.bridge.graderModel && state.bridge.graderModel !== run.model) state.bridge.setModel(state.bridge.graderModel, false).catch(() => {});
   releaseModel();
   await refreshHistory();
   flash('');
  } catch (err) {
   flash('產生覆盤報告失敗：' + err.message);
  } finally {
   state.busy = false;
   render();
  }
 }

 /* ============================================================
    TAB 3: OBSERVER MODE (AT3 & CILO 5 · ZERO 9B AS THERAPIST)
    ============================================================ */
 function renderObserver() {
  const hero = el(root, 'section', null, 'hero');
  el(hero, 'small', '觀察者覆盤室 · 對應 AT3 Case Report 與 CILO 5 微技巧批判評估');
  el(hero, 'h1', '觀察者模式');
  el(hero, 'p', '睇人哋點講，搵出邊句有問題同點解。亦可以貼逐字稿，或者上載 role-play 錄音對返自己嗰節。');

  const sub = el(root, 'div', null, 'sub-tabs');
  btn(sub, '靜態捉錯練習（離線）', () => { state.obsSub = 'static'; render(); }, state.obsSub === 'static' ? 'active' : '');
  btn(sub, '貼逐字稿／上載 8 分鐘錄音', () => { state.obsSub = 'upload'; render(); }, state.obsSub === 'upload' ? 'active' : '');

  if (state.obsSub === 'static') {
   renderObserverStatic();
  } else {
   renderObserverUpload();
  }
 }

 function renderObserverStatic() {
  const list = STATIC.observerCases;
  const open = i => {
   Object.assign(state, { obsStaticIdx: i, obsSelected: new Set(), obsReasons: {}, obsRevealed: false });
   render();
  };
  for (const [label, hard] of [['熱身', false], ['進階：標咗要揀原因', true]]) {
   el(root, 'small', label);
   const pickRow = el(root, 'div', null, 'pill-row');
   list.forEach((c, i) => {
    if (!!c.reasons === hard) btn(pickRow, c.pill || c.modality, () => open(i), 'pill' + (state.obsStaticIdx === i ? ' active' : ''));
   });
  }

  const cur = list[state.obsStaticIdx] || list[0];
  const card = el(root, 'section', null, 'card');
  el(card, 'h3', cur.title);
  el(card, 'small', cur.courseRef);
  el(card, 'p', cur.instruction);
  const done = state.obsRevealed;

  for (const ln of cur.lines) {
   if (ln.role === 'client') {
    const d = el(card, 'div', null, 'obs-line client');
    el(d, 'div', ln.name || '案主', 'obs-speaker');
    el(d, 'div', ln.text, 'obs-text');
    continue;
   }
   const picked = state.obsSelected.has(ln.id);
   let cls = 'obs-line';
   if (!done && picked) cls += ' selected';
   if (done) cls += ln.hasIssue && picked ? ' revealed-hit' : ln.hasIssue || picked ? ' revealed-miss' : ' revealed-clean';
   const b = btn(card, '', () => {
    if (state.obsRevealed) return;
    if (picked) { state.obsSelected.delete(ln.id); delete state.obsReasons[ln.id]; }
    else state.obsSelected.add(ln.id);
    render();
   }, cls);
   b.setAttribute('aria-pressed', String(picked));
   el(b, 'div', '輔導員' + (picked ? ' · 已標記' : ''), 'obs-speaker');
   el(b, 'div', ln.text, 'obs-text');
   if (cur.reasons && picked && !done) {
    const why = el(card, 'select', null, 'obs-reason');
    why.setAttribute('aria-label', '你覺得問題喺邊');
    for (const [v, t] of [['', '問題喺邊？'], ...cur.reasons.map(r => [r, r])]) {
     const o = el(why, 'option', t); o.value = v; if ((state.obsReasons[ln.id] || '') === v) o.selected = true;
    }
    why.onchange = () => { state.obsReasons[ln.id] = why.value; };
   }
   if (done) {
    const note = el(b, 'div', null, 'obs-note');
    el(note, 'div', (ln.hasIssue ? (picked ? '捉到：' : '走漏咗：') : (picked ? '呢句其實冇問題：' : '冇問題：')) + ln.tag + '。' + ln.explain);
    if (cur.reasons && ln.hasIssue && picked) {
     const mine = state.obsReasons[ln.id];
     el(note, 'div', !mine ? '你冇揀原因。' : mine === ln.reason ? '原因都啱。' : `你揀咗「${mine}」，較貼嘅係「${ln.reason}」。`);
    }
    if (ln.better) el(note, 'div', '可以改做：' + ln.better);
   }
  }

  const act = el(card, 'div', null, 'composer-actions');
  if (!done) {
   btn(act, '核對 →', () => { state.obsRevealed = true; render(); }, 'primary');
   return;
  }
  const said = cur.lines.filter(l => l.role === 'counsellor');
  const issues = said.filter(l => l.hasIssue);
  const hits = issues.filter(l => state.obsSelected.has(l.id));
  const why = cur.reasons ? `，當中 ${hits.filter(l => state.obsReasons[l.id] === l.reason).length} 個原因都啱` : '';
  el(card, 'p', `有問題嘅係 ${issues.length} 句，你捉到 ${hits.length} 句${why}。冇問題但標咗嘅有 ${said.filter(l => !l.hasIssue && state.obsSelected.has(l.id)).length} 句。`);
  if (cur.takeaway) el(card, 'p', cur.takeaway);
  btn(act, '重做呢題', () => open(state.obsStaticIdx));
 }

 function renderObserverUpload() {
  const card = el(root, 'section', null, 'card');
  el(card, 'h3', '覆盤逐字稿或 8 分鐘 Role-play 錄音');
  el(card, 'p', '支援直接貼入 Open WebUI 匯出檔（### USER / ### ASSISTANT）、「輔導員：／案主：」對話稿，或者上載同學練習錄音交由 Mac 本機 Whisper 轉文字再核對。');

  const f = el(card, 'div', null, 'filters');
  const lm = el(f, 'label', '對照派別／框架');
  const sm = el(lm, 'select');
  for (const [v, t] of [['CBT', 'CBT 五格與合作驗證'], ['PCT', 'PCT 同理與非指導'], ['SFBT', 'SFBT 資源與 5→6 尺度'], ['PD', 'PD Year 2 Observation 紅線'], ['MICROSKILLS', '通用 Ivey 微技巧'], ...FAMILY_OPTIONS]) {
   const o = el(sm, 'option', t); o.value = v; if (state.obsModality === v) o.selected = true;
  }
  sm.onchange = () => { state.obsModality = sm.value; };

  const ll = el(f, 'label', '語言');
  const sl = el(ll, 'select');
  for (const [v, t] of [['yue', '廣東話'], ['en', 'English']]) {
   const o = el(sl, 'option', t); o.value = v; if (state.obsLang === v) o.selected = true;
  }
  sl.onchange = () => { state.obsLang = sl.value; };

  let fileInput = null;
  if (state.bridge && state.bridge.whisperReady) {
   const fl = el(card, 'label', '選項 A · 上載 Role-play 錄音（.m4a / .mp3 / .wav / .webm，由 Mac 本機 Whisper 轉稿）');
   fileInput = el(fl, 'input');
   fileInput.type = 'file';
   fileInput.accept = '.m4a,.mp3,.wav,.webm,.ogg,.mp4';
  } else {
   el(card, 'small', '提示：連線 Mac mini（Tailscale）後會解鎖 8 分鐘錄音 Whisper 自動轉稿；離線時仍可於下方貼上逐字稿進行前端基本檢查。');
  }

  const tl = el(card, 'label', '選項 B · 貼上對話逐字稿（嚴禁貼入真人真實姓名或私隱資料）');
  const ta = el(tl, 'textarea');
  ta.value = state.obsTranscript;
  ta.placeholder = '例如：\n輔導員：點解你會咁緊張呀？其實唔使驚。\n案主：我都唔知點解……\n\n（亦直接支援 Open WebUI ### USER / ### ASSISTANT 格式）';
  ta.oninput = () => { state.obsTranscript = ta.value; };

  if (state.bridge) {
   const chkLbl = el(card, 'label', null, 'inline-check');
   const chk = el(chkLbl, 'input');
   chk.type = 'checkbox';
   chk.checked = state.obsUseLlm;
   chk.onchange = () => { state.obsUseLlm = chk.checked; };
   chkLbl.appendChild(document.createTextNode('本機模型睇多次規則漏咗嘅句子（每句一至兩秒，最多 40 句）'));
  }

  const act = el(card, 'div', null, 'composer-actions');
  const goBtn = btn(act, state.busy ? '分析緊…' : '開始覆盤核對 →', async () => {
   const audioFile = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;
   const text = ta.value.trim();
   if (!audioFile && !text) {
    flash('請先上載錄音檔或者貼上逐字稿。');
    return;
   }
   if (!state.bridge) {
    // Offline fallback deterministic check
    state.obsResult = {
     sessionId: null,
     transcript: text,
     debrief: runOfflineObserverCheck(text, state.obsModality)
    };
    flash('目前為離線模式，已完成前端基本微技巧核對。');
    render();
    return;
   }
   state.busy = true;
   flash(audioFile ? '正在用 Mac 本機 Whisper 轉錄錄音並核對微技巧（8 分鐘錄音約需數十秒）…' : '正在解析逐字稿並產生二分檢核表…');
   render();
   try {
    const res = await state.bridge.observeAnalyze({
     modality: state.obsModality,
     lang: state.obsLang,
     useLlm: state.obsUseLlm,
     model: state.liveConfig.model,
     transcript: text,
     audioFile
    });
    state.obsResult = {
     sessionId: res.session_id,
     transcript: res.transcript,
     debrief: res.debrief,
     lang: state.obsLang,
     redo: res.redo || [],
     lines: res.lines || [],
     notes: res.notes || {}
    };
    if (state.bridge.graderModel) state.bridge.setModel(state.bridge.graderModel, false).catch(() => {});
    flash('');
   } catch (err) {
    flash('覆盤分析失敗：' + err.message);
   } finally {
    state.busy = false;
    render();
   }
  }, 'primary');
  goBtn.disabled = state.busy;

  if (state.obsResult) {
   const out = el(root, 'section', null, 'card');
   el(out, 'h2', '觀察者覆盤結果');
   if (state.obsResult.transcript) {
    const det = el(out, 'details');
    el(det, 'summary', '檢視已解析／轉錄逐字稿');
    el(det, 'p', state.obsResult.transcript, 'pre');
   }
   renderReview(root, state.obsResult, {
    onExport: async () => {
     if (state.obsResult.sessionId && state.bridge) {
      const md = await state.bridge.exportMarkdown(state.obsResult.sessionId);
      downloadMd(`sessionlab-observe-${state.obsResult.sessionId}.md`, md);
     } else {
      const md = '# Session Lab 離線觀察覆盤\n\n' + JSON.stringify(state.obsResult.debrief.checklist, null, 2);
      downloadMd('sessionlab-observe-offline.md', md);
     }
    }
   });
  }
 }

 function runOfflineObserverCheck(raw, modality) {
  const lines = raw.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const cLines = [];
  for (const ln of lines) {
   if (/^(案主|Client|ASSISTANT)\s*[:：]/i.test(ln)) continue;
   cLines.push(ln.replace(/^(輔導員|治療師|Counsellor|Therapist|USER)\s*[:：]\s*/i, ''));
  }
  const findHit = re => {
   for (let i = 0; i < cLines.length; i++) if (re.test(cLines[i])) return { turn: i + 1, quote: cLines[i] };
   return null;
  };
  const why = findHit(/點解|為什麼|\bwhy\b/i);
  const adv = findHit(/你應該|建議你|不如你|你試下|you should/i);
  const reas = findHit(/唔使驚|唔好咁諗|睇開啲|一定會好|don't worry/i);
  const interp = findHit(/潛意識|投射|防衛機制|移情|童年創傷|unconscious|projection/i);
  const checklist = [
   { label: '有否出現「點解／Why」盤問', passed: !why, turn: why?.turn, quote: why?.quote, ref: 'Ivey Ch.5', note: why ? '偵測到點解句，易觸發防衛。' : '未見點解式盤問。' },
   { label: '有否過早畀建議', passed: !adv, turn: adv?.turn, quote: adv?.quote, ref: 'COUN200', note: adv ? '偵測到建議句式。' : '未見直接塞建議。' },
   { label: '有否空泛安慰（Reassurance）', passed: !reas, turn: reas?.turn, quote: reas?.quote, ref: 'Ivey Ch.6', note: reas ? '偵測到安慰句式。' : '未見空泛安慰。' }
  ];
  if (modality === 'PD') {
   checklist.push({ label: 'PD Year 2 紅線：有否越界做詮釋', passed: !interp, turn: interp?.turn, quote: interp?.quote, ref: '200.pdf PD Observation | Interpretation', note: interp ? '偵測到潛意識／詮釋詞彙，越過 Year 2 觀察紅線。' : '守住 Year 2 觀察邊界。' });
  }
  if (modality === 'PCT') {
   const judge = findHit(/你太|唔應該|好正常|已經好好|你錯/i);
   checklist.push({ label: 'PCT 非指導邊界：有否評價、指導或淡化主觀經驗', passed: !adv && !reas && !judge, turn: (adv || reas || judge)?.turn, quote: (adv || reas || judge)?.quote, ref: 'COUN200 L4–L5 · Rogers Core Conditions', note: (adv || reas || judge) ? '出現建議、空泛安慰或評價語氣，偏離 PCT 無條件接納與非指導立場。' : '守住 PCT 非指導與同理邊界。' });
  }
  return {
   modality,
   stats: { counsellor_turns: cLines.length, empathy_count: 0, open_q_count: 0, why_count: why ? 1 : 0, advice_count: adv ? 1 : 0, reassurance_count: reas ? 1 : 0, interpretation_count: interp ? 1 : 0 },
   checklist,
   intent_mismatches: [],
   telemetry: [],
   llm_observations: [],
   llm_used: false,
   note: '離線前端簡化核對；連線 Mac mini 後可啟用完整解析與 Whisper 錄音轉稿。'
  };
 }

 /* ============================================================
    TAB 4: PRACTICE HISTORY & AT4 PORTFOLIO EXPORT
    ============================================================ */
 function renderRemoteHistory(parent) {
  if (state.bridge) {
   const sec = el(parent, 'section', null, 'card');
   el(sec, 'h3', '對話紀錄');
   el(sec, 'small', '存喺你部 Mac，獨立於 StudyOS 同 Reflection。');
   if (!state.remoteHistory.length) {
    el(sec, 'p', '暫未有 Mac 本機自由對話或觀察者紀錄。');
   } else {
    for (const item of state.remoteHistory) {
     const row = el(sec, 'div', null, 'check-item');
     const head = el(row, 'div', null, 'check-top');
     el(head, 'div', `${{ observer: '觀察者覆盤', group: '小組' }[item.kind] || '自由對話'} · ${item.modality} · ${item.case_id}`, 'check-title');
     el(head, 'span', fmtDate(item.created_at), 'pill pill-subtle');
     el(row, 'small', `輔導員回合：${item.counsellor_turns ?? item.turns_count ?? 0} ｜ 模型：${item.model} ｜ ${item.has_debrief ? '已完成覆盤' : '未完成覆盤'}`);
     const act = el(row, 'div', null, 'bubble-actions');
     if (item.counsellor_turns) btn(act, '重講弱句', () => reopenSession(item.id), 'btn-mini');
     btn(act, '睇返對話', async e => {
      const old = row.querySelector('.pre');
      if (old) { old.remove(); return; }
      e.target.disabled = true;
      try { el(row, 'div', await state.bridge.exportMarkdown(item.id), 'pre'); }
      catch (err) { flash('讀取失敗：' + err.message); }
      finally { e.target.disabled = false; }
     }, 'btn-mini');
     btn(act, '下載 Markdown (.md)', async () => {
      try {
       const md = await state.bridge.exportMarkdown(item.id);
       downloadMd(`sessionlab-${item.id}.md`, md);
      } catch (err) {
       flash('下載失敗：' + err.message);
      }
     }, 'btn-mini');
     btn(act, '刪除', async () => {
      if (!confirm('確定刪除呢段對話紀錄？')) return;
      try {
       await state.bridge.deleteSession(item.id);
       await refreshHistory();
       flash('已刪除對話紀錄。');
       render();
      } catch (err) {
       flash('刪除失敗：' + err.message);
      }
     }, 'btn-mini btn-danger-mini');
    }
   }
  }
 }

 async function reopenSession(id) {
  try {
   const r = await state.bridge.openSession(id);
   state.liveRun = {
    sessionId: r.session_id, caseId: r.case_id, title: r.title, modality: r.modality, lang: r.lang, model: r.model,
    turnIndex: r.turns.filter(t => t.role === 'counsellor').length, turnLimit: r.turn_limit, finished: true,
    messages: r.turns.map(t => ({ name: t.name, role: t.role, turn: t.turn, text: t.text, holdSilence: !!t.hold_silence, intentTag: t.intent_tag })),
    debrief: r.debrief, redo: r.redo, lines: r.lines || [], notes: r.notes || {}, ethics: r.ethics,
    members: r.kind === 'group' ? [] : undefined
   };
   state.tab = 'live';
   try { history.replaceState(null, '', '#live'); } catch {}
   flash('');
   render();
   document.querySelector('.review')?.scrollIntoView({ block: 'start' });
  } catch (err) { flash('開唔返：' + err.message); }
 }

 function renderHistory() {
  const top = el(root, 'div', null, 'row');
  el(top, 'h1', '練習紀錄與 AT4 匯出');
  if (state.bridge) {
   btn(top, '重新整理 Mac 紀錄', async () => {
    await refreshHistory();
    render();
   });
  }

  renderRemoteHistory(root);

  const localSec = el(root, 'section', null, 'card');
  el(localSec, 'h3', '本機瀏覽器離線決策樹紀錄');
  const local = loadLocalHistory();
  if (!local.length) {
   el(localSec, 'p', '暫未有已完成嘅離線決策樹紀錄。');
  } else {
   local.forEach((rec, idx) => {
    const row = el(localSec, 'div', null, 'check-item');
    const head = el(row, 'div', null, 'check-top');
    el(head, 'div', rec.title || rec.modality, 'check-title');
    el(head, 'span', fmtDate(rec.created_at), 'pill pill-subtle');
    el(row, 'p', rec.summary || '');
    const lAct = el(row, 'div', null, 'bubble-actions');
    btn(lAct, '刪除', () => {
     const next = loadLocalHistory().filter((_, i) => i !== idx);
     try { localStorage.setItem(LOCAL_KEY, JSON.stringify(next)); } catch {}
     render();
    }, 'btn-mini btn-danger-mini');
   });
   btn(localSec, '清空瀏覽器離線紀錄', () => {
    try { localStorage.removeItem(LOCAL_KEY); } catch {}
    render();
   });
  }
 }

 /* ---------- Boot & Render ---------- */
 async function refreshHistory() {
  if (!state.bridge) return;
  try {
   const res = await state.bridge.history();
   state.remoteHistory = Array.isArray(res?.items) ? res.items : [];
  } catch {}
 }

 async function bootBridge(force = false) {
  const p = force && typeof window.sessionLabProbe === 'function'
   ? window.sessionLabProbe()
   : (window.sessionLabReady || Promise.resolve(null));
  const api = await p;
  state.bridge = api;
  if (api) {
   netEl.textContent = 'Mac 本機 · ' + api.defaultModel;
   netEl.className = 'online';
   state.liveConfig.model = api.defaultModel;
   try {
    const cRes = await api.cases();
    if (Array.isArray(cRes?.cases)) state.cases = cRes.cases;
    if (Array.isArray(cRes?.drafts)) state.drafts = cRes.drafts;
    if (Array.isArray(cRes?.intent_tags) && cRes.intent_tags.length) state.intentTags = cRes.intent_tags;
   } catch {}
   await refreshHistory();
  } else {
   netEl.textContent = '離線 · 決策樹';
   netEl.className = 'offline';
  }
 }

 let lastView = '', nextY = null;
 const tabY = {}, listY = {};
 let lastRun = '';
 function viewKey() {
  const live = state.liveRun, sw = state.swap;
  return [state.tab, state.liveSub, state.obsSub, state.obsStaticIdx, state.treeRun?.drill.id,
   live && live.sessionId + (live.debrief ? '+' : ''), sw && sw.id + (sw.review ? '+' : '')].join('|');
 }

 function render() {
  closeMic();
  const key = viewKey(), same = key === lastView;
  const run = (state.tab === 'trees' && state.treeRun) || (state.tab === 'live' && state.liveRun) || (state.tab === 'live' && state.liveSub === 'swap' && state.swap) ? state.tab : '';
  // 由清單開一題，返出嚟就返到清單原本嗰個位
  if (run && !lastRun && nextY === null) listY[run] = window.scrollY;
  const back = !run && lastRun === state.tab && nextY === null ? listY[lastRun] : undefined;
  const y = nextY ?? back ?? window.scrollY;
  nextY = null;
  lastRun = run;
  lastView = key;
  renderNav();
  root.replaceChildren();
  if (state.tab === 'trees') renderTrees();
  else if (state.tab === 'live') renderLive();
  else if (state.tab === 'observer') renderObserver();
  else renderHistory();
  // 撳完任何掣都留喺原位。內容短咗，就喺底補少少空位，唔好俾瀏覽器扯返上去
  root.style.minHeight = '';
  const gap = () => y + window.innerHeight - document.documentElement.scrollHeight;
  const short = gap();
  if (same && short > 1) {
   const pad = Math.min(short, window.innerHeight / (state.busy ? 1 : 4));
   root.style.minHeight = root.offsetHeight + pad + 'px';
   const rest = gap() - (short - pad); // 最底嗰格嘅外距會縮走，補返
   if (rest > 0) root.style.minHeight = root.offsetHeight + rest + 'px';
  }
  window.scrollTo({ top: y, behavior: 'instant' });
 }

 // Initial render immediately (never blocks offline Tier 1 on network probe!)
 render();
 bootBridge().then(() => render());
})();

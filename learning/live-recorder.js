'use strict';
/* 分段即時錄音，全站只有呢一份（script.html、shadowing.html、learning.html 共用）。
   每 30 秒一段，每段係完整獨立檔案，逐段送去 app.py 嘅 mode=live。
   未轉完嘅段會先存入 IndexedDB；中途閂頁，下次開返會自動補送。 */
(function () {
 const SEG_MS = 30000, STORE = 'segs';
 const wait = ms => new Promise(r => setTimeout(r, ms));

 let dbp = null;
 function store(mode, fn) {
  dbp = dbp || new Promise((ok, no) => {
   const r = indexedDB.open('live-recorder', 1);
   r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
   r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  return dbp.then(db => new Promise((ok, no) => {
   const t = db.transaction(STORE, mode), q = fn(t.objectStore(STORE));
   t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error);
  }));
 }

 function pickMime() {
  const list = [['audio/mp4', 'm4a'], ['audio/webm;codecs=opus', 'webm'], ['audio/webm', 'webm'], ['audio/ogg;codecs=opus', 'ogg']];
  return list.find(m => MediaRecorder.isTypeSupported(m[0])) || ['', 'webm'];
 }
 function fmt(ms) {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), p = n => String(n).padStart(2, '0');
  return (h ? h + ':' : '') + p(Math.floor(s % 3600 / 60)) + ':' + p(s % 60);
 }

 /* opts: connect() → {base,key}；lang()；model()（'turbo'；唔俾就用大）；onChange(rec)；onError(text)；onAudio(blob)（要回聽先俾）；owner（補送時認返邊一頁） */
 window.createLiveRecorder = function (opts) {
  const rec = { recording: false, paused: false, connecting: false, connected: false, note: '', segs: [], queue: [], session: '' };
  let stream = null, recorder = null, whole = null, mime = '', ext = 'webm', conn = null;
  let startedAt = 0, pausedTotal = 0, pauseBegan = 0, stoppedAt = 0, segOffset = 0, segNo = 0;
  let segTimer = null, tick = null, processing = false, saving = 0, wake = null, losing = false, held = false;
  const owner = opts.owner || 'live';
  const changed = () => opts.onChange && opts.onChange(rec);

  rec.elapsed = () => startedAt ? Math.max(0, (rec.recording ? (rec.paused ? pauseBegan : Date.now()) : stoppedAt) - startedAt - pausedTotal) : 0;
  rec.time = () => fmt(rec.elapsed());
  rec.text = stamps => rec.segs.filter(s => stamps || s.ok).map(s => (stamps ? '[' + fmt(s.offset) + '] ' : '') + s.text).join('\n\n');
  rec.failed = () => rec.segs.filter(s => s.failed).length;
  rec.busy = () => rec.recording || rec.queue.length > 0 || saving > 0;

  async function keepAwake() {
   try { if (navigator.wakeLock && rec.recording) wake = await navigator.wakeLock.request('screen'); } catch { /* 冇 wake lock 都照錄 */ }
  }
  function arm(ms) {
   clearTimeout(segTimer);
   segTimer = setTimeout(() => {
    if (!rec.recording || rec.paused) return;
    const old = recorder;
    try { segment(); } catch { arm(1000); return; }   // 開唔到新段就保住舊段，遲啲再試
    if (old && old.state !== 'inactive') old.stop();
   }, ms);
  }
  function segment() {
   const parts = [], offset = rec.elapsed(), session = rec.session, no = ++segNo, type = mime, suffix = ext;
   const r = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
   r.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
   r.onstop = async () => {
    const blob = new Blob(parts, { type: type || 'audio/webm' });
    if (blob.size >= 1000) {
     const item = { id: session + '-' + String(no).padStart(4, '0'), owner, session, offset, no, blob, ext: suffix, lang: opts.lang ? opts.lang() : 'auto', model: opts.model ? opts.model() : '', tries: 0 };
     // 先存後排隊：掉轉做嘅話，可能已經送完先寫入，下次會重複補送
     try { await store('readwrite', s => s.put({ ...item })); } catch { /* 私密模式存唔到，照送 */ }
     rec.queue.push(item);
    }
    saving--;   // 由開段計起，停咗到收齊檔之間都算忙
    if (rec.queue.length) run();
    // 系統收咗支咪（來電、換耳機）會令 recorder 自己停
    if (rec.recording && recorder === r && !rec.paused) lost();
    changed();
   };
   r.start(); saving++;
   recorder = r; segOffset = offset;
   arm(SEG_MS);
  }
  async function lost() {
   if (losing) return;
   losing = true; clearTimeout(segTimer);
   try {
    stream.getTracks().forEach(t => t.stop());
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    if (!rec.recording) { stream.getTracks().forEach(t => t.stop()); return; }
    watch(); segment(); rec.note = '支咪斷過，已自動接返';
   } catch {
    rec.stop(); rec.note = '支咪被系統收走，已停止；之前錄到嘅會照轉';
   }
   losing = false; changed();
  }
  function watch() {
   stream.getAudioTracks()[0].onended = () => {
    if (!rec.recording || rec.paused) return;
    if (recorder && recorder.state !== 'inactive') recorder.stop(); else lost();
   };
  }

  async function send(item) {
   if (!conn) conn = await opts.connect();
   const { base, key } = conn, q = key ? '?key=' + encodeURIComponent(key) : '';
   if (!item.job) {
    const fd = new FormData();
    fd.append('mode', 'live'); fd.append('lang', item.lang); fd.append('session', item.session);
    fd.append('offset', Math.floor(item.offset / 1000));
    if (item.model) fd.append('model', item.model);
    if (key) fd.append('key', key);
    fd.append('audio', item.blob, 'live-' + item.no + '.' + item.ext);
    const r = await fetch(base + '/run', { method: 'POST', body: fd }), d = await r.json().catch(() => ({}));
    if (r.status === 429) return null;
    if (!r.ok || !d.job_id) throw new Error(d.error || '失敗 HTTP ' + r.status);
    item.job = d.job_id; item.got = true;   // 斷線後接住查同一份工，唔會重複送
   }
   for (;;) {
    await wait(1200);
    const r = await fetch(base + '/status/' + item.job + q), d = await r.json().catch(() => ({}));
    if (!r.ok) { item.job = null; throw new Error(d.error || '查狀態失敗 HTTP ' + r.status); }
    if (d.state === 'done') return (d.result || '').trim();
    if (d.state === 'error') { item.job = null; throw new Error(d.error || '呢段轉唔到'); }
   }
  }
  async function drain() {
   while (rec.queue.length) {
    const item = rec.queue[0];
    let text = '', ok = true, failed = false;
    try {
     const out = await send(item);
     if (out === null) { rec.note = 'Mac 忙緊，排隊等緊'; changed(); await wait(3000); continue; }
     text = out || '（呢段冇聽到說話）'; ok = !!out;
    } catch (e) {
     const offline = e instanceof TypeError;
     if (offline) conn = null; else item.tries++;
     if (offline || item.tries < 3) {
      rec.note = offline ? '未連到 Mac，錄音留住，連返自動再送' : '呢段送唔到，重試緊';
      changed(); await wait(5000); continue;
     }
     text = '（呢段轉唔到：' + e.message + '）'; ok = false; failed = true;
    }
    rec.queue.shift(); rec.note = '';
    rec.segs.push({ offset: item.offset, text, ok, failed });
    // 送唔到 Mac 嘅先留喺瀏覽器；Mac 收過但轉唔到嘅，後端已經留喺 work/live-failed
    if (!failed || item.got) try { await store('readwrite', s => s.delete(item.id)); } catch { /* 冇存過 */ }
    changed();
   }
  }
  async function run() {
   if (processing) return;
   processing = true;
   try { await drain(); } finally { processing = false; }
   if (rec.queue.length) return run();
   changed();
   if (!rec.busy() && opts.onDone) opts.onDone(rec);
  }

  rec.start = async function () {
   if (rec.connecting || rec.recording) return;
   if (rec.busy()) { opts.onError('上一段仲轉緊，轉完先可以再錄。'); return; }
   if (!navigator.mediaDevices || !window.MediaRecorder) { opts.onError('呢個瀏覽器錄唔到音，要用 https 或 localhost 開。'); return; }
   rec.connecting = true; rec.note = ''; changed();
   try {
    conn = await opts.connect();
    const ping = await fetch(conn.base + '/status/ping' + (conn.key ? '?key=' + encodeURIComponent(conn.key) : ''));
    if (ping.status === 403) throw new Error('存取碼唔啱');
    rec.connected = true;
   } catch (e) {
    rec.connecting = false; rec.connected = false; changed();
    opts.onError(e instanceof TypeError ? '連唔到 Mac mini 伺服器，請開 Tailscale 同確認 tol 行緊。' : e.message); return;
   }
   try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
   catch { rec.connecting = false; changed(); opts.onError('用唔到咪高峰，喺瀏覽器設定俾返權限。'); return; }
   [mime, ext] = pickMime();
   rec.connecting = false; rec.recording = true; rec.paused = false;
   rec.segs = []; segNo = 0; startedAt = Date.now(); pausedTotal = 0;
   rec.session = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-');
   hold();
   try { watch(); segment(); }
   catch (e) { rec.stop(); opts.onError('開始唔到錄音：' + e.message); return; }
   whole = null;
   if (opts.onAudio) try {
    const parts = [], w = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    w.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
    w.onstop = () => opts.onAudio(new Blob(parts, { type: mime || 'audio/webm' }));
    w.start(); whole = w;
   } catch { /* 部機唔俾同時錄兩份，就冇得回聽 */ }
   clearInterval(tick); tick = setInterval(changed, 500);
   keepAwake(); changed();
  };
  rec.pause = function () {
   if (!rec.recording) return;
   if (!rec.paused) {
    rec.paused = true; pauseBegan = Date.now(); clearTimeout(segTimer);
    for (const r of [recorder, whole]) if (r && r.state === 'recording') r.pause();
   } else {
    rec.paused = false; pausedTotal += Date.now() - pauseBegan;
    for (const r of [recorder, whole]) if (r && r.state === 'paused') r.resume();
    if (recorder.state === 'inactive') lost();
    else arm(Math.max(1000, SEG_MS - (rec.elapsed() - segOffset)));
   }
   changed();
  };
  rec.stop = function () {
   if (!rec.recording) return;
   if (rec.paused) { pausedTotal += Date.now() - pauseBegan; rec.paused = false; }
   stoppedAt = Date.now(); rec.recording = false;
   clearTimeout(segTimer); clearInterval(tick);
   for (const r of [recorder, whole]) if (r && r.state !== 'inactive') r.stop();
   if (stream) stream.getTracks().forEach(t => t.stop());
   if (wake) { wake.release().catch(() => {}); wake = null; }
   changed();
  };
  rec.toggle = () => rec.recording ? rec.stop() : rec.start();
  rec.reset = function () {
   if (rec.busy()) return false;
   rec.segs = []; rec.note = ''; startedAt = 0; stoppedAt = 0; pausedTotal = 0; segNo = 0;
   changed();
   return true;
  };

  // 每個 owner 同一時間只有一個分頁揸住，避免兩個分頁重複送同一段。
  function hold() {
   if (held || !navigator.locks) return Promise.resolve(true);
   return new Promise(ok => navigator.locks.request('live-' + owner, { ifAvailable: true }, lock => {
    held = !!lock; ok(held);
    return lock ? new Promise(() => {}) : undefined;   // 呢頁開住就一直揸住
   }).catch(() => ok(false)));
  }
  // 補送上次閂頁時未轉完嘅段。
  rec.recover = async function () {
   try {
    if (!await hold()) return;
    const left = (await store('readonly', s => s.getAll())).filter(x => x.owner === owner && !rec.queue.some(q => q.id === x.id));
    if (!left.length || rec.recording) return;
    left.sort((a, b) => a.id < b.id ? -1 : 1);
    rec.session = left[left.length - 1].session;
    rec.note = '補送緊上次未轉完嘅 ' + left.length + ' 段';
    rec.queue.push(...left.map(x => ({ ...x, job: null, tries: 0 }))); changed();
    await run();
   } catch { /* 冇 IndexedDB */ }
  };

  document.addEventListener('visibilitychange', () => { if (!document.hidden) keepAwake(); });
  window.addEventListener('beforeunload', e => { if (rec.busy()) { e.preventDefault(); e.returnValue = ''; } });
  return rec;
 };
 window.liveTime = fmt;
})();

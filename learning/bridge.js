'use strict';
// Private StudyOS bridge. Activates only when Ali's own Mac (localhost or Tailscale 8444)
// responds to /studyos/health. On public GitHub Pages without Tailscale, stays silent.
(function () {
 const DEFAULT_API = 'https://alilais-mac-mini-1.tail39c003.ts.net:8444';
 function validApi(u) {
  try {
   const p = new URL(u);
   return p.protocol === 'https:' && p.hostname.endsWith('.tail39c003.ts.net');
  } catch { return false; }
 }
 const qs = new URLSearchParams(location.search);
 try {
  if (qs.get('api') && validApi(qs.get('api'))) localStorage.setItem('whisper-api', qs.get('api').replace(/\/$/, ''));
  if (qs.get('key')) localStorage.setItem('whisper-key', qs.get('key'));
 } catch {}
 if (qs.get('api') || qs.get('key')) {
  try { history.replaceState(null, '', location.pathname + location.hash); } catch {}
 }
 let stored = null, key = '';
 try { stored = localStorage.getItem('whisper-api'); key = localStorage.getItem('whisper-key') || ''; } catch {}
 const ON_MAC = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || location.hostname.endsWith('.ts.net');
 const base = ON_MAC ? '' : (stored && validApi(stored) ? stored : DEFAULT_API).replace(/\/$/, '');

 async function req(path, opts = {}, timeoutMs = 180000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  const headers = { ...(opts.headers || {}) };
  if (key) headers['X-Access-Key'] = key;
  const isFormData = typeof FormData !== 'undefined' && opts.body instanceof FormData;
  if (opts.body && !isFormData && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
  try {
   const r = await fetch(base + path, { ...opts, headers, signal: ctrl.signal });
   let data = null;
   try { data = await r.json(); } catch {}
   if (!r.ok) {
    const err = new Error(data?.error || ('HTTP ' + r.status));
    err.status = r.status;
    err.data = data;
    throw err;
   }
   return data;
  } finally {
   clearTimeout(timer);
  }
 }

 async function probe() {
  try {
   const info = await req('/studyos/health', { method: 'GET' }, 2500);
   if (!info || info.ok !== true || typeof info.scope !== 'string' || !info.scope) return null;
   let activeCourse = '';
   try { activeCourse = localStorage.getItem('studyos-course') || ''; } catch {}
   const courses = Array.isArray(info.courses) ? info.courses : [];
   if (!courses.some(c => c.id === activeCourse)) {
    activeCourse = (courses.find(c => c.due > 0) || courses.find(c => c.total > 0) || courses[0] || {}).id || '';
   }
   const api = {
    scope: info.scope,
    base, key,
    courses,
    databases: Array.isArray(info.databases) && info.databases.length ? info.databases : ['Y2S2', 'Knowledge', 'Y2S1'],
    obsidian: info.obsidian || null,
    get activeCourse() { return activeCourse; },
    setCourse(id) {
     activeCourse = id || '';
     try { localStorage.setItem('studyos-course', activeCourse); } catch {}
    },
    async refresh() {
     const fresh = await req('/studyos/health', { method: 'GET' }, 5000);
     if (fresh?.ok) {
      api.courses = Array.isArray(fresh.courses) ? fresh.courses : [];
      if (Array.isArray(fresh.databases) && fresh.databases.length) api.databases = fresh.databases;
      api.obsidian = fresh.obsidian || null;
      if (!api.courses.some(c => c.id === activeCourse)) {
       activeCourse = (api.courses.find(c => c.due > 0) || api.courses.find(c => c.total > 0) || api.courses[0] || {}).id || '';
       try { localStorage.setItem('studyos-course', activeCourse); } catch {}
      }
     }
     return api.courses;
    },
    async cards(courseId, lesson = '') {
     const p = new URLSearchParams();
     const cid = courseId !== undefined ? courseId : activeCourse;
     if (cid) p.set('course', cid);
     if (lesson) p.set('lesson', lesson);
     const q = p.toString() ? '?' + p.toString() : '';
     const res = await req('/studyos/cards' + q, { method: 'GET' }, 15000);
     if (res?.ok) {
      if (Array.isArray(res.courses)) api.courses = res.courses;
      if (Array.isArray(res.databases) && res.databases.length) api.databases = res.databases;
     }
     return res;
    },
    async upload({ database, course, files, saveToObsidian = true, study }) {
     const fd = new FormData();
     fd.append('database', String(database || '').trim());
     fd.append('course', String(course || '').trim());
     fd.append('saveToObsidian', saveToObsidian ? 'true' : 'false');
     if (typeof study === 'boolean') fd.append('study', study ? 'true' : 'false');
     for (const f of (files || [])) fd.append('files', f, f.name);
     const res = await req('/studyos/upload', { method: 'POST', body: fd }, 1800000); // 掃描 PDF 要逐頁認字
     if (res?.ok) {
      if (Array.isArray(res.courses)) api.courses = res.courses;
      if (Array.isArray(res.databases) && res.databases.length) api.databases = res.databases;
      if (res.courseId && study !== false) api.setCourse(res.courseId);
     }
     return res;
    },
    async docs(database, course) {
     return req('/studyos/docs?' + new URLSearchParams({ term: database, course }), { method: 'GET' }, 15000);
    },
    async removeDoc(id) {
     const res = await req('/studyos/docs/remove', { method: 'POST', body: JSON.stringify({ id }) }, 15000);
     if (Array.isArray(res?.courses)) api.courses = res.courses;
     return res;
    },
    async library() { return req('/studyos/library', { method: 'GET' }, 15000); },
    async indexVectors(course = '') {
     return req('/studyos/index', { method: 'POST', body: JSON.stringify(course ? { course } : {}) }, 180000);
    },
    async docText(id) { return (await req('/studyos/docs/text?id=' + encodeURIComponent(id), { method: 'GET' }, 15000)).text; },
    async docAction(action, body) {
     const res = await req('/studyos/docs/' + action, { method: 'POST', body: JSON.stringify(body) }, 180000);
     if (Array.isArray(res?.courses)) api.courses = res.courses;
     return res;
    },
    async anki(doc, body) {
     return body ? req('/studyos/anki', { method: 'POST', body: JSON.stringify({ doc, ...body }) }, 120000)
      : req('/studyos/anki?doc=' + encodeURIComponent(doc), { method: 'GET' }, 20000);
    },
    async transcript(url, lang, onStage) {
     const fd = new FormData();
     fd.append('mode', 'txt'); fd.append('lang', lang); fd.append('url', url);
     fd.append('no_pdf', '1'); fd.append('ephemeral', '1');
     const { job_id: id } = await req('/run', { method: 'POST', body: fd }, 30000);
     for (;;) {
      await new Promise(r => setTimeout(r, 1500));
      const s = await req('/status/' + id, { method: 'GET' }, 15000);
      if (s.state === 'done') return { title: s.title || '', text: s.result || '' };
      if (s.state === 'error') throw new Error(s.error || '轉稿失敗');
      if (onStage) onStage(s.stage || s.state);
     }
    },
    async twin(courseId, firstId, secondId) {
     const res = await req('/studyos/twin', {
      method: 'POST',
      body: JSON.stringify({
       course: courseId || activeCourse,
       first: firstId,
       second: secondId
      })
     }, 30000);
     return res ? res.prompt : null;
    },
    async next(lesson = '') {
     const p = new URLSearchParams();
     if (activeCourse) p.set('course', activeCourse);
     if (lesson) p.set('lesson', lesson);
     const q = p.toString() ? '?' + p.toString() : '';
     const res = await req('/studyos/next' + q, { method: 'GET' }, 10000);
     return res ? res.prompt : null;
    },
    async grade(packet) {
     return req('/studyos/grade', { method: 'POST', body: JSON.stringify(packet) }, 180000);
    },
    async submit(packet) {
     const out = await req('/studyos/submit', { method: 'POST', body: JSON.stringify(packet) }, 30000);
     api.refresh().catch(() => {});
     return out;
    },
    async analytics(opts = {}) {
     const q = new URLSearchParams();
     const cid = opts.course !== undefined ? opts.course : activeCourse;
     if (cid) q.set('course', cid);
     if (opts.term) q.set('term', opts.term);
     return req('/studyos/analytics' + (q.toString() ? '?' + q.toString() : ''), { method: 'GET' }, 15000);
    },
    async generateCase(opts = {}) {
     return req('/studyos/case/generate', {
      method: 'POST',
      body: JSON.stringify({
       course: opts.course !== undefined ? opts.course : activeCourse,
       term: opts.term || '',
       lesson: opts.lesson || '',
       level: opts.level || 2,
       card_ids: opts.cardIds || []
      })
     }, 180000);
    },
    async search(query, opts = {}) {
     const payload = {
      query,
      limit: opts.limit || 6,
      literal: !!opts.literal,
      all: !!opts.all
     };
     if (opts.term) payload.term = opts.term;
     if (opts.course !== undefined) payload.course = opts.course;
     else if (!opts.all && !opts.term) payload.course = activeCourse;
     return req('/studyos/ctx', { method: 'POST', body: JSON.stringify(payload) }, 60000);
    },
    async listReflections(limit = 30) {
     const q = '?limit=' + encodeURIComponent(limit);
     return req('/studyos/reflections' + q, { method: 'GET' }, 15000);
    },
    async saveReflection(payload) {
     return req('/studyos/reflections', { method: 'POST', body: JSON.stringify(payload || {}) }, 30000);
    },
    async deleteReflection(filename) {
     return req('/studyos/reflections/' + encodeURIComponent(filename), { method: 'DELETE' }, 15000);
    },
    async searchReflections(query, opts = {}) {
     return req('/studyos/reflections/search', {
      method: 'POST',
      body: JSON.stringify({
       query,
       limit: opts.limit || 8,
       literal: !!opts.literal
      })
     }, 60000);
    }
   };
   window.studyOSBridge = api;
   window.dispatchEvent(new CustomEvent('studyos-bridge-ready', { detail: api }));
   return api;
  } catch {
   return null;
  }
 }

 window.studyOSBridgeProbe = probe;
 probe();
})();

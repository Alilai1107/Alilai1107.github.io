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
  if (opts.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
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
    activeCourse = (courses.find(c => c.due > 0) || courses[0] || {}).id || '';
   }
   const api = {
    scope: info.scope,
    courses,
    get activeCourse() { return activeCourse; },
    setCourse(id) {
     activeCourse = id || '';
     try { localStorage.setItem('studyos-course', activeCourse); } catch {}
    },
    async refresh() {
     const fresh = await req('/studyos/health', { method: 'GET' }, 5000);
     if (fresh?.ok) api.courses = fresh.courses || [];
     return api.courses;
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
    async search(query, opts = {}) {
     return req('/studyos/ctx', {
      method: 'POST',
      body: JSON.stringify({
       query,
       course: opts.course !== undefined ? opts.course : activeCourse,
       limit: opts.limit || 5,
       literal: !!opts.literal,
       all: !!opts.all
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

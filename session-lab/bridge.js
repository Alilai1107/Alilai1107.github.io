'use strict';
// Private Session Lab bridge. Mirrors learning/bridge.js:
// Activates automatically on localhost / Tailscale 8444 when /sessionlab/health responds.
// On public GitHub Pages without Tailscale, stays silent and Tier 1 offline mode runs cleanly.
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

 async function req(path, opts = {}, timeoutMs = 120000) {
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

 async function reqText(path, timeoutMs = 30000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  const headers = {};
  if (key) headers['X-Access-Key'] = key;
  try {
   const r = await fetch(base + path, { method: 'GET', headers, signal: ctrl.signal });
   if (!r.ok) throw new Error('HTTP ' + r.status);
   return await r.text();
  } finally {
   clearTimeout(timer);
  }
 }

 async function probe() {
  try {
   const info = await req('/sessionlab/health', { method: 'GET' }, 2500);
   if (!info || info.ok !== true) return null;
   const api = {
    base,
    models: Array.isArray(info.models) ? info.models : [],
    defaultModel: info.default_model || 'qwen3.5:9b',
    whisperReady: !!info.whisper_ready,
    ttsReady: !!info.tts_ready,
    sessionsCount: info.sessions_count || 0,
    cases() { return req('/sessionlab/cases', { method: 'GET' }, 10000); },
    start(payload) { return req('/sessionlab/start', { method: 'POST', body: JSON.stringify(payload) }, 15000); },
    turn(payload) { return req('/sessionlab/turn', { method: 'POST', body: JSON.stringify(payload) }, 120000); },
    debrief(payload) { return req('/sessionlab/debrief', { method: 'POST', body: JSON.stringify(payload) }, 120000); },
    history() { return req('/sessionlab/history', { method: 'GET' }, 15000); },
    exportMarkdown(id) { return reqText('/sessionlab/export/' + encodeURIComponent(id)); },
    transcribe(blob, filename = 'turn.webm', lang = 'yue') {
     const fd = new FormData();
     fd.append('audio', blob, filename);
     fd.append('lang', lang);
     return req('/sessionlab/transcribe', { method: 'POST', body: fd }, 180000);
    },
    observeAnalyze({ modality, lang, useLlm, model, transcript, audioFile }) {
     if (audioFile) {
      const fd = new FormData();
      fd.append('modality', modality);
      fd.append('lang', lang || 'yue');
      fd.append('use_llm', useLlm ? 'true' : 'false');
      if (model) fd.append('model', model);
      fd.append('audio', audioFile, audioFile.name || 'roleplay.m4a');
      return req('/sessionlab/observe/analyze', { method: 'POST', body: fd }, 300000);
     }
     return req('/sessionlab/observe/analyze', {
      method: 'POST',
      body: JSON.stringify({ modality, lang: lang || 'yue', use_llm: !!useLlm, model, transcript })
     }, 120000);
    },
    // Reuses existing Mac mini tool/app.py /run (mode=tts -> ~/AI/bin/m) — zero extra TTS backend
    async speakClient(text, lang = 'yue') {
     const fd = new FormData();
     fd.append('mode', 'tts');
     fd.append('text', text);
     fd.append('tts_lang', lang === 'en' ? 'e' : 'c');
     const job = await req('/run', { method: 'POST', body: fd }, 30000);
     if (!job?.job_id) throw new Error('未能建立語音任務');
     const id = job.job_id;
     for (let i = 0; i < 45; i++) {
      await new Promise(res => setTimeout(res, 800));
      const st = await req('/status/' + encodeURIComponent(id), { method: 'GET' }, 10000);
      if (st.status === 'done') {
       const headers = {};
       if (key) headers['X-Access-Key'] = key;
       const audioResp = await fetch(base + '/file/' + encodeURIComponent(id) + '?inline=1', { headers });
       if (!audioResp.ok) throw new Error('讀取語音失敗');
       const blob = await audioResp.blob();
       return URL.createObjectURL(blob);
      }
      if (st.status === 'error') throw new Error(st.error || '本機語音合成失敗');
     }
     throw new Error('語音合成逾時');
    }
   };
   window.sessionLabBridge = api;
   return api;
  } catch {
   return null;
  }
 }

 window.sessionLabProbe = probe;
 window.sessionLabReady = probe();
})();

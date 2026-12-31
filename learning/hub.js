'use strict';
(()=>{
const $=id=>document.getElementById(id);
const app=$('app'),nav=$('nav'),msg=$('message'),net=$('net'),brandHome=$('brandHome');
const clip=(s,n=120)=>{const t=String(s||'').trim();return t.length>n?t.slice(0,n)+'…':t};
const uid=p=>`${p}-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
const el=(tag,attrs={},...kids)=>{
 const node=document.createElement(tag);
 for(const [k,v] of Object.entries(attrs)){
  if(v==null||v===false)continue;
  if(k==='class')node.className=v;
  else if(k==='html')node.innerHTML=v;
  else if(k.startsWith('on')&&typeof v==='function')node.addEventListener(k.slice(2),v);
  else if(k in node&&k!=='list'&&k!=='type')node[k]=v;
  else node.setAttribute(k,v===true?'':String(v));
 }
 for(const c of kids.flat()){
  if(c==null||c===false)continue;
  node.append(typeof c==='string'||typeof c==='number'?document.createTextNode(String(c)):c);
 }
 return node;
};

/* ---------- Persistent Storage (IndexedDB + localStorage) ---------- */
const DB_NAME='learning-hub-v2',STORES=['packs','attempts','drafts','pending'];
let dbPromise;
const openDb=()=>dbPromise||(dbPromise=new Promise((res,rej)=>{
 const r=indexedDB.open(DB_NAME,1);
 r.onupgradeneeded=()=>STORES.forEach(s=>{if(!r.result.objectStoreNames.contains(s))r.result.createObjectStore(s,{keyPath:'id'})});
 r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);
}));
const storeOp=async(name,mode,fn)=>{
 const db=await openDb();
 return new Promise((res,rej)=>{
  const tx=db.transaction(name,mode),req=fn(tx.objectStore(name));
  req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error);
 });
};
const all=n=>storeOp(n,'readonly',s=>s.getAll());
const put=(n,v)=>storeOp(n,'readwrite',s=>s.put(v));
const del=(n,id)=>storeOp(n,'readwrite',s=>s.delete(id));
const lsGet=(k,fb='')=>{try{const v=localStorage.getItem(k);return v==null?fb:v}catch{return fb}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const lsJson=(k,fb)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):fb}catch{return fb}};

/* ---------- Global State ---------- */
const S={
 tab:'home',
 packs:[],
 livePacks:[],
 activeId:lsGet('hub2-active',''),
 lesson:'',
 pickerOpen:false,
 attempts:[],
 drafts:[],
 pending:[],
 task:null,
 draftId:null,
 voiceLang:lsGet('hub-voice-lang','yue')
};
const dbState=Object.assign({
 view:'active',      // 'active' | 'bin'
 filterCourse:'',    // '' or 'Y2S2::PSY205'
 query:'',
 scope:'all',        // 'all' | 'term:<db>' | 'course:<courseId>'
 literal:false,
 collapsed:{}
},lsJson('hub-db-view-v2',{}));
const saveDbState=()=>lsSet('hub-db-view-v2',JSON.stringify(dbState));

let libCache=null;
let searchRes=null;
let searchLoading=false;
let indexingBusy=false;
let activeDocId=null;
let editingDocId=null;
let studyQueue=Promise.resolve();
let voiceRec=null;
let voiceBox=null;
let voiceBase='';
let voiceSettled=true;
let timerId=null;

const api=()=>window.studyOSBridge||null;
const online=()=>!!api();
const allPacks=()=>[...S.livePacks,...S.packs];
const pack=()=>allPacks().find(p=>p.id===S.activeId)||S.livePacks[0]||S.packs[0]||null;
const dueCount=p=>p?.live?Number(p.due||0):(p?.cards||[]).length;
const courseKey=(term,code)=>`${term||''}::${code||''}`;
const prettyCourse=k=>{
 const [term,...rest]=String(k||'').split('::');
 const code=rest.join('::');
 return term&&code?`${term} · ${code}`:(code||term||'未分類');
};

/* ---------- Notifications & Status ---------- */
let msgTimer=null;
function flash(text,kind=''){
 clearTimeout(msgTimer);
 msg.className=kind||'';
 msg.textContent=text||'';
 if(text&&kind!=='err')msgTimer=setTimeout(()=>{if(msg.textContent===text){msg.textContent='';msg.className=''}},4800);
}
function paintNet(){
 const a=api();
 if(a){
  net.className='status-pill online';
  net.textContent='Mac mini 已連線';
  net.title='已連線到你嘅 Mac mini 本機伺服器（tol），點擊開啟 Database';
 }else{
  net.className='status-pill offline';
  net.textContent='離線模式';
  net.title='點擊重新連線到 Mac mini 伺服器';
 }
}
net.addEventListener('click',async()=>{
 if(online()){openDbView();return;}
 net.textContent='連線中…';
 const res=window.studyOSBridgeProbe?await window.studyOSBridgeProbe():null;
 paintNet();
 if(res){flash('已連線到 Mac mini 伺服器。');await onBridgeReady();}
 else flash('連唔到 Mac mini 伺服器。請確認 Tailscale 已開，同 tol 服務運作緊。','warn');
});
brandHome.addEventListener('click',()=>{
 stopVoice();clearInterval(timerId);
 S.task=null;S.draftId=null;activeDocId=null;editingDocId=null;
 go('home');
});

/* ---------- Data Sync ---------- */
async function syncLiveCourses(force=false){
 const a=api();
 if(!a){S.livePacks=[];return;}
 if(force)await a.refresh().catch(()=>{});
 const courses=Array.isArray(a.courses)?a.courses:[];
 const byId=new Map(S.livePacks.map(p=>[p.id,p]));
 const next=[];
 for(const c of courses){
  const existing=byId.get(c.id);
  next.push({
   id:c.id,
   live:true,
   term:c.term||'',
   code:c.code||'',
   courseKey:courseKey(c.term,c.code),
   title:c.label||prettyCourse(courseKey(c.term,c.code)),
   total:Number(c.total||0),
   due:Number(c.due||0),
   blind:Number(c.blind||0),
   repair:Number(c.repair||0),
   cards:existing?.cards||[],
   lessons:existing?.lessons||[]
  });
 }
 S.livePacks=next;
 // Prefer courses with study cards enabled (>0) if activeId is empty/missing
 if(!allPacks().some(p=>p.id===S.activeId)){
  const pick=S.livePacks.find(p=>p.due>0)||S.livePacks.find(p=>p.total>0)||S.livePacks[0]||S.packs[0];
  S.activeId=pick?pick.id:'';
  lsSet('hub2-active',S.activeId);
 }
 const cur=pack();
 if(cur&&cur.live){
  a.setCourse(cur.id);
  if(force||!cur.cards.length){
   try{
    const res=await a.cards(cur.id);
    if(res?.ok&&Array.isArray(res.cards)){
     cur.cards=res.cards.map(c=>({
      id:c.id,q:c.q||'',a:c.a||'',
      source:c.source||'',lesson:c.lesson||'',
      sem:c.sem||'',sub:c.sub||'',
      due:c.due||0,rev:c.rev||0,blind:!!c.blind,repair:!!c.repair
     }));
     cur.total=cur.cards.length;
     cur.lessons=[...new Set(cur.cards.map(c=>c.lesson).filter(Boolean))];
     if(S.lesson&&!cur.lessons.includes(S.lesson))S.lesson='';
    }
   }catch{}
  }
 }
}

async function fetchLibrary(force=false){
 const a=api();
 if(!a)return null;
 if(!force&&libCache)return libCache;
 const res=await a.library();
 if(res&&res.ok)libCache=res;
 return libCache;
}

async function flushPending(){
 const a=api();
 if(!a||!S.pending.length)return;
 const keep=[];
 let sent=0;
 for(const item of S.pending){
  try{
   await a.submit(item.packet);
   await del('pending',item.id);
   sent++;
  }catch{keep.push(item);}
 }
 S.pending=keep;
 if(sent){
  flash(`已補交 ${sent} 份正式重溫紀錄。`);
  await syncLiveCourses(true);
 }
}

function setActivePack(id){
 S.activeId=id;
 S.lesson='';
 lsSet('hub2-active',id);
 const p=pack();
 if(p?.live&&api())api().setCourse(p.id);
}

/* ---------- Navigation ---------- */
const NAV_ICONS={
 home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
 db:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>',
 add:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',
 history:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v5h5"/><path d="M3.05 13A9 9 0 1 0 6 5.3L3 8"/><path d="M12 7v5l3 2"/></svg>'
};
function paintNav(){
 const focus=!!S.task;
 document.body.classList.toggle('focus-mode',focus);
 nav.hidden=focus;
 if(focus)return;
 const hasObsChange=(libCache?.docs||[]).some(d=>d.active&&d.note==='changed');
 const items=[
  ['home','溫書'],
  ['db','Database'],
  ['add','加入'],
  ['history','紀錄']
 ];
 nav.replaceChildren(...items.map(([id,label])=>{
  const badge=(id==='db'&&hasObsChange)?el('span',{class:'dot'}):null;
  return el('button',{
   type:'button',
   class:S.tab===id?'active':'',
   'aria-current':S.tab===id?'page':null,
   onclick:()=>{activeDocId=null;editingDocId=null;go(id);}
  },el('span',{html:NAV_ICONS[id]}),el('span',{},label,badge));
 }));
}

function go(tab){
 S.tab=tab;
 paintNav();
 draw();
 window.scrollTo({top:0,behavior:'instant'});
}

function openDbView(opts={}){
 S.task=null;activeDocId=null;editingDocId=null;
 dbState.view=opts.view||'active';
 if(opts.filterCourse!==undefined)dbState.filterCourse=opts.filterCourse;
 if(opts.scope!==undefined)dbState.scope=opts.scope;
 saveDbState();
 go('db');
 if(opts.focusSearch){
  setTimeout(()=>{const inp=$('db-search-input');if(inp)inp.focus();},60);
 }
}

/* ---------- Reusable Switch Component ---------- */
function makeSwitch({checked,label='',ariaLabel='',disabled=false,onChange}){
 const inp=el('input',{type:'checkbox',checked:!!checked,disabled:!!disabled,'aria-label':ariaLabel||label||'切換'});
 inp.addEventListener('change',()=>onChange&&onChange(inp.checked,inp));
 return el('label',{class:'switch-wrap',onclick:e=>e.stopPropagation()},
  label?el('span',{class:'switch-label'},label):null,
  el('span',{class:'switch'},inp,el('span',{class:'switch-track'}))
 );
}

/* ---------- Serialized Study Toggle Queue ---------- */
function queueStudyToggle(ids,on){
 const a=api();
 if(!a||!ids.length)return;
 const idSet=new Set(ids);
 if(libCache?.docs){
  for(const d of libCache.docs)if(idSet.has(d.id))d.study=!!on;
 }
 studyQueue=studyQueue.then(async()=>{
  try{
   const res=await a.docAction('study',{ids,study:!!on});
   if(res?.ok){
    await syncLiveCourses(false);
    const cur=pack();
    if(cur?.live){
     const cRes=await a.cards(cur.id).catch(()=>null);
     if(cRes?.ok&&Array.isArray(cRes.cards)){
      cur.cards=cRes.cards.map(c=>({id:c.id,q:c.q||'',a:c.a||'',source:c.source||'',lesson:c.lesson||'',sem:c.sem||'',sub:c.sub||''}));
      cur.total=cur.cards.length;
      cur.lessons=[...new Set(cur.cards.map(c=>c.lesson).filter(Boolean))];
     }
    }
   }
  }catch(e){
   flash('溫書開關儲存失敗：'+e.message,'err');
   await fetchLibrary(true).catch(()=>{});
   if(S.tab==='db')draw();
  }
 });
}

/* ---------- Cards helper ---------- */
function scopedCards(p=pack()){
 const cs=p?.cards||[];
 return S.lesson?cs.filter(c=>c.lesson===S.lesson):cs;
}
function pickRandom(arr,n=1){
 const copy=[...arr];
 for(let i=copy.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [copy[i],copy[j]]=[copy[j],copy[i]];
 }
 return copy.slice(0,n);
}

/* ================================================================
   TAB 1: HOME (溫書)
================================================================ */
function drawHome(){
 const p=pack();
 const wrap=el('div',{class:'stack'});

 // 1. Active Database / Subject Context Bar — Tapping heading opens Database!
 const courseDocs=(libCache?.docs||[]).filter(d=>d.active&&p&&d.courseId===p.id);
 const courseMissing=courseDocs.filter(d=>d.cards>0&&!d.indexed).length;
 const idxMeta=courseDocs.length
  ? (courseMissing>0?`本科有 ${courseMissing} 份未建向量`:'本科向量已就緒')
  : (online()?'已連 Mac mini':'離線模式');

 const headCard=el('div',{class:'card tight'});
 headCard.append(
  el('div',{class:'context-bar'},
   el('div',{class:'context-main'},
    el('div',{class:'eyebrow'},'現正溫書 · 點擊標題開 Database'),
    el('button',{
     type:'button',
     class:'head-btn context-title',
     onclick:()=>openDbView({filterCourse:p?.live?p.courseKey:'',view:'active'})
    },p?p.title:'未有溫書科目',el('span',{class:'chev'},'›')),
    el('div',{class:'context-meta'},
     p?`${p.cards?.length||p.total||0} 張卡`:'請喺 Database 開啟溫書開關',
     S.lesson?`· 範圍：${S.lesson}`:null,
     `· ${idxMeta}`
    )
   ),
   allPacks().length>0?el('button',{
    type:'button',
    class:'btn sm '+(S.pickerOpen?'soft':''),
    onclick:()=>{S.pickerOpen=!S.pickerOpen;draw();}
   },S.pickerOpen?'收起':'切換科目'):null
  )
 );

 if(S.pickerOpen){
  const studyPacks=allPacks();
  const dbs=[...new Set(studyPacks.map(x=>x.term||'離線題庫'))];
  const curDb=p?(p.term||'離線題庫'):(dbs[0]||'');
  const coursesInDb=studyPacks.filter(x=>(x.term||'離線題庫')===curDb);

  const dbSel=el('select',{'aria-label':'Database',onchange:async e=>{
   const nextDb=e.target.value;
   const match=studyPacks.find(x=>(x.term||'離線題庫')===nextDb&&x.total>0)||studyPacks.find(x=>(x.term||'離線題庫')===nextDb);
   if(match){setActivePack(match.id);await syncLiveCourses(false);}
   draw();
  }},...dbs.map(db=>el('option',{value:db,selected:db===curDb},db)));

  const courseSel=el('select',{'aria-label':'Course',onchange:async e=>{
   setActivePack(e.target.value);
   await syncLiveCourses(false);
   draw();
  }},...coursesInDb.map(item=>el('option',{value:item.id,selected:item.id===p?.id},
   `${item.code||item.title}${item.total?` (${item.total} 張卡)`:' (未開溫書)'}`
  )));

  const lessonList=p?.lessons||[];
  const lecSel=el('select',{'aria-label':'Lecture',onchange:e=>{
   S.lesson=e.target.value;draw();
  }},
   el('option',{value:'',selected:!S.lesson},`全部 Lecture（${lessonList.length} 份）`),
   ...lessonList.map(ls=>el('option',{value:ls,selected:S.lesson===ls},ls))
  );

  headCard.append(el('div',{class:'stack',style:'margin-top:12px;padding-top:12px;border-top:1px solid var(--line);gap:10px'},
   el('div',{class:'field',style:'margin:0'},el('label',{class:'field-label'},'Database'),dbSel),
   el('div',{class:'field',style:'margin:0'},el('label',{class:'field-label'},'Course'),courseSel),
   el('div',{class:'field',style:'margin:0'},el('label',{class:'field-label'},'Lecture'),lecSel)
  ));
 }
 wrap.append(headCard);

 // Pending official reviews or unfinished drafts
 if(S.pending.length){
  wrap.append(el('div',{class:'card tight warn-card row between'},
   el('div',{},el('b',{},`有 ${S.pending.length} 份重溫紀錄未補交`),el('div',{class:'sub',style:'margin:0'},'連返 Mac 會自動同步')),
   online()?el('button',{type:'button',class:'btn sm warn',onclick:async()=>{await flushPending();draw();}},'立即補交'):null
  ));
 }
 if(S.drafts.length){
  const d=S.drafts[S.drafts.length-1];
  wrap.append(el('div',{class:'card tight row between'},
   el('div',{style:'min-width:0;flex:1'},
    el('div',{class:'eyebrow'},'未完成草稿'),
    el('div',{style:'font-weight:700;overflow-wrap:anywhere'},clip(d.title||d.task?.topics?.join(' · ')||'練習草稿',48))
   ),
   el('div',{class:'row'},
    el('button',{type:'button',class:'btn sm soft',onclick:()=>resumeDraft(d)},'繼續'),
    el('button',{type:'button',class:'btn sm ghost',onclick:async()=>{await del('drafts',d.id);S.drafts=S.drafts.filter(x=>x.id!==d.id);draw();}},'丟棄')
   )
  ));
 }

 // 2. Primary FSRS Review Card
 const due=dueCount(p);
 const hasCards=!!(p&&(p.total>0||(p.cards&&p.cards.length>0)));
 const hero=el('div',{class:'card hero'});
 if(hasCards){
  hero.append(
   el('div',{class:'row between',style:'margin-bottom:10px'},
    el('div',{},
     el('div',{class:'eyebrow'},online()?'FSRS 間隔重複':'離線題庫'),
     el('div',{class:'big-num'},online()?`${due} 張到期`:`${p.cards.length} 張卡`)
    ),
    el('button',{
     type:'button',
     class:'btn sm',
     onclick:()=>openDbView({filterCourse:p?.live?p.courseKey:'',focusSearch:true})
    },'搜尋筆記')
   ),
   el('button',{
    type:'button',
    class:'btn primary block',
    onclick:()=>online()?startOfficialReview():startBlankPractice()
   },online()?(due>0?'開始正式重溫（FSRS）':'提前白紙重溫一題'):'開始白紙重溫')
  );
 }else{
  hero.append(
   el('h2',{},'未有已開啟溫書嘅科目'),
   el('p',{class:'sub'},online()?'去 Database 開啟任何文件或科目嘅「溫書」開關，或者去「加入」上傳講義，就會自動生成練習卡。':'未連到 Mac。請開 Tailscale，或者去「紀錄」匯入離線題庫 JSON。'),
   el('div',{class:'row'},
    el('button',{type:'button',class:'btn primary',onclick:()=>openDbView()},'打開 Database'),
    el('button',{type:'button',class:'btn',onclick:()=>go('add')},'加入講義')
   )
  );
 }
 wrap.append(hero);

 // 3. Parallel Practice Modes 01–08 (Uniform 2-col Phone / 4-col Mac Grid)
 const modes=[
  ['01','白紙重建','無提示默寫，再核對缺漏',()=>startBlankPractice()],
  ['02','概念辨析','抽兩個易混概念，找判別條件',()=>startTwinPractice()],
  ['03','講義案例','從你嘅講義實時生成陌生情境題',()=>openCaseLauncher()],
  ['04','多級壓縮','逐級壓成關鍵詞，再無提示還原',()=>startCompressPractice()],
  ['05','概念連線','跨概念搵因果、邊界同反例',()=>startConnectPractice()],
  ['06','Why Ladder','層層追問機制，唔知就存疑待查',()=>openWhyLadder()],
  ['07','Exam Arena','考試限時抽題、模擬無提示作答',()=>openExamArena()],
  ['08','輔導模擬','開啟 Session Lab 口語錄音實戰',()=>{location.href='session-lab.html';}]
 ];
 wrap.append(
  el('div',{class:'row between',style:'margin-top:4px'},
   el('h2',{style:'margin:0'},'練習模式（01–08）'),
   el('span',{class:'small muted'},p?p.title:'')
  ),
  el('div',{class:'mode-grid'},
   ...modes.map(([num,title,desc,fn])=>el('button',{
    type:'button',class:'mode-card',onclick:fn
   },
    el('span',{class:'mode-num'},num),
    el('div',{},
     el('div',{class:'mode-title'},title),
     el('div',{class:'mode-desc'},desc)
    )
   ))
  )
 );

 // 4. Companion Tools Links
 wrap.append(
  el('h2',{style:'margin:6px 0 0'},'其他工具'),
  el('div',{class:'link-grid'},
   el('a',{class:'link-chip',href:'shadowing.html'},el('span',{},'跟讀與重述'),el('span',{},'→')),
   el('a',{class:'link-chip',href:'study.html'},el('span',{},'英文讀寫'),el('span',{},'→')),
   el('a',{class:'link-chip',href:'index.html#study'},el('span',{},'讀書地圖'),el('span',{},'→')),
   el('button',{type:'button',class:'link-chip',style:'cursor:pointer',onclick:()=>openDbView({focusSearch:true})},el('span',{},'全庫語意搜尋'),el('span',{},'→'))
  )
 );

 app.replaceChildren(wrap);
}

/* ================================================================
   TAB 2: DATABASE (Active Docs + Semantic Search + Bin + Doc Detail)
================================================================ */
async function drawDatabase(){
 if(!online()){
  app.replaceChildren(el('div',{class:'card'},
   el('h1',{},'Database（需要連 Mac）'),
   el('p',{class:'sub'},'管理文件、向量索引、語意搜尋同垃圾桶需要連線到你部 Mac 嘅 StudyOS。'),
   el('button',{type:'button',class:'btn primary',onclick:async()=>{
    const res=window.studyOSBridgeProbe?await window.studyOSBridgeProbe():null;
    paintNet();
    if(res)await onBridgeReady();
    else flash('仲未連到 Mac。','warn');
   }},'重新連線')
  ));
  return;
 }

 if(!libCache){
  app.replaceChildren(el('div',{class:'card'},el('p',{class:'sub',style:'margin:0'},'載入緊 Database…')));
  try{await fetchLibrary(true);}catch(e){
   app.replaceChildren(el('div',{class:'card danger-card'},el('h2',{},'載入 Database 失敗'),el('p',{class:'sub'},e.message)));
   return;
  }
 }

 if(activeDocId){
  await drawDocDetail(activeDocId);
  return;
 }

 const docs=libCache.docs||[];
 const activeDocs=docs.filter(d=>d.active);
 const binDocs=docs.filter(d=>!d.active&&!d.old);
 const changedDocs=activeDocs.filter(d=>d.note==='changed');
 const idxStats=libCache.indexStats||null;

 const wrap=el('div',{class:'stack'});

 // Header — tapping Database resets filters
 wrap.append(el('div',{class:'row between'},
  el('button',{
   type:'button',
   class:'head-btn',
   style:'font-size:24px',
   onclick:()=>{
    dbState.view='active';
    dbState.filterCourse='';
    dbState.query='';
    searchRes=null;
    saveDbState();
    draw();
   }
  },'Database'),
  el('div',{class:'row'},
   el('button',{type:'button',class:'btn sm',onclick:async()=>{
    flash('重新載入緊 Database…');
    await fetchLibrary(true);
    await syncLiveCourses(true);
    flash('已更新。');
    draw();
   }},'更新'),
   el('button',{type:'button',class:'btn sm primary',onclick:()=>go('add')},'＋ 加入')
  )
 ));

 // Segmented Control: 文件庫 | 垃圾桶
 wrap.append(el('div',{class:'seg',role:'tablist'},
  el('button',{
   type:'button',
   class:dbState.view==='active'?'active':'',
   onclick:()=>{dbState.view='active';saveDbState();draw();}
  },`文件庫 (${activeDocs.length})`),
  el('button',{
   type:'button',
   class:dbState.view==='bin'?'active':'',
   onclick:()=>{dbState.view='bin';saveDbState();draw();}
  },`垃圾桶 (${binDocs.length})`)
 ));

 if(dbState.view==='bin'){
  drawBinView(wrap,binDocs);
  app.replaceChildren(wrap);
  return;
 }

 // Obsidian Sync Banner: edited, moved/renamed and new notes (/docs/sync)
 const vaultDiff=[[changedDocs.length,'改咗內容'],[libCache.obsidian?.moved||0,'搬咗位或者改咗名'],[libCache.obsidian?.added||0,'新加']].filter(x=>x[0]);
 if(vaultDiff.length){
  wrap.append(el('div',{class:'card tight warn-card row between'},
   el('div',{style:'min-width:0;flex:1'},
    el('b',{},'Obsidian 有改動'),
    el('div',{class:'sub',style:'margin:0'},vaultDiff.map(([n,t])=>`${n} 份${t}`).join('、'))
   ),
   el('button',{type:'button',class:'btn sm warn',onclick:async(e)=>{
    e.currentTarget.disabled=true;
    flash('同步緊 Obsidian 改動…');
    try{
     const r=await api().docAction('sync',{});
     await fetchLibrary(true);await syncLiveCourses(true);
     flash(r.skipped?.length?'有檔案入唔到：'+r.skipped.join('；'):'Obsidian 改動已同步。',r.skipped?.length?'warn':undefined);
    }catch(err){flash('同步失敗：'+err.message,'err');}
    draw();
   }},'立即同步')
  ));
 }

 // Unified Search & Embedding Index Card
 const searchCard=el('div',{class:'card tight'});
 const dbs=[...new Set([...(libCache.databases||api().databases||[]),...activeDocs.map(d=>d.term).filter(Boolean)])];
 const scopes=[
  ['all','全部 Database'],
  ...dbs.map(db=>['term:'+db,db])
 ];
 if(dbState.filterCourse){
  const matchedDoc=activeDocs.find(d=>courseKey(d.term,d.code)===dbState.filterCourse);
  const cid=matchedDoc?.courseId||S.livePacks.find(x=>x.courseKey===dbState.filterCourse)?.id;
  if(cid)scopes.push(['course:'+cid,prettyCourse(dbState.filterCourse)]);
 }

 const searchInput=el('input',{
  id:'db-search-input',
  type:'search',
  class:'input',
  value:dbState.query,
  placeholder:'搜尋概念、語意問題、或者篩選文件名…',
  oninput:e=>{
   dbState.query=e.target.value;
   saveDbState();
   renderFolderList();
  },
  onkeydown:e=>{if(e.key==='Enter'){e.preventDefault();runSemanticSearch();}}
 });

 const runSemanticSearch=async()=>{
  const q=dbState.query.trim();
  if(!q){searchRes=null;draw();return;}
  searchLoading=true;draw();
  try{
   const opts={limit:8,literal:dbState.literal};
   if(dbState.scope==='all'){opts.all=true;opts.course='';}
   else if(dbState.scope.startsWith('term:')){opts.term=dbState.scope.slice(5);opts.course='';}
   else if(dbState.scope.startsWith('course:')){opts.course=dbState.scope.slice(7);}
   else{opts.all=true;opts.course='';}
   searchRes=await api().search(q,opts);
  }catch(err){
   flash('語意搜尋失敗：'+err.message,'err');
   searchRes=null;
  }finally{
   searchLoading=false;draw();
  }
 };

 searchCard.append(
  el('div',{class:'search-input-wrap',style:'margin-bottom:8px'},
   searchInput,
   el('button',{type:'button',class:'btn primary',disabled:searchLoading,onclick:runSemanticSearch},searchLoading?'搵緊…':'搜尋')
  ),
  el('div',{class:'pill-grid',style:'margin-bottom:10px'},
   ...scopes.map(([val,lbl])=>el('button',{
    type:'button',
    class:'pill subtle '+(dbState.scope===val?'active':''),
    onclick:()=>{dbState.scope=val;saveDbState();if(searchRes&&dbState.query.trim())runSemanticSearch();else draw();}
   },lbl)),
   el('button',{
    type:'button',
    class:'pill subtle '+(dbState.literal?'active':''),
    onclick:()=>{dbState.literal=!dbState.literal;saveDbState();if(searchRes&&dbState.query.trim())runSemanticSearch();else draw();}
   },'只用字面'),
   (dbState.query||searchRes)?el('button',{
    type:'button',
    class:'pill subtle',
    onclick:()=>{dbState.query='';searchRes=null;saveDbState();draw();}
   },'清除'):null
  )
 );

 // Embedding Index Health Bar
 const idxBar=el('div',{class:'row between',style:'padding-top:8px;border-top:1px solid var(--line)'});
 const totalCards=activeDocs.reduce((n,d)=>n+Number(d.cards||0),0);
 const unindexedDocs=activeDocs.filter(d=>d.cards>0&&!d.indexed).length;
 if(idxStats){
  const ok=idxStats.missing===0;
  idxBar.append(
   el('span',{class:'badge '+(ok?'ok':'warn')},
    ok?`● 全庫語意索引完整：${idxStats.indexed}/${idxStats.total} 段（所有 Database）`:`⚠ 全庫尚有 ${idxStats.missing} 段未建索引 (${idxStats.indexed}/${idxStats.total})`
   ),
   el('button',{
    type:'button',
    class:'btn sm '+(ok?'ghost':'warn'),
    disabled:indexingBusy,
    onclick:async()=>{
     indexingBusy=true;draw();
     flash('建立緊向量索引（Embedding）…');
     try{
      const r=await api().indexVectors();
      await fetchLibrary(true);
      flash(`向量索引完成：共 ${r?.indexed??0}/${r?.total??0} 張卡已索引。`);
     }catch(err){
      if(err.status===404)flash('tol 仲行緊舊版後端，請喺 Terminal 重開 tol 即可即時建立索引。','warn');
      else flash('建立索引失敗：'+err.message,'err');
     }finally{indexingBusy=false;draw();}
    }
   },indexingBusy?'建立緊…':(ok?'重新檢查':'建立索引'))
  );
 }else{
  idxBar.append(
   el('span',{class:'badge '+(unindexedDocs?'warn':'ok')},
    unindexedDocs?`⚠ 有 ${unindexedDocs} 份文件未建向量索引`:`● 向量索引就緒（共 ${totalCards} 張卡）`
   ),
   el('span',{class:'small muted'},'qwen3-embedding')
  );
 }
 searchCard.append(idxBar);
 wrap.append(searchCard);

 // Semantic Search Results Block (exact bridge.py /ctx shape: {doc, id, topic, text, source, score, passage, match})
 if(searchRes){
  const hits=searchRes.results||[];
  const resCard=el('div',{class:'stack'});
  resCard.append(el('div',{class:'row between'},
   el('h2',{style:'margin:0'},`搜尋結果（${hits.length} 項 · ${searchRes.semantic?'語意＋字面':'純字面'}）`),
   el('button',{type:'button',class:'btn sm ghost',onclick:()=>{searchRes=null;draw();}},'收起結果')
  ));
  if(!hits.length){
   resCard.append(el('div',{class:'card tight'},el('p',{class:'sub',style:'margin:0'},'搵唔到相關片段。試吓轉去「全部 Database」或者改用其他關鍵字。')));
  }else{
   for(const h of hits){
    const matchedDoc=activeDocs.find(d=>d.id===h.doc)||activeDocs.find(d=>h.source&&h.source.includes(d.title));
    const matchLabel=h.match==='exact'?'直接提到':h.match==='both'?'直接＋語意':`語意相近${h.score?` ${Math.round(h.score*100)}%`:''}`;
    const snippet=h.passage||h.text||'';
    const fullText=h.text||'';
    const card=el('div',{class:'hit-card'},
     el('div',{class:'row between'},
      el('b',{style:'font-size:14.5px;overflow-wrap:anywhere'},h.topic||h.source||'片段'),
      el('span',{class:'badge ok'},matchLabel)
     ),
     el('div',{class:'hit-body'},clip(snippet,240)),
     el('div',{class:'small muted'},h.source||'')
    );
    if(fullText.length>240){
     card.append(el('details',{class:'acc'},
      el('summary',{},'展開整段原文'),
      el('div',{class:'acc-body hit-body',style:'padding-top:10px'},fullText)
     ));
    }
    card.append(el('div',{class:'row'},
     matchedDoc?el('button',{type:'button',class:'btn sm soft',onclick:()=>{activeDocId=matchedDoc.id;draw();}},'開文件'):null,
     el('button',{type:'button',class:'btn sm',onclick:()=>{
      startTask(Games.make('blank',[{id:h.id||uid('hit'),q:h.topic||'搜尋概念',a:fullText||snippet,source:h.source||''}]));
     }},'白紙練呢張')
    ));
    resCard.append(card);
   }
  }
  wrap.append(resCard);
 }

 // Active Documents Tree
 const folderContainer=el('div',{class:'stack'});
 wrap.append(folderContainer);

 function renderFolderList(){
  const q=dbState.query.trim().toLowerCase();
  let visible=activeDocs;
  if(dbState.filterCourse){
   visible=visible.filter(d=>courseKey(d.term,d.code)===dbState.filterCourse);
  }
  if(q){
   visible=visible.filter(d=>
    (d.title||'').toLowerCase().includes(q)||
    (d.code||'').toLowerCase().includes(q)||
    (d.term||'').toLowerCase().includes(q)
   );
  }

  const out=[];
  const ctrlRow=el('div',{class:'row between'});
  const leftCtrl=el('div',{class:'row'});
  if(dbState.filterCourse){
   leftCtrl.append(el('button',{
    type:'button',class:'pill active',
    onclick:()=>{dbState.filterCourse='';saveDbState();renderFolderList();}
   },`← 全部科目（正篩選 ${prettyCourse(dbState.filterCourse)}）`));
  }else{
   leftCtrl.append(el('span',{class:'small muted'},`共 ${visible.length} 份文件 · ${visible.filter(d=>d.study).length} 份已開溫書`));
  }
  const rightCtrl=el('div',{class:'row'});
  if(visible.length){
   const visIds=visible.map(d=>d.id);
   rightCtrl.append(
    el('button',{type:'button',class:'btn sm',onclick:()=>{
     queueStudyToggle(visIds,true);
     flash(`已將 ${visIds.length} 份文件全部開啟溫書。`);
     renderFolderList();
    }},'全部開溫書'),
    el('button',{type:'button',class:'btn sm',onclick:()=>{
     queueStudyToggle(visIds,false);
     flash(`已將 ${visIds.length} 份文件全部關閉溫書。`);
     renderFolderList();
    }},'全部關溫書')
   );
  }
  ctrlRow.append(leftCtrl,rightCtrl);
  out.push(ctrlRow);

  if(!visible.length){
   out.push(el('div',{class:'card'},
    el('p',{class:'sub',style:'margin:0'},q?'搵唔到符合文件名嘅文件。撳上面「搜尋」可以用語意搜尋內文。':'呢度暫時未有文件。')
   ));
   folderContainer.replaceChildren(...out);
   return;
  }

  const groups=new Map();
  for(const d of visible){
   const key=courseKey(d.term,d.code);
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(d);
  }

  for(const [key,list] of groups){
   const studiedCount=list.filter(d=>d.study).length;
   const allOn=studiedCount===list.length;
   const cardCount=list.reduce((n,d)=>n+Number(d.cards||0),0);
   const isCollapsed=!q&&!dbState.filterCourse&&!!dbState.collapsed[key];

   const folder=el('div',{class:'folder-card'});
   folder.append(el('div',{class:'folder-head'+(isCollapsed?' collapsed':'')},
    el('button',{
     type:'button',
     class:'folder-title-btn',
     onclick:()=>{
      dbState.collapsed[key]=!isCollapsed;
      saveDbState();
      renderFolderList();
     }
    },
     el('div',{class:'folder-name'},
      el('span',{},isCollapsed?'▸':'▾'),
      el('span',{},prettyCourse(key))
     ),
     el('div',{class:'folder-meta'},`${list.length} 份文件 · ${studiedCount}/${list.length} 溫書 · ${cardCount} 張卡`)
    ),
    makeSwitch({
     checked:allOn,
     label:'溫書',
     ariaLabel:`將 ${prettyCourse(key)} 全部切換溫書`,
     onChange:on=>{
      queueStudyToggle(list.map(d=>d.id),on);
      renderFolderList();
     }
    })
   ));

   if(!isCollapsed){
    const docList=el('div',{class:'doc-list'});
    for(const d of list){
     docList.append(el('div',{class:'doc-row'},
      el('button',{
       type:'button',
       class:'doc-main',
       onclick:()=>{activeDocId=d.id;editingDocId=null;draw();}
      },
       el('div',{class:'doc-title'},d.title),
       el('div',{class:'doc-meta'},
        el('span',{},`${d.cards||0} 張卡`),
        d.note==='same'?el('span',{},'· Obsidian'):null,
        d.note==='changed'?el('span',{class:'badge warn'},'Obsidian 有更新'):null,
        d.cards>0&&!d.indexed?el('span',{class:'badge warn'},'未建向量'):null
       )
      ),
      el('div',{class:'doc-actions'},
       makeSwitch({
        checked:!!d.study,
        ariaLabel:`切換「${d.title}」溫書`,
        onChange:on=>{
         queueStudyToggle([d.id],on);
         renderFolderList();
        }
       })
      )
     ));
    }
    folder.append(docList);
   }
   out.push(folder);
  }
  folderContainer.replaceChildren(...out);
 }

 renderFolderList();
 app.replaceChildren(wrap);
}

/* ---------- Bin View (垃圾桶) ---------- */
function drawBinView(wrap,binDocs){
 wrap.append(el('div',{class:'card tight tint row between'},
  el('div',{style:'min-width:0;flex:1'},
   el('b',{},'垃圾桶（安全暫存）'),
   el('div',{class:'sub',style:'margin:0'},'呢度嘅文件唔會出現喺溫書題庫。按「還原」可即時放返文件庫；按「永久刪除」會徹底清除 StudyOS 卡片、向量同同步檔案。')
  ),
  binDocs.length?el('button',{
   type:'button',
   class:'btn sm danger',
   onclick:async()=>{
    if(!confirm(`確定清空垃圾桶全部 ${binDocs.length} 份文件？（刪除後唔可以還原）`))return;
    flash('清空緊垃圾桶…');
    try{
     await api().docAction('purge',{ids:binDocs.map(d=>d.id),forever:true});
     await fetchLibrary(true);await syncLiveCourses(true);
     flash('已清空垃圾桶。');
    }catch(err){flash('清空失敗：'+err.message,'err');}
    draw();
   }
  },'清空垃圾桶'):null
 ));

 if(!binDocs.length){
  wrap.append(el('div',{class:'card'},el('p',{class:'sub',style:'margin:0'},'垃圾桶係空嘅。')));
  return;
 }

 const listCard=el('div',{class:'folder-card'});
 const listEl=el('div',{class:'doc-list'});
 for(const d of binDocs){
  listEl.append(el('div',{class:'doc-row',style:'align-items:flex-start;flex-direction:column;gap:10px'},
   el('div',{style:'width:100%'},
    el('div',{class:'doc-title'},d.title),
    el('div',{class:'doc-meta'},`${prettyCourse(courseKey(d.term,d.code))} · ${d.cards||0} 張卡`)
   ),
   el('div',{class:'row between',style:'width:100%'},
    el('button',{
     type:'button',class:'btn sm soft',
     onclick:async()=>{
      try{
       await api().docAction('restore',{id:d.id});
       await fetchLibrary(true);await syncLiveCourses(true);
       flash(`已還原「${d.title}」。`);
       draw();
      }catch(err){flash('還原失敗：'+err.message,'err');}
     }
    },'還原去文件庫'),
    el('button',{
     type:'button',class:'btn sm danger',
     onclick:async()=>{
      if(!confirm(`確定永久刪除「${d.title}」？刪除後唔可以還原。`))return;
      try{
       await api().docAction('purge',{ids:[d.id],forever:true});
       await fetchLibrary(true);await syncLiveCourses(true);
       flash(`已永久刪除「${d.title}」。`);
       draw();
      }catch(err){flash('永久刪除失敗：'+err.message,'err');}
     }
    },'永久刪除')
   )
  ));
 }
 listCard.append(listEl);
 wrap.append(listCard);
}

/* ---------- Document Detail Page ---------- */
async function drawDocDetail(docId){
 const docs=libCache?.docs||[];
 const d=docs.find(x=>x.id===docId);
 if(!d){activeDocId=null;draw();return;}

 app.replaceChildren(el('div',{class:'card'},el('p',{class:'sub',style:'margin:0'},'載入緊文件內容…')));
 let rawText='';
 try{rawText=await api().docText(docId);}catch(e){rawText='（讀取原文失敗：'+e.message+'）';}

 const oldVersions=docs.filter(x=>x.old&&x.term===d.term&&x.code===d.code&&x.name===d.name);
 const wrap=el('div',{class:'stack'});

 wrap.append(el('div',{class:'row between'},
  el('button',{type:'button',class:'btn sm',onclick:()=>{activeDocId=null;editingDocId=null;draw();}},'← 返回 Database'),
  el('span',{class:'badge'},prettyCourse(courseKey(d.term,d.code)))
 ));

 const headCard=el('div',{class:'card'});
 headCard.append(
  el('h1',{style:'font-size:21px;margin-bottom:8px'},d.title),
  el('div',{class:'row between',style:'padding:10px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line);margin-bottom:12px'},
   el('div',{},
    el('div',{style:'font-weight:700;font-size:14.5px'},'納入溫書（FSRS 出題）'),
    el('div',{class:'small muted'},`${d.cards||0} 張練習卡${d.note==='same'?' · 已同步 Obsidian':''}`)
   ),
   makeSwitch({
    checked:!!d.study,
    ariaLabel:'納入溫書',
    onChange:on=>{queueStudyToggle([d.id],on);flash(on?'已開啟溫書。':'已關閉溫書。');}
   })
  )
 );

 if(editingDocId===docId){
  const titleInp=el('input',{type:'text',class:'input',value:d.title});
  const ta=el('textarea',{class:'tall',value:rawText});
  headCard.append(
   el('div',{class:'field'},el('label',{class:'field-label'},'文件標題'),titleInp),
   el('div',{class:'field'},el('label',{class:'field-label'},'文件內容（儲存會自動重建切片、向量索引同同步 Obsidian）'),ta),
   el('div',{class:'row'},
    el('button',{type:'button',class:'btn primary',onclick:async(e)=>{
     e.currentTarget.disabled=true;
     flash('儲存緊修改並重建向量…');
     try{
      const res=await api().docAction('save',{id:d.id,title:titleInp.value.trim()||d.title,text:ta.value});
      await fetchLibrary(true);await syncLiveCourses(true);
      activeDocId=res?.id||d.id;
      editingDocId=null;
      flash('修改已儲存。');
      draw();
     }catch(err){flash('儲存失敗：'+err.message,'err');e.currentTarget.disabled=false;}
    }},'儲存修改'),
    el('button',{type:'button',class:'btn',onclick:()=>{editingDocId=null;draw();}},'取消')
   )
  );
 }else{
  // Clean Action Bar — NO permanent delete button here! Only safe Move to Bin.
  headCard.append(
   el('div',{class:'row',style:'margin-bottom:12px'},
    el('button',{type:'button',class:'btn primary sm',onclick:()=>{editingDocId=docId;draw();}},'修改'),
    el('button',{type:'button',class:'btn soft sm',onclick:()=>openAnkiDialog(d)},'Anki 閃卡'),
    el('button',{type:'button',class:'btn sm',onclick:()=>{
     const a=document.createElement('a');
     a.href=URL.createObjectURL(new Blob([rawText],{type:'text/markdown;charset=utf-8'}));
     a.download=(d.title||'doc').replace(/[\\/:*?"<>|]+/g,'_')+'.md';
     a.click();
     setTimeout(()=>URL.revokeObjectURL(a.href),3000);
    }},'下載 .md'),
    el('button',{
     type:'button',class:'btn sm danger',style:'margin-left:auto',
     onclick:async()=>{
      if(!confirm(`將「${d.title}」移去垃圾桶？（隨時可以喺垃圾桶還原，Obsidian 原檔會保留）`))return;
      try{
       await api().removeDoc(d.id);
       await fetchLibrary(true);await syncLiveCourses(true);
       activeDocId=null;
       flash(`已移去垃圾桶：「${d.title}」。`);
       draw();
      }catch(err){flash('移動失敗：'+err.message,'err');}
     }
    },'移去垃圾桶')
   ),
   el('div',{class:'doc-text'},rawText)
  );
 }
 wrap.append(headCard);

 if(oldVersions.length){
  wrap.append(el('details',{class:'acc'},
   el('summary',{},`修改前嘅舊版本紀錄（${oldVersions.length} 個）`),
   el('div',{class:'acc-body stack',style:'padding-top:10px'},
    ...oldVersions.map(v=>el('div',{class:'row between'},
     el('span',{class:'small muted'},`舊版 · ${v.cards||0} 張卡 · ${v.chars||0} 字`),
     el('button',{type:'button',class:'btn sm',onclick:async()=>{
      if(!confirm('要還原去呢個舊版本？'))return;
      await api().docAction('restore',{id:v.id});
      await fetchLibrary(true);await syncLiveCourses(true);
      activeDocId=v.id;flash('已還原舊版本。');draw();
     }},'還原此版')
    ))
   )
  ));
 }

 app.replaceChildren(wrap);
}

/* ---------- Anki Sub-view ---------- */
async function openAnkiDialog(d){
 const wrap=el('div',{class:'stack'});
 wrap.append(
  el('div',{class:'row between'},
   el('button',{type:'button',class:'btn sm',onclick:()=>draw()},'← 返回文件'),
   el('span',{class:'badge ok'},'Anki 閃卡')
  ),
  el('div',{class:'card'},el('h2',{},d.title),el('p',{class:'sub',style:'margin:0'},'讀取緊閃卡…'))
 );
 app.replaceChildren(wrap);
 try{
  const res=await api().anki(d.id);
  const cards=(res.cards||[]).map(c=>({...c,checked:true}));
  const profile=res.profile||'';
  const renderAnki=()=>{
   const card=el('div',{class:'card stack'});
   card.append(
    el('div',{class:'row between'},
     el('h2',{style:'margin:0'},`${d.title}（${cards.length} 張）`),
     el('span',{class:'badge '+(profile?'ok':'warn')},profile?`Anki：${profile}`:'Anki 未開')
    ),
    cards.length?el('button',{
     type:'button',class:'btn primary block',disabled:!profile,
     onclick:async(e)=>{
      const chosen=cards.filter(c=>c.checked);
      if(!chosen.length){flash('請最少揀一張卡。','warn');return;}
      e.currentTarget.disabled=true;
      flash('匯入緊去 Anki…');
      try{
       const r=await api().anki(d.id,{profile,cards:chosen.map(c=>({id:c.id,front:c.front,back:c.back}))});
       flash(`已匯入 ${r.added||0} 張到 Anki（略過重複 ${r.skipped||0} 張）。`);
      }catch(err){flash('匯入失敗：'+err.message,'err');}
      e.currentTarget.disabled=false;
     }
    },profile?`匯入已選 ${cards.filter(c=>c.checked).length} 張到 Anki`:'請先喺 Mac 開啟 Anki'):null
   );
   if(!cards.length){
    card.append(el('p',{class:'sub'},'呢份文件暫時未有切片卡片。'));
   }else{
    for(const c of cards){
     card.append(el('div',{class:'ref-box'},
      el('div',{class:'row between',style:'margin-bottom:6px'},
       el('h4',{style:'margin:0;flex:1'},c.front),
       makeSwitch({checked:c.checked,ariaLabel:'揀選此卡',onChange:on=>{c.checked=on;renderAnki();}})
      ),
      el('div',{class:'ref-body'},c.back)
     ));
    }
   }
   wrap.replaceChildren(wrap.firstChild,card);
  };
  renderAnki();
 }catch(err){
  flash('讀取 Anki 失敗：'+err.message,'err');
  draw();
 }
}

/* ================================================================
   TAB 3: ADD (加入 — 100% Phone-First Tappable Database & Subject Picker)
================================================================ */
const addForm={
 db:'',
 customDb:false,
 subject:'',
 customSubject:false,
 files:[],
 pasteTitle:'',
 pasteText:'',
 study:true,
 saveToObsidian:true,
 busy:false
};

async function drawAdd(){
 if(!online()){
  app.replaceChildren(el('div',{class:'card'},
   el('h1',{},'加入文件（需要連 Mac）'),
   el('p',{class:'sub'},'上傳檔案、寫入 Obsidian 同自動建立向量索引需要連線到 Mac StudyOS。'),
   el('button',{type:'button',class:'btn primary',onclick:async()=>{
    const r=window.studyOSBridgeProbe?await window.studyOSBridgeProbe():null;
    paintNet();if(r)await onBridgeReady();else flash('仲未連到 Mac。','warn');
   }},'重新連線')
  ));
  return;
 }

 if(!libCache)await fetchLibrary(true).catch(()=>{});
 const docs=(libCache?.docs||[]).filter(d=>d.active);
 const allDbs=[...new Set(['Y2S2','Knowledge','Y2S1',...(libCache?.databases||api().databases||[]),...docs.map(d=>d.term).filter(Boolean)])];

 if(!addForm.db){
  const cur=pack();
  addForm.db=cur?.term||allDbs[0]||'Y2S2';
  addForm.study=addForm.db.toLowerCase()!=='knowledge';
 }

 // Subjects belonging specifically to the currently chosen Database (using exact field d.code / c.code!)
 const subjectsForDb=[...new Set([
  ...docs.filter(d=>d.term===addForm.db).map(d=>d.code),
  ...(api().courses||[]).filter(c=>c.term===addForm.db).map(c=>c.code)
 ].filter(Boolean))];

 const isKnowledge=addForm.db.toLowerCase()==='knowledge';
 const obsPathEl=el('div',{class:'small muted mono'},
  isKnowledge?`Knowledge/${addForm.subject||'<主題>'}/`:`Academic/${addForm.db||'<DB>'}/${addForm.subject||'<科目>'}/`
 );
 const updateObsPreview=()=>{
  const k=addForm.db.toLowerCase()==='knowledge';
  obsPathEl.textContent=k?`Knowledge/${addForm.subject||'<主題>'}/`:`Academic/${addForm.db||'<DB>'}/${addForm.subject||'<科目>'}/`;
 };

 const wrap=el('div',{class:'stack'});
 wrap.append(el('h1',{},'加入講義 / 筆記'));

 // Card 1: Native <select> for Database & Course (Phone iOS wheel + Mac dropdown)
 const NEW_OPT='__NEW__';
 const pickCard=el('div',{class:'card stack'});

 const dbSel=el('select',{'aria-label':'Database',onchange:e=>{
  const v=e.target.value;
  if(v===NEW_OPT){
   addForm.customDb=true;addForm.db='';addForm.subject='';addForm.customSubject=true;
  }else{
   addForm.customDb=false;addForm.db=v;
   const nextSubs=[...new Set([...docs.filter(d=>d.term===v).map(d=>d.code),...(api().courses||[]).filter(c=>c.term===v).map(c=>c.code)].filter(Boolean))];
   addForm.subject=nextSubs[0]||'';
   addForm.customSubject=!nextSubs.length;
   addForm.study=v.toLowerCase()!=='knowledge';
  }
  draw();
 }},
  ...allDbs.map(db=>el('option',{value:db,selected:!addForm.customDb&&addForm.db===db},db)),
  el('option',{value:NEW_OPT,selected:addForm.customDb},'＋ 新建 Database…')
 );

 if(!addForm.customSubject&&subjectsForDb.length&&!subjectsForDb.includes(addForm.subject)){
  addForm.subject=subjectsForDb[0];
 }

 const courseSel=el('select',{'aria-label':'Course',onchange:e=>{
  const v=e.target.value;
  if(v===NEW_OPT){addForm.customSubject=true;addForm.subject='';}
  else{addForm.customSubject=false;addForm.subject=v;}
  draw();
 }},
  ...subjectsForDb.map(sub=>el('option',{value:sub,selected:!addForm.customSubject&&addForm.subject===sub},sub)),
  el('option',{value:NEW_OPT,selected:addForm.customSubject||!subjectsForDb.length},isKnowledge?'＋ 新建主題…':'＋ 新建 Course…')
 );

 const subjInput=el('input',{
  type:'text',class:'input',
  placeholder:isKnowledge?'輸入新主題名（例如 TED、Reading）':'輸入新 Course 編號（例如 PSY205、COUN210）',
  value:addForm.subject,
  oninput:e=>{addForm.subject=e.target.value.trim();updateObsPreview();}
 });

 pickCard.append(
  el('div',{class:'field'},
   el('label',{class:'field-label'},'1. Database'),
   dbSel,
   addForm.customDb?el('input',{
    type:'text',class:'input',placeholder:'輸入新 Database 名（例如 Y3S1）',
    value:addForm.db,
    oninput:e=>{addForm.db=e.target.value.trim();updateObsPreview();}
   }):null
  ),
  el('div',{class:'field'},
   el('label',{class:'field-label'},isKnowledge?'2. Course / 主題':'2. Course'),
   courseSel,
   (addForm.customSubject||!subjectsForDb.length)?subjInput:null
  )
 );
 wrap.append(pickCard);

 // Card 2: File Upload OR Smart Paste
 const contentCard=el('div',{class:'card stack'});
 const fileInput=el('input',{
  type:'file',multiple:true,accept:'.md,.txt,.pdf,text/plain,text/markdown,application/pdf',
  onchange:e=>{addForm.files=Array.from(e.target.files||[]);draw();}
 });
 contentCard.append(
  el('div',{class:'field'},
   el('div',{class:'field-label'},'3. 上傳檔案，或者直接貼入文字'),
   el('label',{class:'dropzone'+(addForm.files.length?' has-files':'')},
    fileInput,
    el('b',{},addForm.files.length?`已揀 ${addForm.files.length} 個檔案`:'點擊揀選檔案（支援 .md / .txt / .pdf）'),
    el('span',{class:'small'},addForm.files.length?addForm.files.map(f=>f.name).join('、'):'可一次過揀多份。PDF 會自動轉做 MD，掃描頁每頁要多幾秒')
   ),
   addForm.files.length?el('button',{type:'button',class:'btn sm ghost',onclick:()=>{addForm.files=[];draw();}},'清除已選檔案'):null
  ),
  el('div',{class:'field'},
   el('label',{class:'field-label'},'或者直接貼筆記（長文會自動存成 .md）'),
   el('input',{
    type:'text',class:'input',placeholder:'標題（可留空，會自動用首行）',
    value:addForm.pasteTitle,
    oninput:e=>{addForm.pasteTitle=e.target.value;}
   }),
   el('textarea',{
    placeholder:'貼上講義、重點筆記、文章原文…',
    value:addForm.pasteText,
    oninput:e=>{addForm.pasteText=e.target.value;}
   })
  )
 );
 wrap.append(contentCard);

 // Card 3: Options & Submit
 wrap.append(el('div',{class:'card stack'},
  el('div',{class:'row between nowrap'},
   el('div',{style:'min-width:0;flex:1'},
    el('div',{style:'font-weight:700;font-size:14.5px'},'納入溫書（FSRS 出題）'),
    el('div',{class:'small muted'},'Academic 預設開啟；Knowledge 預設只放資料庫搜尋')
   ),
   makeSwitch({checked:addForm.study,ariaLabel:'納入溫書',onChange:on=>{addForm.study=on;}})
  ),
  el('div',{class:'row between nowrap',style:'padding-top:10px;border-top:1px solid var(--line)'},
   el('div',{style:'min-width:0;flex:1'},
    el('div',{style:'font-weight:700;font-size:14.5px'},'同時存入 Obsidian'),
    obsPathEl
   ),
   makeSwitch({checked:addForm.saveToObsidian,ariaLabel:'同時存入 Obsidian',onChange:on=>{addForm.saveToObsidian=on;}})
  ),
  el('button',{
   type:'button',
   class:'btn primary block',
   disabled:addForm.busy,
   onclick:submitAddForm
  },addForm.busy?'處理緊切片同向量索引…':'存入 Database 並建立索引')
 ));

 app.replaceChildren(wrap);
}

async function submitAddForm(){
 const db=addForm.db.trim(),subj=addForm.subject.trim();
 if(!db){flash('請先揀或輸入 Database。','warn');return;}
 if(!subj){flash('請先揀或輸入科目／主題。','warn');return;}
 const files=[...addForm.files];
 const pasted=addForm.pasteText.trim();
 if(pasted){
  const firstLine=pasted.split(/\n/).find(l=>l.trim())||'筆記';
  const rawName=(addForm.pasteTitle.trim()||firstLine.replace(/^#+\s*/,'').slice(0,48)).replace(/[\\/:*?"<>|]+/g,' ').trim()||'note';
  const isLong=pasted.length>400||pasted.split('\n').length>8||/^#|\*\*|- /m.test(pasted);
  const ext=isLong?'.md':'.txt';
  files.push(new File([pasted+'\n'],rawName+ext,{type:isLong?'text/markdown':'text/plain'}));
 }
 if(!files.length){flash('請至少揀一個檔案或者貼入文字。','warn');return;}

 addForm.busy=true;draw();
 flash(files.some(f=>/\.pdf$/i.test(f.name))?'上傳緊，PDF 轉緊做 MD…':'上傳緊並自動建立向量索引…');
 try{
  const res=await api().upload({
   database:db,
   course:subj,
   files,
   saveToObsidian:addForm.saveToObsidian,
   study:addForm.study
  });
  addForm.files=[];addForm.pasteTitle='';addForm.pasteText='';
  await fetchLibrary(true);
  await syncLiveCourses(true);
  if(addForm.study&&res?.courseId)setActivePack(res.courseId);
  flash(`已存入 ${db} · ${subj}（新增 ${(res?.addedFiles||files).length} 份，共 ${res?.totalCards??0} 張卡）。`);
  openDbView({filterCourse:courseKey(db,subj),view:'active'});
 }catch(err){
  flash('儲存失敗：'+err.message,'err');
 }finally{
  addForm.busy=false;
  if(S.tab==='add')draw();
 }
}

/* ================================================================
   TAB 4: HISTORY & ANALYTICS (紀錄)
================================================================ */
async function drawHistory(){
 const wrap=el('div',{class:'stack'});
 wrap.append(el('h1',{},'學習紀錄與數據'));

 if(online()){
  const p=pack();
  const statHolder=el('div',{class:'card tight'},el('p',{class:'sub',style:'margin:0'},'載入緊學習統計…'));
  wrap.append(statHolder);
  api().analytics({course:p?.live?p.id:''}).then(data=>{
   if(!data?.ok)return;
   const t=data.totals||{};
   const weak=data.weak_pack||[];
   const block=el('div',{class:'stack'});
   block.append(
    el('div',{class:'row between'},
     el('h2',{style:'margin:0'},p?`${p.title} 統計`:'全庫統計'),
     el('button',{type:'button',class:'btn sm soft',onclick:()=>exportSubjectStats(p,data)},'匯出本科統計')
    ),
    el('div',{class:'stat-grid'},
     el('div',{class:'stat-box'},el('div',{class:'stat-val'},String(t.cards??p?.total??0)),el('div',{class:'stat-lbl'},'總卡片')),
     el('div',{class:'stat-box'},el('div',{class:'stat-val'},String(t.due??p?.due??0)),el('div',{class:'stat-lbl'},'今日到期')),
     el('div',{class:'stat-box'},el('div',{class:'stat-val'},String(t.events??0)),el('div',{class:'stat-lbl'},'正式作答次數')),
     el('div',{class:'stat-box'},el('div',{class:'stat-val'},t.events?Math.round((t.passed/t.events)*100)+'%':'—'),el('div',{class:'stat-lbl'},'通過率'))
    )
   );
   const weakCards=collectWeaknessCards(p,data);
   if(weakCards.length){
    block.append(el('div',{class:'card tight'},
     el('h3',{},`薄弱／需補洞卡片（${weakCards.length} 張）`),
     el('div',{class:'stack',style:'gap:8px;margin-top:8px'},
      ...weakCards.slice(0,8).map(w=>el('div',{class:'row between'},
       el('div',{style:'min-width:0;flex:1'},
        el('div',{style:'font-size:14px;font-weight:700'},w.q),
        el('div',{class:'small muted'},[w.lesson,w.reasons?.join(' · ')].filter(Boolean).join(' · '))
       ),
       el('button',{type:'button',class:'btn sm soft',onclick:()=>{
        const card=(p?.cards||[]).find(c=>c.id===w.cardId)||{id:w.cardId,q:w.q,a:w.a||'',source:w.source||''};
        startTask(Games.make('blank',[card]));
       }},'練呢張')
      ))
     )
    ));
   }else{
    block.append(el('div',{class:'card tight'},
     el('h3',{},'薄弱卡片（0 張）'),
     el('p',{class:'sub',style:'margin:4px 0 0'},'完成正式作答或標記缺漏後，薄弱卡片會自動收錄喺呢度，並包含喺「匯出本科統計」入面。')
    ));
   }
   statHolder.replaceWith(block);
  }).catch(()=>{statHolder.remove();});
 }else if(pack()){
  const p=pack();
  wrap.append(el('div',{class:'card tight row between'},
   el('div',{},el('b',{},p.title),el('div',{class:'small muted'},`${p.cards?.length||0} 張卡（離線模式）`)),
   el('button',{type:'button',class:'btn sm soft',onclick:()=>exportSubjectStats(p,null)},'匯出本科統計')
  ));
 }

 if(S.drafts.length){
  wrap.append(el('div',{class:'card'},
   el('h2',{},`未完成草稿（${S.drafts.length}）`),
   el('div',{class:'stack',style:'gap:8px'},
    ...S.drafts.map(d=>el('div',{class:'row between'},
     el('div',{style:'min-width:0;flex:1'},
      el('div',{style:'font-weight:700'},clip(d.title||d.task?.topics?.join(' · ')||'草稿',48)),
      el('div',{class:'small muted'},new Date(d.savedAt||Date.now()).toLocaleString('zh-HK'))
     ),
     el('div',{class:'row'},
      el('button',{type:'button',class:'btn sm soft',onclick:()=>resumeDraft(d)},'繼續'),
      el('button',{type:'button',class:'btn sm ghost',onclick:async()=>{await del('drafts',d.id);S.drafts=S.drafts.filter(x=>x.id!==d.id);draw();}},'刪')
     )
    ))
   )
  ));
 }

 const attCard=el('div',{class:'card'});
 attCard.append(el('div',{class:'row between',style:'margin-bottom:8px'},
  el('h2',{style:'margin:0'},`練習紀錄（${S.attempts.length}）`),
  S.attempts.length?el('button',{type:'button',class:'btn sm',onclick:exportHistory},'匯出 JSON'):null
 ));
 if(!S.attempts.length){
  attCard.append(el('p',{class:'sub',style:'margin:0'},'完成任何一次練習後，紀錄會出現喺呢度。'));
 }else{
  const list=el('div',{class:'stack',style:'gap:8px'});
  for(const a of [...S.attempts].reverse().slice(0,30)){
   list.append(el('div',{class:'ref-box',style:'margin:0'},
    el('div',{class:'row between'},
     el('b',{},clip(a.topics?.join(' · ')||a.mode,44)),
     el('span',{class:'badge ok'},`${a.mode} · ${a.label||(a.score!=null?a.score+'分':'已記')}`)
    ),
    el('div',{class:'small muted',style:'margin-top:3px'},new Date(a.at).toLocaleString('zh-HK'))
   ));
  }
  attCard.append(list);
 }
 wrap.append(attCard);

 const impInput=el('input',{type:'file',accept:'.json,application/json',onchange:async e=>{
  const f=e.target.files?.[0];if(!f)return;
  try{
   const raw=JSON.parse(await f.text());
   const normalized=window.Adapter?Adapter.readPack(raw):null;
   if(!normalized)throw Error('JSON 格式唔啱');
   normalized.id=normalized.id||uid('pack');
   await put('packs',normalized);
   S.packs=await all('packs');
   setActivePack(normalized.id);
   flash(`已匯入離線題庫「${normalized.title}」（${normalized.cards.length} 張卡）。`);
   go('home');
  }catch(err){flash('匯入失敗：'+err.message,'err');}
 }});
 wrap.append(el('details',{class:'acc'},
  el('summary',{},'離線題庫 JSON（冇連 Mac 時備用）'),
  el('div',{class:'acc-body stack',style:'padding-top:10px'},
   el('p',{class:'sub',style:'margin:0'},'如果你喺外面冇開 Tailscale，可以匯入之前備份嘅題庫 JSON。'),
   impInput
  )
 ));

 app.replaceChildren(wrap);
}

function exportHistory(){
 const blob=new Blob([JSON.stringify({exportedAt:new Date().toISOString(),attempts:S.attempts},null,2)],{type:'application/json'});
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);
 a.download='learning-lab-history.json';
 a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}

function collectWeaknessCards(p,analyticsData){
 const byId=new Map();
 const cardLookup=new Map((p?.cards||[]).map(c=>[c.id,c]));

 const upsert=(id,patch)=>{
  const key=id||patch.q||uid('weak');
  const prev=byId.get(key)||{
   cardId:id||'',q:'',a:'',lesson:'',source:'',
   blind:false,repair:false,fails:0,rule:'',reasons:[]
  };
  const reasons=new Set([...(prev.reasons||[]),...(patch.reasons||[])]);
  byId.set(key,{
   ...prev,
   ...patch,
   blind:Boolean(prev.blind||patch.blind),
   repair:Boolean(prev.repair||patch.repair),
   fails:Math.max(Number(prev.fails||0),Number(patch.fails||0)),
   reasons:[...reasons]
  });
 };

 for(const w of (analyticsData?.weak_pack||[])){
  const full=cardLookup.get(w.card_id);
  const reasons=[];
  if(w.repair)reasons.push('需補洞');
  if(w.blind)reasons.push('盲點');
  if(w.fails)reasons.push(`錯 ${w.fails} 次`);
  upsert(w.card_id,{
   cardId:w.card_id,
   q:w.q||full?.q||'',
   a:full?.a||w.excerpt||'',
   lesson:w.lesson||full?.lesson||'',
   source:w.source||full?.source||'',
   blind:!!w.blind,
   repair:!!w.repair,
   fails:Number(w.fails||0),
   rule:w.rule||'',
   reasons
  });
 }

 for(const c of (p?.cards||[])){
  if(c.blind||c.repair){
   const reasons=[];
   if(c.repair)reasons.push('需補洞');
   if(c.blind)reasons.push('盲點');
   upsert(c.id,{
    cardId:c.id,q:c.q,a:c.a||'',lesson:c.lesson||'',source:c.source||'',
    blind:!!c.blind,repair:!!c.repair,reasons
   });
  }
 }

 const cardIds=new Set((p?.cards||[]).map(c=>c.id));
 for(const a of (S.attempts||[])){
  const inSub=(p?.id&&a.packId===p.id)||(a.ids||[]).some(id=>cardIds.has(id));
  if(!inSub)continue;
  const isWeak=a.passed===false||a.verdict==='fail'||a.verdict==='partial'||(typeof a.score==='number'&&a.score<60)||!!a.gap;
  if(!isWeak)continue;
  const ids=(a.ids&&a.ids.length)?a.ids:[''];
  for(const cid of ids){
   const full=cardLookup.get(cid);
   upsert(cid||a.topics?.join(' · '),{
    cardId:cid,
    q:full?.q||a.topics?.join(' · ')||'',
    a:full?.a||'',
    lesson:full?.lesson||'',
    source:full?.source||'',
    fails:1,
    rule:a.gap||'',
    reasons:[a.gap?`缺漏：${a.gap}`:'本機練習未達標']
   });
  }
 }

 return [...byId.values()].sort((a,b)=>(Number(b.repair)-Number(a.repair))||(Number(b.blind)-Number(a.blind))||(b.fails-a.fails));
}

function exportSubjectStats(p,analyticsData){
 const day=new Date().toISOString().slice(0,10);
 const db=p?.term||'Offline';
 const course=p?.code||p?.title||'All';
 const safe=`${db}_${course}`.replace(/[^a-zA-Z0-9._-]+/g,'_');
 const cardIds=new Set((p?.cards||[]).map(c=>c.id));
 const localAttempts=(S.attempts||[]).filter(a=>{
  if(p?.id&&a.packId===p.id)return true;
  return (a.ids||[]).some(id=>cardIds.has(id));
 });
 const weaknessCards=collectWeaknessCards(p,analyticsData);
 const payload={
  exportedAt:new Date().toISOString(),
  subject:{
   id:p?.id||'',
   database:db,
   course,
   label:p?.title||course,
   totalCards:p?.total??(p?.cards?.length||0),
   dueCards:p?.due??0,
   lessons:p?.lessons||[]
  },
  weaknessCount:weaknessCards.length,
  weaknessCards,
  analytics:analyticsData?{
   totals:analyticsData.totals||{},
   calibration:analyticsData.calibration||null,
   delayed_recall:analyticsData.delayed_recall||null,
   repeated_errors:analyticsData.repeated_errors||[],
   weak_pack:analyticsData.weak_pack||[],
   rules:analyticsData.rules||[]
  }:null,
  localAttemptsCount:localAttempts.length,
  localAttempts
 };
 const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);
 a.download=`${safe}_stats_${day}.json`;
 a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),3000);
 flash(`已匯出「${p?.title||course}」統計報告（含 ${weaknessCards.length} 張薄弱卡片）。`);
}

/* ================================================================
   PRACTICE LAUNCHERS (01–07) & FOCUS ENGINE
================================================================ */
function ensureCards(){
 const p=pack(),cs=scopedCards(p);
 if(!cs.length){
  flash('目前揀緊嘅科目未有練習卡。請先喺 Database 開啟「溫書」開關。','warn');
  return null;
 }
 return {p,cs};
}

async function startOfficialReview(){
 const a=api(),p=pack();
 if(!a||!p?.live){startBlankPractice();return;}
 flash('抽取緊 FSRS 到期題目…');
 try{
  const pr=await a.next(S.lesson);
  if(!pr){
   flash('今日未有到期正式題，轉為隨機白紙練習。');
   startBlankPractice();
   return;
  }
  // Exact StudyOS prompt shape: {task, revision, mode, topics, slots, course}
  const refs=(p.cards||[]).filter(c=>pr.topics.includes(c.q)).map(c=>({title:c.q,body:c.a,source:c.source}));
  startTask({
   mode:pr.mode||'blank',
   ids:[pr.task],
   topics:pr.topics||[],
   slots:pr.slots||null,
   refs,
   official:true,
   officialTask:pr.task,
   officialRev:pr.revision,
   attemptId:uid('att')
  });
  flash('');
 }catch(err){flash('攞唔到題目：'+err.message,'err');}
}

function startBlankPractice(){
 const ok=ensureCards();if(!ok)return;
 const [c]=pickRandom(ok.cs,1);
 startTask(Games.make('blank',[c]));
}

async function startTwinPractice(){
 const ok=ensureCards();if(!ok)return;
 if(ok.cs.length<2){flash('需要至少 2 張卡先可以做概念辨析。','warn');return;}
 const [c1,c2]=pickRandom(ok.cs,2);
 if(online()&&ok.p.live){
  flash('配對緊兩個概念…');
  try{
   const pr=await api().twin(ok.p.id,c1.id,c2.id);
   if(pr&&pr.task){
    startTask({
     mode:'twin',
     ids:[pr.task],
     topics:pr.topics||[c1.q,c2.q],
     slots:pr.slots||null,
     refs:[{title:c1.q,body:c1.a,source:c1.source},{title:c2.q,body:c2.a,source:c2.source}],
     official:true,
     officialTask:pr.task,
     officialRev:pr.revision,
     attemptId:uid('att')
    });
    flash('');
    return;
   }
  }catch{}
 }
 startTask(Games.twin(c1,c2));
}

/* 03 講義案例 — 100% Grounded in Real Database, ZERO hardcoded fake examples! */
function openCaseLauncher(){
 if(!online()){
  flash('講義案例需要連線到本機 Mac AI（9B）即時由你嘅講義出題。','warn');
  return;
 }
 let level=2;
 let pickedPackId=pack()?.id||allPacks()[0]?.id||'';
 let pickedLesson=S.lesson;
 let busy=false;

 const render=()=>{
  const studyPacks=allPacks();
  const cur=studyPacks.find(x=>x.id===pickedPackId)||studyPacks[0]||null;
  const dbs=[...new Set(studyPacks.map(x=>x.term||'離線題庫'))];
  const curDb=cur?(cur.term||'離線題庫'):(dbs[0]||'');
  const coursesInDb=studyPacks.filter(x=>(x.term||'離線題庫')===curDb);
  const lessons=cur?.lessons||[];
  if(pickedLesson&&!lessons.includes(pickedLesson))pickedLesson='';

  const targetVar=cur
   ?(pickedLesson?`${cur.title} · ${pickedLesson}`:cur.title)
   :'已選講義';

  const dbSel=el('select',{'aria-label':'Database',onchange:async e=>{
   const nextDb=e.target.value;
   const match=studyPacks.find(x=>(x.term||'離線題庫')===nextDb&&x.total>0)||studyPacks.find(x=>(x.term||'離線題庫')===nextDb);
   if(match){
    pickedPackId=match.id;
    pickedLesson='';
    setActivePack(match.id);
    await syncLiveCourses(false);
   }
   render();
  }},...dbs.map(db=>el('option',{value:db,selected:db===curDb},db)));

  const courseSel=el('select',{'aria-label':'Course',onchange:async e=>{
   pickedPackId=e.target.value;
   pickedLesson='';
   setActivePack(pickedPackId);
   await syncLiveCourses(false);
   render();
  }},...coursesInDb.map(item=>el('option',{value:item.id,selected:item.id===cur?.id},
   `${item.code||item.title}${item.total?` (${item.total} 張卡)`:' (未開溫書)'}`
  )));

  const lecSel=el('select',{'aria-label':'Lecture',onchange:e=>{
   pickedLesson=e.target.value;
   S.lesson=pickedLesson;
   render();
  }},
   el('option',{value:'',selected:!pickedLesson},`全部 Lecture（${lessons.length} 份）`),
   ...lessons.map(ls=>el('option',{value:ls,selected:pickedLesson===ls},ls))
  );

  const wrap=el('div',{class:'stack'});
  wrap.append(
   el('div',{class:'row between'},
    el('button',{type:'button',class:'btn sm',onclick:()=>go('home')},'← 返回'),
    el('span',{class:'badge ok'},'03 講義案例')
   ),
   el('div',{class:'card stack'},
    el('h1',{style:'font-size:21px'},'講義實時出案例'),
    el('p',{class:'sub'},`會直接從「${targetVar}」自動生成嘅講義卡片抽概念，由本機 AI 即場寫一個未見過嘅新情境。`),
    el('div',{class:'field'},el('label',{class:'field-label'},'Database'),dbSel),
    el('div',{class:'field'},el('label',{class:'field-label'},'Course'),courseSel),
    el('div',{class:'field'},el('label',{class:'field-label'},'Lecture'),lecSel),
    el('div',{class:'field'},
     el('div',{class:'field-label'},'揀題型深度'),
     el('div',{class:'pill-grid'},
      ...[1,2,3,4,5].map(lv=>el('button',{
       type:'button',class:'pill '+(level===lv?'active':''),
       onclick:()=>{level=lv;render();}
      },Games.levels[lv]))
     )
    ),
    el('button',{
     type:'button',class:'btn primary block',disabled:busy||!cur||!cur.total,
     onclick:async()=>{
      busy=true;render();
      flash(`本機 AI 寫緊「${Games.levels[level]}」新案例（大約 10–25 秒）…`);
      try{
       const res=await api().generateCase({course:cur.id,term:cur.term||'',lesson:pickedLesson,level});
       const g=res?.draft;
       if(!res?.ok||!g)throw Error(res?.error||'生成失敗');
       const refs=(g.refs||[]).map(r=>({title:r.topic||'',body:r.excerpt||'',source:r.source||''}));
       const rubricText=[...(g.rubric||[]).map((x,i)=>`${i+1}. ${x}`),g.boundary?`邊界提醒：${g.boundary}`:''].filter(Boolean).join('\n');
       startTask({
        mode:'case',
        level:g.level||level,
        ids:(g.refs||[]).map(r=>r.id),
        topics:[g.title||'講義案例'],
        refs,
        scene:[g.scene,g.question?`問題：${g.question}`:''].filter(Boolean).join('\n\n'),
        rubric:rubricText
       });
       flash('');
      }catch(err){
       flash('生成案例失敗：'+err.message,'err');
       busy=false;render();
      }
     }
    },busy?'AI 寫緊案例…':(!cur||!cur.total?'呢個 Course 未開溫書卡片':`由已選講義生成「${Games.levels[level]}」案例`))
   )
  );
  app.replaceChildren(wrap);
 };
 render();
}

function startCompressPractice(){
 const ok=ensureCards();if(!ok)return;
 const [c]=pickRandom(ok.cs,1);
 let step=1;
 const notes=['','',''];
 const render=()=>{
  const wrap=el('div',{class:'stack'});
  wrap.append(
   el('div',{class:'row between'},
    el('button',{type:'button',class:'btn sm',onclick:()=>go('home')},'← 退出'),
    el('span',{class:'badge ok'},`04 多級壓縮 · 第 ${step}/4 步`)
   )
  );
  const card=el('div',{class:'card stack'});
  if(step<4){
   const limits=['用 50 字內濃縮核心意思','再壓成 15 字內一句話','只留 3 個關鍵提示詞'];
   card.append(
    el('h2',{},c.q),
    step===1?el('div',{class:'ref-box'},el('div',{class:'ref-body'},c.a)):el('div',{class:'ref-box'},el('div',{class:'eyebrow'},'上一級壓縮'),el('div',{class:'ref-body'},notes[step-2])),
    el('div',{class:'field'},
     el('label',{class:'field-label'},limits[step-1]),
     el('textarea',{value:notes[step-1],placeholder:'寫低你嘅濃縮版本…',oninput:e=>{notes[step-1]=e.target.value;}})
    ),
    el('button',{type:'button',class:'btn primary block',onclick:()=>{
     if(!notes[step-1].trim()){flash('先寫低濃縮版本。','warn');return;}
     step++;render();
    }},step<3?'壓去下一級':'收起原文，開始還原')
   );
  }else{
   startTask(Games.make('compress',[c],{scene:'你嘅 3 個關鍵詞：'+notes[2]}));
   return;
  }
  wrap.append(card);
  app.replaceChildren(wrap);
 };
 render();
}

function startConnectPractice(){
 const ok=ensureCards();if(!ok)return;
 if(ok.cs.length<2){flash('需要至少 2 張卡先可以做概念連線。','warn');return;}
 const pair=pickRandom(ok.cs,2);
 startTask(Games.make('connect',pair));
}

function openWhyLadder(){
 const ok=ensureCards();if(!ok)return;
 const [c]=pickRandom(ok.cs,1);
 const dirs=['成因（點解會出現？）','機制（中間點運作？）','條件（幾時會失效？）','反例（有冇例外？）'];
 let dir=dirs[0];
 const chain=[];
 const parking=lsJson('hub-parking-v1',[]);

 const render=()=>{
  const wrap=el('div',{class:'stack'});
  wrap.append(
   el('div',{class:'row between'},
    el('button',{type:'button',class:'btn sm',onclick:()=>go('home')},'← 返回'),
    el('span',{class:'badge ok'},'06 Why Ladder')
   ),
   el('div',{class:'card stack'},
    el('div',{class:'eyebrow'},'起點概念'),
    el('h2',{style:'margin:0'},c.q),
    el('div',{class:'pill-grid'},
     ...dirs.map(d=>el('button',{type:'button',class:'pill subtle '+(dir===d?'active':''),onclick:()=>{dir=d;render();}},d))
    ),
    chain.length?el('div',{class:'stack',style:'gap:6px'},
     ...chain.map((step,i)=>el('div',{class:'ref-box',style:'margin:0'},
      el('div',{class:'small muted'},`第 ${i+1} 層 · ${step.dir}`),
      el('div',{class:'ref-body'},step.text)
     ))
    ):null,
    (()=>{
     const ta=el('textarea',{placeholder:'追問落去：解釋點解，或者寫低你唔肯定嘅地方…'});
     return el('div',{class:'stack'},
      ta,
      el('div',{class:'row'},
       el('button',{type:'button',class:'btn primary',onclick:()=>{
        if(!ta.value.trim())return;
        chain.push({dir,text:ta.value.trim()});render();
       }},'追問下一層'),
       el('button',{type:'button',class:'btn warn',onclick:()=>{
        const q=ta.value.trim()||`${c.q}（${dir}）`;
        parking.unshift({q,at:Date.now()});
        lsSet('hub-parking-v1',JSON.stringify(parking.slice(0,30)));
        flash('已存入「待查問題」。');render();
       }},'唔識，存疑待查'),
       chain.length?el('button',{type:'button',class:'btn soft',onclick:()=>{
        startTask(Games.make('why',[c],{scene:chain.map((x,i)=>`L${i+1} ${x.text}`).join('\n')}));
       }},'收斂作答'):null
      )
     );
    })()
   )
  );
  if(parking.length){
   wrap.append(el('div',{class:'card tight'},
    el('h3',{},`待查問題（${parking.length}）`),
    ...parking.slice(0,6).map((item,idx)=>el('div',{class:'row between',style:'padding:6px 0;border-bottom:1px solid var(--line)'},
     el('span',{class:'small',style:'flex:1;min-width:0'},item.q),
     el('button',{type:'button',class:'btn sm ghost',onclick:()=>{
      parking.splice(idx,1);lsSet('hub-parking-v1',JSON.stringify(parking));render();
     }},'解決')
    ))
   ));
  }
  app.replaceChildren(wrap);
 };
 render();
}

function openExamArena(){
 const ok=ensureCards();if(!ok)return;
 const cfg=lsJson('hub-exam-config-v1',{minutes:15,count:3});
 const wrap=el('div',{class:'stack'});
 const minInp=el('input',{type:'number',class:'input',min:3,max:120,value:cfg.minutes});
 const cntInp=el('input',{type:'number',class:'input',min:1,max:10,value:cfg.count});
 wrap.append(
  el('div',{class:'row between'},
   el('button',{type:'button',class:'btn sm',onclick:()=>go('home')},'← 返回'),
   el('span',{class:'badge ok'},'07 Exam Arena')
  ),
  el('div',{class:'card stack'},
   el('h1',{style:'font-size:21px'},'限時模擬作答'),
   el('p',{class:'sub'},`從「${ok.p.title}」隨機抽題，倒數計時無提示作答。`),
   el('div',{class:'field'},el('label',{class:'field-label'},'限時（分鐘）'),minInp),
   el('div',{class:'field'},el('label',{class:'field-label'},'題數'),cntInp),
   el('button',{type:'button',class:'btn primary block',onclick:()=>{
    const minutes=Math.max(3,Math.min(120,Number(minInp.value)||15));
    const count=Math.max(1,Math.min(ok.cs.length,Number(cntInp.value)||3));
    lsSet('hub-exam-config-v1',JSON.stringify({minutes,count}));
    const picked=pickRandom(ok.cs,count);
    startTask(Games.make('blank',picked,{examSeconds:minutes*60}));
   }},'開始限時模擬')
  )
 );
 app.replaceChildren(wrap);
}

/* ================================================================
   FOCUS SESSION ENGINE (Active Question -> Voice -> Grade -> Submit)
================================================================ */
function startTask(task,extra={}){
 stopVoice();clearInterval(timerId);
 const flds=task.slots&&task.slots.length?task.slots:Games.fields(task);
 S.task={
  ...task,
  ...extra,
  slots:flds,
  answers:extra.answers||flds.map(()=>''),
  confidence:extra.confidence??70,
  startedAt:Date.now(),
  stage:'answer',
  aiGrade:null,
  confirmed:null,
  selfScore:null,
  gapRef:'',
  gapIssue:'',
  gapTrigger:''
 };
 S.draftId=extra.draftId||null;
 paintNav();
 drawTask();
 window.scrollTo({top:0,behavior:'instant'});
}

function resumeDraft(d){
 startTask(d.task,{answers:d.answers,draftId:d.id});
}

function stopVoice(){
 try{if(voiceRec&&voiceRec.recording)voiceRec.toggle();}catch{}
 voiceBox=null;
}

function ensureVoice(){
 if(voiceRec||!window.createLiveRecorder)return voiceRec;
 voiceRec=window.createLiveRecorder({
  owner:'hub',
  lang:()=>S.voiceLang,
  async connect(){
   const a=api()||(window.studyOSBridgeProbe?await window.studyOSBridgeProbe():null);
   if(!a)throw Error('連唔到 Mac 語音轉寫服務。');
   return {base:a.base,key:a.key};
  },
  onError:t=>flash(t,'warn'),
  onChange:()=>{
   const text=voiceRec.text();
   if(voiceBox&&text){
    const combined=[voiceBase,text].filter(Boolean).join('\n');
    if(voiceRec.busy()||!voiceSettled){
     voiceBox.value=combined;
     voiceBox.dispatchEvent(new Event('input'));
    }
    voiceSettled=!voiceRec.busy();
   }
   const btn=$('voice-rec-btn'),clk=$('voice-clock');
   if(btn){
    btn.className='btn sm '+(voiceRec.recording?'rec-live':'soft');
    btn.textContent=voiceRec.connecting?'連接 Mac mini…':voiceRec.recording?'停止錄音':'語音作答';
   }
   if(clk){
    clk.textContent=voiceRec.recording
     ? `已連 Mac mini · ${voiceRec.time()}`
     : voiceRec.busy()?`轉寫緊 · ${voiceRec.time()}`:'';
   }
  }
 });
 return voiceRec;
}

function drawTask(){
 const t=S.task;
 if(!t){draw();return;}
 if(t.stage==='grade'){drawGradeStage();return;}

 const wrap=el('div',{class:'stack'});
 const clockEl=el('span',{class:'badge ok mono',id:'exam-clock'});

 wrap.append(el('div',{class:'row between'},
  el('button',{type:'button',class:'btn sm',onclick:async()=>{
   stopVoice();clearInterval(timerId);
   if(t.answers.some(x=>x.trim())){
    const draft={id:S.draftId||uid('draft'),title:t.topics.join(' · '),task:t,answers:t.answers,savedAt:Date.now()};
    await put('drafts',draft);
    S.drafts=await all('drafts');
    flash('已自動儲存為草稿。');
   }
   S.task=null;paintNav();draw();
  }},'← 暫停退出'),
  el('div',{class:'row'},
   t.examSeconds?clockEl:null,
   el('span',{class:'badge'},t.official?'正式重溫':t.mode)
  )
 ));

 if(t.examSeconds){
  let left=t.examSeconds;
  const fmt=s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
  clockEl.textContent=fmt(left);
  clearInterval(timerId);
  timerId=setInterval(()=>{
   left=Math.max(0,left-1);
   const c=$('exam-clock');if(c)c.textContent=fmt(left);
   if(left<=0){clearInterval(timerId);flash('時間到，請交卷核對。','warn');}
  },1000);
 }

 const qCard=el('div',{class:'card stack'});
 qCard.append(
  el('div',{class:'eyebrow'},t.level?Games.levels[t.level]:'無提示提取'),
  el('h1',{style:'font-size:21px;margin:0'},t.topics.join('  vs  '))
 );
 if(t.scene)qCard.append(el('div',{class:'ref-box'},el('div',{class:'ref-body'},t.scene)));
 if(t.change)qCard.append(el('div',{class:'ref-box'},el('div',{class:'eyebrow'},'條件改變'),el('div',{class:'ref-body'},t.change)));
 wrap.append(qCard);

 let activeTa=null;
 if(online()&&window.createLiveRecorder){
  ensureVoice();
  const langSel=el('select',{
   style:'width:auto;min-height:34px;padding:4px 10px;font-size:13px',
   onchange:e=>{S.voiceLang=e.target.value;lsSet('hub-voice-lang',S.voiceLang);}
  },
   el('option',{value:'yue',selected:S.voiceLang==='yue'},'廣東話'),
   el('option',{value:'en',selected:S.voiceLang==='en'},'English'),
   el('option',{value:'auto',selected:S.voiceLang==='auto'},'自動')
  );
  wrap.append(el('div',{class:'voice-bar'},
   el('button',{
    id:'voice-rec-btn',type:'button',class:'btn sm soft',
    onclick:()=>{
     const r=ensureVoice();
     if(!r.recording){
      voiceBox=activeTa||app.querySelector('textarea');
      voiceBase=voiceBox?voiceBox.value.trim():'';
      voiceSettled=false;
     }
     r.toggle();
    }
   },'語音作答'),
   langSel,
   el('span',{id:'voice-clock',class:'voice-clock'})
  ));
 }

 const formCard=el('div',{class:'card stack'});
 t.slots.forEach((lbl,idx)=>{
  const ta=el('textarea',{
   placeholder:'用自己說話寫低答案…',
   value:t.answers[idx]||'',
   onfocus:()=>{activeTa=ta;},
   oninput:e=>{t.answers[idx]=e.target.value;}
  });
  if(idx===0)activeTa=ta;
  formCard.append(el('div',{class:'field'},el('label',{class:'field-label'},lbl),ta));
 });

 // Confidence slider for official FSRS calibration
 if(t.official){
  const confLbl=el('b',{},`${t.confidence}%`);
  formCard.append(el('div',{class:'field'},
   el('div',{class:'row between'},el('label',{class:'field-label'},'答完前嘅把握度（用於校準信心）'),confLbl),
   el('input',{type:'range',min:0,max:100,step:5,value:t.confidence,style:'width:100%;accent-color:var(--brand)',oninput:e=>{t.confidence=Number(e.target.value);confLbl.textContent=t.confidence+'%';}})
  ));
 }
 wrap.append(formCard);

 const dock=el('div',{class:'dock'},
  el('div',{class:'dock-inner'},
   el('button',{type:'button',class:'btn',onclick:()=>{
    stopVoice();clearInterval(timerId);
    if(!t.answers.some(x=>x.trim()))t.answers[0]='（唔識）';
    t.confirmed=false;t.selfScore=1;t.stage='grade';
    drawTask();
    if(t.official&&online())runOfficialGrade();
   }},'唔識，直接睇答案'),
   el('button',{type:'button',class:'btn primary',onclick:()=>{
    stopVoice();clearInterval(timerId);
    t.stage='grade';
    drawTask();
    if(t.official&&online())runOfficialGrade();
   }},'完成作答，去核對')
  )
 );

 app.replaceChildren(wrap,dock);
}

async function runOfficialGrade(){
 const t=S.task;
 if(!t||!t.official||t.aiGrade)return;
 const answer=t.answers.map(x=>x.trim()).filter(Boolean).join('\n\n')||'（未作答）';
 flash('本機 AI 核對緊你嘅答案…');
 try{
  const res=await api().grade({
   task:t.officialTask,
   revision:t.officialRev,
   attemptId:t.attemptId,
   answer,
   confidence:Math.round(Number(t.confidence)||50)
  });
  t.aiGrade=res;
  if(Array.isArray(res.sources)&&res.sources.length){
   t.refs=res.sources.map(s=>({ref:s.ref,title:s.topic,body:s.text,source:s.source}));
   if(!t.gapRef)t.gapRef=res.sources[0].ref;
  }
  if(Array.isArray(res.gaps)&&res.gaps.length){
   t.gapRef=res.gaps[0].ref||t.gapRef;
   t.gapIssue=res.gaps[0].issue||'';
   t.gapTrigger=res.gaps[0].trigger||'';
  }
  flash(res.warning||'核對完成，請由你本人確認結果。',res.warning?'warn':'');
  if(S.task===t&&t.stage==='grade')drawTask();
 }catch(err){
  flash('AI 核對未能完成，請直接對照講義自評：'+err.message,'warn');
 }
}

/* ---------- Grade & Reference Comparison Stage ---------- */
function drawGradeStage(){
 const t=S.task;
 const wrap=el('div',{class:'stack'});
 const combinedAns=t.answers.map(x=>x.trim()).filter(Boolean).join('\n\n');

 wrap.append(el('div',{class:'row between'},
  el('button',{type:'button',class:'btn sm',onclick:()=>{t.stage='answer';drawTask();}},'← 改答案'),
  el('span',{class:'badge ok'},t.official?'正式核對（FSRS）':'自評核對')
 ));

 wrap.append(el('div',{class:'card tight'},
  el('div',{class:'eyebrow'},'你嘅作答'),
  el('div',{class:'ref-body'},combinedAns||'（跳過作答）')
 ));

 // AI verdict if official
 if(t.aiGrade){
  const g=t.aiGrade;
  wrap.append(el('div',{class:'card stack'},
   el('div',{class:'row between'},
    el('h2',{style:'margin:0'},'本機 AI 核對'),
    el('span',{class:'badge '+(g.verdict==='pass'?'ok':'warn')},g.verdict==='pass'?'建議：通過':'建議：有漏點')
   ),
   g.warning?el('p',{class:'small muted',style:'margin:0'},g.warning):null,
   Array.isArray(g.gaps)&&g.gaps.length?el('div',{class:'stack',style:'gap:6px'},
    ...g.gaps.map(item=>el('div',{class:'ref-box',style:'margin:0'},
     el('b',{},item.issue||'漏點'),
     item.trigger?el('div',{class:'small muted',style:'margin-top:4px'},'判斷規則：'+item.trigger):null
    ))
   ):el('p',{class:'sub',style:'margin:0'},'冇明顯概念漏點，請對照下面原文做最終確認。')
  ));
 }

 // Reference Answers
 const refCard=el('div',{class:'card stack'});
 refCard.append(el('h2',{style:'margin:0'},'講義原卡對照'));
 for(const r of t.refs){
  refCard.append(el('div',{class:'ref-box',style:'margin:0'},
   el('h4',{},r.title),
   el('div',{class:'ref-body'},r.body),
   r.source?el('div',{class:'small muted',style:'margin-top:6px'},r.source):null
  ));
 }
 if(t.rubric){
  refCard.append(el('div',{class:'ref-box',style:'margin:0'},
   el('div',{class:'eyebrow'},'核對要點'),
   el('div',{class:'ref-body'},t.rubric)
  ));
 }
 wrap.append(refCard);

 // Official FSRS Submit vs Free Practice Self-Rating
 const rateCard=el('div',{class:'card stack'});
 if(t.official){
  rateCard.append(
   el('h2',{style:'margin:0'},'本人確認（決定 FSRS 下次重溫時間）'),
   el('div',{class:'row stretch'},
    el('button',{type:'button',class:'btn '+(t.confirmed===true?'primary':''),onclick:()=>{t.confirmed=true;drawTask();}},'通過（答啱核心）'),
    el('button',{type:'button',class:'btn '+(t.confirmed===false?'danger-solid':''),onclick:()=>{t.confirmed=false;drawTask();}},'有漏／答錯（記漏點）')
   )
  );
  if(t.confirmed===false){
   const sources=t.aiGrade?.sources||[];
   if(sources.length&&!t.gapRef)t.gapRef=sources[0].ref;
   rateCard.append(
    sources.length?el('div',{class:'field'},
     el('label',{class:'field-label'},'對應原文證據'),
     el('select',{onchange:e=>{t.gapRef=e.target.value;}},
      ...sources.map(s=>el('option',{value:s.ref,selected:t.gapRef===s.ref},`${s.topic} (${s.source})`))
     )
    ):null,
    el('div',{class:'field'},
     el('label',{class:'field-label'},'今次漏咗／錯咗咩？'),
     el('input',{type:'text',class:'input',value:t.gapIssue,placeholder:'一句講清楚漏點',oninput:e=>{t.gapIssue=e.target.value;}})
    ),
    el('div',{class:'field'},
     el('label',{class:'field-label'},'下次見到咩線索要記得？'),
     el('input',{type:'text',class:'input',value:t.gapTrigger,placeholder:'一句判斷規則',oninput:e=>{t.gapTrigger=e.target.value;}})
    )
   );
  }
  rateCard.append(el('button',{
   type:'button',class:'btn primary block',disabled:t.confirmed===null,
   onclick:async()=>{
    const answer=combinedAns||'（唔識）';
    const gaps=t.confirmed?[]:[{
     ref:t.gapRef||(t.aiGrade?.sources?.[0]?.ref||''),
     issue:t.gapIssue.trim()||'未能準確重建核心要點',
     trigger:t.gapTrigger.trim()||'先講核心機制同適用邊界'
    }];
    const packet={
     task:t.officialTask,
     revision:t.officialRev,
     attemptId:t.attemptId,
     answer,
     confidence:Math.round(Number(t.confidence)||50),
     confirmed:t.confirmed,
     gaps
    };
    const attempt={id:uid('att'),at:Date.now(),mode:t.mode,topics:t.topics,ids:t.ids,label:t.confirmed?'通過':'需補洞',answer};
    await put('attempts',attempt);
    S.attempts=await all('attempts');
    if(S.draftId){await del('drafts',S.draftId);S.drafts=await all('drafts');S.draftId=null;}
    if(online()){
     try{
      await api().submit(packet);
      await syncLiveCourses(true);
      flash('已儲存並更新 FSRS 排程。');
     }catch(err){
      await put('pending',{id:uid('pend'),packet});
      S.pending=await all('pending');
      flash('暫未能提交（'+err.message+'），已暫存待補交。','warn');
     }
    }else{
     await put('pending',{id:uid('pend'),packet});
     S.pending=await all('pending');
     flash('已離線暫存，連返 Mac 會自動補交。');
    }
    S.task=null;paintNav();go('home');
   }
  },'儲存並更新 FSRS 排程'));
 }else{
  const ratings=[[1,'Again','唔記得／答錯'],[2,'Hard','諗好耐／漏條件'],[3,'Good','答到核心'],[4,'Easy','秒答清晰']];
  rateCard.append(
   el('h2',{style:'margin:0'},'自評並儲存練習紀錄'),
   el('div',{class:'score-grid'},
    ...ratings.map(([val,name,desc])=>el('button',{
     type:'button',class:'score-btn '+(t.selfScore===val?'active':''),
     onclick:()=>{t.selfScore=val;drawTask();}
    },el('b',{},name),el('span',{},desc)))
   ),
   el('button',{
    type:'button',class:'btn primary block',disabled:t.selfScore==null,
    onclick:async()=>{
     const attempt={id:uid('att'),at:Date.now(),mode:t.mode,topics:t.topics,ids:t.ids,score:t.selfScore,answer:combinedAns};
     await put('attempts',attempt);
     S.attempts=await all('attempts');
     if(S.draftId){await del('drafts',S.draftId);S.drafts=await all('drafts');S.draftId=null;}
     S.task=null;paintNav();
     flash('已儲存練習紀錄。');
     go('home');
    }
   },'儲存紀錄並返回')
  );
 }
 wrap.append(rateCard);

 app.replaceChildren(wrap);
}

/* ================================================================
   MAIN RENDER & BOOT
================================================================ */
function draw(){
 paintNav();
 if(S.task){drawTask();return;}
 if(S.tab==='home')drawHome();
 else if(S.tab==='db')drawDatabase();
 else if(S.tab==='add')drawAdd();
 else if(S.tab==='history')drawHistory();
}

async function onBridgeReady(){
 paintNet();
 await syncLiveCourses(true);
 await fetchLibrary(true).catch(()=>{});
 await flushPending();
 draw();
}

window.addEventListener('studyos-bridge-ready',onBridgeReady);

async function boot(){
 paintNet();
 S.packs=await all('packs').catch(()=>[]);
 S.attempts=await all('attempts').catch(()=>[]);
 S.drafts=await all('drafts').catch(()=>[]);
 S.pending=await all('pending').catch(()=>[]);
 if(api())await onBridgeReady();
 else draw();
 if('serviceWorker' in navigator){
  navigator.serviceWorker.register('learning-sw.js').catch(()=>{});
 }
}
boot();
})();

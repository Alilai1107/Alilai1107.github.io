'use strict';
const $=id=>document.getElementById(id),root=$('app'),nav=$('nav'),DB=HubStore,adapter=StudyAdapter;
const labels={blank:'白紙重建',retry:'延遲補寫',twin:'概念辨析',case:'概念案例',compress:'多級壓縮',connect:'概念連線',why:'Why Ladder'};
const el=(parent,tag,text,cls)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;parent.append(x);return x};
const msg=text=>$('message').textContent=text;
function error(e){msg(e.message||String(e));$('message').scrollIntoView({block:'nearest'})}
function button(p,title,fn,cls=''){
 const b=el(p,'button',title,cls);
 b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{await fn()}catch(e){error(e)}finally{b.disabled=false}};return b
}
const para=(p,text)=>el(p,'p',text,'muted'),card=()=>el(root,'section',null,'card'),row=p=>el(p,'div',null,'row'),dock=()=>el(root,'div',null,'dock');
function choose(p,title,options,current,onchange){
 const l=el(p,'label',title),s=el(l,'select');
 for(const [k,v] of options)s.add(new Option(v,k));
 if(options.some(o=>o[0]===current))s.value=current;
 s.onchange=()=>onchange(s.value);return s
}
let localPacks=[],livePacks=[],packs=[],pack=null,selectedTerm='',lesson='';
let events=[],drafts=[],active=null,prepared=[],queue=[],daily=false,completed=0,working=false;
const cards=()=>pack?pack.cards.filter(c=>!lesson||lesson===c.lesson):[];
const course=p=>p?(p.sem+' · '+p.sub):'未選科目';
const due=()=>cards().filter(c=>c.due==null||c.due<=Date.now());
const getId=()=>crypto.randomUUID();
const fmtSize=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';

function rebuildPacks(){
 packs=[...livePacks,...localPacks];
}
function mapLiveCard(c,lp){
 return {
  id:c.id||c.studyId||getId(),
  studyId:c.studyId||c.id||null,
  sem:c.sem||lp.sem,
  sub:c.sub||lp.sub,
  lesson:c.lesson||'未分類課堂',
  source:c.source||c.lesson||lp.sub,
  q:c.q||'',
  a:c.a||'',
  due:c.due??null,
  rev:c.rev??0,
  blind:!!c.blind,
  repair:!!c.repair,
  courseId:c.courseId||lp.courseId
 };
}
async function loadLiveCards(lp,force=false){
 if(!lp?.isLive||!window.studyOSBridge)return lp.cards;
 if(lp.loaded&&!force)return lp.cards;
 const res=await window.studyOSBridge.cards(lp.courseId);
 if(res?.ok&&Array.isArray(res.cards)){
  lp.cards=res.cards.map(c=>mapLiveCard(c,lp));
  lp.loaded=true;
 }
 return lp.cards;
}
async function selectPack(p){
 pack=p||null;lesson='';
 if(!p)return;
 try{localStorage.setItem('hub2-active',p.id)}catch{}
 if(p.isLive&&window.studyOSBridge){
  window.studyOSBridge.setCourse(p.courseId);
  if(!p.loaded)await loadLiveCards(p);
 }
}
async function syncLiveCourses(forceSelect=false){
 const api=window.studyOSBridge;
 if(!api||!Array.isArray(api.courses))return;
 const prevMap=new Map(livePacks.map(p=>[p.courseId,p]));
 livePacks=api.courses.map(c=>{
  const old=prevMap.get(c.id);
  return {
   id:'live:'+c.id,
   courseId:c.id,
   sem:c.term||'StudyOS',
   sub:c.code||c.label||c.id,
   label:c.label||((c.term?c.term+' · ':'')+(c.code||c.id)),
   kind:'StudyOS 資料庫',
   isLive:true,
   meta:c,
   cards:old?.cards||[],
   loaded:old?.loaded||false
  };
 });
 rebuildPacks();
 if(livePacks.length){
  const shouldSwitch=forceSelect||!pack||(pack.isLive&&!livePacks.some(p=>p.courseId===pack.courseId));
  if(shouldSwitch){
   const target=livePacks.find(p=>p.courseId===api.activeCourse)||livePacks[0];
   pack=target;lesson='';
   if(selectedTerm&&pack.sem!==selectedTerm)selectedTerm='';
   api.setCourse(pack.courseId);
  }else if(pack.isLive){
   pack=livePacks.find(p=>p.courseId===pack.courseId)||pack;
   api.setCourse(pack.courseId);
  }
  if(pack?.isLive){
   await loadLiveCards(pack,forceSelect);
  }
 }else if(pack?.isLive){
  pack=localPacks[0]||null;lesson='';
 }
}

// 語音回答：同小工具即時錄音用同一份程式。用草稿 id 認位，離頁或重開都會寫返入原本嗰格。
let spoken=null,heard=0;
const voiceLang=()=>localStorage.getItem('hub-voice-lang')||'yue';
const voice=createLiveRecorder({
 owner:'hub',lang:voiceLang,onError:msg,
 async connect(){const a=window.studyOSBridge||await window.studyOSBridgeProbe();if(!a)throw Error('連唔到 Mac，請開 Tailscale 同確認 tol 行緊。');return {base:a.base,key:a.key}},
 onChange(rec){
  if(!spoken)return;
  const d=active?.id===spoken.id?active:drafts.find(x=>x.id===spoken.id);
  if(d&&rec.segs.length!==heard){
   heard=rec.segs.length;d.values[spoken.i]=[spoken.base,rec.text()].filter(Boolean).join('\n');saveDraft(d).catch(()=>{})
  }
  drawVoice()
 }
});
function drawVoice(){
 for(const b of root.querySelectorAll('[data-voice]')){
  const mine=spoken&&active?.id===spoken.id&&+b.dataset.voice===spoken.i,on=mine&&voice.recording,f=root.querySelector('[data-answer="'+b.dataset.voice+'"]');
  b.textContent=mine&&voice.connecting?'連接緊 Mac…':on?'停止錄音 '+voice.time():mine&&voice.busy()?'轉緊文字…':'語音回答';
  b.disabled=voice.connecting||(voice.busy()&&!on);
  if(mine){f.readOnly=voice.busy();if(f.value!==active.values[spoken.i])f.value=active.values[spoken.i]}
 }
 const n=root.querySelector('[data-voice-note]');if(n)n.textContent=voice.note||(voice.failed()?voice.failed()+' 段轉唔到，錄音留住，重開呢頁會再試':'')
}
async function recoverVoice(){
 const d=drafts.find(x=>x.voice!=null);if(!d||voice.busy())return;
 spoken={id:d.id,i:d.voice,base:d.values[d.voice]||''};heard=0;await voice.recover()
}
function screen(page){
 active=null;voice.stop();root.replaceChildren();nav.replaceChildren();msg('');nav.hidden=!page;
 if(page)for(const [name,f] of [['首頁',home],['搜尋',ctxPage],['教材',()=>library()],['紀錄',historyPage]]){
  const b=button(nav,name,f);if(name===page)b.setAttribute('aria-current','page')
 }
 root.focus({preventScroll:true});window.scrollTo(0,0)
}
function allTerms(){
 const set=new Set();
 if(window.studyOSBridge?.databases){
  for(const d of window.studyOSBridge.databases)if(d)set.add(d);
 }
 for(const p of packs)if(p.sem)set.add(p.sem);
 return [...set];
}
function filteredPacks(){
 return selectedTerm?packs.filter(p=>p.sem===selectedTerm):packs;
}
function filterUI(){
 const terms=allTerms();
 const list=filteredPacks();
 const activePack=list.length?(list.includes(pack)?pack:list[0]):null;
 const summaryParts=[
  selectedTerm||'全部 Database',
  activePack?course(activePack):(selectedTerm?'此 Database 暫無科目':'未選科目'),
  lesson||'全部課堂'
 ];
 const det=el(root,'details',null,'filter-fold');
 el(det,'summary','篩選 · '+summaryParts.join(' · '));
 const f=el(det,'div',null,'filters filters-3');
 choose(f,'Database',[['','全部 Database'],...terms.map(t=>[t,t])],selectedTerm,async v=>{
  selectedTerm=v;
  const nextList=filteredPacks();
  if(nextList.length&&(!pack||!nextList.includes(pack))){
   await selectPack(nextList[0]);
  }
  home();
 });
 if(list.length){
  const opts=list.map(p=>[p.id,course(p)]);
  choose(f,'科目',opts,activePack.id,async v=>{
   const next=list.find(p=>p.id===v);
   if(next)await selectPack(next);
   home();
  });
  const lessons=[...new Set(activePack.cards.map(c=>c.lesson).filter(Boolean))];
  choose(f,'課堂',[['','全部課堂'],...lessons.map(l=>[l,l])],lesson,v=>{lesson=v;home()});
 }else{
  choose(f,'科目',[['',selectedTerm?'此 Database 暫無科目':'暫無已載入科目']],'',()=>{});
  choose(f,'課堂',[['','全部課堂']],'',()=>{});
 }
}
function tile(p,n,title,desc,fn){const b=button(p,'',fn,'tile');el(b,'b',n);el(b,'span',title);el(b,'small',desc);return b}
function home(){
 screen('首頁');daily=false;queue=[];filterUI();
 const pending=events.filter(e=>['pending','confirming','feedback'].includes(e.status));
 if(pending.length)button(root,'待處理 StudyOS 作答：'+pending.length,historyPage,'list');
 const list=filteredPacks();
 if(!list.length){
  const hero=el(root,'section',null,'hero');
  el(hero,'small',selectedTerm?'Database · '+selectedTerm:'StudyOS Learning Hub');
  el(hero,'h1',selectedTerm?'暫未有科目講義':'暫無已載入課程');
  el(hero,'p',selectedTerm?'呢個 Database 仲未有上載任何講義。你可以即刻手動上載 .md / .txt / .pdf，系統會自動建立概念卡並同步到 Obsidian。':'連線 Mac（Tailscale）後會自動載入 StudyOS 課程；亦可以手動上載講義或匯入離線快照。');
  const actions=el(hero,'div',null,'hero-actions');
  button(actions,selectedTerm?'上載講義到 '+selectedTerm:'手動上載講義／管理教材',()=>library(selectedTerm),'hero-main');
  if(selectedTerm)button(actions,'顯示全部 Database',()=>{selectedTerm='';home()},'hero-secondary');
  const links=el(root,'div',null,'links');
  for(const [name,path] of [['輔導模擬 · Session Lab','session-lab.html'],['英文讀寫','study.html'],['跟讀與重述','shadowing.html'],['返回地圖','index.html#study']])el(links,'a',name).href=path;
  return;
 }
 if(!pack||!list.includes(pack)){pack=list[0];lesson=''}
 const draft=drafts.filter(d=>d.pack===pack.id||(pack.isLive&&d.pack==='engine')).sort((a,b)=>b.time-a.time)[0];
 if(draft)button(root,'繼續未交嘅'+labels[draft.task.mode]+' →',()=>resume(draft),'list');

 const hero=el(root,'section',null,'hero hero-slim');
 const isLive=!!pack.isLive&&!!window.studyOSBridge;
 const localDue=due().length;

 if(isLive){
  const total=pack.meta?.total??pack.cards.length;
  el(hero,'small','StudyOS 資料庫 · '+pack.sem+' · '+pack.sub+' · 共 '+total+' 題'+(lesson?' · '+lesson:''));
  if(total)button(hero,'開始正式重溫',()=>nextOfficial(lesson),'hero-main');
  else button(hero,'呢科未揀文件溫書，去 Database 揀 →',()=>databasePage(pack.courseId),'hero-main');
 }else{
  el(hero,'small',pack.kind+' · '+pack.sem+' · '+pack.sub+' · 共 '+pack.cards.length+' 題');
  const startBtn=button(hero,'開始重溫',()=>{daily=true;completed=0;queue=due().map(c=>Games.make('blank',[c]));nextDaily()},'hero-main');
  startBtn.disabled=!localDue;
 }

 const r=row(root);el(r,'h2','練習模式 · '+course(pack));button(r,'教材與上載',()=>library(selectedTerm||(pack.isLive?pack.sem:'')));
 const g=el(root,'div',null,'grid');
 tile(g,'01','白紙重建',isLive?'StudyOS 正式抽題，或自選概念':'唔睇提示，完整講返',()=>isLive?blankPicker():single('blank'));
 tile(g,'02','概念辨析',isLive?'從本課 '+cards().length+' 個概念揀一對辨析':'改一個條件，再判斷',()=>pairs('twin'));
 tile(g,'03','個案練習','概念案例五級 · 講義出案例 · 輔導模擬',casePage);
 tile(g,'04','進階練習','多級壓縮 · Why Ladder · Exam Arena',advanced);
 const links=el(root,'div',null,'links');
 for(const [name,path] of [['英文讀寫','study.html'],['跟讀與重述','shadowing.html'],['返回地圖','index.html#study']])el(links,'a',name).href=path;
 el(root,'footer',isLive?'已接通 StudyOS 本機引擎。正式成績、10 分鐘補寫同 FSRS 排程由 StudyOS 管理。':'練習紀錄只留喺呢個瀏覽器。正式成績、補寫同排程由 StudyOS 管理。');
}
function bar(title,back=home){const r=row(root);button(r,'← 返回',back);el(r,'small',title)}
function blankPicker(){
 screen('首頁');bar('白紙重建 · '+course(pack));
 el(root,'h1','白紙重建');
 const top=card();
 el(top,'h3','StudyOS 正式抽題');
 para(top,'由 FSRS 排程抽出下一條到期或待補寫概念，鎖定作答後交由 Ollama 紅筆核對講義原句。');
 button(top,'取得 StudyOS 下一題 →',()=>nextOfficial(lesson),'primary');
 const list=cards();
 if(list.length){
  const pick=card();
  el(pick,'h3','自選本課概念（本機白紙快練）');
  para(pick,'唔改動 FSRS 排程，適合考前針對特定概念熱身。');
  const opts=list.map((c,i)=>[String(i),c.q+' · '+c.lesson]);
  const sel=choose(pick,'選擇概念（共 '+list.length+' 個）',opts,'0',()=>{});
  button(pick,'開始白紙練習',()=>{const c=list[+sel.value];if(c)begin(Games.make('blank',[c]))});
 }
}
function library(preselectDb=''){
 screen('教材');el(root,'h1','我的教材與 Database');
 const uploadCard=card();
 el(uploadCard,'h2','加入 Database');
 if(window.studyOSBridge){
  const api=window.studyOSBridge;
  para(uploadCard,'揀檔案（.md、.txt、.pdf），或者喺下面直接貼文字。儲存後會拆成卡，錯咗可以喺 Database 頁改、移除同還原。');
  const fileLabel=el(uploadCard,'label','選擇講義檔案（可多選）');
  const fileInput=el(fileLabel,'input');fileInput.type='file';fileInput.multiple=true;fileInput.accept='.md,.markdown,.txt,.pdf';
  const chips=el(uploadCard,'div',null,'file-chips');
  fileInput.onchange=()=>{
   chips.replaceChildren();
   if(fileInput.files.length)button(chips,'取消已揀檔案',()=>{fileInput.value='';chips.replaceChildren()});
   for(const f of [...fileInput.files])el(chips,'span',f.name+' · '+fmtSize(f.size),'file-chip');
  };

  const pasted=pasteBox(uploadCard);

  const baseDbs=[...new Set(['Y2S1','Y2S2','Knowledge',...(api.databases||[])])];
  const dbOpts=[...baseDbs.map(d=>[d,d]),['__new__','＋ 新建 Database…']];
  const defaultDb=preselectDb&&baseDbs.includes(preselectDb)?preselectDb:(pack.isLive&&baseDbs.includes(pack.sem)?pack.sem:baseDbs[0]);
  const newDbWrap=el(uploadCard,'div');newDbWrap.hidden=true;
  const newDbInput=el(el(newDbWrap,'label','新 Database 名稱'),'input');
  newDbInput.type='text';newDbInput.placeholder='例如：Y2S2、Y3S1、Knowledge';

  const dbSelect=choose(uploadCard,'揀選 Database',dbOpts,defaultDb,v=>{
   newDbWrap.hidden=v!=='__new__';
   if(courseInput.value===filled)filled=courseInput.value=preset(v);
   updateObsLabel();
  });
  // Place newDbWrap right after dbSelect's label
  dbSelect.parentElement.after(newDbWrap);

  const courseLabel=el(uploadCard,'label','科目代號 / 主題');
  const courseInput=el(courseLabel,'input');
  courseInput.type='text';courseInput.placeholder='例如：PSY205、COUN200、TED、Computer、Skill';
  // 只喺同一個 Database 先預填科目，免得 Knowledge 嘅嘢入咗 PSY205。
  const preset=v=>pack.isLive&&pack.sem===v?pack.sub||'':'';let filled=courseInput.value=preset(defaultDb);
  const dlId='studyos-course-codes';
  courseInput.setAttribute('list',dlId);
  const dl=el(uploadCard,'datalist');dl.id=dlId;
  for(const code of [...new Set((api.courses||[]).map(c=>c.code).filter(Boolean))]){
   const opt=document.createElement('option');opt.value=code;dl.append(opt);
  }

  const obsLabel=el(uploadCard,'label',null,'inline-check');
  const obsCheck=el(obsLabel,'input');obsCheck.type='checkbox';obsCheck.checked=true;
  const obsSpan=el(obsLabel,'span','');
  const getDbVal=()=>dbSelect.value==='__new__'?newDbInput.value.trim():dbSelect.value;
  function updateObsLabel(){
   const dbv=getDbVal()||'<Database>';
   const cv=courseInput.value.trim()||'<Topic>';
   const target=dbv.toLowerCase()==='knowledge'?'Knowledge/'+cv:'Academic/'+dbv+'/'+cv;
   obsSpan.textContent='同時存入 Obsidian（'+target+'）';
  }
  newDbInput.oninput=updateObsLabel;
  courseInput.oninput=updateObsLabel;
  updateObsLabel();

  const resultBox=el(uploadCard,'div');
  button(uploadCard,'存入 Database',async()=>{
   const files=[...fileInput.files,...pasted.files()];
   if(!files.length)throw Error('請先揀檔案，或者喺框入面貼文字。');
   if(new Set(files.map(f=>f.name)).size<files.length)throw Error('有兩份文件同名，請改其中一個標題。');
   const dbName=getDbVal();
   if(!dbName)throw Error('請揀選或輸入 Database 名稱（例如 Y2S1、Y2S2）。');
   const courseCode=courseInput.value.trim();
   if(!courseCode)throw Error('請輸入科目或主題（例如 PSY205、TED）。');
   resultBox.replaceChildren();
   para(resultBox,'上載及建立索引中，請稍候…');
   const res=await api.upload({database:dbName,course:courseCode,files,saveToObsidian:obsCheck.checked});
   await syncLiveCourses(true);
   const created=livePacks.find(p=>p.courseId===res.courseId);
   if(created)await loadLiveCards(created,true);
   renderLiveList();
   resultBox.replaceChildren();
   const box=el(resultBox,'div',null,'upload-result');
   const added=Array.isArray(res.addedFiles)?res.addedFiles.length:(res.addedFiles||files.length);
   el(box,'h3','已寫入 '+res.database+' · '+(res.code||courseCode));
   el(box,'p','新增 '+added+' 份檔案，呢科現有 '+(res.totalCards??created?.cards.length??0)+' 題概念卡。');
   const hasObs=Array.isArray(res.obsidianSaved)?res.obsidianSaved.length>0:!!res.obsidianSaved;
   if(hasObs){
    const obsPath=Array.isArray(res.obsidianSaved)?res.obsidianSaved.join('、'):String(res.obsidianSaved);
    el(box,'small','Obsidian：'+obsPath);
   }
   button(box,'即刻開始練呢科 →',async()=>{
    selectedTerm=res.database||'';
    if(created)await selectPack(created,false);
    home();
   },'primary');
   button(box,'睇返或者修改',()=>databasePage(res.courseId));
   fileInput.value='';chips.replaceChildren();pasted.clear();
  },'primary');
 }else{
  para(uploadCard,'目前未接通 Mac mini 本機引擎。喺 Mac 本機（localhost）或開住 Tailscale 連線後，呢度可以直接上載 .md / .txt / .pdf 講義到 Y2S1 / Y2S2 Database 並自動歸檔到 Obsidian Academic/。');
 }

 const liveListWrap=el(root,'div');
 function renderLiveList(){
  liveListWrap.replaceChildren();
  if(!livePacks.length)return;
  el(liveListWrap,'h2','StudyOS 資料庫列表');
  for(const g of livePacks){
   const box=el(liveListWrap,'section',null,'card');
   const metaRow=el(box,'div',null,'course-meta');
   el(metaRow,'span',g.sem,'badge');
   if(g.meta?.due!=null)el(metaRow,'span',g.meta.due+' 到期','badge');
   if(g.meta?.repair)el(metaRow,'span','待補寫 '+g.meta.repair,'badge badge-warn');
   if(g.meta?.blind)el(metaRow,'span','盲點 '+g.meta.blind,'badge');
   el(box,'h3',g.sub+'（共 '+(g.meta?.total??g.cards.length)+' 題）');
   const r=row(box);
   button(r,'使用呢科',async()=>{selectedTerm='';await selectPack(g,false);home()},'primary');button(r,'管理文件',()=>databasePage(g.courseId));
   const details=el(box,'details');
   el(details,'summary','預覽概念標題與出處');
   const body=el(details,'div');
   details.ontoggle=async()=>{
    if(!details.open||body.childElementCount)return;
    para(body,'載入概念列表中…');
    try{
     await loadLiveCards(g);
     body.replaceChildren();
     if(!g.cards.length){para(body,'此科目暫無概念卡。');return}
     for(const c of g.cards){
      el(body,'h3',c.q);
      el(body,'small',(c.lesson?c.lesson+' · ':'')+c.source);
     }
    }catch(e){body.replaceChildren();para(body,e.message||String(e))}
   };
  }
 }
 renderLiveList();

 if(localPacks.length){
  el(root,'h2','本機快取課程');
  for(const g of localPacks){
   const box=card();el(box,'h3',course(g));para(box,g.kind+' · '+g.cards.length+' 項');
   const r=row(box);button(r,'使用呢科',async()=>{selectedTerm='';await selectPack(g);home()});
   button(r,'移除快照',async()=>{
    if(!confirm('只移除此瀏覽器嘅課程快照，作答及草稿仍會保留。確定？'))return;
    await DB.remove('packs',g.id);localPacks=localPacks.filter(p=>p!==g);rebuildPacks();
    if(pack===g){pack=livePacks[0]||localPacks[0]||null;lesson=''}
    library();
   });
   const details=el(box,'details');el(details,'summary','查看教材原文');
   for(const c of g.cards){el(details,'h3',c.q);el(details,'p',c.a);el(details,'small',c.source)}
  }
 }

 const adv=el(root,'details');
 el(adv,'summary','進階：離線 JSON 快照匯入 / 讀取舊版瀏覽器資料');
 para(adv,'若喺離線環境使用，可匯入 studyos export 產生嘅 version 1 JSON 快照，或讀取此瀏覽器舊版資料。');
 const file=el(el(adv,'label','匯入私人快照或舊版備份（.json）'),'input');file.type='file';file.accept='.json,application/json';
 const target=el(adv,'div');
 function preview(data){
  prepared=adapter.parse(data);target.replaceChildren();
  for(const g of prepared){
   const old=localPacks.find(a=>a.id===g.id);
   el(target,'p',course(g)+' · '+g.cards.length+' 項'+(old?'（會取代同科快照，保留原作答紀錄）':''))
  }
  para(target,'儲存後完整快照會留喺呢個瀏覽器，包括參考答案。只喺私人裝置使用。');
  button(target,'確認快取並開始練習',async()=>{
   for(const g of prepared){await DB.put('packs',g);localPacks=localPacks.filter(a=>a.id!==g.id);localPacks.push(g)}
   rebuildPacks();
   await selectPack(prepared[0]);prepared=[];home();msg('已讀取快照。呢度嘅作答唔會改動 StudyOS。')
  },'primary')
 }
 file.onchange=async()=>{target.replaceChildren();try{const f=file.files[0];if(!f)return;if(f.size>25000000)throw Error('快照大過 25 MB，請按科目分開匯入。');preview(JSON.parse(await f.text()))}catch(e){error(e)}};
 button(adv,'讀取此瀏覽器舊版教材',async()=>{const old=await DB.legacy();if(!old.length)throw Error('此網址冇舊版資料，可改用匯入 JSON。');preview({version:1,cards:old})});
}
function advanced(){
 screen('首頁');bar('進階練習 · '+course(pack));el(root,'h1','進階練習');
 button(root,'多級壓縮 · 原文 → 30 字一句 → 1–5 詞 → 延遲重建',()=>single('compress'),'list');
 button(root,'Why Ladder · 逐層追問機制＋未解問題停車場',whyLadderPage,'list');
 button(root,'Exam Arena · 錯題盲點＋雲端 AI 操卷包',examArenaPage,'list');
 button(root,'概念連線 · 自選有關係嘅一對',()=>pairs('connect'),'list');
}

/* ---------- Why Ladder & Parking Lot ---------- */
const PARKING_KEY='hub-parking-v1';
function loadParking(){try{const x=JSON.parse(localStorage.getItem(PARKING_KEY)||'[]');return Array.isArray(x)?x:[]}catch{return []}}
function saveParking(arr){try{localStorage.setItem(PARKING_KEY,JSON.stringify(arr.slice(0,60)))}catch{}}
let whySession=null;

function whyLadderPage(){
 screen('首頁');bar('Why Ladder · '+course(pack),advanced);
 el(root,'h1','Why Ladder');
 para(root,'圍繞一個核心概念逐層追問原因、邊界同反例，唔好偏離主線；答唔出嘅延伸疑問先丟入「未解問題停車場」，最後收斂答返原問題。');

 if(!whySession){
  const box=card();
  el(box,'h3','揀一個起點概念或自訂問題');
  const list=cards();
  let sel=null;
  if(list.length){
   sel=choose(box,'從本課講義揀概念',[['','（改用手動輸入問題）'],...list.map((c,i)=>[String(i),c.q+' · '+c.lesson])],'0',()=>{});
  }
  const qIn=el(el(box,'label','或者直接輸入你想拆深嘅問題'),'input');
  qIn.placeholder='例如：點解 Negative Reinforcement 成日同 Punishment 撈亂？';
  button(box,'開始第一層追問 →',()=>{
   const chosen=(sel&&sel.value!=='')?list[+sel.value]:null;
   const rootQ=qIn.value.trim()||(chosen?('點解／點運作：'+chosen.q):'');
   if(!rootQ)throw Error('請先揀概念或輸入一個起點問題。');
   whySession={
    rootQ,
    concept:chosen?{title:chosen.q,body:chosen.a,source:chosen.source,id:chosen.id}:null,
    steps:[],
    dir:'Why'
   };
   whyLadderPage();
  },'primary');
 }else{
  const ws=whySession;
  const topCard=card();
  el(topCard,'small','核心問題（共 '+ws.steps.length+' 層）');
  el(topCard,'h3',ws.rootQ);
  if(ws.concept){
   const det=el(topCard,'details');el(det,'summary','有需要時先翻開講義原文');
   el(det,'blockquote',ws.concept.body);el(det,'small',ws.concept.source);
  }
  ws.steps.forEach((st,idx)=>{
   const b=el(topCard,'div',null,'stat-box');
   el(b,'small','第 '+(idx+1)+' 層 · '+st.dir+'：'+st.q);
   el(b,'p',st.a,'pre');
  });

  const stepCard=card();
  el(stepCard,'h3','下一層追問（第 '+(ws.steps.length+1)+' 層）');
  const dirs=[
   ['Why','Why 原因／機制'],
   ['How','How 點運作'],
   ['Evidence','Evidence 講義證據'],
   ['Exception','Exception 邊界／反例'],
   ['Connect','Connect 跨概念連結']
  ];
  const rowChip=el(stepCard,'div',null,'chip-row');
  for(const [k,lbl] of dirs){
   const cb=button(rowChip,lbl,()=>{ws.dir=k;whyLadderPage()},'chip-btn'+(ws.dir===k?' active':''));
   cb.type='button';
  }
  const qNext=el(el(stepCard,'label','你問自己嘅呢一層問題'),'input');
  qNext.placeholder=ws.dir==='Exception'?'邊個條件下呢個講法會失效？':'再問深一層：點解會咁？';
  const aNext=el(el(stepCard,'label','你嘅推論或解釋（先靠自己諗）'),'textarea');
  aNext.rows=3;
  const act=row(stepCard);
  button(act,'記低呢一層，繼續追問',()=>{
   if(!qNext.value.trim()||!aNext.value.trim())throw Error('請填呢一層嘅問題同你嘅解釋。');
   ws.steps.push({dir:ws.dir,q:qNext.value.trim(),a:aNext.value.trim()});
   whyLadderPage();
  },'primary');
  button(act,'答唔出 → 丟入停車場',()=>{
   const pq=qNext.value.trim()||ws.rootQ;
   const arr=loadParking();
   arr.unshift({id:getId(),course:course(pack),q:pq,time:Date.now(),done:false});
   saveParking(arr);
   qNext.value='';
   msg('已存入未解問題停車場，繼續主線。');
   whyLadderPage();
  });

  const conv=card();
  el(conv,'h3','收斂：用自己說話答返原本問題');
  const finalTa=el(el(conv,'label','最終一句至一段總結'),'textarea');
  finalTa.rows=4;
  const cAct=row(conv);
  button(cAct,'完成收斂並存入紀錄',async()=>{
   if(!finalTa.value.trim())throw Error('請寫收斂結論先儲存。');
   const trace=ws.steps.map((st,i)=>`[L${i+1} ${st.dir}] ${st.q}\n→ ${st.a}`).join('\n\n');
   const fullAns=(trace?trace+'\n\n':'')+'【收斂結論】\n'+finalTa.value.trim();
   const task=Games.make('why',ws.concept?[{id:ws.concept.id,q:ws.concept.title,a:ws.concept.body,source:ws.concept.source}]:[],{topics:[ws.rootQ],ids:[ws.concept?.id||'why-'+Date.now()]});
   const ev={id:getId(),task,pack:pack?pack.id:'why',course:course(pack),time:Date.now(),values:[fullAns],answer:fullAns,confidence:null,result:'已完成 Why Ladder（'+ws.steps.length+' 層）',step:'locked'};
   await DB.lock(ev);events.push(ev);
   whySession=null;
   msg('已保存 Why Ladder 紀錄。');
   review(ev,false);
  },'primary');
  button(cAct,'重設起點',()=>{whySession=null;whyLadderPage()});
 }

 // Parking lot list
 const park=loadParking();
 const pCard=card();
 el(pCard,'h3','未解問題停車場（'+park.filter(x=>!x.done).length+' 待查）');
 if(!park.length){para(pCard,'遇到答唔出但唔想打斷主線嘅疑問，可以暫存喺度。');}
 else{
  for(const item of park){
   const r=row(pCard);
   el(r,'span',(item.done?'[已解] ':'')+item.q+' ('+item.course+')');
   const grp=el(r,'div',null,'row');
   button(grp,item.done?'重開':'標記已解',()=>{
    const next=loadParking().map(x=>x.id===item.id?{...x,done:!x.done}:x);saveParking(next);whyLadderPage();
   });
   button(grp,'刪',()=>{
    saveParking(loadParking().filter(x=>x.id!==item.id));whyLadderPage();
   });
  }
 }
}

/* ---------- Exam Arena ---------- */
const EXAM_CFG_KEY='hub-exam-config-v1';
function loadExamCfg(){
 try{return Object.assign({mc:30,saq:30,laq:20,casePct:20,examDate:''},JSON.parse(localStorage.getItem(EXAM_CFG_KEY)||'{}'))}
 catch{return {mc:30,saq:30,laq:20,casePct:20,examDate:''}}
}
function saveExamCfg(c){try{localStorage.setItem(EXAM_CFG_KEY,JSON.stringify(c))}catch{}}

async function examArenaPage(){
 screen('首頁');bar('Exam Arena · '+course(pack),advanced);
 el(root,'h1','Exam Arena');
 para(root,'自動抽出呢科嘅盲點、待補寫同重覆錯題，打包成「雲端 AI 操卷 Prompt」或者直接本機弱項快練。');

 const cfg=loadExamCfg();
 const cfgCard=card();
 el(cfgCard,'h3','考試題型佔分設定（自動記住）');
 const rg=el(cfgCard,'div',null,'ratio-grid');
 const mkNum=(lbl,key)=>{
  const inp=el(el(rg,'label',lbl),'input');inp.type='number';inp.min=0;inp.max=100;inp.value=cfg[key];
  inp.onchange=()=>{cfg[key]=Math.max(0,Math.min(100,Number(inp.value)||0));saveExamCfg(cfg)};
  return inp;
 };
 mkNum('MC %','mc');mkNum('SAQ %','saq');mkNum('LAQ %','laq');mkNum('Case %','casePct');
 const dIn=el(el(cfgCard,'label','考試日期（選填）'),'input');dIn.type='date';dIn.value=cfg.examDate||'';
 dIn.onchange=()=>{cfg.examDate=dIn.value;saveExamCfg(cfg)};

 const dataCard=card();
 el(dataCard,'h3','目前弱項與盲點清單');
 const statusP=para(dataCard,'正在讀取弱項紀錄…');

 let weakItems=[];
 let keptRules=[];
 let sourceLabel='本機自評紀錄';
 if(pack?.isLive&&window.studyOSBridge){
  try{
   const an=await window.studyOSBridge.analytics({course:pack.courseId});
   weakItems=an.weak_pack||[];
   keptRules=an.rules||[];
   sourceLabel='StudyOS 正式紀錄（'+course(pack)+'）';
  }catch(e){statusP.textContent='未能讀取 StudyOS 統計（'+e.message+'），改用本機紀錄。'}
 }
 if(!weakItems.length){
  // Fallback to local events marked 有漏點 / 唔識 or blind cards
  const localWeak=events.filter(e=>(!pack||e.pack===pack.id)&&(e.result==='有漏點'||e.result==='唔識'));
  const seen=new Set();
  for(const e of localWeak){
   const title=(e.task.topics||[]).join(' × ')||'案例';
   if(seen.has(title))continue;seen.add(title);
   weakItems.push({q:title,lesson:'',source:e.course,excerpt:(e.task.refs?.[0]?.body||'').slice(0,300),blind:(e.confidence||0)>=80,repair:false,fails:1,rule:e.note||''});
  }
  if(!weakItems.length&&pack){
   for(const c of cards().filter(x=>x.blind||x.repair).slice(0,15)){
    weakItems.push({q:c.q,lesson:c.lesson,source:c.source,excerpt:(c.a||'').slice(0,300),blind:!!c.blind,repair:!!c.repair,fails:1,rule:''});
   }
  }
 }
 statusP.textContent='資料來源：'+sourceLabel+' · 找到 '+weakItems.length+' 項優先弱項、'+keptRules.length+' 條已保留錯題規則。';

 if(weakItems.length){
  for(const w of weakItems.slice(0,10)){
   const b=el(dataCard,'div',null,'stat-box');
   const tags=[];if(w.repair)tags.push('待補寫');if(w.blind)tags.push('高信心盲點');if(w.fails)tags.push('錯 '+w.fails+' 次');
   el(b,'small',(w.lesson?w.lesson+' · ':'')+(tags.join(' · ')||'弱項'));
   el(b,'strong',w.q);
   if(w.rule)el(b,'small','已記規則：'+w.rule);
  }
 }else{
  para(dataCard,'呢科暫時未有錯題或盲點紀錄；仍然可以按本課前 10 個概念打包俾雲端 AI 出模擬卷。');
 }

 function buildCloudExamPack(){
  const pool=weakItems.length?weakItems:cards().slice(0,12).map(c=>({q:c.q,lesson:c.lesson,source:c.source,excerpt:(c.a||'').slice(0,300),blind:false,repair:false,fails:0,rule:''}));
  const lines=[
   `# Exam Arena 雲端 AI 操卷包 · ${course(pack)}`,
   cfg.examDate?`考試日期：${cfg.examDate}`:'',
   `題型比例：MC ${cfg.mc}% ／ SAQ ${cfg.saq}% ／ LAQ ${cfg.laq}% ／ Case ${cfg.casePct}%`,
   '',
   '【給雲端 AI 的出題指令】',
   '1. 只根據以下講義概念與我常錯規則出模擬試題，不要加入超出講義範圍的冷門細節。',
   '2. 高信心盲點與重覆錯題請提高比重，重點出「容易混淆的邊界情境」及反例。',
   '3. 每次只出 1 至 3 題，等我作答及報出信心（0–100%）後先逐點核對，不要一開頭直接給標準答案。',
   '',
   '【優先弱項與講義摘錄】',
   ...pool.map((w,i)=>`${i+1}. ${w.q}${w.blind?' [高信心盲點]':''}${w.repair?' [待補寫]':''}${w.fails?` [錯${w.fails}次]`:''}\n   出處：${w.source}\n   摘錄：${w.excerpt}${w.rule?`\n   曾記錯題規則：${w.rule}`:''}`),
  ];
  if(keptRules.length){
   lines.push('','【已保留判斷規則】',...keptRules.map((r,i)=>`${i+1}. ${r.rule}（${r.source}）`));
  }
  return lines.filter(Boolean).join('\n');
 }

 const act=row(dataCard);
 button(act,'複製雲端 AI 操卷 Prompt',async()=>{
  const txt=buildCloudExamPack();
  try{await navigator.clipboard.writeText(txt);msg('已複製操卷 Prompt，直接貼去雲端 AI 即可開卷。')}
  catch{
   const pre=el(dataCard,'textarea');pre.rows=8;pre.value=txt;msg('請由下方文字框全選複製。');
  }
 },'primary');
 button(act,'下載操卷包 (.md)',()=>{
  const blob=new Blob([buildCloudExamPack()],{type:'text/markdown;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='exam-arena-'+(pack?.sub||'study')+'.md';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
 });
 button(act,'Weakness Hunt · 立即本機快練',()=>{
  if(pack?.isLive&&window.studyOSBridge){nextOfficial(lesson);return}
  const weakCards=cards().filter(c=>c.blind||c.repair);
  const pick=weakCards[0]||cards()[0];
  if(!pick){msg('呢科未有可用概念。');return}
  begin(Games.make('blank',[pick]));
 });
}
function single(mode){
 const list=cards(),used=events.filter(e=>e.pack===pack.id&&e.task.mode===mode).map(e=>e.task.ids[0]);
 const c=list.find(c=>!used.includes(c.id))||list.slice().sort((a,b)=>used.lastIndexOf(a.id)-used.lastIndexOf(b.id))[0];
 if(!c){msg('呢個範圍暫時冇可用概念。');return}
 begin(Games.make(mode,[c]))
}
function pairs(mode){
 screen('首頁');bar(labels[mode]+' · '+course(pack));el(root,'h1',mode==='twin'?'邊個條件令你改判？':'點解兩者有關？');
 const list=cards();if(list.length<2){para(root,'請選全部課堂，或者上載至少兩個概念。');return}
 const p=card();el(p,'h3','自選配對（共 '+list.length+' 個概念）');
 para(p,mode==='twin'?'揀兩個容易混淆嘅概念，造一對只差一個條件嘅例子並判斷分界。':'揀兩個有明確關係嘅概念，解釋連結同限制。');
 const options=list.map((c,i)=>[String(i),c.q+' · '+c.lesson]);
 const a=choose(p,'概念 A',options,'0',()=>{}),b=choose(p,'概念 B',options,'1',()=>{});
 const getPair=()=>{
  const x=list[+a.value],y=list[+b.value];
  if(!x||!y||x.id===y.id||x.q===y.q)throw Error('請選兩個唔同概念。');
  return [x,y];
 };
 const act=row(p);
 if(mode==='twin'&&pack.isLive&&window.studyOSBridge){
  button(act,'StudyOS 正式辨析（Ollama 核對）',async()=>{
   const [x,y]=getPair();
   const api=bridge();
   const raw=await api.twin(pack.courseId,x.studyId||x.id,y.studyId||y.id);
   if(!raw)throw Error('StudyOS 未能建立辨析題目。');
   launchOfficialPrompt(raw);
  },'primary');
  button(act,'本機自評練習',()=>{
   const [x,y]=getPair();
   begin(Games.twin(x,y));
  });
 }else{
  button(act,'開始配對',()=>{
   const [x,y]=getPair();
   begin(mode==='twin'?Games.twin(x,y):Games.make(mode,[x,y]));
  },'primary');
 }
}
function casePage(){
 screen('首頁');bar('個案練習');el(root,'h1','個案練習');
 const done=new Set(events.filter(e=>e.task.mode==='case').map(e=>e.task.ids[0]));

 // Lecture-grounded unfamiliar case generator (local 9B draft, explicitly labeled)
 const genCard=card();
 el(genCard,'h2','由講義起草陌生案例（本機 9B）');
 if(pack?.isLive&&window.studyOSBridge){
  para(genCard,'按當前科目（'+course(pack)+(lesson?' · '+lesson:'')+'）講義原文，由本機 9B 即場起草一個陌生情境（標明未審核草稿，附原講義出處）。');
  const lvlSel=choose(genCard,'目標遷移級數',[
   ['1','第 1 級 · 近遷移識別'],
   ['2','第 2 級 · 變形情境與反例'],
   ['3','第 3 級 · 多因素／混淆辨析'],
   ['4','第 4 級 · 干預設計'],
   ['5','第 5 級 · 整合批判']
  ],'2',()=>{});
  button(genCard,'由講義起草 1 題陌生案例 →',async()=>{
   msg('正在由講義抽取概念並叫本機 9B 起草陌生案例（約 10–25 秒）…');
   const res=await window.studyOSBridge.generateCase({course:pack.courseId,lesson,level:Number(lvlSel.value)});
   const d=res.draft;
   msg('');
   const rubricText=(d.rubric||[]).map((x,i)=>`${i+1}. ${x}`).join('\n')+(d.boundary?'\n\n適用邊界：'+d.boundary:'');
   const refs=(d.refs||[]).map(r=>({title:r.topic,body:r.excerpt,source:r.source}));
   const sceneText=`【本機 ${d.model} 講義起草 · 未經人工審核】\n${d.scene}\n\n問題：${d.question}`;
   const task=Games.make('case',[],{
    scene:sceneText,
    rubric:rubricText,
    level:d.level,
    ids:['gen-'+Date.now()],
    topics:[d.title],
    refs
   });
   begin(task,pack);
  },'primary');
 }else{
  para(genCard,'連線 Mac mini 本機 StudyOS 後，即可直接按你上載嘅講義即時由本機 9B 起草陌生情境案例。');
 }

 const p=card();el(p,'h2','概念案例（內置 5 級題庫）');para(p,'唔標示概念，你自己判斷。級數愈高，愈少現成線索。');
 for(let n=1;n<Games.levels.length;n++){
  const ids=Games.cases.map((c,i)=>c[2]===n?'case-'+i:'').filter(Boolean);
  button(p,'第 '+n+' 級 · '+Games.levels[n]+'（做過 '+ids.filter(i=>done.has(i)).length+'／'+ids.length+'）',()=>caseStart(n),'list')
 }
 const q=card();el(q,'h2','輔導模擬');para(q,'你做輔導員，同模擬來談者對話，之後覆盤。');
 button(q,'開始 Counselling Practice →',()=>{location.href='session-lab.html'},'primary')
}
function caseStart(level=0){
 const used=events.filter(e=>e.task.mode==='case').map(e=>e.task.ids[0]);
 const tasks=Games.cases.map((_,i)=>Games.scenario(i)).filter(t=>!level||t.level===level);
 const task=tasks.find(t=>!used.includes(t.ids[0]))||tasks.sort((a,b)=>used.lastIndexOf(a.ids[0])-used.lastIndexOf(b.ids[0]))[0];
 begin(task,pack||{id:'case',sem:'案例訓練',sub:'個案練習'})
}
function nextDaily(){if(queue.length)begin(queue.shift());else{screen('首頁');el(root,'h1','完成本輪重溫');para(root,'已交 '+completed+' 項本機練習。快照日期保持不變。');button(root,'返回首頁',home,'primary')}}
function begin(task,owner=pack){
 active={id:getId(),task,pack:owner.id,course:course(owner),time:Date.now(),values:Games.fields(task).map(()=>''),step:task.mode==='compress'?'summary':'write',confidence:null,summary:'',keys:'',hintUsed:task.mode==='compress'};
 play(active)
}
function resume(d){daily=false;queue=[];play(structuredClone(d))}
function saveDraft(d){
 d.time=Date.now();const copy=structuredClone(d);
 drafts=drafts.filter(x=>x.id!==d.id);drafts.push(copy);
 return DB.draft(copy).catch(e=>{error(e);throw e})
}
function play(d){
 screen(null);active=d;const t=d.task;
 const r=row(root);button(r,'暫停',async()=>{await saveDraft(d);home()});
 el(r,'small',d.prompt?'StudyOS · '+labels[t.mode]:daily?'重溫 · '+(completed+1)+' / '+(completed+1+queue.length):labels[t.mode]+(t.mode==='case'?' · 案例訓練':''));
 el(root,'h2',t.mode==='case'?'未標示概念嘅案例':t.topics.join(' × '));
 if(Array.isArray(t.slots)&&t.slots.length){
  // 白紙重建應該先自己提取，骨架要撳先出，並記低用過提示
  const show=()=>para(root,'提示：'+t.slots.join(' ／ '));
  if(d.hintUsed)show();else if(d.step==='write'){const b=button(root,'提示（會記低用過）',async()=>{d.hintUsed=true;await saveDraft(d);b.replaceWith(show())})}
 }
 if(d.step==='confidence'){confidence(d);return}
 if(d.step==='summary'){
  el(root,'small','第 1／3 關 · 先將整段講義濃縮成一句核心摘要（約 20–45 字）');
  el(root,'blockquote',t.refs[0].body);
  const f=el(el(root,'label','用自己說話寫一句約 30 字摘要'),'textarea');f.rows=3;f.value=d.summary||'';
  f.oninput=()=>{d.summary=f.value;saveDraft(d).catch(()=>{})};
  button(dock(),'收起原文 → 進入 1–5 詞壓縮',async()=>{
   if(!f.value.trim()||f.value.trim().length<8)throw Error('請先寫一句濃縮摘要（至少 8 字）。');
   d.summary=f.value.trim();d.step='keywords';await saveDraft(d);play(d);
  },'primary');return
 }
 if(d.step==='keywords'){
  el(root,'small','第 2／3 關 · 原文已收起，只睇你嘅一句摘要，再縮成 1 至 5 個提示詞');
  el(root,'blockquote',d.summary||t.refs[0].body);
  const f=el(el(root,'label','保留一至五個提示詞，用空格分隔'),'input');f.value=d.keys||'';
  f.oninput=()=>{d.keys=f.value;saveDraft(d).catch(()=>{})};
  const c=dock();
  button(c,'留到聽日再重建',async()=>{
   if(!d.keys.trim()||d.keys.trim().split(/[\s，、,]+/).length>5)throw Error('請先填 1 至 5 個提示詞再存低。');
   d.step='write';d.delayedUntil=Date.now()+86400000;await saveDraft(d);msg('已存低提示詞，聽日返首頁按「繼續未交嘅多級壓縮」直接無提示重建。');home();
  });
  button(c,'收起摘要 → 立即重建',async()=>{
   if(!d.keys.trim()||d.keys.trim().split(/[\s，、,]+/).length>5)throw Error('請填一至五個提示詞');
   d.step='write';await saveDraft(d);play(d);
  },'primary');return
 }
 if(t.scene)el(root,'blockquote',t.scene);
 if(d.keys)el(root,'p',d.keys,'tag');
 const twin=t.mode==='twin',steps=['write','second','third','fourth'],round=twin?Math.max(0,steps.indexOf(d.step)):0,last=!twin||round===3;
 const parts=twin?[[0],[1,2],[3],[4]][round]:null;
 if(twin)el(root,'small','第 '+(round+1)+'／4 輪');
 if(twin&&round){el(root,'small','之前嘅答案已鎖定');el(root,'blockquote',d.values.slice(0,parts[0]).join('\n\n'));if(t.change){el(root,'h3','只改以下條件');el(root,'blockquote',t.change)}}
 const fields=Games.fields(t);while(d.values.length<fields.length)d.values.push('');
 fields.forEach((name,i)=>{
  if(parts&&!parts.includes(i))return;
  const f=el(el(root,'label',name),'textarea',null,fields.length===1?'paper':'');f.value=d.values[i];f.rows=fields.length===1?8:3;
  f.dataset.answer=i;f.autocomplete='off';f.spellcheck=false;f.oninput=()=>{d.values[i]=f.value;saveDraft(d).catch(()=>{})};
  const b=button(root,'語音回答',async()=>{
   if(!voice.recording){spoken={id:d.id,i,base:d.values[i].trim()};heard=0;d.voice=i;await saveDraft(d)}
   await voice.toggle()
  });b.dataset.voice=i;
  const mark=b.onclick;b.onclick=async()=>{await mark();drawVoice()}
 });
 choose(root,'語音語言',[['yue','廣東話'],['en','English'],['auto','自動']],voiceLang(),v=>localStorage.setItem('hub-voice-lang',v));
 para(root,'').dataset.voiceNote='';drawVoice();
 para(root,'草稿只保存在此裝置。錄音會送去你部 Mac 轉文字。');
 const controls=dock();
 button(controls,'唔識',()=>{if(confirm('會鎖定已有內容，記作唔識，唔計通過。'))commit(d,true).catch(error)});
 button(controls,last?'完成作答':'鎖定第 '+(round+1)+' 輪',async()=>{
  if(voice.busy())throw Error('錄音仲未轉完，等文字出齊先交。');
  if((parts?parts.map(i=>d.values[i]):d.values).some(v=>!v.trim()))throw Error('請完成作答，或者揀「唔識」。');
  d.step=last?'confidence':steps[round+1];await saveDraft(d);play(d)
 },'primary')
}
function confidence(d){
 el(root,'h1',['twin','case'].includes(d.task.mode)?'你有幾肯定自己嘅判斷？':'你覺得自己答得有幾完整？');para(root,'提交前可以修改。揭曉後原答案同信心會一齊鎖定。');
 const p=card(),v=el(p,'div',d.confidence==null?'未選':d.confidence+'%','big');
 const range=el(p,'input');range.type='range';range.min=0;range.max=100;range.value=d.confidence??50;range.setAttribute('aria-label','信心百分比');
 function pick(n){v.textContent=n+'%';range.value=n;d.confidence=n;saveDraft(d).catch(()=>{})}
 range.oninput=()=>pick(Number(range.value));range.onchange=range.oninput;
 const choices=row(p);for(const n of [0,25,50,75,100])button(choices,n+'',()=>pick(n));
 el(root,'blockquote',d.values.join('\n\n'));
 const controls=dock();button(controls,'返回修改',()=>{d.step=d.task.mode==='twin'?'fourth':'write';play(d)});
 button(controls,'確認提交',async()=>{if(d.confidence==null)throw Error('請先揀一個百分比。');await commit(d,false)},'primary')
}
async function commit(d,skip){
 if(working)return;working=true;
 try{
 voice.stop();if(spoken?.id===d.id)spoken=null;
 const e={...structuredClone(d),time:Date.now(),answer:d.values.join('\n\n'),confidence:skip?null:d.confidence,result:skip?'唔識':null,step:'locked'};
 if(d.prompt)e.status=skip?'skipped':'pending';
 await DB.lock(e);events.push(e);drafts=drafts.filter(a=>a.id!==e.id);active=null;if(daily)completed++;
 if(e.prompt){if(skip)official(e);else await syncOne(e)}else review(e)
 }finally{working=false}
}
function review(e,fromHistory=false){
 screen(null);const t=e.task;
 el(root,'small',labels[t.mode]+' · '+e.course+' · 本機練習');
 el(root,'h2',t.topics.join(' × ')||'案例分析');
 if(t.scene)el(root,'p',t.scene);if(t.change)el(root,'p',t.change);
 el(root,'h3','原答案已鎖定'+(e.confidence==null?'':' · 信心 '+e.confidence+'%'));
 el(root,'blockquote',e.answer||'唔識');
 if(t.rubric){el(root,'h3','參考判斷');el(root,'blockquote',t.rubric)}
 for(const ref of t.refs){el(root,'h3',ref.title);el(root,'blockquote',ref.body);el(root,'small',ref.source)}
 if(t.mode==='twin'||t.mode==='connect')para(root,'只記配對練習，唔會更改 A 或 B 嘅單題成績。');
 if(e.result){
  el(root,'h2',e.result);if(e.note)el(root,'p',e.note,'pre');
  const c=dock();button(c,fromHistory?'返回紀錄':'返回首頁',fromHistory?historyPage:home);
  if(!fromHistory&&daily)button(c,queue.length?'下一題':'完成本輪',nextDaily,'primary');
  else if(!fromHistory&&t.mode==='case'){button(c,'揀級數',casePage);button(c,'下一案例',()=>caseStart(t.level||0),'primary')};
  return
 }
 el(root,'h2','對照後自評');para(root,'記低最重要嘅漏點，唔會修改原答案或排程。');
 const note=el(el(root,'label','漏咗咩？下次見到咩條件要改判？'),'textarea');note.rows=3;
 async function check(result){
  if(working)return;if(result==='有漏點'&&!note.value.trim())throw Error('請先記低一個漏點。');
  working=true;try{await DB.confirm(e.id,result,note.value);e.result=result;e.note=note.value;review(e,fromHistory)}finally{working=false}
 }
 const controls=dock();button(controls,'有漏點',()=>check('有漏點'));button(controls,'完整（自評）',()=>check('完整（自評）'),'primary')
}
async function historyPage(){
 screen('紀錄');el(root,'h1','紀錄與學習分析');
 para(root,window.studyOSBridge?'StudyOS 正式成績同本機自評紀錄分開計算，唔會混淆。':'未連接 StudyOS。以下只統計本機練習自評，唔代表正式成績。');

 // Learning Analytics panel (compact collapsible, never forces daily dashboard check-in)
 const anDet=el(root,'details',null,'filter-fold');
 anDet.open=true;
 el(anDet,'summary','學習分析（Confidence Calibration · Repeated Errors · Transfer · Delayed Recall · Efficiency）');
 const anBody=el(anDet,'div');

 // Local transfer & self-rated stats
 const caseEvs=events.filter(e=>e.task.mode==='case'&&e.result);
 const casePass=caseEvs.filter(e=>e.result==='完整（自評）').length;
 const localBlind=events.filter(e=>!e.prompt&&(e.confidence||0)>=80&&(e.result==='有漏點'||e.result==='唔識')).length;
 const localLowOk=events.filter(e=>!e.prompt&&e.confidence!=null&&e.confidence<=45&&e.result==='完整（自評）').length;

 let liveAn=null;
 if(window.studyOSBridge){
  try{liveAn=await window.studyOSBridge.analytics({course:pack?.isLive?pack.courseId:''})}catch{}
 }

 const grid=el(anBody,'div',null,'stat-grid');
 const addStat=(lbl,val,sub='')=>{
  const box=el(grid,'div',null,'stat-box');
  el(box,'small',lbl);el(box,'b',val);if(sub)el(box,'small',sub);
 };
 if(liveAn){
  const t=liveAn.totals,cal=liveAn.calibration,dr=liveAn.delayed_recall;
  addStat('Confidence Calibration','盲點 '+cal.high_conf_wrong,'低信心答啱 '+cal.low_conf_right+'（StudyOS 正式）');
  addStat('Repeated Errors',String((liveAn.repeated_errors||[]).length)+' 題','重覆錯或高信心盲點');
  addStat('Transfer Accuracy',caseEvs.length?(Math.round(casePass/caseEvs.length*100)+'%'):'未測','案例 L1–L5：'+casePass+'/'+caseEvs.length);
  addStat('Delayed Recall (≥7日)',dr.total?(dr.rate+'%'):'未夠 7 日',dr.total?(dr.passed+'/'+dr.total+' 題相隔≥7日重答'):'未有相隔≥7日重答配對');
  addStat('Learning Efficiency',t.distinct_passed+'/'+t.tasks,'已通過獨立概念／總任務（總作答 '+t.events+' 次）');
  if((liveAn.repeated_errors||[]).length){
   const rep=el(anBody,'div');
   el(rep,'small','優先重覆錯題／盲點：'+liveAn.repeated_errors.slice(0,5).map(x=>x.q).join(' · '));
  }
 }else{
  addStat('Confidence Calibration','盲點 '+localBlind,'低信心答啱 '+localLowOk+'（本機自評）');
  addStat('Transfer Accuracy',caseEvs.length?(Math.round(casePass/caseEvs.length*100)+'%'):'未測','案例 L1–L5：'+casePass+'/'+caseEvs.length);
  addStat('Delayed Recall (≥7日)','需連 StudyOS','本機模式唔追蹤跨週排程');
  addStat('Learning Efficiency',String(events.length)+' 次','本機練習總作答數');
 }
 if(!drafts.length&&!events.length)para(root,'未有紀錄，可以先試一題。');
 for(const d of [...drafts].reverse()){
  const p=card();el(p,'small',d.course);const r=row(p);button(r,'繼續草稿 · '+labels[d.task.mode],()=>resume(d));
  button(r,'捨棄',async()=>{if(confirm('確定捨棄呢份草稿？')){await DB.remove('drafts',d.id);drafts=drafts.filter(x=>x.id!==d.id);historyPage()}})
 }
 for(const e of [...events].sort((a,b)=>b.time-a.time)){
  const p=card();el(p,'small',e.course+' · '+new Date(e.time).toLocaleString('zh-HK'));
  el(p,'h3',labels[e.task.mode]+' · '+(e.task.topics.join(' × ')||'案例分析'));
  para(p,(e.result||'待自評')+(e.confidence==null?'':' · 信心 '+e.confidence+'%'));
  if(e.prompt){el(p,'small',statuses[e.status]);button(p,'查看 StudyOS 作答',()=>official(e))}
  else button(p,'查看原答案',()=>review(e,true));
 }
 if(events.length)button(root,'匯出私人練習紀錄',()=>{
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'hub-practice-v2',events})],{type:'application/json'}));a.download='learning-practice-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 })
}
function net(){ $('net').textContent=window.studyOSBridge?'StudyOS 已連線':navigator.onLine?'本機練習':'離線練習' }
window.addEventListener('online',net);window.addEventListener('offline',net);
window.addEventListener('studyos-bridge-ready',async()=>{
 net();
 if(root.childElementCount)recoverVoice().catch(()=>{});
 try{
  await syncLiveCourses(false);
  const cur=nav.querySelector('[aria-current="page"]');
  if(!active&&cur){
   if(cur.textContent==='首頁'&&location.hash!=='#case')home();
   else if(cur.textContent==='搜尋')ctxPage();
   else if(cur.textContent==='教材')library();
   else if(cur.textContent==='紀錄')historyPage();
  }
 }catch(e){error(e)}
});
function ctxPage(){
 screen('搜尋');
 el(root,'h1','搜尋');
 const api=window.studyOSBridge||null;
 if(!api){
  para(root,'目前未接通 Mac mini StudyOS（離線模式），先幫你搜尋本機已載入嘅講義卡；連上 Mac 後會自動啟用語意向量搜尋。');
  const box=card();
  const input=el(el(box,'label','輸入概念或關鍵字'),'input');
  input.placeholder='例如：Working Memory / Reinforcement';
  const out=el(root,'div');
  function goLocal(){
   const q=input.value.trim().toLowerCase();if(!q)return;
   out.replaceChildren();
   const hits=packs.flatMap(pk=>pk.cards.map(c=>({...c,pk}))).filter(c=>(c.q+' '+c.a+' '+c.source).toLowerCase().includes(q)).slice(0,10);
   if(!hits.length){para(out,'本機快取未找到符合項目。');return}
   for(const h of hits){const c=card();el(c,'small',h.source);el(c,'h3',h.q);el(c,'blockquote',h.a)}
  }
  input.onkeydown=e=>{if(e.key==='Enter')goLocal()};
  button(box,'搜尋本機快取',goLocal,'primary');
  return;
 }
 button(root,'瀏覽同管理 Database →',()=>databasePage(),'list');
 const curCourse=api.courses.find(c=>c.id===api.activeCourse)||api.courses[0];
 const box=card();
 const scopeOpts=[];
 if(curCourse)scopeOpts.push(['course','當前科目（'+curCourse.label+'）']);
 for(const db of [...new Set(api.databases||[])])scopeOpts.push(['term:'+db,'Database：'+db]);
 scopeOpts.push(['all','全部 Database']);
 const scopeSel=choose(box,'搜尋範圍',scopeOpts,scopeOpts[0][0],()=>{});
 const input=el(el(box,'label','輸入概念或問題'),'input');
 input.placeholder='例如：Working Memory / Sensory Register / Negative Reinforcement';
 const litLabel=el(box,'label',null,'inline-check');
 const lit=el(litLabel,'input');lit.type='checkbox';
 el(litLabel,'span','只用字面搜尋（唔開向量模型）');
 const out=el(root,'div');
 async function go(){
  const q=input.value.trim();if(!q)return;
  out.replaceChildren();para(out,'搜尋中（首次會自動為講義建立向量索引）…');
  const v=scopeSel.value;
  const opts={literal:lit.checked,limit:6};
  if(v==='all')opts.all=true;
  else if(v.startsWith('term:'))opts.term=v.slice(5);
  else opts.course=api.activeCourse;
  const res=await api.search(q,opts);
  out.replaceChildren();
  const all=res.results||[],good=res.semantic?all.filter(x=>x.match!=='far'):all,far=all.filter(x=>!good.includes(x));
  if(!all.length){para(out,'未找到符合原文。');return}
  const exact=good.some(x=>x.match==='word');
  if(!good.length)para(out,'Database 入面冇明顯相關嘅內容。');
  else if(res.semantic&&!exact)para(out,'冇直接出現「'+q+'」，以下係意思相近嘅句子。');
  const show=(p,item)=>{
   const c=el(p,'section',null,'card');
   el(c,'small',({word:'直接提到',near:'意思相近 '+item.near.toFixed(2),far:'最接近，但未必有關 '+item.near.toFixed(2)})[res.semantic||item.match==='word'?item.match:'']||'字面搜尋');
   el(c,'blockquote',item.best);el(c,'small',item.source);
   const d=el(c,'details',null,'plain');el(d,'summary','睇成段：'+item.topic);el(d,'p',item.text,'pre');
   if(item.doc)button(c,'開呢份文件',()=>docPage(item.doc))
  };
  good.sort((a,b)=>(b.match==='word')-(a.match==='word')||b.near-a.near).forEach(x=>show(out,x));
  if(far.length){const d=el(out,'details');el(d,'summary','另外 '+far.length+' 段排名最近，但未必有關');far.forEach(x=>show(d,x))}
 }
 input.onkeydown=e=>{if(e.key==='Enter')go().catch(error)};
 button(box,'搜尋',go,'primary');
}
/* ---- 貼文字 → 文件 ---- */
const cleanName=t=>t.replace(/[\\/:*?"<>|\x00-\x1f]+/g,' ').replace(/\.{2,}/g,' ').replace(/\s+/g,' ').replace(/^[.\s]+/,'').trim();
const autoTitle=text=>cleanName((text.split('\n').find(l=>l.trim())||'').replace(/^#+\s*/,'').replace(/[*_`]/g,'')).slice(0,40).trim()||'貼上嘅文字';
function saveAs(name,text,ext){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));a.download=(cleanName(name)||'文件')+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
function pasteBox(p){
 const docs=[],box=el(el(p,'label','或者貼文字：長過 400 字或 8 行會自動變做文件，短嘅可以直接喺度打'),'textarea'),list=el(p,'div');
 box.placeholder='喺度貼上…';box.id='pasteText';
 function add(text){
  const d={text,title:autoTitle(text)};docs.push(d);
  const c=el(list,'div',null,'paste-doc'),t=el(el(c,'label','文件標題'),'input');t.value=d.title;t.maxLength=80;t.oninput=()=>d.title=t.value;
  el(c,'small','.md · '+text.length.toLocaleString()+' 字');
  const v=el(c,'details',null,'plain');el(v,'summary','睇內容');el(v,'p',text,'pre');
  const drop=()=>{docs.splice(docs.indexOf(d),1);c.remove()},r=row(c);
  button(r,'放返入框改',()=>{box.value=[box.value.trim(),d.text].filter(Boolean).join('\n\n');drop();box.focus()});button(r,'唔要',drop)
 }
 box.onpaste=e=>{const text=(e.clipboardData?.getData('text/plain')||'').replace(/\r\n?/g,'\n').trim();if(text.length>400||text.split('\n').length>8){e.preventDefault();add(text)}};
 const all=()=>[...docs,...(box.value.trim()?[{text:box.value.trim(),title:autoTitle(box.value)}]:[])];
 return {files:()=>all().map(d=>new File([d.text],(cleanName(d.title)||autoTitle(d.text))+'.md',{type:'text/markdown'})),clear(){docs.length=0;list.replaceChildren();box.value=''}}
}

/* ---- Database：瀏覽、改、移除、還原、揀溫書 ---- */
let dbView={term:'',find:'',gone:false};
async function afterChange(){await syncLiveCourses(true);if(pack?.isLive){const p=livePacks.find(x=>x.courseId===pack.courseId);if(p)await loadLiveCards(p,true)}}
async function databasePage(courseId=''){
 screen('搜尋');button(root,'← 搜尋',ctxPage);el(root,'h1','Database');
 const api=window.studyOSBridge;if(!api){para(root,'要連到 Mac 先睇到 Database。');return}
 const data=await api.library(),docs=data.docs,course0=docs.find(d=>d.active&&d.id&&courseId&&(api.courses.find(c=>c.id===courseId)||{}).label===d.term+' · '+d.code);
 if(course0)dbView={term:course0.term,find:course0.code,gone:false};
 const bar=card(),terms=[...new Set(docs.map(d=>d.term))];
 choose(bar,'Database',[['','全部'],...terms.map(t=>[t,t])],dbView.term,v=>{dbView.term=v;draw()});
 const find=el(el(bar,'label','按標題或科目搵'),'input');find.value=dbView.find;find.oninput=()=>{dbView.find=find.value;draw()};
 const g=el(bar,'label',null,'inline-check'),gone=el(g,'input');gone.type='checkbox';gone.checked=dbView.gone;gone.onchange=()=>{dbView.gone=gone.checked;draw()};
 el(g,'span','顯示已移除同舊版本（'+docs.filter(d=>!d.active).length+'）');
 const r=row(bar);button(r,'＋ 加入文字或檔案',()=>library(dbView.term),'primary');
 const stale=docs.filter(d=>d.active&&d.note==='changed');
 if(stale.length){const b=card();para(b,'你喺 Obsidian 改過：'+stale.map(d=>d.title).join('、'));button(b,'更新入 Database',async()=>{const res=await api.docAction('pull',{ids:stale.map(d=>d.id)});await afterChange();await databasePage();msg('已更新 '+res.changed+' 份。舊版本可以還原。')},'primary')}
 const out=el(root,'div');
 async function study(list,on){await api.docAction('study',{ids:list.map(d=>d.id),study:on});for(const d of list)d.study=on;await afterChange();draw()}
 function draw(){
  out.replaceChildren();const f=dbView.find.trim().toLowerCase();
  const hit=docs.filter(d=>(!dbView.term||d.term===dbView.term)&&(!f||(d.title+' '+d.code).toLowerCase().includes(f))&&(dbView.gone?!d.active:d.active));
  if(!hit.length){para(out,dbView.gone?'冇已移除嘅文件。':'冇文件。');return}
  if(dbView.gone)button(out,'呢度全部永久剷除（'+hit.length+'）',()=>purge(hit),'danger');
  for(const key of [...new Set(hit.map(d=>d.term+' · '+d.code))]){
   const set=hit.filter(d=>d.term+' · '+d.code===key),box=el(out,'section',null,'card');
   const head=el(box,'h2');head.style.marginTop=0;
   button(head,key+(set.length===1?' ›':''),()=>{if(set.length===1)return docPage(set[0].id);dbView={term:set[0].term,find:set[0].code,gone:dbView.gone};return databasePage()},'doc-head');
   if(!dbView.gone&&set.length>1){const q=row(box);q.classList.add('left');button(q,'全部溫書',()=>study(set,true));button(q,'全部唔溫書',()=>study(set,false))}
   for(const d of set){
    const line=el(box,'div',null,'doc-line'),open=button(line,d.title+' ›',()=>docPage(d.id),'doc-open');
    el(open,'small',d.cards+' 張卡 · '+d.chars.toLocaleString()+' 字 · '+(d.indexed?'搜尋已準備好':'未做 embedding，第一次搜尋會自動做')+(d.old?' · 舊版本':'')+(d.note==='changed'?' · Obsidian 改過，未更新':d.note==='missing'?' · Obsidian 冇呢份':''));
    if(d.active){const l=el(line,'label',null,'inline-check'),c=el(l,'input');c.type='checkbox';c.checked=d.study;c.setAttribute('aria-label','溫書：'+d.title);el(l,'span','溫書');c.onchange=()=>{c.disabled=true;study([d],c.checked).catch(e=>{draw();error(e)})}}
    else{button(line,'還原',()=>restore(d));button(line,'永久剷除',()=>purge([d]),'danger')}
   }
  }
 }
 draw()
}
async function restore(d){
 if(d.old&&!confirm('用呢個舊版本取代而家嘅「'+d.title+'」？而家嗰版會留低，之後可以換返。'))return;
 await window.studyOSBridge.docAction('restore',{id:d.id});await afterChange();dbView.gone=false;await docPage(d.id);msg('已還原「'+d.title+'」。')
}
async function purge(list,versions=0){
 const one=list[0].title;
 if(!confirm('永久剷除'+(list.length-versions>1?'呢 '+list.length+' 份':'「'+one+'」')+(versions?'同佢 '+versions+' 個舊版本':'')+'？\n\n文字、卡、溫書紀錄同 Obsidian 嗰份都會刪走，冇得還原。'))return;
 const res=await window.studyOSBridge.docAction('purge',{ids:list.map(d=>d.id),forever:true});
 await afterChange();if(!list[0].active)dbView.gone=true;await databasePage();
 msg('已永久剷除 '+res.deleted+' 份。'+(res.kept.length?'Obsidian 嗰份你改過，所以留返：'+res.kept.join('、'):''))
}
async function docPage(id){
 const api=window.studyOSBridge,[data,text]=await Promise.all([api.library(),api.docText(id)]),d=data.docs.find(x=>x.id===id);
 if(!d)throw Error('搵唔到呢份文件');
 screen('搜尋');button(root,'← Database',()=>databasePage());el(root,'h1',d.title);
 para(root,d.term+' · '+d.code+' · '+d.cards+' 張卡 · '+(!d.active?(d.old?'舊版本':'已移除'):d.study?'溫書':'唔溫書，但搜到'));
 const top=row(root);top.classList.add('left');
 const older=data.docs.filter(x=>x.id!==id&&x.term===d.term&&x.code===d.code&&x.name===d.name&&x.old);
 if(!d.active)button(top,'還原呢份',()=>restore(d),'primary');
 else{
  button(top,'修改',edit,'primary');button(top,'變 Anki 卡',()=>ankiPage(d));
  button(top,'移除',async()=>{if(!confirm('移除「'+d.title+'」？唔會真係刪走，之後喺「顯示已移除」可以還原。'))return;await api.removeDoc(id);await afterChange();await databasePage();msg('已移除「'+d.title+'」。')})
 }
 button(top,'永久剷除',()=>purge(d.active?[d,...older]:[d],d.active?older.length:0),'danger');
 button(top,'下載 .md',()=>saveAs(d.title,text,'.md'));button(top,'下載 .txt',()=>saveAs(d.title,text,'.txt'));
 const body=card();el(body,'div',text,'pre');
 if(older.length){const h=el(root,'details');el(h,'summary','舊版本（'+older.length+'）');for(const x of older)button(h,x.chars.toLocaleString()+' 字 · '+x.cards+' 張卡',()=>docPage(x.id),'list')}
 function edit(){
  body.replaceChildren();top.hidden=true;
  const t=el(el(body,'label','標題'),'input');t.value=d.title;t.maxLength=80;
  const g=el(body,'div',null,'grid'),dbs=el(el(g,'label','Database'),'input'),co=el(el(g,'label','科目 / 主題'),'input');dbs.value=d.term;co.value=d.code;
  const ta=el(el(body,'label','內容'),'textarea');ta.value=text;ta.style.minHeight='46dvh';
  para(body,'改標題、Database 或者科目係真正改名，唔會多咗一份，溫書進度照留。改內容先會留低舊版本，嗰份嘅卡會重新開始計。');
  const q=row(body);button(q,'取消',()=>docPage(id));
  button(q,'儲存',async()=>{const res=await api.docAction('save',{id,title:t.value.trim(),database:dbs.value.trim(),course:co.value.trim(),text:ta.value});await afterChange();await docPage(res.id);msg(res.unchanged?'內容冇改過。':ta.value===text?'已改名。':'已儲存。舊版本喺最底，可以還原。')},'primary');ta.focus()
 }
}
async function ankiPage(d){
 const api=window.studyOSBridge,v=await api.anki(d.id);
 screen('搜尋');button(root,'← '+d.title,()=>docPage(d.id));el(root,'h1','變 Anki 卡');
 para(root,v.profile?'Mac 而家開緊 Anki profile「'+v.profile+'」。撳新增之前，乜都唔會寫入。':'Mac 上面嘅 Anki 未開。可以先睇同改，開咗 Anki 再撳「重新檢查」。');
 const picks=v.cards.map(c=>{
  const b=card(),l=el(b,'label',null,'inline-check'),k=el(l,'input');k.type='checkbox';el(l,'span','要呢張');
  const f=el(el(b,'label','前面'),'textarea'),a=el(el(b,'label','後面'),'textarea');f.value=c.front;f.style.minHeight='56px';a.value=c.back;f.oninput=a.oninput=()=>{k.checked=true;count()};k.onchange=count;
  return {id:c.id,k,f,a}
 });
 const bar=dock();nav.hidden=true;button(bar,'全選',()=>{const on=!picks.every(p=>p.k.checked);for(const p of picks)p.k.checked=on;count()});
 const go=v.profile?button(bar,'',async()=>{const cards=picks.filter(p=>p.k.checked).map(p=>({id:p.id,front:p.f.value,back:p.a.value}));if(!cards.length)throw Error('未揀卡。');const res=await api.anki(d.id,{profile:v.profile,cards});msg('Anki「'+res.profile+'」新增 '+res.added+' 張'+(res.skipped?'，略過 '+res.skipped+' 張（之前已經有）':'')+'。手機要撳同步先見到。')},'primary'):button(bar,'重新檢查',()=>ankiPage(d),'primary');
 function count(){if(v.profile)go.textContent='新增 '+picks.filter(p=>p.k.checked).length+' 張'}
 count()
}
async function init(){
 net();await DB.open();const data=await Promise.all(['packs','drafts','events'].map(DB.list));
 localPacks=data[0];drafts=data[1];events=data[2];
 rebuildPacks();
 try{
  const savedId=localStorage.getItem('hub2-active');
  pack=packs.find(p=>p.id===savedId)||packs[0]||null;
 }catch{}
 if(window.studyOSBridge){
  try{await syncLiveCourses(false)}catch(e){error(e)}
 }
 if(location.hash==='#case')casePage();else home();
 if(window.studyOSBridge)recoverVoice().catch(()=>{});
 if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('./learning-sw.js').catch(()=>msg('未能快取網頁，離線重開可能無法使用。'))
}
// Optional same-page transport supplied by an authenticated private host only.
const statuses={pending:'待送核對',feedback:'待本人確認',confirming:'待提交確認',done:'引擎已確認',conflict:'題目版本已更新',skipped:'已跳過，未交卷'};
function bridge(){
 const api=window.studyOSBridge;
 if(!api||typeof api.scope!=='string'||!api.scope||!['next','grade','submit'].every(k=>typeof api[k]==='function'))throw Error('此頁未接通 StudyOS，作答只留喺本機。');
 return api
}
function launchOfficialPrompt(raw){
 const api=bridge();
 const {prompt,model}=adapter.receive(raw);
 if(Array.isArray(raw.slots))model.slots=raw.slots;
 const matches=d=>d.scope===api.scope&&d.prompt?.task===prompt.task&&d.prompt.revision===prompt.revision;
 const prior=events.find(d=>matches(d)&&d.status!=='skipped');
 if(prior){official(prior);return}
 const old=drafts.find(matches);if(old){resume(old);return}
 daily=false;queue=[];
 play({id:getId(),task:model,prompt,scope:api.scope,course:raw.course||(pack?.isLive?course(pack):'StudyOS'),pack:'engine',time:Date.now(),values:Games.fields(model).map(()=>''),step:'write',confidence:null,hintUsed:false})
}
async function nextOfficial(targetLesson=''){
 const api=bridge(),raw=await api.next(targetLesson);
 if(!raw){msg('StudyOS 暫時冇到期題。');return}
 launchOfficialPrompt(raw);
}
async function updateEvent(e,patch){
 await DB.transition(e.id,e.status,patch);Object.assign(e,patch)
}
const sending=new Set();
async function syncOne(e){
 if(sending.has(e.id)||!['pending','confirming'].includes(e.status))return;
 sending.add(e.id);official(e);
 try{
  const api=bridge();if(e.scope!==api.scope)throw Error('唔係原本嘅 StudyOS 帳戶，未送出。');
  const grading=e.status==='pending';
  const out=await adapter.handoff(packet=>grading?api.grade(packet):api.submit({...packet,confirmed:e.confirmed,gaps:e.selected}),e);
  if(out?.state==='conflict'){await updateEvent(e,{status:'conflict'});return}
  if(out?.attemptId!==e.id)throw Error('回覆未確認同一份作答，保留待送。');
  if(grading){
   if(!Array.isArray(out.sources)||!out.sources.length||!out.sources.every(s=>typeof s.ref==='string'&&s.ref&&typeof s.text==='string'))throw Error('未收到可核對原文。');
   const sources=out.sources.map(s=>({ref:s.ref,text:s.text,source:String(s.source||'講義')}));
   const gaps=(Array.isArray(out.gaps)?out.gaps:[]).filter(g=>sources.some(s=>s.ref===g.ref)).slice(0,2).map(g=>({ref:g.ref,issue:String(g.issue||''),trigger:String(g.trigger||'')}));
   await updateEvent(e,{status:'feedback',sources,gaps,warning:out.warning||''})
  }else{
   if(out.accepted!==true)throw Error('引擎未確認收妥，保留待送。');
   await updateEvent(e,{status:'done',result:e.confirmed?'已確認通過':'已確認漏點',due:out.due||null,rule:out.rule||''});
   api.refresh().then(()=>syncLiveCourses(false)).catch(()=>{});
  }
 }catch(err){e.warning=err.message}finally{sending.delete(e.id);official(e)}
}
function official(e){
 screen(null);bar('StudyOS · '+statuses[e.status],historyPage);
 el(root,'h2',e.task.topics.join(' × ')||'案例分析');
 if(e.task.scene)el(root,'p',e.task.scene);
 if(e.task.change)el(root,'p',e.task.change);
 el(root,'small','原答案已鎖定'+(e.confidence==null?'':' · 信心 '+e.confidence+'%'));
 el(root,'blockquote',e.answer||'唔識');
 if(e.status==='conflict')para(root,'原答案保留，唔會以舊版本覆蓋新進度。請重新取題。');
 if(e.sources){
  el(root,'h3','講義原句');
  for(const s of e.sources){el(root,'small',s.ref+' · '+s.source);el(root,'blockquote',s.text)}
  el(root,'h3','模型建議，唔係正式判分');
  if(e.warning)el(root,'p',e.warning,'warn');
  if(!e.gaps.length)para(root,'未有建議漏點，請自行核對。');
  for(const g of e.gaps)el(root,'p',g.ref+' · '+g.issue+' / '+g.trigger)
 }
 if(e.status==='done'){
  if(e.rule){el(root,'h3','已產生錯題轉換規則');el(root,'blockquote',e.rule)}
  if(e.due)para(root,(e.confirmed?'下次 FSRS 重溫：':'10 分鐘無提示補寫解鎖：')+new Date(e.due).toLocaleString('zh-HK'));
 }
 if(e.status==='feedback'){
  const checks=[];
  for(let i=0;i<2;i++){
   const box=el(root,'details');box.open=i===0||!!e.gaps[i];el(box,'summary','核對或修正漏點 '+(i+1));
   const ref=choose(box,'證據',[[ '', '未選擇' ],...e.sources.map(s=>[s.ref,s.ref+' · '+s.source])],e.gaps[i]?.ref||'',()=>{});
   const issue=el(el(box,'label','漏點'),'textarea'),trigger=el(el(box,'label','判斷規則'),'textarea');
   issue.value=e.gaps[i]?.issue||'';trigger.value=e.gaps[i]?.trigger||'';checks.push({ref,issue,trigger})
  }
  async function decide(confirmed){
   const selected=confirmed?[]:checks.filter(c=>c.ref.value).map(c=>({ref:c.ref.value,issue:c.issue.value.trim(),trigger:c.trigger.value.trim()}));
   if(!confirmed&&(!selected.length||selected.some(g=>!g.issue||!g.trigger)))throw Error('請選原文，寫低漏點同判斷規則。');
   await updateEvent(e,{confirmed,selected,status:'confirming'});await syncOne(e)
  }
  const r=dock();button(r,'記錄漏點',()=>decide(false));button(r,'確認通過',()=>decide(true),'primary')
 }else if(sending.has(e.id))para(root,'等待 StudyOS 確認…');
 else if(['pending','confirming'].includes(e.status)){
  el(root,'p',e.warning||'未送出，連線後可用同一作答編號重送。','warn');
  button(root,'重試同一份作答',()=>syncOne(e),'primary')
 }else{
  const c=dock();button(c,'返回首頁',home);
  if(window.studyOSBridge)button(c,'下一題 →',()=>nextOfficial(lesson),'primary')
 }
}
init().catch(error);

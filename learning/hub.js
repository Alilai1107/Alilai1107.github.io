'use strict';
const $=id=>document.getElementById(id),root=$('app'),nav=$('nav'),DB=HubStore,adapter=StudyAdapter;
const labels={blank:'白紙重建',retry:'延遲補寫',twin:'概念辨析',case:'案例挑戰',compress:'五詞壓縮',connect:'概念連線'};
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
let packs=[Games.demo],pack=Games.demo,lesson='',events=[],drafts=[],active=null,prepared=[],queue=[],daily=false,completed=0,working=false;
const cards=()=>pack.cards.filter(c=>!lesson||lesson===c.lesson);
const course=p=>p.sem+' · '+p.sub;
const due=()=>cards().filter(c=>c.due==null||c.due<=Date.now());
const getId=()=>crypto.randomUUID();
function screen(page){
 active=null;root.replaceChildren();nav.replaceChildren();msg('');nav.hidden=!page;
 if(page)for(const [name,f] of [['首頁',home],['教材',library],['紀錄',historyPage]]){
  const b=button(nav,name,f);if(name===page)b.setAttribute('aria-current','page')
 }
 root.focus({preventScroll:true});window.scrollTo(0,0)
}
function filterUI(){
 const f=el(root,'div',null,'filters');
 choose(f,'學期及科目',packs.map((p,i)=>[String(i),course(p)]),String(packs.indexOf(pack)),v=>{
 pack=packs[Number(v)];lesson='';try{localStorage.setItem('hub2-active',pack.id)}catch{}home()});
 choose(f,'課堂',[['','全部課堂'],...[...new Set(pack.cards.map(c=>c.lesson))].map(l=>[l,l])],lesson,v=>{lesson=v;home()})
}
function tile(p,n,title,desc,fn){const b=button(p,'',fn,'tile');el(b,'b',n);el(b,'span',title);el(b,'small',desc);return b}
function home(){
 screen('首頁');daily=false;queue=[];filterUI();
 if(window.studyOSBridge){
  const api=window.studyOSBridge,box=card();
  const cur=api.courses.find(c=>c.id===api.activeCourse)||api.courses[0];
  el(box,'small','StudyOS 本機引擎已連線 · FSRS + 10 分鐘補寫 + Ollama 紅筆');
  if(api.courses.length>1){
   choose(box,'StudyOS 科目',api.courses.map(c=>[c.id,c.label+'（'+c.due+' 到期）']),api.activeCourse,v=>{api.setCourse(v);home()})
  }else if(cur){
   el(box,'h3',cur.label+' · '+cur.due+' 到期'+(cur.repair?' · '+cur.repair+' 待補寫':'')+(cur.blind?' · '+cur.blind+' 盲點':''))
  }
  const r2=row(box);
  button(r2,'StudyOS · 取得下一題',nextOfficial,'primary');
  button(r2,'講義語意搜尋（Embedding）',ctxPage);
 }
 const pending=events.filter(e=>['pending','confirming','feedback'].includes(e.status));
 if(pending.length)button(root,'待處理 StudyOS 作答：'+pending.length,historyPage,'list');
 const draft=drafts.filter(d=>d.pack===pack.id).sort((a,b)=>b.time-a.time)[0];
 if(draft)button(root,'繼續未交嘅'+labels[draft.task.mode]+' →',()=>resume(draft),'list');
 const hero=el(root,'section',null,'hero'),n=due().length;
 el(hero,'small',pack.kind+'　/　只練習，未同步');
 el(hero,'h1',pack===Games.demo?'每日重溫':pack.kind==='舊版練習'?'自主重溫':n+' 項快照已到期');
 el(hero,'p',pack===Games.demo?'先試一輪，再匯入自己嘅 StudyOS 課程。':pack.kind==='舊版練習'?'依照教材次序自主練習。':'跟快照日期練習，唔代表即時排程。正式補寫請用 StudyOS。');
 button(hero,n?'開始重溫 →':'暫無到期題',()=>{daily=true;completed=0;queue=due().map(c=>Games.make('blank',[c]));nextDaily()}).disabled=!n;
 const r=row(root);el(r,'h2','自主練習');button(r,'匯入教材',library);
 const g=el(root,'div',null,'grid');
 tile(g,'01','白紙重建','唔睇提示，完整講返',()=>single('blank'));
 tile(g,'02','概念辨析','改一個條件，再判斷',()=>pairs('twin'));
 tile(g,'03','案例挑戰','陌生情境 · 示範題庫',caseStart);
 tile(g,'04','進階練習','五詞壓縮、概念連線',advanced);
 const links=el(root,'div',null,'links');
 for(const [name,path] of [['英文讀寫','study.html'],['跟讀與重述','shadowing.html'],['返回地圖','index.html#study']])el(links,'a',name).href=path;
 el(root,'footer','練習紀錄只留喺呢個瀏覽器。正式成績、補寫同排程由 StudyOS 管理。');
}
function bar(title,back=home){const r=row(root);button(r,'← 返回',back);el(r,'small',title)}
function library(){
 screen('教材');el(root,'h1','我的教材');
 para(root,'喺 Mac 用 studyos export 匯出，再選取 version 1 JSON。講義處理由 StudyOS 負責，呢度唔會重新拆教材。');
 const p=card(),file=el(el(p,'label','匯入私人快照或舊版備份'),'input');file.type='file';file.accept='.json,application/json';
 const target=el(p,'div');
 function preview(data){
  prepared=adapter.parse(data);target.replaceChildren();
  for(const g of prepared){
   const old=packs.find(a=>a.id===g.id);
   el(target,'p',course(g)+' · '+g.cards.length+' 項'+(old?'（會取代同科快照，保留原作答紀錄）':''))
  }
  para(target,'儲存後完整快照會留喺呢個瀏覽器，包括參考答案。只喺私人裝置使用。');
  button(target,'確認快取並開始練習',async()=>{
   for(const g of prepared){await DB.put('packs',g);packs=packs.filter(a=>a.id!==g.id);packs.push(g)}
   pack=prepared[0];lesson='';prepared=[];try{localStorage.setItem('hub2-active',pack.id)}catch{}home();msg('已讀取快照。呢度嘅作答唔會改動 StudyOS。')
  },'primary')
 }
 file.onchange=async()=>{target.replaceChildren();try{const f=file.files[0];if(!f)return;if(f.size>25000000)throw Error('快照大過 25 MB，請按科目分開匯入。');preview(JSON.parse(await f.text()))}catch(e){error(e)}};
 button(p,'讀取此瀏覽器舊版教材',async()=>{const old=await DB.legacy();if(!old.length)throw Error('此網址冇舊版資料，可改用匯入 JSON。');preview({version:1,cards:old})});
 el(root,'h2','已快取課程');
 for(const g of packs){
  const box=card();el(box,'h3',course(g));para(box,g.kind+' · '+g.cards.length+' 項');
  const r=row(box);button(r,'使用呢科',()=>{pack=g;lesson='';home()});
  if(g!==Games.demo)button(r,'移除快照',async()=>{
   if(!confirm('只移除此瀏覽器嘅課程快照，作答及草稿仍會保留。確定？'))return;
   await DB.remove('packs',g.id);packs=packs.filter(p=>p!==g);if(pack===g){pack=Games.demo;lesson=''}library()
  });
  const details=el(box,'details');el(details,'summary','查看教材原文');for(const c of g.cards){el(details,'h3',c.q);el(details,'p',c.a);el(details,'small',c.source)}
 }
}
function advanced(){
 screen('首頁');bar('進階練習');el(root,'h1','重組與連結');
 button(root,'五詞壓縮 · 保留意思，再重建',()=>single('compress'),'list');
 button(root,'概念連線 · 自選有關係嘅一對',()=>pairs('connect'),'list');
}
function single(mode){
 const list=cards(),used=events.filter(e=>e.pack===pack.id&&e.task.mode===mode).map(e=>e.task.ids[0]);
 const c=list.find(c=>!used.includes(c.id))||list.slice().sort((a,b)=>used.lastIndexOf(a.id)-used.lastIndexOf(b.id))[0];
 if(c)begin(Games.make(mode,[c]))
}
function pairs(mode){
 screen('首頁');bar(labels[mode]);el(root,'h1',mode==='twin'?'邊個條件令你改判？':'點解兩者有關？');
 const list=cards();if(list.length<2){para(root,'請選全部課堂，或者匯入至少兩個概念。');return}
 if(pack===Games.demo&&mode==='twin'){
  para(root,'先判斷原情境，鎖定後先睇第二個版本。');
  for(const t of Games.twins){const a=list[t[0]],b=list[t[1]];button(root,a.q+' / '+b.q,()=>begin(Games.twin(a,b,t)),'list')}
 }
 const p=card();el(p,'h3','自選配對');
 para(p,mode==='twin'?'揀兩個容易混淆嘅概念，自己造一對只差一個條件嘅例子。':'揀兩個有明確關係嘅概念，解釋連結同限制。');
 const options=list.map((c,i)=>[String(i),c.q+' · '+c.lesson]);
 const a=choose(p,'概念 A',options,'0',()=>{}),b=choose(p,'概念 B',options,'1',()=>{});
 button(p,'開始配對',()=>{const x=list[+a.value],y=list[+b.value];if(x.id===y.id||x.q===y.q)throw Error('請選兩個唔同概念。');
 begin(mode==='twin'?Games.twin(x,y):Games.make(mode,[x,y]))},'primary')
}
function caseStart(){
 const used=events.filter(e=>e.task.mode==='case').map(e=>e.task.ids[0]);
 const tasks=Games.cases.map((_,i)=>Games.scenario(i));
 const task=tasks.find(t=>!used.includes(t.ids[0]))||tasks.sort((a,b)=>used.lastIndexOf(a.ids[0])-used.lastIndexOf(b.ids[0]))[0];
 begin(task,Games.demo)
}
function nextDaily(){if(queue.length)begin(queue.shift());else{screen('首頁');el(root,'h1','完成本輪重溫');para(root,'已交 '+completed+' 項本機練習。快照日期保持不變。');button(root,'返回首頁',home,'primary')}}
function begin(task,owner=pack){
 active={id:getId(),task,pack:owner.id,course:course(owner),time:Date.now(),values:Games.fields(task).map(()=>''),step:task.mode==='compress'?'keywords':'write',confidence:null,keys:'',hintUsed:task.mode==='compress'};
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
 el(r,'small',d.prompt?'StudyOS · '+labels[t.mode]:daily?'重溫 · '+(completed+1)+' / '+(completed+1+queue.length):labels[t.mode]+(t.mode==='case'?' · 示範':''));
 el(root,'h2',t.mode==='case'?'未標示概念嘅案例':t.topics.join(' × '));
 if(Array.isArray(t.slots)&&t.slots.length)para(root,'回憶骨架：'+t.slots.join(' ／ '));
 if(d.step==='confidence'){confidence(d);return}
 if(d.step==='keywords'){
  el(root,'blockquote',t.refs[0].body);const f=el(el(root,'label','保留一至五個提示詞，用空格分隔'),'input');f.value=d.keys;
  f.oninput=()=>{d.keys=f.value;saveDraft(d).catch(()=>{})};
  button(dock(),'收起原文',async()=>{if(!d.keys.trim()||d.keys.trim().split(/[\s，、,]+/).length>5)throw Error('請填一至五個提示詞');d.step='write';await saveDraft(d);play(d)},'primary');return
 }
 if(t.scene)el(root,'blockquote',t.scene);
 if(d.keys)el(root,'p',d.keys,'tag');
 const twin=t.mode==='twin',first=twin&&d.step==='write';
 if(twin&&!first){el(root,'small','第一輪已鎖定');el(root,'blockquote',d.values[0]);if(t.change){el(root,'h3','只改以下條件');el(root,'blockquote',t.change)}}
 const fields=Games.fields(t);
 fields.forEach((name,i)=>{
  if(twin&&(first?i!==0:i===0))return;
  const f=el(el(root,'label',name),'textarea',null,fields.length===1?'paper':'');f.value=d.values[i];f.rows=fields.length===1?8:3;
  f.autocomplete='off';f.spellcheck=false;f.oninput=()=>{d.values[i]=f.value;saveDraft(d).catch(()=>{})}
 });
 para(root,'可用手機鍵盤咪高峰口述。草稿只保存在此裝置。');
 const controls=dock();
 button(controls,'唔識',()=>{if(confirm('會鎖定已有內容，記作唔識，唔計通過。'))commit(d,true).catch(error)});
 button(controls,first?'鎖定第一輪':'完成作答',async()=>{
  if((first?[d.values[0]]:d.values).some(v=>!v.trim()))throw Error('請完成作答，或者揀「唔識」。');
  d.step=first?'second':'confidence';await saveDraft(d);play(d)
 },'primary')
}
function confidence(d){
 el(root,'h1','有幾肯定？');para(root,'提交前可以修改。揭曉後原答案同信心會一齊鎖定。');
 const p=card(),v=el(p,'div',d.confidence==null?'未選':d.confidence+'%','big');
 const range=el(p,'input');range.type='range';range.min=0;range.max=100;range.value=d.confidence??50;range.setAttribute('aria-label','信心百分比');
 function pick(n){v.textContent=n+'%';range.value=n;d.confidence=n;saveDraft(d).catch(()=>{})}
 range.oninput=()=>pick(Number(range.value));range.onchange=range.oninput;
 const choices=row(p);for(const n of [0,25,50,75,100])button(choices,n+'',()=>pick(n));
 el(root,'blockquote',d.values.join('\n\n'));
 const controls=dock();button(controls,'返回修改',()=>{d.step=d.task.mode==='twin'?'second':'write';play(d)});
 button(controls,'鎖定並核對',async()=>{if(d.confidence==null)throw Error('請先揀信心值。');await commit(d,false)},'primary')
}
async function commit(d,skip){
 if(working)return;working=true;
 try{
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
  else if(!fromHistory&&t.mode==='case')button(c,'下一案例',caseStart,'primary');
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
function historyPage(){
 screen('紀錄');el(root,'h1','本機練習紀錄');para(root,'未連接 StudyOS。以下係原答案同自評，唔屬於正式成績，唔會自動補交。');
 if(!drafts.length&&!events.length)para(root,'未有紀錄，可以先試一題。');
 for(const d of [...drafts].reverse()){
  const p=card();el(p,'small',d.course);const r=row(p);button(r,'繼續草稿 · '+labels[d.task.mode],()=>resume(d));
  button(r,'捨棄',async()=>{if(confirm('確定捨棄呢份草稿？')){await DB.remove('drafts',d.id);drafts=drafts.filter(x=>x.id!==d.id);historyPage()}})
 }
 for(const e of [...events].sort((a,b)=>b.time-a.time)){
  const p=card();el(p,'small',e.course+' · '+new Date(e.time).toLocaleString('zh-HK'));
  el(p,'h3',labels[e.task.mode]+' · '+(e.task.topics.join(' × ')||'示範'));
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
window.addEventListener('studyos-bridge-ready',()=>{
 net();
 const cur=nav.querySelector('[aria-current="page"]');
 if(!active&&cur&&cur.textContent==='首頁')home();
});
function ctxPage(){
 screen('首頁');bar('StudyOS · 講義語意搜尋');
 el(root,'h1','講義語意搜尋');
 para(root,'直接搜尋 StudyOS 資料庫（本機 qwen3-embedding 向量＋關鍵字），只回傳一手原文同已保留錯題規則，唔搜 Reflection。');
 const box=card(),input=el(el(box,'label','輸入概念或問題'),'input');
 input.placeholder='例如：短期記憶點樣維持 / sensory register';
 const lit=el(el(box,'label',''),'input');lit.type='checkbox';lit.parentElement.append(' 只用字面搜尋（唔開向量模型）');
 const out=el(root,'div');
 async function go(){
  const q=input.value.trim();if(!q)return;
  out.replaceChildren();para(out,'搜尋中（首次會自動為講義建立向量索引）…');
  const res=await bridge().search(q,{literal:lit.checked,limit:5});
  out.replaceChildren();
  para(out,res.semantic?'已用本機 Embedding 向量＋關鍵字搜尋':'已用字面關鍵字搜尋');
  if(!res.results.length){para(out,'未找到符合原文。');return}
  for(const item of res.results){
   const c=card();el(c,'small',item.source);el(c,'h3',item.topic);el(c,'blockquote',item.text)
  }
 }
 input.onkeydown=e=>{if(e.key==='Enter')go().catch(error)};
 button(box,'搜尋一手原文',go,'primary');
}
async function init(){
 net();await DB.open();const data=await Promise.all(['packs','drafts','events'].map(DB.list));
 packs.push(...data[0]);drafts=data[1];events=data[2];
 try{pack=packs.find(p=>p.id===localStorage.getItem('hub2-active'))||Games.demo}catch{}
 home();
 if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('./learning-sw.js').catch(()=>msg('未能快取網頁，離線重開可能無法使用。'))
}
// Optional same-page transport supplied by an authenticated private host only.
const statuses={pending:'待送核對',feedback:'待本人確認',confirming:'待提交確認',done:'引擎已確認',conflict:'題目版本已更新',skipped:'已跳過，未交卷'};
function bridge(){
 const api=window.studyOSBridge;
 if(!api||typeof api.scope!=='string'||!api.scope||!['next','grade','submit'].every(k=>typeof api[k]==='function'))throw Error('此頁未接通 StudyOS，作答只留喺本機。');
 return api
}
async function nextOfficial(){
 const api=bridge(),raw=await api.next();
 if(!raw){msg('StudyOS 暫時冇到期題。');return}
 const {prompt,model}=adapter.receive(raw);
 if(Array.isArray(raw.slots))model.slots=raw.slots;
 const matches=d=>d.scope===api.scope&&d.prompt?.task===prompt.task&&d.prompt.revision===prompt.revision;
 const prior=events.find(d=>matches(d)&&d.status!=='skipped');
 if(prior){official(prior);return}
 const old=drafts.find(matches);if(old){resume(old);return}
 daily=false;queue=[];
 play({id:getId(),task:model,prompt,scope:api.scope,course:raw.course||'StudyOS',pack:'engine',time:Date.now(),values:Games.fields(model).map(()=>''),step:'write',confidence:null,hintUsed:false})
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
   await updateEvent(e,{status:'done',result:e.confirmed?'已確認通過':'已確認漏點',due:out.due||null,rule:out.rule||''})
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
  if(window.studyOSBridge)button(c,'下一題 →',nextOfficial,'primary')
 }
}
init().catch(error);

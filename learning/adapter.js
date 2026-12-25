// Local practice only. No server address or secret is inferred from an imported file.
const HubStore=(()=>{
 let db;
 async function open(){
  return new Promise((ok,no)=>{
   const r=indexedDB.open('learning-hub-practice-v2',1);
   r.onupgradeneeded=()=>{for(const n of ['packs','events','drafts'])r.result.createObjectStore(n,{keyPath:'id'})};
   r.onerror=()=>no(r.error);r.onsuccess=()=>{db=r.result;ok()}
  })
 }
 function transact(names,fn){
  return new Promise((ok,no)=>{
   const t=db.transaction(names,'readwrite');let error;
   t.oncomplete=()=>ok();t.onabort=()=>no(error||t.error||Error('未能寫入本機'));
   fn(n=>t.objectStore(n),msg=>{error=Error(msg);t.abort()})
  })
 }
 function list(n){return new Promise((ok,no)=>{
  const r=db.transaction(n).objectStore(n).getAll();r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)
 })}
 const put=(n,obj)=>transact([n],get=>get(n).put(obj));
 const remove=(n,id)=>transact([n],get=>get(n).delete(id));
 function draft(obj){return transact(['drafts','events'],get=>{
  const r=get('events').get(obj.id);r.onsuccess=()=>{if(!r.result)get('drafts').put(obj)}
 })}
 function lock(e){return transact(['events','drafts'],(get,abort)=>{
  const r=get('events').get(e.id);
  r.onsuccess=()=>{
   if(r.result)return abort('呢次答案已鎖定，請到紀錄查看。');
   get('events').add(e);get('drafts').delete(e.id)
  }
 })}
 function confirm(id,result,note){return transact(['events'],(get,abort)=>{
  const r=get('events').get(id);r.onsuccess=()=>{
   if(!r.result||r.result.result)return abort('已核對或找不到原紀錄。');
   get('events').put({...r.result,result,note,checkedAt:Date.now()})
  }
 })}
 async function legacy(){
  if(indexedDB.databases&&!(await indexedDB.databases()).some(d=>d.name==='study-hub-v1'))return [];
  return new Promise((ok,no)=>{
   const req=indexedDB.open('study-hub-v1');
   req.onupgradeneeded=()=>req.transaction.abort();
   req.onerror=()=>req.error?.name==='AbortError'?ok([]):no(req.error);
   req.onsuccess=()=>{const old=req.result;
    if(!old.objectStoreNames.contains('cards')){old.close();ok([]);return}
    const r=old.transaction('cards').objectStore('cards').getAll();r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);old.close()
   }
  })
 }
 function transition(id,from,patch){return transact(['events'],(get,abort)=>{
  const r=get('events').get(id);r.onsuccess=()=>{
   if(!r.result||r.result.status!==from)return abort('狀態已改變，請重新載入紀錄。');
   get('events').put({...r.result,...patch})
  }
 })}
 return {open,list,put,remove,draft,lock,confirm,legacy,transition}
})();
const StudyAdapter=(()=>{
 const key=(...parts)=>JSON.stringify(parts);
 function parse(data){
  if(data?.version!==1||!Array.isArray(data.cards)||!data.cards.length)throw Error('需要 StudyOS export 或舊版 Learning Hub 嘅 version 1 JSON。');
  const groups=new Map();
  for(const raw of data.cards){
   if(!raw||!['sem','sub','lesson','q','a'].every(k=>typeof raw[k]==='string'&&raw[k].trim()))throw Error('教材缺少學期、科目、課堂、概念或原文。');
   const {sem,sub,lesson,q,a}=raw,source=String(raw.source||lesson);
   const sid=typeof raw.studyId==='string'&&raw.studyId.trim()?raw.studyId:null;
   const pack=key(sid?'studyos':'legacy',sem,sub);
   const id=key(pack,sid||[lesson,source,q,a]);
   if(!groups.has(pack))groups.set(pack,{id:pack,sem,sub,kind:sid?'StudyOS 快照':'舊版練習',cards:new Map()});
   const cards=groups.get(pack).cards;
   const card={id,sem,sub,lesson,q,a,source,studyId:sid,due:sid&&Number.isSafeInteger(raw.due)?raw.due:null};
   if(cards.has(id)&&JSON.stringify(cards.get(id))!==JSON.stringify(card))throw Error('快照內同一 studyId 有兩個版本，請重新匯出。');
   cards.set(id,card)
  }
  return [...groups.values()].map(g=>({...g,cards:[...g.cards.values()]}))
 }
 // Snapshot studyId is not an engine revision. Never turn a practice event into a graded submission.
 function packet(prompt,attempt){
  if(!prompt||typeof prompt.task!=='string'||!prompt.task||!Number.isSafeInteger(prompt.revision)||prompt.revision<0||
     !['blank','twin','retry','case'].includes(prompt.mode)||!attempt.id||!attempt.answer?.trim()||
     !Number.isInteger(attempt.confidence)||attempt.confidence<0||attempt.confidence>100)throw Error('題目版本或作答資料不完整');
  return {task:prompt.task,revision:prompt.revision,mode:prompt.mode,attemptId:attempt.id,
    answer:attempt.answer,confidence:attempt.confidence,hintUsed:!!attempt.hintUsed}
 }
 // A private, authorized transport may be supplied by StudyOS later. No default network calls.
 async function handoff(transport,entry){
  if(!entry.prompt||!transport)throw Error('練習快照不可當正式交卷。');
  const p=packet(entry.prompt,entry);
  try{return await transport(p)}catch(err){if(err.status===409)return {state:'conflict',attemptId:p.attemptId};throw err}
 }
 function receive(raw){
  if(!raw||!['blank','twin','retry','case'].includes(raw.mode)||typeof raw.task!=='string'||!raw.task||
    !Number.isSafeInteger(raw.revision)||raw.revision<0||!Array.isArray(raw.topics)||
    !raw.topics.every(s=>typeof s==='string'&&s.trim())||
    (raw.mode==='blank'&&raw.topics.length!==1)||(raw.mode==='twin'&&raw.topics.length!==2)||
    (raw.mode==='retry'&&![1,2].includes(raw.topics.length))||
    (raw.mode==='case'&&(!raw.scene||typeof raw.scene!=='string')))throw Error('StudyOS 題目格式不符，未開始作答。');
  const {task,revision,mode}=raw;
  const prompt={task,revision,mode};
  const model={mode,topics:mode==='case'?[]:raw.topics.slice(),ids:[task],refs:[]};
  if(mode==='case')model.scene=raw.scene;
  if(mode==='twin'&&typeof raw.scene==='string'&&typeof raw.change==='string'&&raw.scene&&raw.change){
   model.scene=raw.scene;model.change=raw.change
  }
  return {prompt,model}
 }
 return {parse,packet,handoff,key,receive}
})();

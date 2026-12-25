const $=id=>document.getElementById(id);
const el=(tag,parent,text,cls)=>{const x=document.createElement(tag);if(text!=null)x.textContent=text;if(cls)x.className=cls;parent.append(x);return x};
function btn(parent,text,fn,cls='plain'){const b=el('button',parent,text,cls);b.onclick=fn;return b}
const mix=list=>{const a=list.slice();for(let j=a.length-1;j>0;j--){let i=Math.floor(Math.random()*(j+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const modes=['白紙重建','概念辨析','原文填空','五詞壓縮','概念連線'];
const hints=['無提示講出概念，再對照講義','由解釋揀概念，選項來自本科','補回被抽走嘅關鍵詞','用最多五個提示詞重建內容','抽兩個概念，講關係或分別'];
const identity=c=>JSON.stringify([c.sem,c.sub,c.lesson,c.q,c.a].map(s=>clean(s).toLowerCase()));
let db,all=[],pool=[],draft=[],queue=[],round=0,pass=0,mode=0;
const empty={due:0,stage:0,tries:0,blind:0};
function store(rows){
 return new Promise((resolve,reject)=>{
 const tx=db.transaction('cards','readwrite'),os=tx.objectStore('cards');
 for(const c of rows)os.put(c);
 tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
 });
}
function fail(e){$('notice').textContent='未完成：'+e.message+'。請檢查儲存空間或瀏覽器權限。'}
function options(id,values,selected,any=false){
 const s=$(id);s.replaceChildren();if(any)s.add(new Option('全部課堂',''));
 for(const v of new Set(values))s.add(new Option(v,v));
 if([...s.options].some(o=>o.value===selected))s.value=selected;
}
function refresh(sem=$('term').value,sub=$('subject').value,lesson=$('chapter').value){
 $('library').hidden=!all.length;
 options('term',all.map(c=>c.sem),sem);
 const a=all.filter(c=>c.sem===$('term').value);
 options('subject',a.map(c=>c.sub),sub);
 const b=a.filter(c=>c.sub===$('subject').value);
 options('chapter',b.map(c=>c.lesson),lesson,true);
 pool=b.filter(c=>!$('chapter').value||c.lesson===$('chapter').value);
 for(const [id,k] of [['sems','sem'],['subs','sub']]){
  $(id).replaceChildren();for(const v of new Set(all.map(c=>c[k])))el('option',$(id)).value=v;
 }
 $('play').hidden=true;$('modes').hidden=false;summary();
 try{localStorage.setItem('hub-scope',JSON.stringify([$('term').value,$('subject').value,$('chapter').value]))}catch{}
}
function summary(){
 const due=pool.filter(c=>c.due<=Date.now());
 $('scope').textContent=$('term').value+' / '+$('subject').value;
 $('today').textContent=due.length?'今日重溫 '+due.length+' 項':'今日暫時冇到期項目';
 $('stats').textContent='共 '+pool.length+' 項　·　未試 '+pool.filter(c=>!c.tries).length+'　·　高信心答錯待修正 '+pool.filter(c=>c.blind).length;
 $('due').disabled=!due.length;
 $('cards').replaceChildren();
 for(const c of pool){
 const box=el('article',$('cards'));el('b',box,c.q);el('p',box,c.a);
 el('small',box,c.source+' · '+(c.tries?'已練 '+c.tries+' 次，下次 '+new Date(c.due).toLocaleDateString('zh-HK'):'未練習')+(c.blind?' · 盲點':''));
 }
 $('modes').replaceChildren();
 modes.forEach((m,i)=>{
 const b=btn($('modes'),m,()=>start(i),'tile');
 const off=i===1?pool.filter(canQuiz).length===0:i===4?new Set(pool.map(c=>c.q)).size<2:false;
 b.disabled=off;el('small',b,off?'需要多兩個不同概念或清晰定義':hints[i])
 });
}
const request=indexedDB.open('study-hub-v1',1);
request.onupgradeneeded=()=>request.result.createObjectStore('cards',{keyPath:'id'});
request.onerror=()=>fail(request.error);
request.onsuccess=()=>{
 db=request.result;const read=db.transaction('cards').objectStore('cards').getAll();
 read.onerror=()=>fail(read.error);
 read.onsuccess=()=>{
 all=read.result;let prefs=[];try{prefs=JSON.parse(localStorage.getItem('hub-scope'))||[]}catch{}
 $('notice').textContent='';
 document.querySelector('main').hidden=false;refresh(...prefs);
 $('importer').hidden=all.length>0;
 }
};
$('term').onchange=()=>refresh($('term').value,'','');
$('subject').onchange=()=>refresh($('term').value,$('subject').value,'');
$('chapter').onchange=()=>refresh();
$('add').onclick=()=>{
 $('importer').hidden=false;
 if(!$('sem').value)$('sem').value=$('term').value;
 if(!$('sub').value)$('sub').value=$('subject').value;
 $('sem').focus()
};
$('cancel').onclick=()=>{$('importer').hidden=true};
function resetDraft(){draft=[];$('preview').replaceChildren();$('save').hidden=true;$('feedback').textContent=''}
for(const id of ['raw','files','lesson'])$(id).oninput=resetDraft;
$('example').onclick=()=>{
 if($('raw').value||$('files').files.length){$('feedback').textContent='先清空已貼文字同已選檔案，再試示例。';return}
 $('sem').value='示例學期';$('sub').value='學習心理學';$('lesson').value='行為與學習';
 $('raw').value='Negative reinforcement: Removing an unpleasant stimulus increases a behaviour.\nPositive reinforcement: Adding a rewarding consequence increases a behaviour.\nPunishment: A consequence reduces the future frequency of a behaviour.\nExtinction: A previously reinforced behaviour weakens when reinforcement stops.';
 $('extract').click()
};
$('extract').onclick=async()=>{
 resetDraft();const notes=$('raw').value.trim(),files=[...$('files').files],lesson=clean($('lesson').value);
 if(!notes&&!files.length){$('feedback').textContent='請先貼文字或揀檔案。';return}
 const controls=document.querySelectorAll('#importer input,#importer textarea,#importer button');
 controls.forEach(e=>e.disabled=true);const warnings=[];
 try{
 function parse(parts,name){
 let count=0;
 parts.forEach((page,n)=>{
 const source=name+(parts.length>1?' · p.'+(n+1):'');
 const rows=derive(page);
 if(!rows.length&&parts.length>1)warnings.push(source+' 未抽到文字');
 for(const row of rows){
 const box=el('article',$('preview')),label=el('label',box),check=el('input',label);
 check.type='checkbox';check.checked=true;label.append(' '+source);
 const q=el('input',box);q.value=row.q;q.setAttribute('aria-label','概念');
 const a=el('textarea',box);a.rows=3;a.value=row.a;a.setAttribute('aria-label','講義解釋');
 draft.push({q,a,check,source,lesson:lesson||name});count++
 }
 });
 if(!count)warnings.push(name+'：未抽到可用文字，請貼文字版。')
 }
 if(notes)parse([notes],'貼上筆記');
 for(const file of files){
 $('feedback').textContent='讀取 '+file.name+'…';
 try{parse(await pages(file),file.name)}catch(e){warnings.push(file.name+'：'+e.message)}
 }
 $('feedback').textContent=['抽出 '+draft.length+' 項。請核對概念、斷句同解釋，取消勾選唔需要嘅項目。',...warnings].join('\n');
 $('save').hidden=!draft.length;
 }finally{controls.forEach(e=>e.disabled=false)}
};
async function merge(rows){
 const unique=new Map(all.map(c=>[c.id,c])),added=[];
 for(const c of rows){c.id=identity(c);if(!unique.has(c.id)){unique.set(c.id,c);added.push(c)}}
 await store(added);all.push(...added);
 const first=added[0]||rows[0];if(first)refresh(first.sem,first.sub,'');
 $('notice').textContent='已加入 '+added.length+' 項，略過 '+(rows.length-added.length)+' 項重複內容。';return added.length;
}
$('save').onclick=async()=>{
 const sem=clean($('sem').value),sub=clean($('sub').value);
 const rows=draft.filter(d=>d.check.checked).map(d=>({sem,sub,lesson:d.lesson,source:d.source,q:clean(d.q.value),a:clean(d.a.value),...empty}));
 if(!sem||!sub||!rows.length||rows.some(c=>!c.q||!c.a)){$('feedback').textContent='請填學期、科目，並保留至少一組完整概念及解釋。';$('feedback').scrollIntoView();return}
 $('save').disabled=true;
 try{await merge(rows);resetDraft();for(const id of ['raw','files','lesson','sem','sub'])$(id).value='';$('importer').hidden=true;window.scrollTo(0,0)}
 catch(e){fail(e)}finally{$('save').disabled=false}
};
$('export').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,cards:all})],{type:'application/json'}));
 a.download='Study-Hub-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
};
$('restore').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 try{
 const data=JSON.parse(await f.text());
 if(data.version!==1||!Array.isArray(data.cards)||!data.cards.every(c=>['sem','sub','lesson','source','q','a'].every(k=>typeof c[k]==='string'&&c[k].trim())&&Object.keys(empty).every(k=>Number.isSafeInteger(c[k])&&c[k]>=0)&&c.stage<=5))throw Error('格式不符');
 await merge(data.cards);$('importer').hidden=!!all.length;window.scrollTo(0,0)
 }catch(err){$('notice').textContent='備份未匯入：'+err.message}finally{e.target.value=''}
};
function alternatives(c){return [...new Set(pool.filter(t=>t.a!==c.a&&t.q!==c.q&&!c.a.toLowerCase().includes(t.q.toLowerCase())).map(t=>t.q))]}
function canQuiz(c){return !c.a.toLowerCase().includes(c.q.toLowerCase())&&alternatives(c).length>0}
$('due').onclick=()=>start(-1);
function start(m){
 mode=m;round=pass=0;
 queue=mix(pool.filter(c=>m===-1?c.due<=Date.now():m===1?canQuiz(c):true));
 if(m===-1)queue.sort((a,b)=>b.blind-a.blind||Number(!a.tries)-Number(!b.tries)||a.due-b.due);
 queue=queue.slice(0,5);$('play').hidden=false;$('modes').hidden=true;question()
}
function question(){
 const root=$('play');root.replaceChildren();root.focus();
 const row=el('div',root,null,'row');el('small',row,mode<0?'今日重溫':modes[mode]);
 btn(row,'返回遊戲',()=>refresh());
 if(round===queue.length){
 el('h2',root,'完成 '+round+' 項，通過 '+pass+' 項');el('p',root,'重建、壓縮、連線按自評計算。答錯嘅概念已加入重溫。');
 btn(root,'返回首頁',()=>refresh(),'');return
 }
 const c=queue[round],m=mode===-1?(c.stage===1?2:0):mode;
 el('p',root,(round+1)+' / '+queue.length+'　·　'+c.lesson);
 let other,field,target='',text='',busy=false;
 if(m===4)other=mix(pool.filter(t=>t.q!==c.q))[0];
 if(m===2){
 const candidates=c.a.match(/[A-Za-z][A-Za-z-]{4,}|\p{Script=Han}{2,5}/gu)||[];
 target=c.a.toLowerCase().includes(c.q.toLowerCase())?c.q:mix(candidates.filter(t=>!c.q.toLowerCase().includes(t.toLowerCase())))[0];
 if(!target)target=c.q;
 const full=c.a.toLowerCase().includes(target.toLowerCase())?c.a:c.q+'：'+c.a;
 const at=full.toLowerCase().indexOf(target.toLowerCase());target=full.slice(at,at+target.length);
 text=full.split(target).join(' _____ ');
 }
 el('h3',root,m===1?c.a:m===2?text:m===4?c.q+' × '+other.q:c.q);
 const work=el('div',root);
 const label=el('label',root,'作答前有幾肯定？'),conf=el('select',label);
 for(const v of ['未評估','唔肯定','有把握','非常肯定'])conf.add(new Option(v,v));
 const actions=el('div',root);
 function reveal(result,attempt){
  actions.replaceChildren();conf.disabled=true;if(field)field.readOnly=true;
  if(attempt!=null)el('p',actions,'你揀咗：'+attempt);
  if(m===2)el('b',actions,'原文用詞：'+target);
  for(const t of [c,other].filter(Boolean)){
   el('blockquote',actions,t.q+'：'+t.a);el('small',actions,t.source)
  }
  if(result==null){
   el('p',actions,m===4?'自評本題第一個概念：有冇講清兩者分別，或者用例子支持關係？':'對照原文：有冇漏咗必要條件、關係或方向？');
   btn(actions,'完整重建',()=>grade(true),'');btn(actions,'有遺漏，重溫',()=>grade(false))
  }else{
   el('p',actions,result?'答中原文。':'同原文唔一致，列入重溫。近義詞未必錯。');
   btn(actions,'記錄並繼續',()=>grade(result),'')
  }
 }
 async function grade(ok){
  if(busy)return;busy=true;
  const next={...c,tries:c.tries+1,blind:ok?0:Number(c.blind||conf.selectedIndex===3),stage:ok?Math.min(5,c.stage+1):0};
  if(ok&&c.tries&&c.due>Date.now()){next.stage=c.stage;next.due=c.due}
  else next.due=Date.now()+[0,1,3,7,14,30][next.stage]*86400000;
  try{await store([next]);Object.assign(c,next);if(ok)pass++;round++;summary();question()}catch(e){fail(e);busy=false}
 }
 if(m===1){
  for(const q of mix([c.q,...mix(alternatives(c)).slice(0,3)]))btn(actions,q,()=>reveal(q===c.q,q));
 }else{
  if(m===3)el('blockquote',work,c.a);
  field=el(m===2?'input':'textarea',work);field.rows=4;
  field.placeholder=['寫低或口述，再揭曉講義','','填回原文用詞','用空格分隔最多五個提示詞','講出關係、差異或點解唔應該硬扯上關係'][m];
  field.setAttribute('aria-label',field.placeholder);
  if(m===3){
   btn(actions,'收起原文，開始重建',()=>{
    const words=field.value.trim().split(/[\s,，、]+/).filter(Boolean);
    if(!words.length||words.length>5){field.setCustomValidity('請輸入一至五個提示詞');field.reportValidity();return}
    work.replaceChildren();el('b',work,words.join(' · '));field=el('textarea',work);field.rows=4;field.placeholder='用提示詞重新解釋';
    actions.replaceChildren();btn(actions,'核對原文',()=>reveal(null),'')
   },'');field.oninput=()=>field.setCustomValidity('')
  }else btn(actions,m===2?'核對':'揭曉原文',()=>reveal(m===2?clean(field.value).toLowerCase()===target.toLowerCase():null),'')
 }
}


const clean=s=>s.replace(/\s+/g,' ').trim();
async function pages(file){
 if(file.size>25*1024*1024)throw Error('超過 25 MB');
 const ext=file.name.split('.').pop().toLowerCase();
 if(['txt','md'].includes(ext))return [await file.text()];
 const data=new Uint8Array(await file.arrayBuffer());
 if(ext==='pdf'){
  const pdf=await import('./vendor/pdf.min.mjs');
  pdf.GlobalWorkerOptions.workerSrc=new URL('learning/vendor/pdf.worker.min.mjs',document.baseURI).href;
  const doc=await pdf.getDocument({data,isEvalSupported:false,useSystemFonts:true,cMapUrl:new URL('learning/vendor/cmaps/',document.baseURI).href,cMapPacked:true}).promise;
  const out=[];
  try{
   for(let n=1;n<=doc.numPages;n++){
    const page=await doc.getPage(n),content=await page.getTextContent();
    let lines='',y;
    for(const item of content.items){
     if(!item.str)continue;
     if(y!=null&&Math.abs(item.transform[5]-y)>Math.max(3,item.height*.6))lines+='\n';
     lines+=item.str+(item.hasEOL?'\n':' ');y=item.transform[5];
    }
    out.push(lines.replace(/(?<=\p{Script=Han}) +(?=\p{Script=Han})/gu,''));page.cleanup();
   }
  }finally{await doc.destroy()}
  return out;
 }
 if(!['pptx','docx'].includes(ext))throw Error('格式未支援');
 let size=0;
 const docs=fflate.unzipSync(data,{filter:f=>{
   if(!(/^ppt\/slides\/slide\d+\.xml$/.test(f.name)||f.name==='word/document.xml'))return false;
   if((size+=f.originalSize)>50*1024*1024)throw Error('解壓後太大');return true;
 }});
 return Object.keys(docs).sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).map(k=>{
  const xml=new DOMParser().parseFromString(fflate.strFromU8(docs[k]),'application/xml');
  return Array.from(xml.getElementsByTagNameNS('*','p'),p=>Array.from(p.getElementsByTagNameNS('*','t'),t=>t.textContent).join('')).join('\n');
 });
}
function derive(raw){
 const lines=raw.split(/\r?\n/).map(s=>clean(s.replace(/^[\s#>*•●▪·–-]+/,'').replace(/\*\*/g,''))).filter(s=>s&&!/^(?:page\s*)?\d+(?:\s*\/\s*\d+)?$/i.test(s));
 const rows=[];let heading='',buffer=[];
 const push=(q,a)=>{if(q&&a.length>=2)rows.push({q,a})};
 function flush(){
  const text=clean(buffer.join(' '));buffer=[];
  if(!text)return;
  if(heading){push(heading,text);heading='';return}
  for(const sentence of text.split(/(?<=[。！？])|(?<=[.!?])\s+(?=[A-Z])/)){
   if(sentence.length<8)continue;
   const words=sentence.match(/[A-Za-z][A-Za-z-]{4,}|\p{Script=Han}{2,6}/gu)||[];
   const token=words.filter(w=>! /^(these|there|which|about|their|would|should|could|where|because|while|other|those|during|between)$/i.test(w)).sort((a,b)=>b.length-a.length)[0];
   if(token&&sentence.length-token.length>=5)push(token,sentence);
   else push('重述：'+sentence.slice(0,12)+'…',sentence);
  }
 }
 for(const line of lines.flatMap(s=>s.split(/(?<=[。！？])\s*|(?<=[.!?])\s+(?=[A-Z\p{Script=Han}])/u).filter(Boolean))){
  const pair=line.match(/^(.{1,90}?)(?:\s*[:：=]\s*|\s+[–—-]\s+|\s+(?:is defined as|refers to|means|describes|is|are)\s+|(?:係指|是指|指的是|是|係))(.{2,})$/i);
  if(pair&&!/[。！？!?]/.test(pair[1])){
   flush();heading=clean(pair[1]);buffer=[pair[2]];continue;
  }
  if(!buffer.length&&line.length<=65&&!/[.!?。！？]$/.test(line)&&!heading&&lines.length>1){heading=line.replace(/[:：]$/,'');continue}
  if(buffer.join(' ').length+line.length>850)flush();
  buffer.push(line);
 }
 flush();
 if(!rows.length&&lines.length)push('重述本頁重點',lines.join(' '));
 return rows;
}

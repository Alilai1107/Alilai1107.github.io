const Games=(()=>{
 const cases=[
  ['一位剪片師習慣喺收到客戶訊息時關閉通知。每次關閉後，緊張感即時減輕。幾星期後，佢愈來愈快關閉通知。','Negative Reinforcement 係合理假設：移除不適後，關閉通知嘅行為增加。但亦可能係為咗專注工作，需要比較冇緊張感時嘅行為頻率。'],
  ['救生員培訓入面，學員睇四張相就識指出危險訊號；但到口試，教練叫佢自己列出訊號，佢就講唔出。','相片提供已呈現項目，屬於 Recognition；口試要求主動提取，屬於 Free Recall。同時要排除口語緊張因素，例如改用無選項書面題測試。'],
  ['某樂團招募自願參加者，用擲毫決定邊批人跟新方法練習。指揮話結果可以代表全港所有樂手。','擲毫分組只做到 Random Assignment，唔等於由全港樂手做 Random Sampling。自願樣本可能有選擇偏差，要知道招募範圍同未參加者有咩分別。'],
  ['一間餐廳規定遲到員工取消一次優先揀更機會。經理話：「咁一定會改到佢哋遲到。」目前未有下星期嘅出勤數據。','只知移除咗一項待遇，未知遲到頻率有冇下降。未足以斷言 Negative Punishment 生效，必須觀察同一目標行為日後嘅變化。'],
  ['一位同學轉咗新 locker 密碼一星期後，每次開新 locker 都會唔覺意㩒咗舊密碼。','舊記憶干擾新記憶提取，符合 Proactive Interference。如果要區分 Retroactive Interference，要睇佢而家仲記唔記得舊密碼。'],
  ['研究員用電腦喺全校學籍名單抽出二百人，之後由同學自行揀參加晨早班定夜晚班。晨早班成績較好。','抽樣有 Random Sampling，但上課時段冇 Random Assignment（係自選）。兩組可能原本已有差異，唔可以直接歸因於上課時間。']
 ];
 const make=(mode,cards,extra={})=>({mode,ids:cards.map(c=>c.id),topics:cards.map(c=>c.q),refs:cards.map(c=>({title:c.q,body:c.a,source:c.source})),...extra});
 function twin(a,b,template){
  return make('twin',[a,b],template?{scene:template[2],change:template[3],rubric:template[4]}:{})
 }
 function scenario(i){const [scene,rubric]=cases[i];return make('case',[],{scene,rubric,ids:['case-'+i]})}
 function fields(t){
  switch(t.mode){
   case 'blank':return ['自由作答'];
   case 'retry':return ['無提示補寫'];
   case 'twin':return t.scene?['原情境：你點判斷？依據係乜？','改變後：判斷有冇變？點解？','點解另一個概念唔適用？仲欠咩資料？']:['寫一個符合第一個概念嘅情境，指出判斷依據。','只改一個關鍵條件，令判斷轉向第二個概念。','指出改動同排除原判斷嘅理由。若不能反轉，解釋原因。'];
   case 'case':return ['你點解釋呢個情境？','邊項觀察支持你？','另一個可能解釋，或者要再查嘅資料？'];
   case 'compress':return ['用提示詞重建原意'];
   case 'connect':return ['兩者有咩關係？舉出反例或限制。']
  }
 }
 return {cases,make,twin,scenario,fields}
})();

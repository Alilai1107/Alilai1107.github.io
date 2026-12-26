const Games=(()=>{
 const concepts=[
  ['Free Recall','Retrieving previously learned information from memory with no answer options or explicit retrieval cues. Note whether any hidden cue is present.'],
  ['Recognition','Identifying previously encountered information when the item itself is presented among options. Correct recognition does not guarantee independent recall.'],
  ['Negative Reinforcement','A behavior removes or avoids an aversive stimulus, increasing the future frequency of that behavior. Negative means removal; reinforcement means behavior increases.'],
  ['Positive Reinforcement','A behavior adds a stimulus afterward, increasing the future frequency of that behavior. Positive means addition, not moral approval.'],
  ['Negative Punishment','A behavior removes a valued stimulus afterward, decreasing the future frequency of that behavior. Must verify that the target behavior actually decreases.'],
  ['Positive Punishment','A behavior adds an aversive stimulus afterward, decreasing the future frequency of that behavior. Classification depends on observed behavior frequency, not intent.'],
  ['Random Assignment','Using a random procedure to allocate enrolled participants into experimental conditions so groups are comparable at baseline, supporting internal validity.'],
  ['Random Sampling','Using a random procedure to select participants from a target population so the sample represents that population, supporting external validity.'],
  ['Sensory Register','The initial, brief memory store that holds raw sensory input (iconic or echoic) for fractions of a second to a few seconds before attention selects information for further processing.'],
  ['Working Memory','An active, limited-capacity system that temporarily holds and manipulates information during complex cognitive tasks such as reasoning, comprehension, and mental arithmetic.'],
  ['Proactive Interference','Previously learned information disrupts the recall or learning of newer information (old interferes with new).'],
  ['Retroactive Interference','Newly learned information disrupts the recall of previously learned information (new interferes with old).']
 ];
 const demo={
  id:'demo',
  sem:'Demo',
  sub:'Psychology & Research Methods',
  kind:'示範',
  cards:concepts.map(([q,a],i)=>({
   id:'demo-'+i,
   q,
   a,
   source:'Demo Material · '+(i+1),
   lesson:'Demo Practice',
   due:0
  }))
 };
 const twins=[
  [0,1,'昨日聽過一批地名。今日測驗時只畀一張白紙，要求寫出記得嘅地名。','其餘條件不變，改成逐個顯示地名，要求判斷昨日有冇聽過。','第一輪冇選項、要自行提取，屬於 Free Recall；第二輪答案項目已呈現，任務係 Recognition。若只提供首字母，則可能係 Cued Recall，唔必然係 Recognition。'],
  [2,3,'每次完成練習，刺耳提示音就會停止；之後完成練習嘅次數增加。','同樣完成得更多，但後果由停止提示音換成獲得一段喜愛嘅音樂。','兩次行為頻率都增加（Reinforcement）。關鍵分界在於前者移除厭惡刺激（Negative Reinforcement），後者加入刺激（Positive Reinforcement）。'],
  [6,7,'研究員用隨機數決定已報名嘅學生分配去邊個實驗組。','隨機數改為決定全校名單上邊啲學生獲邀成為樣本，唔涉及分組。','睇隨機程序決定嘅係條件分配（Random Assignment，處理組間可比性）定係樣本入選（Random Sampling，處理代表性）。兩種程序可以同時存在。'],
  [3,5,'每當有人留言，系統就加入一聲提示音；之後留言頻率增加。','唯一改變：觀察到留言頻率減少。','兩者都係加入刺激（Positive），但目標行為由增加變成減少，所以由 Positive Reinforcement 變成 Positive Punishment。唔可以靠估計個人喜好分類。'],
  [2,4,'每次按掣，正在播放嘅聲音會停止；之後按掣次數增加。','聲音一樣會停止，但之後按掣次數減少。','兩者都係移除刺激（Negative），改判依據係行為變化方向：增加為 Negative Reinforcement，減少為 Negative Punishment。'],
  [10,11,'學生上學期學完法文，今學期轉學西班牙文，考西班牙文時成日寫咗法文生字。','學生考完西班牙文之後，返去考法文時反而唔記得原本識嘅法文生字。','前者係舊知識干擾新知識（Proactive Interference）；後者係新知識干擾舊知識（Retroactive Interference）。要分清楚邊一份記憶受損。']
 ];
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
 return {demo,twins,cases,make,twin,scenario,fields}
})();

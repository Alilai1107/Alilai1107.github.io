const Games=(()=>{
 const cases=[
  ['一位剪片師習慣喺收到客戶訊息時關閉通知。每次關閉後，緊張感即時減輕。幾星期後，佢愈來愈快關閉通知。','Negative Reinforcement 係合理假設：移除不適後，關閉通知嘅行為增加。但亦可能係為咗專注工作，需要比較冇緊張感時嘅行為頻率。',2],
  ['救生員培訓入面，學員睇四張相就識指出危險訊號；但到口試，教練叫佢自己列出訊號，佢就講唔出。','相片提供已呈現項目，屬於 Recognition；口試要求主動提取，屬於 Free Recall。同時要排除口語緊張因素，例如改用無選項書面題測試。',1],
  ['某樂團招募自願參加者，用擲毫決定邊批人跟新方法練習。指揮話結果可以代表全港所有樂手。','擲毫分組只做到 Random Assignment，唔等於由全港樂手做 Random Sampling。自願樣本可能有選擇偏差，要知道招募範圍同未參加者有咩分別。',3],
  ['一間餐廳規定遲到員工取消一次優先揀更機會。經理話：「咁一定會改到佢哋遲到。」目前未有下星期嘅出勤數據。','只知移除咗一項待遇，未知遲到頻率有冇下降。未足以斷言 Negative Punishment 生效，必須觀察同一目標行為日後嘅變化。',5],
  ['一位同學轉咗新 locker 密碼一星期後，每次開新 locker 都會唔覺意㩒咗舊密碼。','舊記憶干擾新記憶提取，符合 Proactive Interference。如果要區分 Retroactive Interference，要睇佢而家仲記唔記得舊密碼。',1],
  ['研究員用電腦喺全校學籍名單抽出二百人，之後由同學自行揀參加晨早班定夜晚班。晨早班成績較好。','抽樣有 Random Sampling，但上課時段冇 Random Assignment（係自選）。兩組可能原本已有差異，唔可以直接歸因於上課時間。',4],
  ['護士聽完一個四位數病房號碼，一路行一路喺心入面重複。途中有同事問佢食咗飯未，傾咗十幾秒，佢就講唔返個號碼。','被打斷令 Rehearsal 停咗，符合 Short-Term Memory 流失。但傾偈本身亦帶入新語音資料，所以 Decay 同 Interference 都解釋到，呢段資料分唔開。要比較「停低但冇人講嘢」同「停低兼有人講嘢」兩種情況。',2],
  ['一名單車手喺室內訓練場背熟晒戰術口令，返到屋企都講得出。去到另一個城市嘅露天賽場，佢有幾句突然諗唔起；返到原本訓練場又講得返。','提取環境同編碼環境唔同，符合 Encoding Specificity／Context-Dependent Memory。但比賽壓力同環境係一齊改變，屋企都講得出亦削弱純環境解釋。要喺露天場地做一次冇比賽嘅測試先分得開。',3],
  ['有人等緊面試結果，每幾分鐘就查一次手機。大部分時間冇新訊息，偶然會有。佢話每次查完個心都定少少，而查手機嘅次數一日比一日多。','兩個解釋都有證據：查完不安減少，行為增加，符合 Negative Reinforcement；偶然收到訊息，亦符合間歇式 Positive Reinforcement。可以比較完全關掉新訊息後仲會唔會照查，或者冇不安嗰陣仲查唔查。',4],
  ['一位學生由重讀筆記改用 flashcard 自測，同一星期換咗老師，亦開始早瞓一個鐘。下次測驗高咗十五分，佢話：「證明自測有效。」','Testing Effect 係合理假設，但三樣嘢同時改變，屬於 Confounding，仲可能有測驗難度差異同 Regression to the Mean。只有一個人、一次前後比較，未足以判斷邊個因素有效。要逐項改變，或者設對照。',5]
 ];
 const levels=['','相近情境','換人物同環境','跨領域','競爭解釋','資料不足／多機制'];
 const make=(mode,cards,extra={})=>({mode,ids:cards.map(c=>c.id),topics:cards.map(c=>c.q),refs:cards.map(c=>({title:c.q,body:c.a,source:c.source})),...extra});
 function twin(a,b,template){
  return make('twin',[a,b],template?{scene:template[2],change:template[3],rubric:template[4]}:{})
 }
 function scenario(i){const [scene,rubric,level]=cases[i];return make('case',[],{scene,rubric,level,ids:['case-'+i]})}
 function fields(t){
  switch(t.mode){
   case 'blank':return ['自由作答'];
   case 'retry':return ['無提示補寫'];
   case 'twin':return [...(t.scene?['原情境：你點判斷？依據係乜？','改變後：判斷有冇變？點解？','點解另一個概念唔適用？仲欠咩資料？']:['寫一個符合第一個概念嘅情境，指出判斷依據。','只改一個關鍵條件，令判斷轉向第二個概念。','指出改動同排除原判斷嘅理由。若不能反轉，解釋原因。']),
    '反向創作：換一個完全唔同嘅場景，寫一個符合第二個概念嘅例子，指出邊個條件最關鍵。',
    '資料不足：由你嘅例子抽走一項資料，令兩個概念都講得通。要問返邊條問題先分得開？'];
   case 'case':return ['你點解釋呢個情境？','邊項觀察支持你？','另一個可能解釋，或者要再查嘅資料？'];
   case 'compress':return ['用提示詞重建原意'];
   case 'connect':return ['兩者有咩關係？舉出反例或限制。']
   case 'why':return ['收斂結論：用自己說話答返原本問題']
  }
 }
 return {cases,levels,make,twin,scenario,fields}
})();

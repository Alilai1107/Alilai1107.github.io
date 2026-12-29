'use strict';
const Games=(()=>{
 const levels=['','近遷移識別','變形與反例','多因素辨析','干預設計','整合批判'];
 const make=(mode,cards,extra={})=>({
  mode,
  ids:cards.map(c=>c.id),
  topics:cards.map(c=>c.q),
  refs:cards.map(c=>({title:c.q,body:c.a,source:c.source})),
  ...extra
 });
 function twin(a,b,template){
  return make('twin',[a,b],template?{scene:template[2],change:template[3],rubric:template[4]}:{});
 }
 function fields(t){
  switch(t.mode){
   case 'blank':return ['自由作答'];
   case 'retry':return ['無提示補寫'];
   case 'twin':return [
    ...(t.scene
     ? ['原情境：你點判斷？依據係乜？','改變後：判斷有冇變？點解？','點解另一個概念唔適用？仲欠咩資料？']
     : ['寫一個符合第一個概念嘅情境，指出判斷依據。','只改一個關鍵條件，令判斷轉向第二個概念。','指出改動同排除原判斷嘅理由。若不能反轉，解釋原因。']),
    '反向創作：換一個完全唔同嘅場景，寫一個符合第二個概念嘅例子，指出邊個條件最關鍵。',
    '資料不足：由你嘅例子抽走一項資料，令兩個概念都講得通。要問返邊條問題先分得開？'
   ];
   case 'case':return ['你點解釋呢個情境？','邊項觀察支持你？','另一個可能解釋，或者要再查嘅資料？'];
   case 'compress':return ['用提示詞重建原意'];
   case 'connect':return ['兩者有咩關係？舉出反例或限制。'];
   case 'why':return ['收斂結論：用自己說話答返原本問題'];
   default:return ['作答'];
  }
 }
 return {levels,make,twin,fields};
})();

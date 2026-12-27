'use strict';
// Session Lab Tier 1 Static Data (works 100% offline on GitHub Pages & iPhone)
// Grounded in COUN200 (L1–L9), 200.pdf handwritten comparison map, and Ivey Ch.1–7 microskills.
// Zero real student/client data. All cases are strictly fictional teaching scenarios.
window.SESSION_LAB_STATIC = {
 intentTags: [
  { id: 'reflect_feeling', label: '反映感受', en: 'Reflection of Feeling' },
  { id: 'reflect_meaning', label: '反映意義', en: 'Reflection of Meaning' },
  { id: 'paraphrase', label: '覆述內容', en: 'Paraphrase' },
  { id: 'validation', label: '同理確認', en: 'Validation' },
  { id: 'open_q', label: '開放式提問', en: 'Open Question' },
  { id: 'closed_q', label: '封閉式提問', en: 'Closed Question' },
  { id: 'observation', label: '觀察描述（PD Y2）', en: 'Observation (PD Y2)' },
  { id: 'cbt_explore', label: '探索想法／身體', en: 'CBT Five-Part Explore' },
  { id: 'scaling_exception', label: '尺度／例外問句', en: 'Scaling / Exception' },
  { id: 'hold_silence', label: '留白沉默 5 秒', en: 'Hold Silence' },
  { id: 'summarize', label: '階段小結', en: 'Summarization' }
 ],

 // Tier 1 Branching Decision-Tree Drills (zero live scores; unlocks COUN200/Ivey debrief after final step)
 decisionDrills: [
  {
   id: 'tree_cbt_avoidance',
   modality: 'CBT',
   title: 'CBT · 五格連結與防禦管理',
   clientName: 'Daniel（大學二年級 · 虛構個案）',
   courseRef: 'COUN200 200.pdf · CBT Five-Part Box / Ivey W5–W6',
   brief: '案主剛喺小組討論插唔到嘴，中途藉口離場。練習如何避開「點解盤問」與「過早安慰」，先建立同盟再拆解 Situation → Automatic Thought → Feeling / Body → Behaviour。',
   startNode: 's1',
   nodes: {
    s1: {
     client: '尋日小組討論我坐咗廿分鐘都插唔到嘴，越坐越手凍，最後扮去洗手間提早走咗。返到屋企覺得自己好廢。',
     cue: '行為線索：防禦微高，怕被人講道理或叫佢「唔使驚」。',
     choices: [
      {
       label: '點解你會覺得自己廢呀？其實同學都未必有留意你早走。',
       intent: '盤問原因＋空泛安慰',
       next: 's2_guarded',
       verdict: 'flag',
       note: '同時犯咗「點解」盤問同 Reassurance（空泛安慰），未確認案主主觀威脅感就幫佢否認。',
       ref: 'Ivey Ch.5 Open vs Why Questions / Reassurance Pitfall'
      },
      {
       label: '聽落當時坐喺度插唔到嘴又手凍，個壓力大到令你覺得留唔低，返去仲好責怪自己。嗰一刻你腦入面閃過咩念頭？',
       intent: '反映感受＋探索自動想法',
       next: 's2_open',
       verdict: 'pass',
       note: '先用 Reflection of Feeling 承接壓力與自責，再自然過渡去 CBT 自動想法（Automatic Thought）。',
       ref: 'COUN200 200.pdf · CBT Five-Part Box + Ivey Ch.6'
      },
      {
       label: '下次你可以開會前寫定兩點紙仔，一開場就舉手講咗先。',
       intent: '過早畀行動建議',
       next: 's2_guarded',
       verdict: 'flag',
       note: '未摸清案主嘅情緒同核心信念就直跳行動方案（Premature Advice），案主好容易內心反感「講就易」。',
       ref: 'COUN200 CBT Collaborative Empiricism'
      }
     ]
    },
    s2_guarded: {
     client: '講就易啦，當時坐喺度唔係你嘛……算啦，其實可能係我性格問題，冇咩好講。',
     cue: '行為線索：防線明顯拉高，收埋真實想法。你要先修補同盟，唔好再追問點解。',
     choices: [
      {
       label: '頭先我講太快，好似冇真係聽明你當時幾難頂。如果你唔介意，可唔可以講返少少你當時坐喺張枱度最唔自在係咩位？',
       intent: '修補同盟＋回到當下體驗',
       next: 's3_repair',
       verdict: 'pass',
       note: '真誠承認剛才節奏過快，唔同案主爭辯，把焦點拉回具體情境同主觀體驗，有效降低防禦。',
       ref: 'Ivey Ch.3 Attending & Alliance Repair'
      },
      {
       label: '你係咪成日都咁樣逃避小組討論㗎？呢個習慣持續咗幾耐？',
       intent: '封閉式提問＋貼標籤',
       next: 's3_closed',
       verdict: 'flag',
       note: '用「逃避」直接貼標籤再加封閉句「係咪」，防線進一步封死。',
       ref: 'Ivey Ch.5 Closed Question Pitfall'
      }
     ]
    },
    s2_open: {
     client: '當時手心出晒凍汗，腦入面不停諗「我一開口佢哋就會覺得我講嘢好蠢」，覺得再坐落去會當場出醜。',
     cue: '行為線索：防禦下降，主動講出自動想法同身體反應。',
     choices: [
      {
       label: '「一開口就會覺得我好蠢」呢句念頭一出現，身體手心出凍汗，最後就藉口走人——你覺得呢個想法嗰陣有幾強烈（例如 0 到 100 分）？',
       intent: '小結五格連結＋明確邀請評分',
       next: 's3_cbt_box',
       verdict: 'pass',
       note: '準確扣連 CBT 五格（念頭、身體、行為），而且係明確提問後先請案主評估強度（對應 200.pdf CBT 80→70 做法）。',
       ref: 'COUN200 200.pdf · CBT Five-Part Box & 80→70 Rating'
      },
      {
       label: '但係你有冇證據證明佢哋真係覺得你蠢呀？通常大家都掛住睇自己份稿咋嘛。',
       intent: '過早辯論反駁',
       next: 's3_rushed',
       verdict: 'flag',
       note: '未同案主一齊核對想法強度同情緒，太快進入辯論式反駁，容易變成說教而非 Collaborative Empiricism。',
       ref: 'COUN200 CBT · Collaboration before Restructuring'
      }
     ]
    },
    s3_repair: {
     end: true,
     client: '……其實最頂唔順係個腦係咁彈出「我講嘢好蠢」，手心凍晒，唯有搵藉口走。',
     summary: '你中途遇到防禦後成功修補同盟，把對話帶回具體情境與自動想法。下次一開始先做 Reflection of Feeling，可以少行彎路。'
    },
    s3_closed: {
     end: true,
     client: '係呀，差唔多啦，冇乜特別。',
     summary: '對話被封閉式問句同標籤卡死，案主以單字句敷衍收尾。重點覆盤：遇到防衛時要放慢、承認未聽明，唔好連環追問。'
    },
    s3_cbt_box: {
     end: true,
     client: '嗰陣真係起碼有 80 分，完全信晒。而家靜落嚟講返出嚟，好似冇咁誇張，但當時真係信到十足。',
     summary: '完整走通 CBT 初期步驟：同理承接 → 具體化自動想法與身體反應 → 明確邀請評估信念強度（80 分基線，待之後合作驗證轉向 70）。'
    },
    s3_rushed: {
     end: true,
     client: '道理我都知嘅……但當時真係唔係咁諗嘛。',
     summary: '典型「道理我都知」僵局：輔導員太快替案主舉反證。先核對想法強度同情緒重量，再邀請案主一齊檢視證據會穩陣得多。'
    }
   }
  },
  {
   id: 'tree_pct_worth',
   modality: 'PCT',
   title: 'PCT · Conditions of Worth 與同理邊界',
   clientName: 'Ken（大學三年級 · 虛構個案）',
   courseRef: 'COUN200 200.pdf · PCT Reflection of Meaning ≠ Interpretation',
   brief: '案主因為今次功課拎 B+，覺得「唔係最好就等於令屋企人失望」。練習分清 Reflection of Meaning 同過度詮釋，並守住 PCT 非指導（client-led）邊界。',
   startNode: 'p1',
   nodes: {
    p1: {
     client: '呢科出分拎咗 B+，個個話唔錯，但我成晚瞓唔著。細個阿媽見我唔係第一就唔出聲，我成日覺得唔夠好就冇人會理我。',
     cue: '行為線索：低落但有傾訴意願，對「分數唔重要」呢類安慰非常敏感。',
     choices: [
      {
       label: 'B+ 已經好叻啦，唔好咁大壓力，一次成績唔代表你成個人生。',
       intent: '空泛安慰',
       next: 'p2_flat',
       verdict: 'flag',
       note: '掉入 Reassurance 陷阱，輕描淡寫掉咗案主背後嘅價值焦慮（Conditions of Worth）。',
       ref: 'COUN200 PCT · Unconditional Positive Regard vs Reassurance'
      },
      {
       label: '對你嚟講，B+ 唔只係一個分數，而係好似勾起咗一種好孤單嘅恐懼——覺得要表現到最好，自己先配得上被在乎。',
       intent: '反映感受＋反映意義',
       next: 'p2_deep',
       verdict: 'pass',
       note: '貼近案主原話提煉個人意義（Reflection of Meaning），無加入額外潛意識推論，符合 200.pdf 黃色筆記界線。',
       ref: 'COUN200 200.pdf · Reflection of Meaning vs Interpretation'
      },
      {
       label: '你應該同阿媽坐低攤開嚟講，叫佢唔好再用成績衡量你。',
       intent: '指導式建議',
       next: 'p2_flat',
       verdict: 'flag',
       note: '直接轉成指導式（Directive），搶走案主自己探索同選擇嘅節奏，違反 PCT 核心立場。',
       ref: 'COUN200 PCT · Client-led Exploration'
      }
     ]
    },
    p2_flat: {
     client: '身邊個個都係咁講嘅……可能係我太玻璃心啦。',
     cue: '行為線索：覺得被標準答案敷衍，開始收埋自己。',
     choices: [
      {
       label: '聽起嚟每次人哋叫你唔好咁大壓力，反而令你更加覺得冇人明白嗰份驚被冷落嘅感覺。',
       intent: '回到當下同理',
       next: 'p3_warm',
       verdict: 'pass',
       note: '即時接住「個個都係咁講」背後嘅孤立感，把焦點拉回案主當下主觀經驗。',
       ref: 'COUN200 PCT · Accurate Empathy'
      },
      {
       label: '咁你今個星期寫低三件自己做得好嘅事，下堂再睇下有冇好啲。',
       intent: '派功課（CBT化）',
       next: 'p3_drift',
       verdict: 'flag',
       note: 'PCT 練習中派作業屬於跨派別指導漂移（Directive shift）。',
       ref: 'COUN200 200.pdf · PCT Boundary'
      }
     ]
    },
    p2_deep: {
     client: '……係呀，好似一唔係第一，連坐喺張飯枱都覺得自己唔應該出聲咁。明明我都知好攰，但唔敢停落嚟。',
     cue: '行為線索：顯著放鬆並深化，觸及內在矛盾（攰 vs 唔敢停）。',
     choices: [
      {
       label: '一邊覺得長期撐住好攰，另一邊又好驚一停落嚟就會失去位置——兩邊拉扯住，而家停喺呢個位你感覺點？',
       intent: '反映矛盾＋留空間探索',
       next: 'p3_congruent',
       verdict: 'pass',
       note: '準確反映案主嘅內在張力（雙向拉扯），唔急住解決，容許案主自己體驗同發聲。',
       ref: 'Ivey Ch.6 Reflection of Feeling & Meaning / PCT Congruence'
      },
      {
       label: '其實你潛意識仲係用緊童年嘅防衛機制去討好母親，所以先出現完美主義。',
       intent: '越界心理動力詮釋',
       next: 'p3_drift',
       verdict: 'flag',
       note: '跳離案主框架變成分析師式標籤詮釋（Interpretation），既越過 PCT 邊界，亦踩過 PD Year 2 紅線。',
       ref: 'COUN200 200.pdf · Yellow Note: Reflection of Meaning ≠ Interpretation'
      }
     ]
    },
    p3_warm: {
     end: true,
     client: '係呀……其實我唔係想人讚我叻，只係想有個人聽完唔會即刻叫我睇開啲。',
     summary: '成功喺失誤後拉返去 Accurate Empathy，案主直接講出佢真正需要嘅關係體驗。'
    },
    p3_congruent: {
     end: true,
     client: '講完出嚟個心鬆咗少少……我好似從來未諗過，就算唔係第一，我自己想過點樣嘅大學生活。',
     summary: '精準示範 PCT：無給予任何建議或標籤，只憑 Reflection of Meaning 與反映矛盾，令案主自行鬆動 Conditions of Worth。'
    },
    p3_drift: {
     end: true,
     client: '哦……好似幾有道理嘅，我返去再諗下啦。',
     summary: '案主禮貌點頭但情感已抽離。覆盤重點：PCT 要分清「幫案主講出佢已感到嘅意義」同「用理論替佢下診斷／派功課」。'
    }
   }
  },
  {
   id: 'tree_sfbt_scaling',
   modality: 'SFBT',
   title: 'SFBT · 尺度問句（5→6）與資源聚焦',
   clientName: 'Chloe（大學二年級 · 虛構個案）',
   courseRef: 'COUN200 200.pdf · SFBT 5→6 Scaling & Exception',
   brief: '案主拖欠多份功課覺得好崩潰。練習如何唔跌落 Problem-talk 追問拖延成因，轉用 Exception、Coping 同 Scaling（5→6）帶出微小可行改變。',
   startNode: 'f1',
   nodes: {
    f1: {
     client: '呢兩個星期一開電腦見到堆功課就頭暈，拖到死線前一日先趕，搞到好似完全失控咁。',
     cue: '行為線索：挫敗感重，慣性等緊人哋叫佢檢討「點解咁懶」。',
     choices: [
      {
       label: '點解你呢兩個星期會拖延得咁嚴重？係咪之前發生咗啲咩事？',
       intent: '追問問題成因（Problem-talk）',
       next: 'f2_problem',
       verdict: 'flag',
       note: '典型 Problem-talk 漂移：SFBT 唔追問問題根源，否則只會令案主越講越無力。',
       ref: 'COUN200 200.pdf · SFBT vs Problem-talk'
      },
      {
       label: '聽落呢兩個星期頂得幾吃力。不過你仲有趕到交功課，亦主動嚟傾——過去呢兩星期，有冇哪怕十幾分鐘你係成功郁到手寫到少少嘅？',
       intent: '肯定應對＋例外問句（Exception）',
       next: 'f2_exception',
       verdict: 'pass',
       note: '簡短確認吃力同時帶出 Coping 肯定，再用 Exception Question 幫案主搵已經發生過嘅有效片段。',
       ref: 'COUN200 SFBT · Exception & Coping Questions'
      },
      {
       label: '你試下用番茄鐘，每廿五分鐘做完獎勵自己睇一陣手機啦。',
       intent: '直接塞方法',
       next: 'f2_problem',
       verdict: 'flag',
       note: 'SFBT 相信案主係自己生活嘅專家，直接派時間管理技巧會忽略佢本身可行嘅資源。',
       ref: 'COUN200 SFBT · Not-knowing Stance'
      }
     ]
    },
    f2_problem: {
     client: '唔知呀，細個已經好似好難專心，越諗越覺得自己救唔返。',
     cue: '行為線索：卡死喺無力感同自責，偏離解決方向。',
     choices: [
      {
       label: '如果由 1 到 10 分，1 分係最失控、10 分係你滿意嘅節奏，你而家大概喺幾分？點解唔係再低一分？',
       intent: '轉回 1–10 尺度問句',
       next: 'f3_scale',
       verdict: 'pass',
       note: '即刻用 Scaling Question 止血，由「點解唔係更低分」搵返案主已有嘅撐住能力。',
       ref: 'COUN200 200.pdf · SFBT Scaling (5→6)'
      },
      {
       label: '咁你細個屋企係點管你做功課㗎？',
       intent: '繼續深挖過去問題',
       next: 'f3_stuck',
       verdict: 'flag',
       note: '進一步偏離 SFBT，變咗追查過去病史。',
       ref: 'COUN200 SFBT Boundary'
      }
     ]
    },
    f2_exception: {
     client: '上星期四同個 friend 坐喺圖書館，我竟然冇睇手機寫咗三百字，仲覺得幾順。',
     cue: '行為線索：神情略見生氣，搵到一個真實例外經驗。',
     choices: [
      {
       label: '嘩，三百字好實在喎。如果 1 到 10 分，10 分係你理想嘅學習狀態，你而家大概幾分？如果想由而家再上高一分，下星期你覺得第一個微小跡象會係咩？',
       intent: '放大資源＋Scaling 向上一分（5→6）',
       next: 'f3_step',
       verdict: 'pass',
       note: '對齊 200.pdf 關鍵對比：SFBT 唔係要將焦慮 80→70，而係將功能由 5→6，拆出下一個具體微小步驟。',
       ref: 'COUN200 200.pdf · SFBT 5→6 Small Concrete Step'
      },
      {
       label: '咁好簡單啦，你以後日日都去圖書館坐咪得囉。',
       intent: '幫案主落決定',
       next: 'f3_stuck',
       verdict: 'flag',
       note: '幫案主定死方案，失去佢自主設計下一步嘅擁有感。',
       ref: 'COUN200 SFBT · Client Agency'
      }
     ]
    },
    f3_scale: {
     end: true,
     client: '大概 4 分啦……未去到 1 分係因為我點都冇放棄交功課，至少仲有約 friend 溫書。',
     summary: '成功喺跌落 Problem-talk 後用 Scaling Question 扭轉焦點，重新浮現案主嘅現有資源。'
    },
    f3_step: {
     end: true,
     client: '而家大約 5 分啦。如果去到 6 分，應該係星期一朝早約返嗰個 friend 坐圖書館 45 分鐘，淨係開好份文檔打大綱已經算贏。',
     summary: '教科書級 SFBT 節奏：Coping 肯定 → Exception 搵成功經驗 → Scaling（5→6）引導案主自己講出微小具體步驟。'
    },
    f3_stuck: {
     end: true,
     client: '嗯……我都唔知得唔得，聽落好似好難持之以恆。',
     summary: '覆盤重點：SFBT 嘅力量在於「案主自己發現已經做到咩」同「細到做得到嘅 +1 分」，唔係幫佢查成因或規定方法。'
    }
   }
  },
  {
   id: 'tree_pd_boundary',
   modality: 'PD',
   title: 'PD · Year 2 紅線（Observation vs Interpretation）',
   clientName: 'Maya（大學二年級 · 虛構個案）',
   courseRef: 'COUN200 200.pdf · PD Observation | Interpretation 紅線',
   brief: '案主每次上堂被老師點名都突然腦空白，又笑住話自己「只係蠢」。專門訓練守住 Year 2 紅線：做到準確 Observation + 邀請探索，唔越界做潛意識 Interpretation。',
   startNode: 'd1',
   nodes: {
    d1: {
     client: '每次堂上老師一叫我名答問題，我個腦就好似突然熄機，之後成堂都好想匿埋。哈哈，其實應該係我真係蠢啫。',
     cue: '行為線索：笑住自嘲（言行輕微不一致），但防線其實好薄。',
     choices: [
      {
       label: '你咁講其實係潛意識將老師投射成你細個嚴厲嘅權威人物，用「自己蠢」做防衛機制去避開被批評。',
       intent: '過早心理動力詮釋（越過 Year 2 紅線）',
       next: 'd2_pushback',
       verdict: 'flag',
       note: '直接踩過 200.pdf 紅色直線：Year 2 階段只做到 Observation，未經探索就下「潛意識／投射／防衛機制」詮釋必然引爆防禦。',
       ref: 'COUN200 200.pdf · PD Red Line (Observation | Interpretation)'
      },
      {
       label: '我留意到你講「好想匿埋」之後好快笑住話自己蠢。嗰一刻老師叫你個名，腦空白嗰幾秒你入面經歷緊咩？',
       intent: '安全觀察描述（Observation）＋開放探索',
       next: 'd2_safe',
       verdict: 'pass',
       note: '準確停喺 Observation 層面（講出親眼見／親耳聽嘅行為轉換），再把詮釋權留俾案主自己探索。',
       ref: 'COUN200 200.pdf · PD Year 2 Observation Step'
      },
      {
       label: '你唔蠢呀，讀得上大學點會蠢呢，下次吸啖氣慢慢答就得。',
       intent: '空泛安慰＋建議',
       next: 'd2_pushback',
       verdict: 'flag',
       note: '用安慰蓋過咗案主笑住自嘲背後嘅真實緊張，錯失觀察切入點。',
       ref: 'Ivey Ch.6 Reflection vs Reassurance'
      }
     ]
    },
    d2_pushback: {
     client: '冇你講得咁誇張啦……我真係只係怕醜少少，唔使諗到咁深嘅。',
     cue: '行為線索：明顯退後一步，抗拒被貼心理標籤。',
     choices: [
      {
       label: '多謝你直接講返我知，我頭先推論得太快。不如返返去嗰幾秒本身——你話個腦「突然熄機」，嗰種感覺係點樣嘅？',
       intent: '收回詮釋＋退回安全觀察',
       next: 'd3_recover',
       verdict: 'pass',
       note: '識得即刻收回越界詮釋、退回案主原字「突然熄機」做具體探索，係重要嘅專業邊界意識。',
       ref: 'COUN200 PD · Timing & Observation Boundary'
      },
      {
       label: '你咁快否認，其實都可能反映咗你唔想面對呢個部分。',
       intent: '二次詮釋（將抗拒當證據）',
       next: 'd3_rupture',
       verdict: 'flag',
       note: '大忌：把案主對不當詮釋嘅反感再解讀成「抗拒」，會即時破壞治療同盟。',
       ref: 'COUN200 PD · Rupture Risk'
      }
     ]
    },
    d2_safe: {
     client: '……被你咁講我都唔覺自己笑咗。其實一聽到嗌名，覺得全班幾十對眼望住我，我好驚答錯就會即場被睇穿自己唔配坐喺度。',
     cue: '行為線索：笑意收起，真誠觸及被審視與羞愧感。',
     choices: [
      {
       label: '原來笑住話自己蠢嘅背後，係嗰種好赤裸、驚一開口就被睇穿「唔配喺度」嘅羞愧感。呢種感覺喺你生活其他場合有冇出現過？',
       intent: '承接感受＋邀請案主自己連結模式',
       next: 'd3_pattern',
       verdict: 'pass',
       note: '仍然由案主自己決定有冇重複模式（唔由輔導員代佢歸因童年），完全守住 Year 2 安全邊界又成功深化。',
       ref: 'COUN200 200.pdf · Observation → Client-owned Exploration'
      },
      {
       label: '好明顯呢個就係冒牌者症候群加原生家庭創傷引起嘅核心衝突。',
       intent: '標籤化詮釋',
       next: 'd3_rupture',
       verdict: 'flag',
       note: '剛剛先建立到安全空間，又跳返去貼診斷標籤同歸因，打斷咗案主嘅情緒停留。',
       ref: 'COUN200 200.pdf · PD Year 2 Red Line'
      }
     ]
    },
    d3_recover: {
     end: true,
     client: '就係突然聽唔清老師講咩，淨係驚全班望住我答錯。',
     summary: '雖然第一輪越咗界，但你冇硬拗，成功收回詮釋退回 Observation 層面。記住 200.pdf 紅線：Year 2 止於觀察與邀請探索。'
    },
    d3_pattern: {
     end: true,
     client: '有……其實每次見工面試或者屋企聚會被問近況，我都會突然講唔出嘢，之後笑笑口帶過。',
     summary: '完美守住 PD Year 2 邊界：只講你觀察到嘅行為轉換，令案主自己發現跨情境模式，完全唔需要輔導員強加詮釋。'
    },
    d3_rupture: {
     end: true,
     client: '係咩……好似好複雜，我都唔知點答你。',
     summary: '治療同盟出現裂縫。覆盤重點：Observation 講「睇到／聽到嘅具體現象」；Interpretation 係「推斷潛在成因」——Year 2 階段切忌越線。'
    }
   }
  }
 ],

 // Observer Mode (AT3 & CILO 5) — 3 Static Error-Spotting Transcripts (ZERO 9B playing therapist!)
 observerCases: [
  {
   id: 'obs_cbt_slips',
   modality: 'CBT',
   title: '觀察者練習 1 · CBT 對話捉錯（3 個微技巧失誤）',
   courseRef: 'AT3 / CILO 5 · Ivey Ch.5–6 & CBT Boundary',
   instruction: '點選下方你認為出現微技巧或派別失誤嘅「輔導員」回合（案主句唔需要點），揀完按「核對觀察結果」。',
   lines: [
    { id: 1, role: 'client', text: '上星期開會我全程唔敢出聲，覺得自己講咩都會俾人笑。' },
    {
     id: 2, role: 'counsellor', text: '點解你會咁諗嘅？你啲組員又冇話過你蠢。',
     hasIssue: true,
     tag: '點解盤問＋空泛安慰',
     explain: '同時出現「點解」Why Question 盤問同未經同理就否認案主感受（Reassurance），易令案主覺得被駁斥。'
    },
    { id: 3, role: 'client', text: '我知佢哋冇講出口，但嗰陣心跳好快，坐喺度真係好想走。' },
    {
     id: 4, role: 'counsellor', text: '聽落當時喺會議室裏面，身體心跳加速加上怕俾人笑，令你覺得好難頂、好想即刻離開。',
     hasIssue: false,
     tag: '良好微技巧（反映感受＋扣連身體與行為）',
     explain: '呢句冇問題：先準確反映情緒與身體反應，並貼合 CBT 五格元素，無強加評斷。'
    },
    { id: 5, role: 'client', text: '係呀，最後我都係扮接電話出咗去。' },
    {
     id: 6, role: 'counsellor', text: '咁你下次開會之前寫定三句稿，一開場就一定要迫自己講一句，咁樣就會克服到㗎啦。',
     hasIssue: true,
     tag: '過早建議（Premature Advice）',
     explain: '未探索自動想法強度同案主準備程度就下命令式行動建議，偏離 CBT 合作驗證（Collaborative Empiricism）。'
    },
    { id: 7, role: 'client', text: '講就容易……我驚到時又係開唔到口。' },
    {
     id: 8, role: 'counsellor', text: '你係咪以前中學都試過咁？你係咪一直都咁怕醜㗎？',
     hasIssue: true,
     tag: '連環封閉式提問（Closed Question Streak）',
     explain: '連續用「係咪」封閉式問句盤問（Ivey Ch.5），把對話縮窄成「係／唔係」答題，失去開放探索。'
    }
   ]
  },
  {
   id: 'obs_pd_redline',
   modality: 'PD',
   title: '觀察者練習 2 · PD Year 2 紅線辨識（Observation vs Interpretation）',
   courseRef: 'COUN200 200.pdf · PD Observation | Interpretation',
   instruction: '搵出邊幾句輔導員回應越過咗 PD Year 2 嘅 Observation 紅線，或落入空泛安慰；安全嘅觀察句唔好誤判。',
   lines: [
    { id: 1, role: 'client', text: '老細一轉語氣我就即刻道歉，返去又嬲自己咁冇骨氣。' },
    {
     id: 2, role: 'counsellor', text: '我留意到你講「冇骨氣」嗰陣語速突然加快，好似對自己好唔耐煩。那一刻你入面係點樣感覺？',
     hasIssue: false,
     tag: '安全觀察（Observation · 守住紅線）',
     explain: '只描述觀察到嘅語速變化與字眼，再邀請案主自行講出當下感受，完全符合 Year 2 範圍。'
    },
    { id: 3, role: 'client', text: '好似一有人黑面，我就即刻想令件事快啲完。' },
    {
     id: 4, role: 'counsellor', text: '呢個好明顯係你潛意識入面將老細投射咗做你細個嘅父親，屬於典型嘅移情同討好型防衛機制。',
     hasIssue: true,
     tag: '越界詮釋（Premature Interpretation）',
     explain: '直接踩過 200.pdf PD 紅線：未經充分探索就以專家姿態下「潛意識／投射／移情」詮釋。'
    },
    { id: 5, role: 'client', text: '呃……我又唔覺得關我阿爸事嘅，可能只係我怕麻煩啫。' },
    {
     id: 6, role: 'counsellor', text: '你咁快否認其實正正證明你內心抗拒面對呢段童年創傷。',
     hasIssue: true,
     tag: '強加詮釋（把反對解讀為抗拒）',
     explain: '案主已經表達唔認同，輔導員仲用「抗拒／創傷」反壓，會嚴重破壞治療同盟。'
    }
   ]
  },
  {
   id: 'obs_sfbt_drift',
   modality: 'SFBT',
   title: '觀察者練習 3 · SFBT 邊界捉錯（Problem-talk 漂移）',
   courseRef: 'COUN200 200.pdf · SFBT 5→6 & Exception',
   instruction: '點選跌返入 Problem-talk 或偏離 SFBT 資源取向嘅輔導員回合。',
   lines: [
    { id: 1, role: 'client', text: '最近成日溫唔入腦，覺得呢個學期實炒。' },
    {
     id: 2, role: 'counsellor', text: '點解你最近會溫唔入腦？係咪成日掛住碌手機搞到專注力差晒？',
     hasIssue: true,
     tag: 'Problem-talk＋責備式封閉問句',
     explain: '追問失敗原因再加猜測指責，違反 SFBT 面向解決與資源嘅原則。'
    },
    { id: 3, role: 'client', text: '有少少啦，但上星期二朝早去咖啡室都竟然背到兩課。' },
    {
     id: 4, role: 'counsellor', text: '上星期二朝早喺咖啡室竟然背到兩課，嗰朝有咩唔同，令你可以做到呢件事？',
     hasIssue: false,
     tag: '良好微技巧（捕捉 Exception）',
     explain: '敏銳接住案主講出嘅例外成功經驗（Exception），邀請佢放大當中嘅可行條件。'
    },
    { id: 5, role: 'client', text: '嗰朝冇帶耳機，坐埋牆邊，反而定到落嚟。' },
    {
     id: 6, role: 'counsellor', text: '唔好理嗰朝啦，你最核心嘅問題係要查清楚點解平時喺房就咁容易拖延。',
     hasIssue: true,
     tag: '主動拖返入 Problem-talk',
     explain: '案主已經搵到有效條件，輔導員反而推走資源、強行拉返去分析「點解拖延」。'
    }
   ]
  }
 ]
};

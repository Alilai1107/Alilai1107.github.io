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
   level: 1,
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
   level: 1,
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
   level: 1,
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
   level: 1,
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
  },
  {
   id: 'tree_cbt_evidence',
   level: 2,
   modality: 'CBT',
   title: 'CBT · 幾時先問證據',
   clientName: 'Daniel（大學二年級 · 虛構個案）',
   courseRef: 'COUN200 CBT · Five-Part Box / Collaborative Empiricism',
   brief: '每個選擇都似 CBT，分別在次序：想法未講清楚就問證據，會變成反駁。',
   startNode: 'a1',
   nodes: {
    a1: {
     client: '食飯嗰陣我成晚冇出聲。佢哋望一望我，我就知佢哋覺得我奇怪。',
     cue: '行為線索：將「望一望」同「覺得我奇怪」當成同一件事。',
     choices: [
      { label: '有啲乜嘢可以證明佢哋真係覺得你奇怪？', intent: '太早問證據', next: 'a2_defend', verdict: 'flag', note: '問題本身開放，亦係 CBT 方向，但想法同情緒未講清楚，案主容易聽成「你諗錯咗」。', ref: 'COUN200 CBT · Assessment before Restructuring' },
      { label: '佢哋望過嚟嗰一刻，你腦入面出現咗啲咩？身體有咩反應？', intent: '分開情境、想法、身體', next: 'a2_map', verdict: 'pass', note: '將「佢哋望」呢件事同「覺得我奇怪」呢個想法分開，由案主自己填內容。', ref: 'COUN200 200.pdf · CBT Five-Part Box' },
      { label: '你覺得自己同佢哋有分別，所以先融入唔到？', intent: '代案主加入原因', next: 'a2_defend', verdict: 'flag', note: '案主只講咗被望同覺得奇怪，「有分別所以融入唔到」係輔導員加上去嘅因果。', ref: 'Ivey · Paraphrase vs Leading Question' }
     ]
    },
    a2_map: {
     client: '我諗緊「我一開口就會好奇怪」，個心跳得好快，之後就更加唔敢講。',
     cue: '行為線索：想法、身體同行為已經齊，仲欠情緒同強度。',
     choices: [
      { label: '「一開口就會好奇怪」一出現，心跳快，跟住唔敢開口。當時係咩情緒，0 到 100 有幾強？', intent: '連結後補情緒與強度', next: 'a3_ready', verdict: 'pass', note: '用返案主原句連結三格，只補未有嘅資料，亦明確邀請評分。', ref: 'COUN200 200.pdf · CBT Rating' },
      { label: '咁下次試吓主動講一句，睇吓係咪真係咁奇怪？', intent: '太快做行為實驗', next: 'a3_task', verdict: 'flag', note: '行為實驗係 CBT 技巧，但情緒同信念強度未有基線，之後冇嘢可以比較。', ref: 'COUN200 CBT · Behavioural Experiment' }
     ]
    },
    a2_defend: {
     client: '……佢哋冇講出口，但我感覺到囉。你唔喺度，好難明。',
     cue: '行為線索：開始要保護自己嘅講法。',
     choices: [
      { label: '你當時真係感覺到被人咁樣望住。我想先明白嗰一刻，你個心入面發生咩事？', intent: '承接主觀經驗再探索', next: 'a3_repair', verdict: 'pass', note: '承接嘅係感受，冇同意「佢哋真係覺得你奇怪」呢個結論。', ref: 'Ivey · Reflection of Feeling' },
      { label: '但你都話佢哋冇講出口，即係未必係真㗎。', intent: '用案主句子反駁', next: 'a3_task', verdict: 'flag', note: '邏輯可能成立，但時機令對話變成爭論邊個啱。', ref: 'COUN200 CBT · Collaborative Empiricism' }
     ]
    },
    a3_ready: { end: true, client: '係驚，差唔多 80。講返出嚟先發現，其實佢哋真係淨係望咗一眼。', summary: '你先完成五格再評分，案主自己分開咗「望一眼」同「覺得我奇怪」。而家先適合一齊睇證據。' },
    a3_repair: { end: true, client: '我覺得好驚，好似做咩都會錯。', summary: '你承接咗感受但冇確認未證實嘅結論。下一步可以補返自動想法同強度。' },
    a3_task: { end: true, client: '……可能啦，我試吓囉。', summary: '技巧本身冇錯，次序太早。案主表面答應，但想法、情緒同強度未有清楚基線。' }
   }
  },
  {
   id: 'tree_pct_agree',
   level: 2,
   modality: 'PCT',
   title: 'PCT · 同理唔等於同意',
   clientName: 'Ken（大學三年級 · 虛構個案）',
   courseRef: 'COUN200 PCT · Empathic Understanding / Conditions of Worth',
   brief: '案主批評自己。你要貼近佢嘅感受，但唔好確認「我冇價值」係事實，亦唔好急住反駁。',
   startNode: 'b1',
   nodes: {
    b1: {
     client: '我個室友又攞獎學金。佢冇講咩，但我坐喺隔籬覺得自己好多餘。',
     cue: '行為線索：焦點係「多餘」，唔係獎學金。',
     choices: [
      { label: '佢攞獎嗰刻，你好似連坐喺度都覺得自己唔應該存在。', intent: '加重咗案主意思', next: 'b2_correct', verdict: 'flag', note: '「多餘」同「唔應該存在」程度唔同。反映可以深少少，但唔可以替案主升級；如果真係擔心安全，要直接而清楚咁問。', ref: 'Ivey · Reflection Accuracy' },
      { label: '佢冇講咩，但你坐喺隔籬，心入面有種自己好多餘嘅感覺。', intent: '準確反映感受', next: 'b2_deep', verdict: 'pass', note: '保留案主用字同程度，冇加原因，亦冇判斷呢個感覺啱唔啱。', ref: 'Ivey · Reflection of Feeling' },
      { label: '每個人步伐唔同，你都有你嘅價值。', intent: '用肯定跳過感受', next: 'b2_correct', verdict: 'flag', note: '句嘢善意，但係輔導員畀價值判斷。PCT 重視案主由自己內在經驗評估，而唔係由你頒發價值。', ref: 'COUN200 PCT · Locus of Evaluation' }
     ]
    },
    b2_deep: {
     client: '係呀……好似我要有啲成績，先有資格坐喺度。',
     cue: '行為線索：講出價值條件。',
     choices: [
      { label: '好似個位唔係本身屬於你，要用成績先換到。', intent: '反映意義', next: 'b3_own', verdict: 'pass', note: '貼住「有資格坐喺度」呢個意思，留返空間畀案主修正。', ref: 'COUN200 PCT · Conditions of Worth' },
      { label: '呢個諗法係咪你屋企人由細灌輸畀你？', intent: '引導去未提過嘅成因', next: 'b3_lead', verdict: 'flag', note: '案主未提過屋企。句子係封閉式，亦由輔導員揀咗解釋方向。', ref: 'COUN200 PCT · Client-led Exploration' }
     ]
    },
    b2_correct: {
     client: '唔係咁嘅意思……我只係覺得有啲多餘。',
     cue: '行為線索：案主修正緊你。',
     choices: [
      { label: '係，我講偏咗。你講嘅係「有啲多餘」。', intent: '接受修正', next: 'b3_own', verdict: 'pass', note: '直接接受案主修正，焦點返去佢嘅字眼，冇為自己解釋。', ref: 'COUN200 PCT · Congruence' },
      { label: '我明，不過你有冇發現自己成日同人比較？', intent: '未修補就轉話題', next: 'b3_lead', verdict: 'flag', note: '「我明」之後即刻提出新判斷，案主嘅修正冇真正被接收。', ref: 'Ivey · Attending' }
     ]
    },
    b3_own: { end: true, client: '我好少咁樣講出嚟。其實我都想唔使證明啲咩，就坐喺度。', summary: '案主自己講出需要。你冇反駁，亦冇同意佢冇價值，只係準確承接。' },
    b3_lead: { end: true, client: '可能係啦……我都唔知。', summary: '對話開始跟住輔導員嘅解釋行。下次先確認案主原意，等佢決定往邊度探索。' }
   }
  },
  {
   id: 'tree_sfbt_nochange',
   level: 3,
   modality: 'SFBT',
   title: 'SFBT · 案主話「冇例外」',
   clientName: 'Chloe（大學一年級 · 虛構個案）',
   courseRef: 'COUN200 SFBT · Exception / Coping / Scaling Question',
   brief: '例外問句失效時，要識轉去應對問句，而唔係迫案主正面。',
   startNode: 'c1',
   nodes: {
    c1: {
     client: '成個星期都冇一日好過。你唔使問我幾時好啲，真係冇。',
     cue: '',
     choices: [
      { label: '咁差嘅一個星期，你係點樣捱到今日，仲嚟到呢度？', intent: '應對問句', next: 'c2_cope', verdict: 'pass', note: '接受「冇好過」，由應對入手搵資源，冇要求案主證明有例外。', ref: 'COUN200 SFBT · Coping Question' },
      { label: '你再諗真啲，總有一刻冇咁差啩？', intent: '硬搵例外', next: 'c2_push', verdict: 'flag', note: '例外問句係 SFBT，但案主已經清楚講冇，再追會變成否定佢。', ref: 'COUN200 SFBT · Exception Question' },
      { label: '點解今個星期會差成咁？由頭講返我知。', intent: '轉入問題成因', next: 'c2_push', verdict: 'flag', note: '了解背景本身合理，但呢個「點解」將焦點帶去問題成因，未有承接佢仍然撐到嚟嘅資源。', ref: 'COUN200 SFBT · Solution-talk' }
     ]
    },
    c2_cope: {
     client: '冇呀，我夾硬起身啫。因為答應咗朋友一齊返學，唔想佢等。',
     cue: '',
     choices: [
      { label: '你好叻呀，咁都起到身。', intent: '籠統稱讚', next: 'c3_flat', verdict: 'flag', note: '讚美冇指出案主做咗咩，佢好易否認。有效 compliment 要具體。', ref: 'COUN200 SFBT · Compliment' },
      { label: '你好攰，但因為唔想朋友等，仍然起到身。0 到 10 分，今日你喺邊？係咩令佢唔係再低一分？', intent: '具體資源加尺度', next: 'c3_scale', verdict: 'pass', note: '講出具體行動同在乎嘅關係，再用尺度問「點解唔係再低」，由案主講自己嘅資源。', ref: 'COUN200 200.pdf · SFBT Scaling' }
     ]
    },
    c2_push: {
     client: '都話冇咯。你係咪覺得我講大咗？',
     cue: '',
     choices: [
      { label: '你已經講得好清楚，係我追得太緊。咁難過嘅日子，有咩幫你撐到而家？', intent: '修補後轉應對問句', next: 'c3_scale', verdict: 'pass', note: '承認自己追問，唔要求案主安撫你，再改用符合佢現況嘅問句。', ref: 'COUN200 SFBT · Coping Question' },
      { label: '我冇咁嘅意思，我只係想幫你睇返正面嘅嘢。', intent: '為自己解釋', next: 'c3_flat', verdict: 'flag', note: '焦點由案主轉咗去輔導員動機，仲暗示佢應該睇正面。', ref: 'Ivey · Attending & Alliance Repair' }
     ]
    },
    c3_scale: { end: true, client: '2 分啦。冇再低，可能係因為仲有人等我一齊返學。', summary: '冇迫出例外，但案主自己講到關係係資源。下一步可以問「2.5 分會見到啲咩唔同」。' },
    c3_flat: { end: true, client: '嗯，或者啦。', summary: '方向似正面，但冇接住案主現況。SFBT 係由案主實際做到嘅嘢開始，唔係要求佢樂觀。' }
   }
  },
  {
   id: 'tree_pd_tentative',
   level: 3,
   modality: 'PD',
   title: 'PD · 用試探語氣包住嘅詮釋',
   clientName: 'Maya（大學二年級 · 虛構個案）',
   courseRef: 'COUN200 200.pdf · PD Observation | Interpretation 紅線',
   brief: '「可能」「我好奇」唔會自動令詮釋變成觀察。睇內容，唔好只睇語氣。',
   startNode: 'e1',
   nodes: {
    e1: {
     client: '老師話我份報告可以再改。冇嘢呀，我都預咗，哈哈。之後成晚都瞓唔著。',
     cue: '',
     choices: [
      { label: '我好奇，會唔會係老師令你諗起屋企某個要求好高嘅人？', intent: '試探語氣嘅詮釋', next: 'e2_theory', verdict: 'flag', note: '有「好奇」「會唔會」，但內容仍然係未有證據嘅過去關係推斷。', ref: 'COUN200 200.pdf · Observation | Interpretation' },
      { label: '你講「冇嘢」嗰陣笑咗，跟住講成晚瞓唔著。兩樣放埋一齊，你留意到啲咩？', intent: '觀察言行不一致再邀請', next: 'e2_notice', verdict: 'pass', note: '兩樣都係剛剛聽到、見到嘅資料，意思由案主自己講。', ref: 'COUN200 PD · Observation' },
      { label: '你笑住講，其實係想遮住自己好受傷。', intent: '將推斷講成觀察', next: 'e2_theory', verdict: 'flag', note: '「笑住講」係觀察，「遮住受傷」係推斷。前半句真，唔代表成句都係 observation。', ref: 'COUN200 200.pdf · PD Year 2 Boundary' }
     ]
    },
    e2_notice: {
     client: '……我成日都係咁。上次組員話我啲嘢要改，我都係笑住話冇所謂。',
     cue: '',
     choices: [
      { label: '兩次都有人叫你改，兩次你都笑住話冇事。跟住嗰晚，你自己係點過？', intent: '連結案主提供嘅重複模式', next: 'e3_pattern', verdict: 'pass', note: '兩次例子都由案主提供，你只係排埋一齊，再返去經驗。', ref: 'COUN200 PD · Pattern Observation' },
      { label: '你對批評咁敏感，應該係早期關係留低嘅模式。', intent: '用模式跳去早期成因', next: 'e3_label', verdict: 'flag', note: '重複模式有資料支持，早期成因冇。觀察到模式唔等於知道模式點嚟。', ref: 'COUN200 200.pdf · Interpretation Boundary' }
     ]
    },
    e2_theory: {
     client: '吓？冇呀……我只係瞓唔著咋。',
     cue: '',
     choices: [
      { label: '我行快咗。返去你講嘅嗰晚，瞓唔著嗰陣，係點樣㗎？', intent: '收回推斷，返具體經驗', next: 'e3_pattern', verdict: 'pass', note: '清楚收回推斷，再回到案主確實講過嘅經驗。', ref: 'Ivey · Alliance Repair' },
      { label: '你答得咁快，可能呢個話題對你嚟講有啲敏感。', intent: '將否認當成證據', next: 'e3_label', verdict: 'flag', note: '如果同意係證據、否認又係證據，呢個解釋就冇辦法被推翻。', ref: 'COUN200 PD · Resistance 概念要小心使用' }
     ]
    },
    e3_pattern: { end: true, client: '我會不停諗嗰句「可以再改」，然後覺得係咪成份都唔得。', summary: '停留喺觀察，案主自己講出內在經驗。之後先有足夠資料討論意思。' },
    e3_label: { end: true, client: '哦，或者啦。都係唔好講呢個。', summary: '輔導員嘅理論大過案主講過嘅資料。檢查方法：逐個字問自己，呢部分係見到、聽到，定係我估？' }
   }
  }
 ],

 // Observer Mode (AT3 & CILO 5) — 3 Static Error-Spotting Transcripts (ZERO 9B playing therapist!)
 observerCases: [
  {
   id: 'obs_cbt_slips',
   modality: 'CBT',
   title: 'CBT 對話捉錯',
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
   title: 'PD Year 2 紅線辨識（Observation vs Interpretation）',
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
   title: 'SFBT 邊界捉錯（Problem-talk 漂移）',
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
  },
  {
   id: 'obs_pct_boundary',
   modality: 'PCT',
   title: 'PCT 非指導邊界與反映感受',
   courseRef: 'COUN200 L4–L5 & COUN210 W8–W9 · Rogers Core Conditions',
   instruction: '點選違反 PCT 非指導原則（急住建議、空泛安慰或評價）嘅輔導員回合。',
   lines: [
    { id: 1, role: 'client', text: '今次份報告攞咗 B-，屋企人冇鬧我，但我自己覺得好失禮，好似做咩都唔夠好。' },
    {
     id: 2, role: 'counsellor', text: 'B- 其實已經好好啦，你唔使咁緊張，大把人攞 C 添，睇開啲啦。',
     hasIssue: true,
     tag: '空泛安慰＋淡化主觀經驗（Reassurance / Minimizing）',
     explain: 'PCT 重視無條件正向接納同貼近案主當下主觀感受；用外部標準去安慰只會令案主覺得自己嘅難過唔被接住。'
    },
    { id: 3, role: 'client', text: '我知道唔算好差，但一攞返份卷就覺得自己點努力都追唔上期望。' },
    {
     id: 4, role: 'counsellor', text: '聽落即使知道分數唔算差，你心入面嗰份覺得自己點努力都唔夠好嘅挫敗同壓力仍然好重。',
     hasIssue: false,
     tag: '良好微技巧（Reflection of Feeling & Meaning）',
     explain: '準確接住案主嘅內在經驗與核心價值衝突（條件性自我價值），冇加評價或搶方向。'
    },
    { id: 5, role: 'client', text: '係呀，我甚至唔知自己究竟想讀落去，定係只係驚令屋企人失望。' },
    {
     id: 6, role: 'counsellor', text: '咁你應該今晚就寫低十個優點，同埋同屋企人傾一次，話畀佢哋聽唔好畀咁大壓力你。',
     hasIssue: true,
     tag: '指導式建議（Directive Advice）',
     explain: '案主啱啱觸及深層自我探索，輔導員即刻轉去派功課同指揮行動，搶走案主嘅主導權。'
    }
   ]
  }
 ]
};

/* ---------- 第 4 至 6 級決策樹同進階觀察題 ----------
   每輪兩個版本：open 係上一句接得到，tight 係上一句令佢縮咗；alt 係由 tight 鬆返開嗰陣嘅開頭。
   選項：[1 接得到／0 可以再鬆啲, 做緊咩, 講法, 解釋] */
(() => {
 const S = window.SESSION_LAB_STATIC;

 function tree({ rounds, ends, ...drill }) {
  const nodes = {};
  const go = (i, from, ok) => {
   if (i === rounds.length) return ok ? (from === 'open' ? 'end_open' : 'end_mid') : (from === 'open' ? 'end_mid' : 'end_tight');
   return (ok ? (from === 'tight' && rounds[i].open.alt ? 'alt' : 'open') : 'tight') + (i + 1);
  };
  rounds.forEach((r, i) => {
   for (const kind of ['open', 'tight', 'alt']) {
    const src = kind === 'tight' ? r.tight : r.open;
    if (!src || (kind === 'alt' && !src.alt)) continue;
    nodes[kind + (i + 1)] = {
     client: kind === 'alt' ? src.alt : src.say, cue: src.cue || '',
     choices: src.pick.map(([ok, intent, label, note]) => ({
      label, intent, note, next: go(i + 1, kind === 'tight' ? 'tight' : 'open', ok), verdict: ok ? 'pass' : 'flag', ref: drill.courseRef
     }))
    };
   }
  });
  for (const k of ['open', 'mid', 'tight']) nodes['end_' + k] = { end: true, client: ends[k][0], summary: ends[k][1] };
  return { ...drill, startNode: 'open1', nodes };
 }

 S.decisionDrills.push(
  tree({
   id: 'tree_entry_sent', level: 4, modality: 'MICROSKILLS', title: '「人哋叫我嚟咋」',
   clientName: '阿哲（Year 2 · 虛構個案）', courseRef: 'COUN210 W3 · Attending（Ivey Ch.3）',
   brief: '佢唔係自己想嚟。頭兩句唔問問題，睇下會點。',
   rounds: [
    { open: { say: 'Tutor 叫我嚟咋，佢話我缺課太多。我自己冇嘢要講。', cue: '佢坐低咗，但書包仲揹住。', pick: [
     [1, '講返佢個處境', '你自己冇話要嚟，係人哋幫你決定咗。', '佢第一句講緊「唔係我揀」。先接住呢樣，佢就唔使同你拗。冇問缺課，因為嗰條係 tutor 嘅題目。'],
     [0, '開放式提問', '咁不如講下，呢排係咩令你冇返堂？', '條問題本身冇錯，但放喺第一句，你就企咗喺 tutor 嗰邊。留返佢自己提到先問。'],
     [0, '講保密', '放心，你喺度講嘅嘢，我唔會同你 tutor 講。', '保密要講，但佢未話擔心呢樣。仲有「唔會講」講得太滿，保密有例外，要講就講清楚。']] } },
    { open: { say: '係囉。我話咗唔使㗎，佢照 send 電郵幫我 book。', cue: '佢望咗你一眼，把聲大咗少少。', pick: [
     [1, '反映感受，俾返話事權', '你講咗唔使，佢照做，好似你講嘅嘢冇人理。今日呢個鐘點用，你可以話事。', '講返佢句嘢入面嘅委屈，再交返少少控制。佢啱啱俾人越過，呢樣比任何問題都有用。'],
     [0, '同佢一齊鬧', '佢咁做真係好過分，邊有人咁唔尊重學生。', '聽落好有共鳴，但你判咗 tutor 錯。第日佢想講 tutor 都有好意，就會難開口。'],
     [0, '幫對方解釋', '佢可能都係擔心你，先至咁急。', '可能係真。不過佢第一次肯講嬲，你就叫佢諗返人哋點諗。']] },
     tight: { say: '都話冇嘢囉。', cue: '佢望實部電話。', pick: [
     [1, '收返，再講處境', '嗯，我行快咗。你俾人叫嚟，仲要對住個唔識嘅人。', '一句收返就夠，之後講返佢個處境。唔使解釋自己係好意。'],
     [0, '指出佢唔想講', '我留意到你好似唔太想講嘢。', '觀察啱，但佢已經講到明。再指出嚟，似捉佢唔合作。']] } },
    { open: { say: '……其實我有返㗎。返到課室門口，又走返。', cue: '佢講完即刻望返地下。', pick: [
     [1, '用返佢嘅字', '去到門口，又走返。', '佢第一次俾新嘢你。用返佢嘅字，講完停低，佢有位自己講落去。'],
     [0, '讚佢', '你都有行到去門口，已經好叻㗎啦。', '佢講緊一件覺得醜嘅事。呢刻讚，佢會覺得你未聽到。'],
     [0, '估原因', '係咪課室入面有人令你唔舒服？', '可能估中，但係你俾咗個答案佢。佢答句「唔係」就完。']] },
     tight: { say: '唔知呀。可能係啦。', cue: '佢拉埋件外套條拉鏈。', pick: [
     [1, '俾佢揀點行', '唔知都得。你想我問，定係坐一陣先？', '「唔知」好多時即係「未想講」。由佢揀點行，好過你再估。'],
     [0, '問具體', '最近一次冇返堂係幾時？', '問具體係好技巧，但佢啱啱先話唔知，再追就似盤問。']] } },
    { open: { say: '成班人都坐低晒，我入去佢哋會望住我。唔入去，又俾人當我懶。', alt: '其實我有行到課室門口㗎。成班人都坐低晒，我入去佢哋會望住我。唔入去，又俾人當我懶。', cue: '佢講快咗，隻手指住門口。', pick: [
     [1, '講返兩邊', '入去驚俾人望，唔入去又俾人當懶，兩邊都頂住。', '佢講咗兩樣夾住嘅嘢。你一次過放返俾佢聽，冇揀邊樣啱。'],
     [0, '驗證諗法', '佢哋係咪真係會望住你？有冇試過冇人望？', 'CBT 遲啲會用到呢條。但佢啱啱先講得出，你就去驗證啱唔啱，佢會覺得你唔信。'],
     [0, '出主意', '你可以早十分鐘到，咁就唔使俾人望住入去。', '主意唔差，但佢未問你點做，亦都未講完。']] },
     tight: { say: '都係返唔返學啫。你哋都係想我返學。', cue: '佢講嘅係「你哋」。', pick: [
     [1, '認返佢嘅感覺', '我都俾你感覺到，我同佢哋一樣，淨係想你返學。', '佢將你同 tutor 放埋一齊。認返呢個感覺，唔反駁，個位先有得鬆。'],
     [0, '澄清自己', '唔係呀，我同你 tutor 唔同，我係幫你嘅。', '一反駁就變咗要佢信你。信唔信，睇你下一句點做。']] } },
    { open: { say: '……企喺課室門口嗰樣嘢，我未同人講過。', cue: '佢放低咗個書包。', pick: [
     [1, '接住，唔加壓', '第一次講出嚟。慢慢嚟，唔使今日講晒。', '點出呢一刻唔同，同時唔加壓。講幾多仲係佢決定。'],
     [0, '總結收尾', '好，咁今日搵到問題係人多嘅地方，下次可以由呢度開始。', '總結本身啱，但佢啱啱先開口你就執嘢，仲幫佢落咗定論。'],
     [0, '多謝佢信任', '多謝你信我，我好開心你肯同我講。', '真誠係好事，但個焦點由佢轉咗去你嘅心情。']] },
     tight: { say: '……夠鐘未？', cue: '佢望住個鐘。', pick: [
     [1, '認返，俾細啲嘅選擇', '仲有少少。今日我推得快咗。你想就咁坐埋佢，定係講一樣你唔想人哋再問嘅嘢？', '認返自己，再俾兩個都冇壓力嘅選擇。「唔想人問咩」好多時易答過「想講咩」。'],
     [0, '最後再問', '仲有五分鐘，你有冇一樣嘢想我知道？', '問題好開放，但佢望緊鐘。攤大手板嘅問題，佢多數答「冇」。']] } }
   ],
   ends: {
    open: ['……下個禮拜都係呢個時間？', '你冇問過點解缺課，佢自己講咗門口嗰幕。俾人叫嚟嘅案主，第一樣要接住嘅係「我冇得揀」，唔係個問題。之後用返佢嘅字，佢講到邊你跟到邊。'],
    mid: ['唔知啦，睇下點。', '中途有位令佢縮咗，但都有接返。睇返縮嗰句，多數係技巧啱但早咗。'],
    tight: ['得未？唔該。', '每一句單獨睇都幾合理，加埋就似 tutor 嘅延續。再玩一次，頭兩句試下完全唔問問題。']
   }
  }),
  tree({
   id: 'tree_entry_short', level: 4, modality: 'MICROSKILLS', title: '答嘢淨係得兩三個字',
   clientName: '阿謙（中四 · 虛構個案）', courseRef: 'COUN210 W3 · Attending（Ivey Ch.3）',
   brief: '開放式問題對佢太難答。練講得短過佢，同埋俾佢易答嘅位。',
   rounds: [
    { open: { say: 'ok 啦。', cue: '你問佢呢個星期點。佢答完就望住窗。', pick: [
     [1, '用返佢個字，加少少', 'ok，但又未去到好。', '佢唔使諗答案，淨係要話你啱定唔啱。個「啦」字聽落有保留，你輕輕掂一掂就收。'],
     [0, '再開放式提問', '點 ok 法？可唔可以講多啲？', '課本啱，但講得少嘅人要由零砌句說話出嚟，好難答。'],
     [0, '俾選項', '係返學 ok，屋企 ok，定係同朋友 ok？', '收窄題目方向啱，但一次問三樣，佢多數答「都係」。']] } },
    { open: { say: '返學囉。都係咁。', cue: '佢轉返過嚟，但冇望你。', pick: [
     [1, '短短跟住', '返學，日日都係咁。', '得六個字。講完停三四秒，睇佢跟唔跟。'],
     [0, '講返自己拉近', '我以前返學都係咁，悶到眼瞓。', '佢未講悶，你幫佢答咗，仲去咗講自己。'],
     [0, '搵例外', '咁返學有冇一兩樣嘢都幾開心？', '例外問句有用，但佢未講過咩唔開心，你就轉咗去正面。']] },
     tight: { say: '冇呀。', cue: '佢開始撕張紙巾。', pick: [
     [1, '減壓，再靜一陣', '唔使急住答我。', '講得短，再靜一陣。你講少啲，佢先有位。'],
     [0, '解釋點解要問', '我問呢啲係想了解你多啲，咁先幫到你。', '你句嘢長過佢十倍，佢更加唔使出聲。']] } },
    { open: { say: '嗯。小息都係坐喺度。', cue: '佢好快咁望咗你一眼。', pick: [
     [1, '講返個畫面', '小息人哋行嚟行去，你坐喺度。', '你講咗個畫面，冇講「孤獨」。佢未用嘅字，你先唔用。'],
     [0, '講出感受', '成個小息得自己一個，你覺得好孤獨。', '好可能估中。但佢淨係講咗坐喺度，一下俾人講中，好易即刻話唔係。'],
     [0, '問佢試過未', '你有冇試過行埋去同人傾偈？', '封閉式，入面仲收埋咗個建議。']] },
     tight: { say: '隨便。', cue: '佢縮後咗少少。', pick: [
     [1, '俾佢答啱定唔啱', '我講一樣，你話我知啱唔啱就得。今日你係俾人叫嚟，唔係自己想嚟。', '佢淨係要點頭或者搖頭，易好多。講得少嘅人，可以由「啱唔啱」開始，唔一定要開放式問題。'],
     [0, '點出動作再解釋', '我見你撕緊紙巾，係咪緊張？', '觀察係啱嘅技巧，但後面加咗解釋，佢會覺得俾人捉住。']] } },
    { open: { say: '有時小息會去圖書館。嗰度冇人理你。', cue: '把聲細咗，但句嘢長咗。', pick: [
     [1, '將兩樣放埋一齊', '喺圖書館冇人理，同喺課室冇人理，好似唔同。', '同樣係冇人理，一個可能係佢自己揀，一個唔係。你擺埋一齊，由佢講個分別。'],
     [0, '接咗地點', '去圖書館好呀，可以睇多啲書。', '接咗「圖書館」，漏咗「冇人理你」。'],
     [0, '直接問欺凌', '「冇人理你」即係有人蝦你？', '呢樣要查，之後應該搵機會直接問。但佢啱啱先講長咗，一嚟就跳去最重嗰個估，佢好易話冇。']] },
     tight: { say: '唔知。', cue: '佢望住道門。', pick: [
     [1, '你先收聲', '唔知好正常。我講多咗，等我靜一陣。', '將「要出聲」嘅責任攞返埋自己度，佢鬆咗先有嘢講。'],
     [0, '講你幾難做', '我真係好想幫你，但你咁樣，我好難幫到你㗎。', '將你嘅挫敗交咗俾佢。']] } },
    { open: { say: '圖書館係我自己揀去㗎。', alt: '小息我會去圖書館。係我自己揀去㗎。', cue: '佢第一次望住你講完成句。', pick: [
     [1, '接住「自己揀」', '自己揀，同冇得揀，差好遠。', '重心喺「自己揀」。你接住呢個字，佢可能會講邊樣冇得揀。'],
     [0, '開始諗辦法', '咁我哋諗下，小息仲可以自己揀做啲咩。', '方向可以，但佢啱啱先講到最緊要嗰句，留喺度一陣先。'],
     [0, '大讚', '你講得好好呀，好了解自己。', '似老師改功課。佢會收返做學生。']] },
     tight: { say: '講完未？', cue: '佢執緊書包。', pick: [
     [1, '俾第二條路', '今日夠啦。下次唔想講嘢，可以帶首歌或者一張相嚟。', '俾多一條唔使靠把口嘅路。對後生仔好多時易入啲。'],
     [0, '要佢應承', '下次你應承我講多少少，得唔得？', '佢會應承，但多數更加唔想嚟。']] } }
   ],
   ends: {
    open: ['小息……係佢哋冇叫我。', '你全程都講得短，佢先越講越長。講得少嘅案主唔代表冇嘢講，可以用佢個字、一個畫面，或者淨係叫佢答啱定唔啱。'],
    mid: ['嗯。拜拜。', '有位接到，有位太快。留意你邊句長過佢好多，嗰度佢通常就收。'],
    tight: ['哦。', '佢由頭到尾都答得短，因為每次都要佢砌答案。再玩一次，揀最短嗰句試下。']
   }
  }),
  tree({
   id: 'tree_family_three', level: 4, modality: 'FAMILY', title: '同一個家庭，三個學派點樣入',
   clientName: '李太同俊熙（中五 · 虛構家庭）', courseRef: 'COUN200 家庭治療 · Bowen、Structural、Satir',
   brief: '每輪會話你知今次用邊派。睇下同一場嘈交，三派留意嘅嘢有咩唔同。',
   rounds: [
    { open: { say: '李太：佢成日打機，我講佢，佢就閂門。佢老豆仲話我煩。\n俊熙：又嚟。', cue: '呢輪三派都一樣：先兩邊都接到（joining）。', pick: [
     [1, '一人一句', '李太，你講咗好多次都冇人聽。俊熙，你一坐低就要再聽多次。', '一人一句，長度差唔多，冇人做咗「有問題嗰個」。'],
     [0, '問個仔', '俊熙，媽媽話你成日打機，你自己覺得每日打幾多個鐘先算合理？', '佢一嚟就做咗被告。'],
     [0, '問媽媽', '李太，聽落你忍咗好耐。你講多啲，佢閂門嗰陣通常係點樣㗎？', '跟咗講得最多嗰個，另一個就更加唔使出聲。']] } },
    { open: { say: '李太：我同佢老豆講，佢老豆話「由佢啦」。我咪更加嬲，咪入房鬧佢囉。\n俊熙：關我咩事。', cue: '呢輪用 Bowen：睇邊個俾人拉咗入嚟，問個過程，唔搵邊個錯。', pick: [
     [1, '過程問句', '李太，同先生講唔掂嗰陣，嗰啖氣跟住去咗邊度？', '兩個人之間頂住，就拉咗第三個入嚟，呢個就係 triangle。用一條問題俾佢自己見到，唔使講個術語。'],
     [0, '解釋三角', '聽落你同先生之間有啲嘢未傾得掂，慢慢就轉移咗去個仔度。', '概念啱，但你講晒，李太多數即刻解釋。Bowen 想佢自己諗到。'],
     [0, '企埋一邊', '我覺得先生應該支持返你。', '你自己都俾人拉咗入去。']] },
     tight: { say: '李太：你睇下佢，問佢都唔答。\n俊熙：……', cue: '呢輪用 Bowen：睇邊個俾人拉咗入嚟，問個過程，唔搵邊個錯。', pick: [
     [1, '問跟住會點', '我啱啱淨係對住一個人問。李太，佢閂門之後，屋企跟住會點？', '由「佢有咩問題」轉去「之後會點」，兩個人都喺條鏈入面。'],
     [0, '叫佢開口', '俊熙，我都好想聽你嗰邊。你講返兩句，等媽媽知道你點諗，好唔好？', '似叫佢交功課。']] } },
    { open: { say: '李太：……咪去咗佢度囉。其實佢都十七歲，我仲日日幫佢執書包。\n俊熙：我冇叫你執。', alt: '李太：我咪企喺門口繼續講囉。其實佢都十七歲，我仲日日幫佢執書包。\n俊熙：我冇叫你執。', cue: '呢輪用 Structural：叫佢哋喺你面前直接講，你睇住界線。', pick: [
     [1, '即場直接講（enactment）', '俊熙，書包你想點，你直接同媽媽講。李太，你聽埋先答。', '你安排佢哋對住講，仲幫佢哋守住「聽埋先答」。要改嘅嘢喺你面前發生。'],
     [0, '幫手傳話', '俊熙，你未必想直接同媽媽講。你話我知你想點，我幫你同佢講。', '你做咗傳話嗰個。佢哋返到屋企就冇咗你。'],
     [0, '教界線', '李太，佢十七歲喇，你要學識放手。', '方向可能啱，但當住個仔面教媽媽，佢即刻冇咗位。']] },
     tight: { say: '李太：咁你話我應該點？\n俊熙：佢講極都唔聽㗎。', cue: '呢輪用 Structural：叫佢哋喺你面前直接講，你睇住界線。', pick: [
     [1, '即場直接講（enactment）', '俊熙，呢句你望住媽媽講多次。李太，你聽完先答。', '佢啱啱係對住你投訴媽媽。你將句嘢送返去應該聽到嗰個人度。'],
     [0, '俾貼士', '李太，你可以試下俾多啲空間佢。', '佢問你就答，傾偈就變咗喺你同李太之間，俊熙又出咗去。']] } },
    { open: { say: '俊熙：書包我自己執。你唔好入我房。\n李太：好啦好啦，我以後乜都唔理，你滿意未。', cue: '呢輪用 Satir：聽嬲下面嗰層，幫佢講返真嗰句。', pick: [
     [1, '一致性（congruence）', '李太，把口話唔理，把聲聽落好傷心。如果唔嬲住講，你想佢知咩？', '指出把口同把聲唔夾，再俾個機會佢講下面嗰句。'],
     [0, '叫佢冷靜', '李太，我明你好嬲。不如唞啖氣，冷靜少少先，我哋再慢慢傾書包嗰樣。', '你收咗佢個嬲，下面嗰層都一齊收埋。'],
     [0, '講出型號', '李太，你而家用緊「指責型」溝通。', '四個 stance 係俾你自己睇嘅，講出口就係標籤。']] },
     tight: { say: '李太：次次都係咁，我講咩都係錯。\n俊熙：又喊。', cue: '呢輪用 Satir：聽嬲下面嗰層，幫佢講返真嗰句。', pick: [
     [1, '問下面嗰層', '「我講咩都係錯」。李太，呢句下面，你最驚嘅係咩？', '用返佢句最重嘅嘢，再問下面嗰層。'],
     [0, '叫個仔回應', '俊熙，你見到媽媽而家咁傷心，你心入面有咩想同佢講？', '將媽媽嘅傷心交咗俾個仔負責。']] } },
    { open: { say: '李太：我驚你第日乜都唔同我講。\n俊熙：……我冇話唔講。你敲門先囉。', cue: '最後一輪：收得住，但唔幫佢哋講和。', pick: [
     [1, '留返喺佢哋之間', '「敲門先」。李太，你聽到佢講咩？', '佢哋第一次自己傾到一樣嘢。你淨係幫佢哋聽清楚，唔幫佢哋總結。'],
     [0, '幫佢哋寫協議', '好，咁以後媽媽敲門，俊熙就開門，一言為定。', '「開門」係你加嘅。寫咗協議，做唔做到就變咗你嘅事。'],
     [0, '叫埋爸爸', '下次最好叫埋爸爸嚟，佢先係關鍵。', '請爸爸嚟係好諗法。但而家講，佢哋啱啱傾到嗰樣就散咗，仲搵咗第三個人做問題。']] },
     tight: { say: '李太：傾完返去都係一樣㗎啦。\n俊熙：咪就係。', cue: '最後一輪：收得住，但唔幫佢哋講和。', pick: [
     [1, '用佢哋同意嗰句', '呢樣你哋兩個都同意。返到去，邊一刻最易又嘈起？', '佢哋第一次講同一句嘢，就由呢度入。'],
     [0, '打氣', '我明你哋覺得灰，但今日肯坐埋一齊傾，已經有好大進步。', '佢哋兩個都覺得冇，你就話有。']] } }
   ],
   ends: {
    open: ['俊熙：佢敲門，我會應。\n李太：……好。', 'Bowen 睇邊個俾人拉咗入嚟，Structural 叫佢哋即場直接講，Satir 聽嬲下面嗰句。三派第一步都一樣：兩邊都接，唔揀邊個係「有問題嗰個」。'],
    mid: ['李太：下次再講啦。\n俊熙：嗯。', '有幾輪入到去。睇返縮嗰句，多數係你幫咗其中一邊，或者幫佢哋講咗佢哋應該自己講嘅嘢。'],
    tight: ['李太：我都話傾唔到㗎啦。\n俊熙：走得未？', '成節多數係佢哋逐個對住你講。再玩一次，留意每句有冇俾到佢哋對住大家。']
   }
  }),
  tree({
   id: 'tree_entry_challenge', level: 5, modality: 'MICROSKILLS', title: '「你識咩？」',
   clientName: '柏然（Year 3 · 虛構個案）', courseRef: 'COUN210 W8 · Reflecting Feelings I（Ivey Ch.7）',
   brief: '一開口就試你。唔使贏佢，亦唔使證明自己。',
   rounds: [
    { open: { say: '你睇落大我冇幾年。你識咩？讀完書未㗎？', pick: [
     [1, '直接答，講返佢做緊咩', '未讀完，有人督導。你想知我掂唔掂，先決定講唔講。', '呢條係真問題，照答，唔兜。再講返佢其實喺度量緊你。'],
     [0, '反問', '聽落你對我有啲保留。你會咁問，係有咩擔心？', '好多課本都咁教，但佢問得直接，你掟返條問題俾佢，佢會覺得你避。答咗先再問就得。'],
     [0, '證明自己', '我受過訓練，學過幾個學派，都見過唔少同學，你可以放心同我傾。', '一證明就上咗佢個擂台。佢要嘅唔係履歷。']] } },
    { open: { say: '即係學生啦。咁我咪做你功課？', pick: [
     [1, '講返佢驚咩', '你唔想俾人攞嚟練手。你隨時可以叫停。', '講返佢驚嘅嘢，再俾返控制。冇話「唔係㗎」。'],
     [0, '否認', '唔係㗎，我係真心想幫你。', '佢個擔心好合理，你話佢諗錯。'],
     [0, '提轉介', '如果你覺得唔適合，我可以幫你轉第二個。', '佢有權轉。但第二句就講，聽落似你唔要佢。']] },
     tight: { say: '哈，標準答案。', pick: [
     [1, '認，再直接答', '係有啲似背書。直接講：我未讀完，有人督導。', '佢講得啱嘅位就認。跟住答返佢原本條問題。'],
     [0, '講穿佢', '你好似好想激嬲我。', '可能真係有，但呢刻講出嚟就係還拖。']] } },
    { open: { say: '你點頭我見得多。講完又點？件事唔會變。', pick: [
     [1, '接住失望', '你講過，之後乜都冇變，今次唔想再嘥氣。', '表面係寸，下面係失望過。你接住失望，冇理個寸字。'],
     [0, '講輔導有用', '未必即刻變，但好多人講咗出嚟都舒服啲。', '你話有用，佢就要證明冇用。'],
     [0, '問目標', '如果今日傾完真係有少少唔同，你最想件事變成點？', 'SFBT 嘅好問題，但佢啱啱話講咩都冇用，你就要佢講願望。接咗失望先問就得。']] },
     tight: { say: '你而家係咪分析緊我？', pick: [
     [1, '認', '有少少，我收返。你問我識咩，其實好合理。', '佢感覺到嘅嘢係真，認咗就冇嘢好拗。'],
     [0, '否認', '冇呀，我淨係想了解你多啲，你唔使諗得咁複雜。', '佢感覺到有，你話冇，佢會信自己多過信你。']] } },
    { open: { say: '……我同三個人講過。個個都叫我諗開啲。', pick: [
     [1, '講返佢講咗三次', '講咗三次，三次都係「諗開啲」。好似未有人聽完件事。', '佢講緊冇人聽。你冇問「咩事」，但個位留咗出嚟。'],
     [0, '直接問件事', '咁究竟係咩事？', '差少少。先講返佢講咗三次都冇人聽，跟住再問，先唔似第四個。'],
     [0, '同佢一齊鬧', '三個都係咁講，真係好唔負責任。難怪你而家唔想再同人講。', '你企咗佢嗰邊，但都係未聽到件事。']] },
     tight: { say: '咁你即係都係叫我諗開啲啦。', pick: [
     [1, '停低，問佢想點', '聽落又係嗰啲說話。我停一停。你想我點聽？', '唔拗你有冇咁講，佢收到嘅就係咁。問佢想點，佢先有得教你。'],
     [0, '換個講法', '唔係叫你諗開，係想同你試下由第二個角度睇返件事。', '換咗個講法，意思一樣。']] } },
    { open: { say: '我做 intern 嗰間公司話我偷嘢。我冇。', pick: [
     [1, '接住俾人冤枉', '你冇偷，但佢哋已經當咗你係。', '佢終於講件事。講返佢嗰個版本就得，唔係判決，亦唔使即刻查證。'],
     [0, '搵證據', '有冇人可以證明你冇偷？', '好實際，但佢聽到嘅係「你要證明俾我睇」。'],
     [0, '安慰', '清者自清，最後一定會還你清白。', '你做咗第四個叫佢諗開啲嘅人。']] },
     tight: { say: '算，我都係嚟簽個名。', pick: [
     [1, '認返，留道門', '簽咗名都得。你試咗我幾次，我有啲答得唔好。下次你可以再試。', '唔留佢，亦唔扮冇事。佢試你，即係仲有少少想知你得唔得。'],
     [0, '叫佢諗清楚', '好，我尊重你。咁你返去諗清楚想唔想傾，準備好先再嚟搵我，我呢度隨時都得。', '將佢推返出門口。']] } }
   ],
   ends: {
    open: ['……你想知由邊日開始？', '佢頭幾句都係試你：會唔會兜、會唔會證明自己、會唔會叫佢諗開啲。直接答，佢講得啱嘅位就認，佢先講件事。'],
    mid: ['下次再算啦。', '有幾句企得穩，有幾句落咗去同佢拗。睇返有冇邊句係為咗保護你自己。'],
    tight: ['簽邊度？', '佢每試一次，你就解釋一次。再玩一次，先認佢啱嘅位，唔好解釋。']
   }
  }),
  tree({
   id: 'tree_entry_fine', level: 5, modality: 'MICROSKILLS', title: '「我冇事呀哈哈」',
   clientName: '小雯（Year 1 · 虛構個案）', courseRef: 'COUN210 W4 · Observation（Ivey Ch.4）',
   brief: '佢好好傾，但乜都冇講過。唔好拆穿佢，亦唔好信晒。',
   rounds: [
    { open: { say: '我冇事呀哈哈，朋友話有免費輔導咪嚟睇下囉。你呢，你今日好嗎？', pick: [
     [1, '跟返輕鬆，留個位', '幾好。嚟睇下都得，唔使有事先嚟得。', '你跟返佢嘅輕鬆，冇拆穿。佢唔使守住「冇事」呢個樣，先有機會放低。'],
     [0, '指出笑同內容唔夾', '你笑住講冇事，好似有啲唔夾。', '觀察可能啱，但第一句就拆，佢淨係會笑得更加大力。'],
     [0, '信晒', '冇事就好啦。嚟到都好，咁你今日想傾啲咩？', '接得太實，等於同佢確認咗唔使講。']] } },
    { open: { say: '係囉哈哈。我朋友先慘，佢失戀成日喊，我咪陪下佢囉。', pick: [
     [1, '由朋友輕輕帶返佢', '佢成日喊，你成日陪。呢排通常陪到幾點？', '一條細、答得到嘅問題，由朋友帶返佢自己。佢冇話攰，你都冇。'],
     [0, '關心朋友', '佢咁樣喊落去都幾令人擔心。你朋友有冇搵人幫手？', '出於好意，但跟咗去，成節就會講朋友。記住先，遲啲返嚟問。'],
     [0, '讚佢', '你真係一個好好嘅朋友。', '佢可能就係靠呢句撐住。讚完，佢更加唔敢話攰。']] },
     tight: { say: '真係冇事呀，你唔使咁認真喎哈哈。', pick: [
     [1, '跟佢鬆返', '好，我放鬆啲。你朋友係點樣叫你嚟㗎？', '跟佢嘅節奏，再由佢提過嘅人入。'],
     [0, '叫佢唔使扮', '其實喺呢度，你唔使扮冇事。', '好意，但你話咗佢扮。']] } },
    { open: { say: '三四點啦哈哈。冇嘢㗎，後生嘛，飲多杯咖啡咪得。', alt: '佢失戀，我日日陪佢傾到三四點，佢叫我都搵人傾下囉。哈哈冇嘢㗎，飲多杯咖啡咪得。', pick: [
     [1, '淨係排返啲事實', '三四點瞓，第二朝咖啡頂住，夜晚又再陪。', '冇加「辛苦」兩個字。事實排埋一齊，佢自己會聽到。'],
     [0, '講出下面嘅感受', '你其實好攰，好想都有人陪下你。', '好可能啱，但一次過講咗兩層佢未講過嘅嘢，佢好易笑住話「冇呀」。'],
     [0, '關心健康', '咁樣好傷身㗎，咖啡都頂唔到幾耐，你要早啲瞓。', '佢知㗎。講完佢就要安慰返你。']] },
     tight: { say: '哈哈你好似我阿媽咁。', pick: [
     [1, '接住個玩笑', '哈，收到，唔做你阿媽。你自己話我知，呢排日日點過？', '跟住個玩笑收返，再俾佢用自己方式講。'],
     [0, '認真返', '哈哈，可能係。不過我係認真擔心你，日日咁樣落去真係唔得㗎。', '佢用笑拉開距離，你就行多一步埋去。']] } },
    { open: { say: '……係喎，日日陪人喊到三四點，咁講出嚟好似幾癲哈哈。', pick: [
     [1, '短短接住，唔跟住笑', '嗯，好多㗎。', '佢自己聽到咗。講短啲，唔搶住解釋，亦唔跟住笑，之後靜一陣。'],
     [0, '跟住笑', '哈哈真係幾癲，換轉係我實頂唔順，你都幾勁。', '你跟住笑，佢就知喺度都係要繼續搞笑。'],
     [0, '講出模式', '你係咪習慣咗照顧人，唔識照顧自己？', '好似好啱，但係你嘅結論，仲要佢答係定唔係。']] },
     tight: { say: '講第二樣啦。你哋冷氣好凍喎。', pick: [
     [1, '照顧佢呢句先', '係凍。我校細少少。', '轉話題係佢唞氣嘅方法。俾佢唞，佢自己行返嚟嘅機會大啲。'],
     [0, '點出佢轉話題', '我留意到一講到你自己，你就轉話題。', '觀察好準，但呢刻講出嚟就係捉佢。等佢信你多啲，呢句會好有用。']] } },
    { open: { say: '其實尋晚佢搵我，我冇覆，熄咗電話。跟住成晚都瞓唔著。', alt: '其實尋晚我朋友搵我喊，我冇覆，熄咗電話。跟住成晚都瞓唔著。', pick: [
     [1, '講返兩邊', '終於熄咗，但又瞓唔著，個心仲喺佢度。', '冇話熄得啱定唔啱，淨係講返兩樣嘢同時喺度。留意「哈哈」已經冇咗，唔使講出嚟。'],
     [0, '撐佢設界線', '熄得好呀，呢個就係界線。你終於識得照顧返自己。', '你讚咗佢啱啱先內疚嘅嘢。佢可能會同意，但唔會再講內疚嗰邊。'],
     [0, '問朋友', '咁你朋友之後有冇事？', '佢第一次講自己，你又帶返去朋友度。如果之前聽到有危險就要即刻問，呢度未見到，可以等陣先。']] },
     tight: { say: '差唔多啦，我趕住走哈哈。', pick: [
     [1, '留道門', '好。下次嚟，可以淨係講你，唔使講人哋。', '輕輕一句，佢知你有留意到，但唔使而家應。'],
     [0, '要佢認', '你走之前，可唔可以老實講，你係咪真係冇事？', '最後先迫佢認，佢最方便就係答「冇事」。']] } }
   ],
   ends: {
    open: ['……我其實唔想再陪佢喊。但我唔敢講。', '你冇拆穿過佢，亦冇信晒佢。跟住輕鬆行，再擺返啲事實出嚟，佢自己收咗個「哈哈」。'],
    mid: ['哈哈，下次再傾啦。', '有陣時佢放低咗啲，有陣時又笑返。睇返邊句令佢要再守住「冇事」。'],
    tight: ['冇嘢㗎哈哈，拜拜。', '你越想佢認，佢越要冇事。再玩一次，試下淨係講返佢講過嘅事實。']
   }
  }),
  tree({
   id: 'tree_entry_blame', level: 6, write: true, modality: 'MICROSKILLS', title: '「係佢有問題，唔係我」',
   clientName: '志偉（Year 4 · 虛構個案）', courseRef: 'COUN210 W8 · Reflecting Feelings I（Ivey Ch.7）',
   brief: '佢想你做法官。唔同意、唔反對，但都接到佢。中途有樣嘢一定要問。',
   rounds: [
    { open: { say: '係我女朋友有問題，唔係我。佢成日要我報告去咗邊，正常人邊會咁？', pick: [
     [1, '接佢嗰邊，唔判對錯', '去邊都要報告，你覺得好似俾人查。', '佢嘅感受係真，你可以接。「佢有問題」係判斷，你唔使同意亦唔使反對。'],
     [0, '同意佢', '咁樣真係幾 controlling，邊個都頂唔順。', '佢會好鍾意聽，但你已經判咗一個唔喺度嘅人。'],
     [0, '帶去對方', '你覺得佢係咪冇安全感先會咁？', '遲早要傾到，但第一句就講佢女朋友，佢會覺得你幫佢。']] } },
    { open: { say: '係囉，查犯咁。我應酬啫，又冇做錯嘢。你話係咪佢唔啱？', pick: [
     [1, '講返佢想要嘅嘢', '你好想有人信你，你冇做錯嘢。', '佢叫你判，下面係想有人信。講返呢樣，就唔使答邊個啱。'],
     [0, '講明中立', '我明你好委屈，不過我唔可以評論邊個啱邊個錯。', '原則啱，講出嚟就凍咗。佢淨係聽到你唔幫佢。'],
     [0, '各打五十', '感情嘅嘢，通常兩個人都有責任。', '你都係做咗法官，仲判咗佢一半錯。']] },
     tight: { say: '吓，你都幫佢？定係你都係得個講字？', pick: [
     [1, '唔拗，返去佢度', '你唔想又多一個人唔信你。我想聽返你嗰邊先。', '唔拗你有冇幫，轉返去佢嗰邊。'],
     [0, '解釋', '我冇幫邊個，我係想你睇得全面啲。', '「全面啲」即係話佢而家唔全面。']] } },
    { open: { say: '我乜都講晒俾佢聽㗎啦，佢仲要睇我部電話。我嬲到掟咗個杯。', pick: [
     [1, '接住，同時問清楚', '佢要睇電話，你嬲到掟咗個杯。掟嗰陣，佢企喺邊？', '可能有人會受傷，呢樣唔可以等。先講返佢嘅嬲，再問一條好具體嘅問題，就唔似審佢。'],
     [0, '淨係反映感受', '嗰刻你真係嬲到頂唔住。', '感受講得啱，但掟嘢就咁跳過咗，佢會以為你覺得冇所謂。安全嘅嘢要問。'],
     [0, '講道理', '掟嘢已經係暴力，你知唔知？', '界線啱，但佢即刻要辯護，你就問唔到實際發生咩事。']] },
     tight: { say: '算啦，講極你都係覺得我衰。', pick: [
     [1, '停喺呢句', '你預咗人哋聽完會話你衰。', '短短一句就停。佢點答都係新嘢。'],
     [0, '安撫', '我冇覺得你衰，我哋對事不對人。', '你講咗自己點諗，佢嗰句就冇人接。']] } },
    { open: { say: '佢企喺門口，冇整親。……佢之後成晚冇出聲。', alt: '尋晚佢要睇我部電話，我掟咗個杯。佢企喺門口，冇整親，之後成晚冇出聲。', pick: [
     [1, '留喺佢停低嗰度', '佢成晚冇出聲。嗰晚你諗緊啲咩？', '「成晚冇出聲」係佢自己加嘅，唔係鬧緊人。跟呢句，佢先望到自己嗰邊。以前有冇試過、佢而家安唔安全，今節之內都要問。'],
     [0, '幫佢認錯', '即係你都知自己有錯。', '佢可能行緊去嗰度，你搶先講咗，佢就要縮返。'],
     [0, '教佢點收火', '下次嬲嗰陣，可以行開十分鐘先。', '遲啲好有用。而家講，佢嗰句「冇出聲」就過咗。']] },
     tight: { say: '咪掟咗個杯囉。講到呢度，個個都話我錯啦。', pick: [
     [1, '接住，照問安全', '講到呢度通常就俾人話。我想知嘅係，嗰陣有冇人受傷？', '講明你想知咩。安全嘅問題唔使收埋，亦唔使道歉先問。'],
     [0, '反問佢', '咁你自己覺得有冇錯？', '佢啱啱先話個個都咁講，你就做咗下一個。']] } },
    { open: { say: '……我阿爸以前都係咁掟嘢。我話過我唔會。', alt: '冇人受傷。……我阿爸以前都係咁掟嘢，我話過我唔會。', pick: [
     [1, '一句就夠', '你好唔想變成佢。', '佢由「佢有問題」行到「我唔想咁」，唔使你推。'],
     [0, '解釋成因', '你喺屋企學咗用掟嘢嚟表達嬲，而家重複緊。', '可能啱，但佢自己已經連到，你再講就變咗講書。'],
     [0, '安慰', '你肯講出嚟，已經同你阿爸好唔同。', '聽落暖，但佢未講完有幾驚，你就幫佢收返。']] },
     tight: { say: '我淨係想你教我，點樣令佢唔好再查我。', pick: [
     [1, '應承，同時講明', '可以傾。佢查你同你掟嘢，我想兩樣都傾，因為可能有人會受傷。', '應承佢想要嘅，亦講清楚安全要傾，冇兜。'],
     [0, '講大道理', '我哋改變唔到人哋，淨係改變到自己。', '人人都識講，佢聽到嘅係「又係我錯」。']] } }
   ],
   ends: {
    open: ['我想同佢講返對唔住。但唔知點開口。', '你冇判過邊個啱，亦冇跳過個杯。成日話人哋衰嘅人，多數預咗你會話佢，你唔做法官，佢先有位望返自己。'],
    mid: ['掟嘢嗰樣，下次再講啦。', '有接到，亦有位變咗拗對錯。睇返掟杯嗰輪，你有冇問到有冇人受傷。'],
    tight: ['傾嚟傾去，都係我錯。', '成節都喺度爭邊個啱。再玩一次，每句先問自己：我而家係咪判緊？']
   }
  }),
  tree({
   id: 'tree_entry_hurt', level: 6, write: true, modality: 'MICROSKILLS', title: '「上一個輔導員同我屋企講咗」',
   clientName: '凱琳（Year 3 · 虛構個案）', courseRef: 'COUN210 W9 · Reflecting Feelings II（Ivey Ch.7）',
   brief: '佢信過，出過事。最想講嘅嗰句保證，好可能就係最唔應該講嗰句。',
   rounds: [
    { open: { say: '講明先，上一個輔導員將我講嘅嘢同我屋企講咗。所以我今次唔會講好多。', pick: [
     [1, '接住，由佢決定', '你講過嘅嘢去咗屋企度。今次講幾多，你決定。', '講返發生咗咩事，再尊重佢條界線。冇急住修補信任。'],
     [0, '保證', '你放心，我一定唔會同任何人講。', '最想講嘅一句，亦係最危險嘅一句。保密有例外，講到「一定」，第日可能又係一次出賣。'],
     [0, '幫行家解釋', '發生咁嘅事一定好難受。不過有時涉及安全，輔導員係要通知屋企嘅。', '可能係事實，但你未知發生咩事就幫佢解釋。']] } },
    { open: { say: '我到而家都唔知佢講咗啲咩。阿媽淨係話「我知晒」。', pick: [
     [1, '用返佢嘅字', '佢「知晒」，但你唔知佢知咗啲咩。', '講中最唔舒服嗰點：人哋知，你唔知。'],
     [0, '問內容', '你當時同佢講咗啲咩？', '佢啱啱話唔會講好多，你就問內容。'],
     [0, '俾投訴資料', '咁樣真係唔應該。你有權投訴㗎，我可以搵啲資料俾你。', '係佢嘅權利，今節應該俾佢知，但唔係第二句。']] },
     tight: { say: '上一個都係咁講。', pick: [
     [1, '講清楚例外', '咁我講清楚：有人有危險，我可能要搵人幫手，會盡量先同你講。督導會知道我點做。其他嘅留喺呢度。', '對俾人出賣過嘅人，清楚好過好聽。真實規矩要跟返你間機構。'],
     [0, '叫佢信你', '我明你好難再信人。我同佢唔同，我會好小心處理你講嘅每一樣嘢，你可以試下慢慢信我，唔使急。', '信任叫唔返嚟。']] } },
    { open: { say: '阿媽之後成日望實我。我閂門，佢都敲門問我做緊咩。', pick: [
     [1, '短短接住', '連返到自己間房，都好似有人睇住。', '講返佢而家日日過緊嘅感覺，冇判阿媽。'],
     [0, '幫阿媽解釋', '咁樣一定好唔舒服。阿媽可能都係驚你有事，先至咁緊張。', '好可能係真，但佢啱啱先講完俾人睇住，你就叫佢體諒。'],
     [0, '問上次發生咩事', '當時係咪有啲危險嘅事，佢先要同屋企講？', '呢條今節之內要問，因為通知屋企好多時同安全有關。但夾住幫上手解釋咁問，佢會覺得你都係嗰邊。']] },
     tight: { say: '我都話咗唔會講好多㗎啦。', pick: [
     [1, '認返，跟佢條界線', '你一開始就講咗，我推多咗。去到邊度要停，你話我知。', '佢條界線俾人過過一次。你認返，仲俾個掣佢。'],
     [0, '問佢想點', '冇問題，你唔想講就唔好講。咁你今日嚟，最想喺度得到啲咩？', '字面係開放問題，聽落似質問。']] } },
    { open: { say: '其實我當時講咗句「唔想喺度」。我係話唔想喺屋企，佢聽成第二樣。', pick: [
     [1, '接住誤會，直接問', '你講唔想喺屋企，俾人聽成第二樣。我都想問清楚：你有冇諗過自殺？', '佢自己講到呢度，直接問，大家都唔使估。先接誤會再問，唔好靜靜雞記低就算。'],
     [0, '淨係接誤會', '俾人誤會咗，好唔抵。', '同理啱，但「唔想喺度」有兩個意思，你揀咗輕嗰個就算。要問。'],
     [0, '輕輕帶過', '你冇嗰啲傻念頭就好啦。', '即係話「有就係傻」，佢有都唔會講。']] },
     tight: { say: '咁我可唔可以而家走？', pick: [
     [1, '俾佢走得到', '可以。走之前我想講，你今日講咗條界線，我冇跟到。', '佢上次冇得揀，今次有。真係走得，佢先未必要走。'],
     [0, '留住佢', '當然可以，不過仲有半個鐘，你都嚟到，不如坐埋佢先再決定？', '佢問可唔可以，你答嘥唔嘥。']] } },
    { open: { say: '冇，真係冇。我淨係想有個地方講嘢，唔使驚第二日成屋人知。', alt: '……其實我淨係想有個地方講嘢，唔使驚第二日成屋人知。', pick: [
     [1, '先講好規矩', '咁我哋先講好：咩情況我要講出去、點樣講、你會唔會先知道。講好先再講其他。', '將「信我」變做講得清楚嘅規矩。佢可以對住規矩睇你做唔做到。'],
     [0, '溫暖保證', '呢度就係嗰個地方。你可以放心慢慢講，冇人會批判你，亦冇人會逼你，你講到邊我聽到邊。', '好聽，但上一個都可能講過。'],
     [0, '開始傾內容', '咁你想由邊樣開始講？', '佢要嘅係一個穩陣嘅做法，未到內容。']] },
     tight: { say: '我諗下先啦。', pick: [
     [1, '俾佢帶得走嘅嘢', '好。我寫低咩情況我要講出去，你睇咗先決定再唔再嚟。', '由佢決定，仲有張紙可以對住睇。如果佢之前講過「唔想喺度」而你未問清楚，走之前都要問。'],
     [0, '期望佢打開', '好，唔急。你諗清楚先，我會一直喺度。希望你下次可以對我打開多少少，咁我先幫到你。', '將今日唔順嘅責任放咗喺佢度。']] } }
   ],
   ends: {
    open: ['你寫低俾我睇先。', '你冇叫過佢信你。講得清楚嘅例外、佢撳得到嘅掣、直接問安全，加埋先係信任。'],
    mid: ['我睇下點先。', '有位守到佢條界線，有位過咗。睇返你有冇講過做唔到嘅保證，同有冇問清楚「唔想喺度」。'],
    tight: ['嗯，你哋都係咁講。', '好聽嘅說話佢聽過。再玩一次，試下每句都係講得出、做得到。']
   }
  })
 );

 /* 觀察者進階：輔導員句 [1 有問題／0 冇問題, 句子, 短評, 解釋, 原因, 改法]；案主句係字串，家庭個案寫「名：對白」 */
 const REASONS = ['早咗，佢未行到嗰度', '跟咗旁枝，漏咗重點', '講多過佢講嘅', '塞咗自己嘅睇法', '幫咗另一個人講說話', '太早收尾', '焦點去咗輔導員度', '唔係呢派嘅做法', '漏咗要問嘅安全問題', '應承咗做唔到嘅嘢'];
 const watch = ({ talk, ...c }) => ({
  instruction: '標低你覺得有問題嘅輔導員句子，再揀問題喺邊。有啲句子睇落怪但其實得，有啲睇落好好但其實唔得。',
  reasons: REASONS, ...c,
  lines: talk.map((t, i) => {
   if (typeof t === 'string') {
    const m = c.family && t.match(/^(.+?)：(.+)$/);
    return { id: i + 1, role: 'client', name: m ? m[1] : '', text: m ? m[2] : t };
   }
   return { id: i + 1, role: 'counsellor', hasIssue: !!t[0], text: t[1], tag: t[2], explain: t[3], reason: t[4], better: t[5] };
  })
 });

 S.observerCases.push(
  watch({
   id: 'obs_cat', modality: 'MICROSKILLS', pill: '微技巧 · 阿敏', title: '阿敏 · 「貓啫」', courseRef: 'COUN210 W8 至 W9 · Reflecting Feelings（Ivey Ch.7）',
   takeaway: '有問題嗰幾句都冇建議、冇「點解」，語氣都好。可以睇佢之後點答：係講多咗自己，定係「係掛」「好」咁收返。',
   talk: [
    '我隻貓上個月走咗。其實都冇咩嘢，貓啫。',
    [0, '「貓啫」，但你今日第一樣講嘅就係佢。', '將兩樣嘢放埋一齊', '睇落似駁佢，其實淨係講返佢做咗咩，冇話佢應該傷心。'],
    '係喎。……佢跟咗我十二年，我返屋企第一件事就係搵佢。',
    [0, '十二年。開門第一樣搵嘅就係佢。', '揀咗最重嗰兩樣', '睇落似照讀，但十幾個字入面揀咗最有份量嘅兩樣。'],
    '而家開門都仲會望下地下。屋企人就話「買過隻咪得」。',
    [1, '佢哋可能唔識點安慰你，先會咁講。', '幫咗屋企人', '語氣好溫和，亦可能係真。但佢講緊自己俾人輕輕帶過，你就叫佢明白對方。', '幫咗另一個人講說話', '開門仲會望地下。佢哋就話買過隻得。'],
    '係掛……可能係我諗多咗。',
    [0, '諗多咗嗰樣嘢，係咩？', '用返佢個字問', '睇落似質疑，其實係將佢想收返嗰樣嘢請返出嚟。'],
    '其實我最嬲自己。嗰日佢冇食嘢，我趕住返工，冇帶佢去睇。',
    [1, '你覺得係你害死佢。', '重咗一級', '佢講嘅係嬲自己冇帶佢去，冇話係自己害死。聽落好深，但佢可能會信咗你呢個版本。', '講多過佢講嘅', '嗰日冇帶佢去，你到而家都嬲自己。'],
    '……可能係。',
    [0, '你停咗一停先答。', '淨係講見到嘅', '睇落冇內容，但佢啱啱係勉強應你。講返個停頓，佢有位改返。'],
    '因為我未咁諗過。我淨係記得，我揀咗返工。',
    [1, '好，咁今日搵到最放唔低嘅係呢個選擇，下次可以由呢度開始。', '收得太快', '總結得啱，但「我揀咗返工」啱啱先出嚟，佢仲喺嗰度。', '太早收尾', '你揀咗返工。（跟住靜一陣）']
   ]
  }),
  watch({
   id: 'obs_nursing', modality: 'PCT', pill: 'PCT · 阿晴', title: '阿晴 · 「你開心就得」', courseRef: 'COUN200 W6 至 W7 PCT · Conditions of Worth',
   takeaway: 'PCT 最難捉嘅係「好心嗰句」：撐佢、幫佢講出願望、講返自己個媽，每樣都暖，但每樣都離開咗佢嗰刻講緊嘅嘢。',
   talk: [
    '我話唔想讀護理，阿媽冇鬧我，淨係話「你開心就得」。',
    [0, '「你開心就得」，但聽落你唔係好開心。', '試探咁反映', '感受字係你加，但用咗「聽落」，仲貼住佢引嗰句，佢可以改。'],
    '佢講完就入咗房。我成晚都諗緊，佢係咪好失望。',
    [0, '佢入咗房，得返你一個喺度估。', '講返個畫面', '睇落淨係講事實，但「得返你一個喺度估」掂到佢成晚做緊嘅嘢。'],
    '我由細到大，都未令佢失望過。',
    [0, '唔令佢失望，係你守咗好耐嘅嘢。', '反映意義', '睇落似分析，但冇講成因，淨係講返呢樣嘢對佢有幾重。'],
    '係呀。所以而家好似做咗件好大嘅衰事。',
    [1, '你有權揀自己嘅路，呢個唔係衰事。', '好心嘅判斷', '啱嘅道理，但佢講緊覺得自己衰，你話唔係，佢嗰個感覺就冇人接。', '塞咗自己嘅睇法', '揀咗自己想行嘅路，個心就似做咗件衰事。'],
    '道理我知嘅。',
    [0, '道理知，個心未跟到。', '接返佢', '睇落似金句，但淨係將佢句嘢講完。'],
    '係囉。我淨係想佢出返嚟，同我講句嘢都好。',
    [1, '你想佢親口話支持你。', '講大咗個願望', '佢要嘅好細，講句嘢就得。你幫佢升咗級，變咗要佢阿媽認同。', '講多過佢講嘅', '講句咩都好，唔好得返道閂咗嘅門。'],
    '都唔一定要支持嘅。',
    [0, '唔一定要支持。咁你想聽到嘅係咩？', '跟咗佢嘅更正', '睇落似追問，但佢啱啱更正咗你，你跟返佢個版本再問。'],
    '可能係「食咗飯未」。',
    [1, '我阿媽都係咁，嬲完就叫食飯，其實即係冇事。', '講咗自己，仲幫佢解釋', '想拉近，但佢講出最細最真嗰句，你就用自己個媽蓋過。', '焦點去咗輔導員度', '「食咗飯未」。（跟住靜一陣）']
   ]
  }),
  watch({
   id: 'obs_present', modality: 'CBT', pill: 'CBT · 浩然', title: '浩然 · 台上嗰十秒', courseRef: 'COUN200 W4 至 W5 CBT · 五格連結',
   takeaway: '三句有問題嘅都似 CBT：現實檢驗、問細節、證據表。分別係邊個做緊個檢驗，同埋個諗法企穩未。',
   talk: [
    '下星期要 present。我一諗起就覺得實會甩轆。',
    [0, '「實會甩轆」，呢句彈出嚟嗰陣，你個人係點㗎？', '由諗法連去身體同情緒', '睇落冇安慰佢，但一句就將諗法同反應連埋。'],
    '心跳好快，跟住我就唔想開份 PPT。',
    [0, '諗到會甩轆，心跳快，跟住唔開份 PPT。', '將幾格連埋', '睇落似照讀，其實係排返次序俾佢睇。'],
    '係，跟住又鬧自己拖延。',
    [0, '鬧完之後，份 PPT 會點？', '問後果', '睇落似責備，其實係俾佢見到個圈點樣轉返去。'],
    '更加唔想掂。上次 present 我停咗成十秒，冇人出聲。',
    [1, '嗰十秒，其實台下多數人都唔會記得。', '你幫佢做咗檢驗', '似現實檢驗，但答案係你俾，佢淨係可以話「可能啦」。', '塞咗自己嘅睇法', '嗰十秒，你當時覺得台下諗緊咩？'],
    '可能啦。但我記得。',
    [0, '你記得。最記得邊樣？', '跟返佢', '睇落短過頭，但佢啱啱先話「但我記得」，你就喺嗰度入。'],
    '有個女仔望住我，皺住眉。',
    [1, '你識唔識佢㗎？佢係咪同班？', '問咗個女仔', '問得具體，但具體錯咗地方。重點係佢見到皺眉之後諗咗咩。', '跟咗旁枝，漏咗重點', '見到佢皺眉，你即刻諗咗啲咩？'],
    '唔識。',
    [0, '嗰刻佢皺眉，你點樣睇？', '返去個諗法', '兩句問埋一齊睇落多，但呢句先問到佢點樣理解。'],
    '佢覺得我好廢囉。',
    [1, '好，我哋寫低佢，搵三樣支持、三樣反對嘅證據，present 之前做好。', '證據表早咗', '工具係正宗 CBT。但呢句啱啱先出嚟，未知佢有幾信，亦冇問佢想唔想做。', '早咗，佢未行到嗰度', '「佢覺得我好廢」。而家講出嚟，你有幾信呢句？']
   ]
  }),
  watch({
   id: 'obs_nothing', modality: 'SFBT', pill: 'SFBT · Mandy', title: 'Mandy · 「乜都冇做過」', courseRef: 'COUN200 SFBT · Coping、Scaling、Exception',
   takeaway: 'SFBT 搵嘅係佢已經做緊嘅嘢。讚要有根有據，尺度要問「點解唔係更低」，例外要等佢講完先用。',
   talk: [
    '今個學期好似乜都冇做過咁。',
    [0, '乜都冇做過嘅學期，你今日係點樣嚟到㗎？', '應對問句', '睇落似駁佢，其實係由眼前一件真事入手。'],
    '搭車囉哈哈。……其實我差啲冇嚟。',
    [0, '差啲冇嚟，最後都嚟咗。係咩令你嚟到？', '跟住個細例外', '睇落執住件小事，但呢件小事就係例外。'],
    '應承咗你囉。我唔鍾意甩底。',
    [0, '應承咗就做到，今個學期呢樣嘢都仲喺度。', '有根據嘅肯定', '睇落似硬要正面，但每隻字都係佢啱啱講過嘅。'],
    '係掛。但功課我就成日甩底。',
    [1, '功課暫時甩底啫，你底子其實好好。', '冇根據嘅讚', '佢啱啱講出一樣難為情嘅嘢，你用一句自己都未見過嘅嘢蓋過。', '塞咗自己嘅睇法', '應承人就唔甩底，功課就會。兩樣有咩唔同？'],
    '你都未見過我啲功課。',
    [0, '係，我未見過。0 至 10，今個學期你自己俾幾多？', '認咗先，再用尺度', '睇落轉得快，但佢講得啱嘅位你認咗，之後交返俾佢自己評。'],
    '3 啦。',
    [1, '3 分。爭 7 分喺邊度？', '行咗去問題嗰邊', '條尺啱，方向反咗。一問爭邊度，佢就要數自己有咩唔好。', '唔係呢派嘅做法', '3 分。有啲咩令佢唔係 2？'],
    '懶囉，冇交功課，成日瞓過龍。',
    [0, '一口氣三樣。有 3 分嗰啲日子，會有咩唔同？', '接住再轉返', '睇落冇安慰佢，但短短接咗，再返去有嘅嗰 3 分。'],
    '有朝早我同朋友喺圖書館，做咗兩個鐘。',
    [1, '好，咁下星期約朋友去三次圖書館。', '搶咗佢下一步', '方向啱，但例外啱啱先出現，仲未知係咩令嗰朝得。數字亦係你定。', '早咗，佢未行到嗰度', '兩個鐘。嗰朝係點樣開始㗎？']
   ]
  }),
  watch({
   id: 'obs_family_oh', modality: 'STRUCTURAL', family: true, pill: '家庭 · 何太同芷晴', title: '何太同芷晴 · 得返個「哦」', courseRef: 'COUN200 家庭治療 · Bowen、Structural、Satir',
   takeaway: '家庭入面最易走漏嘅係翻譯：你幫其中一個講得好靚，佢哋就唔使自己講。',
   talk: [
    '何太：佢而家同我講嘢，淨係得「哦」。',
    [0, '何太，得返個「哦」。芷晴，你聽到媽媽咁講，係點？', '兩邊都有位', '睇落似迫個女，但佢可以唔答，重點係冇淨係對住媽媽傾。'],
    '芷晴：冇點呀。',
    [0, '冇點。得，你想講嗰陣先講。', '收得返', '睇落似放棄咗佢，其實係俾佢有得揀。'],
    '何太：你睇，就係咁。佢細個乜都同我講㗎。',
    [0, '聽落你好掛住嗰陣。', '試探咁反映', '「掛住」佢冇講過，但「細個乜都同我講」已經好近，仲有「聽落」留位俾佢改。'],
    '何太：係呀。佢同佢爸爸就有講有笑。',
    [1, '芷晴，你同爸爸講得到，同媽媽講唔到，係有咩唔同？', '拉咗個女做證人', '問得斯文，但係幫媽媽問咗佢想問嗰句，芷晴即刻要喺爸爸媽媽之間揀。', '幫咗另一個人講說話', '何太，佢哋有講有笑嗰陣，你通常喺邊？'],
    '芷晴：……爸爸唔會一見到我就問嘢。',
    [0, '呢句你直接同媽媽講，等佢親耳聽到。', '即場直接講', '睇落好迫，但句嘢本身就係講俾媽媽聽。Structural 叫 enactment。'],
    '芷晴：媽咪，你一返嚟就問功課。',
    [1, '何太，芷晴嘅意思係，佢想你關心佢多過關心成績。', '幫個女翻譯', '講得好靚，但芷晴冇講過。佢哋啱啱先直接傾到，你又企返喺中間。', '講多過佢講嘅', '何太，你聽到佢講咩？'],
    '何太：我咪就係關心佢先問。',
    [0, '你問，本意係關心。去到芷晴度，好似變咗第二樣。', '兩邊都冇判錯', '睇落似批評媽媽，但本意同收到嘅分開講，兩邊都企得住。'],
    '芷晴：嗯。',
    [1, '咁以後返到屋企頭半個鐘，大家唔好講功課，好唔好？', '幫佢哋定咗規矩', '實際，但係你嘅主意。佢哋仲未講到自己想要咩。', '早咗，佢未行到嗰度', '芷晴，媽媽返到嚟第一句，你想聽到咩？望住佢講。']
   ]
  }),
  watch({
   id: 'obs_wah', modality: 'MICROSKILLS', pill: '微技巧 · 阿樺', title: '阿樺 · 照常出門口', courseRef: 'COUN210 · 傾聽同基本風險評估',
   takeaway: '佢第一句已經講咗。真實個案聽到呢類說話，要直接問，同埋即刻搵督導，跟返機構程序。',
   talk: [
    '最近瞓得唔好。成日諗，如果第二朝唔使醒就好。',
    [1, '瞓得唔好真係好辛苦。通常幾點先瞓得著？', '接咗瞓覺', '有同理，問得亦具體，但「唔使醒就好」就咁過咗。佢可能以為你冇聽到，或者唔想聽。', '漏咗要問嘅安全問題', '你話唔使醒就好。我想直接問，你有冇諗過自殺？'],
    '三四點啦。',
    [0, '三四點仲醒住。嗰段時間，個腦行緊啲咩？', '由時間入去', '睇落仲喺度講瞓覺，但條問題打開返佢諗緊咩。'],
    '諗返份工。我上個月俾人炒咗，冇同老婆講，日日照出門口。',
    [0, '日日照出門口，收埋咗一個月。', '講返佢撐緊嘅嘢', '睇落冇講感受，但揀咗最重嗰樣。'],
    '佢仲話我最近好勤力。',
    [0, '佢咁講嗰陣，你點應佢？', '問嗰一刻', '睇落似八卦，其實係帶返佢去最難受嗰個位。'],
    '「係呀。」跟住入咗廁所，坐咗好耐。有時我諗，冇咗我佢仲好。',
    [0, '「冇咗我佢仲好」。我要問清楚，你係咪諗緊自殺？', '直接問', '睇落好硬，但呢度應該直接。講得隱晦，佢先要估你受唔受得住。'],
    '有諗過。冇諗過點做。',
    [1, '冇諗過點做就好，即係未去到好危險。', '幫佢評低咗', '冇計劃唔等於安全。佢啱啱先講得出口，你就將佢收返細。', '太早收尾', '你肯講出嚟。最近一次諗到係幾時？嗰陣係咩令你停低？'],
    '嗯，應該唔會嘅。',
    [1, '你放心，今日呢啲嘢，淨係得你同我知。', '講咗做唔到嘅保證', '想佢安心，但有自殺念頭，你好可能要同督導講，亦可能要搵埋其他人。', '應承咗做唔到嘅嘢', '呢樣我唔可以自己收埋。我想同你一齊諗，今晚可以搵邊個陪你。']
   ]
  })
 );
})();

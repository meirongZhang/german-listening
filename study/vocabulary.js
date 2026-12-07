import { day } from './calendar.js';

export const uid=()=>globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+Math.random().toString(36).slice(2);
export const initial=(w)=>({type:'单词',pos:'普通',...w,id:uid(),added:w.added||day(),due:day(),reps:0,ease:2.5,interval:0});
const compare=s=>s.normalize('NFC').trim().toLowerCase().replace(/[.!?,;:]/g,'').replace(/\s+/g,' ');

const requestedWords = [
 {de:'Bratwurst',zh:'烤香肠；煎香肠',pos:'名词',article:'die',plural:'Bratwürste',
  exDe:'Möchtest du eine Bratwurst?',exZh:'你想来一根烤香肠吗？',tags:'食物'},
 {de:'Weihnachtsmarkt',zh:'圣诞集市',pos:'名词',article:'der',plural:'Weihnachtsmärkte',
  exDe:'Wir gehen heute auf den Weihnachtsmarkt.',exZh:'我们今天去圣诞集市。',tags:'节日'}
];
const preparedCards=[
 {
  de:'Schraube',zh:'螺丝、螺钉',type:'单词',pos:'名词',article:'die',plural:'Schrauben',
  usage:'eine Schraube festziehen = 拧紧一颗螺丝。复数是 die Schrauben。',
  exDe:'Ich brauche eine Schraube.\nDie Schraube ist locker.\nWo sind die Schrauben?',
  exZh:'我需要一颗螺丝。\n螺丝松了。\n螺丝在哪里？'
 },
 {
  de:'festziehen',zh:'拧紧、拉紧',type:'单词',pos:'动词',inf:'festziehen',present:'zieht fest',
  preterite:'zog fest',participle:'festgezogen',aux:'haben',govern:'第四格（Akkusativ）',
  usage:'可分动词，由 fest- 和 ziehen 组成。\nich ziehe fest\ndu ziehst fest\ner/sie/es zieht fest\n主句里变位的 ziehen 在第二位，fest 放句末。跟 müssen 等情态动词时，原形 festziehen 连写，放句末。',
  verbExamples:'Ich ziehe die Schraube fest. | 我把螺丝拧紧。\nDu musst die Schrauben festziehen. | 你必须拧紧螺丝。\nHast du die Schraube festgezogen? | 你把螺丝拧紧了吗？'
 },
 {
  de:'Schrauben festziehen.',zh:'拧紧螺丝。',type:'固定搭配',
  usage:'安装说明书常用「宾语 + 不定式」来写操作指令。Schrauben 是复数宾语，festziehen 保持不定式并连写。对别人直接说，可以用 Zieh die Schrauben fest!',
  exDe:'Schrauben lösen.\nLöcher bohren.\nTeile verbinden.',
  exZh:'松开螺丝。\n钻孔。\n连接零件。'
 },
 {
  de:'Zieh die Schrauben fest!',zh:'把螺丝拧紧！',type:'句型',
  usage:'可分动词命令式：Zieh（命令式）+ die Schrauben（第四格复数宾语）+ fest（可分前缀，放句末）。\n对一位熟人：Zieh die Schrauben fest!\n对多位熟人：Zieht die Schrauben fest!\n礼貌说法：Ziehen Sie die Schrauben fest!',
  exDe:'Mach das Licht aus!\nZieh deine Jacke an!\nMach die Tür zu!',
  exZh:'把灯关掉！\n穿上你的外套！\n把门关上！'
 }
];
const mealCards=[
 {
  de:'Fast fertig!',zh:'快好了！吃饭时可表示「快吃完了！」',type:'预制语块',
  usage:'这是口语省略说法，完整句是 Ich bin fast fertig.。需要靠上下文判断是快吃完、快做完，还是快准备好了。fast 表示「几乎、差一点」，说的是完成程度。',
  exDe:'Noch lange? — Fast fertig!\nBist du fertig? — Fast fertig!\nKommst du? — Fast fertig!',
  exZh:'还要很久吗？——快好了！\n你好了吗？——快好了！\n你过来吗？——快好了！'
 },
 {
  de:'Ich bin fast fertig.',zh:'我快好了。吃饭时是「我快吃完了。」',type:'句型',
  usage:'Ich + bin（sein 的第一人称单数）+ fast + fertig。fertig sein 表示完成或准备就绪的状态。在餐桌上能从上下文听出你在说吃饭。fast 告诉对方已经做得差不多了。',
  exDe:'Ich bin fast fertig mit dem Essen.\nMama ist fast fertig mit der Arbeit.\nBist du schon fast fertig?',
  exZh:'我快吃完了。\n妈妈的工作快做完了。\n你已经快好了吗？'
 },
 {
  de:'Ich bin gleich fertig.',zh:'我马上就好。吃饭时是「我马上就吃完了。」',type:'句型',
  usage:'gleich 在这里表示「马上、一会儿就」，强调时间。对比 Ich bin fast fertig.，其中 fast 表示已经接近完成，强调进度。',
  exDe:'Ich bin gleich fertig mit dem Essen.\nWarte kurz, ich bin gleich fertig.\nPapa ist gleich fertig mit der Arbeit.',
  exZh:'我马上就吃完了。\n稍等，我马上就好。\n爸爸马上就做完工作了。'
 },
 {
  de:'Nur noch ein paar Bissen.',zh:'只剩几口了。／我再吃几口就好。',type:'预制语块',
  usage:'nur（只）[nuːɐ̯] + noch（还剩）[nɔx] + ein paar（几个）[aɪn paːɐ̯] + Bissen（一口食物，这里是复数）[ˈbɪsn̩]。der Bissen / die Bissen 单复数拼写相同。只剩一口时说 Nur noch ein Bissen!。ein bisschen 表示「一点儿」，不能和 ein paar 这样搭在一起。',
  exDe:'Ja, nur noch ein paar Bissen, dann bin ich fertig.\nGleich! Nur noch ein paar Bissen.\nIch habe nur noch einen Bissen auf dem Teller.',
  exZh:'是的，再吃几口我就好了。\n马上！就剩几口了。\n我的盘子里只剩一口了。'
 },
 {
  de:'Ich bin fast durch.',zh:'我快弄完了。',type:'句型',
  usage:'mit etwas durch sein 是「某件事快做完／做完了」这一类口语里的完成说法。在明确讲吃饭的场景中也能理解为快吃完了。餐桌上，Ich bin fast fertig. 更常用、更直接。',
  exDe:'Ich bin fast durch mit der Arbeit.\nBist du schon durch mit dem Buch?\nIch bin mit der Liste fast durch.',
  exZh:'我快做完工作了。\n你已经看完那本书了吗？\n这张清单我快处理完了。'
 },
 {
  de:'fertig sein',zh:'好了、做完了、准备好了',type:'固定搭配',
  usage:'fertig 是「完成的、就绪的」。fertig sein mit + Dativ 表示「做完某事」，例如 mit dem Essen fertig sein。问 Bist du bald fertig? 就是「你快好了吗？」',
  exDe:'Ich bin mit dem Essen fertig.\nBist du bald fertig?\nWir sind mit den Hausaufgaben fertig.',
  exZh:'我吃完了。\n你快好了吗？\n我们做完作业了。'
 },
 {
  de:'Bissen',zh:'一口食物',type:'单词',pos:'名词',article:'der',plural:'Bissen',
  usage:'读作 [ˈbɪsn̩]。单数 der Bissen，复数 die Bissen。ein Bissen 是一口，ein paar Bissen 是几口。Nur noch ein Bissen! 可以用来回应别人的催促。',
  exDe:'Nur noch ein Bissen, dann bin ich fertig.\nKann ich einen Bissen probieren?\nEs sind noch ein paar Bissen da.',
  exZh:'就剩一口，我就吃完了。\n我可以尝一口吗？\n还剩几口。'
 },
 {
  de:'ein bisschen',zh:'一点儿、稍微',type:'固定搭配',
  usage:'ein bisschen 表示少量或轻微程度，可以说 ein bisschen Brot（一点面包）、ein bisschen kalt（有点冷）。bisschen 小写。表示「几口」时用 ein paar Bissen。',
  exDe:'Ich möchte noch ein bisschen Brot.\nMir ist ein bisschen kalt.\nKannst du noch ein bisschen warten?',
  exZh:'我还想要一点面包。\n我有点冷。\n你能再等一会儿吗？'
 }
];
const tiredCards=[
 {
  de:'Ich bin total erschöpft.',zh:'我精疲力竭了。',type:'句型',
  usage:'Ich [ɪç]（我）+ bin [bɪn]（sein 的第一人称单数）+ total [toˈtaːl]（非常）+ erschöpft [ɛɐ̯ˈʃœpft]（筋疲力尽的）。句型是「主语 + sein + 形容词」：bin 是变位动词，形容词说明人的状态，放在 sein 后作表语，不加词尾。',
  exDe:'Ich bin nach der Arbeit total erschöpft.\nWir sind nach dem Umzug erschöpft.\nDas Baby ist müde, und ich bin erschöpft.',
  exZh:'我下班后累坏了。\n搬家后我们筋疲力尽。\n宝宝困了，我也累坏了。'
 },
 {
  de:'total',zh:'非常、彻底地、完全地',type:'单词',
  usage:'读作 [toˈtaːl]。口语里作程度副词，放在形容词前加强语气：total müde（非常累）、total glücklich（非常开心）、total erschöpft（累坏了）。中性说法也可用 sehr。',
  exDe:'Ich bin heute total müde.\nMeine Tochter ist heute total glücklich.\nDas Zimmer ist jetzt total sauber.',
  exZh:'我今天特别累。\n我女儿今天特别开心。\n房间现在非常干净。'
 },
 {
  de:'erschöpft',zh:'筋疲力尽的、精疲力竭的',type:'单词',pos:'形容词',
  comparative:'erschöpfter',superlative:'am erschöpftesten',antonym:'erholt',
  usage:'读作 [ɛɐ̯ˈʃœpft]。是 erschöpfen（耗尽）的第二分词，也常作形容词。müde 可以只是累或困，erschöpft 通常表示体力或脑力消耗很大、累得没劲。搬家、长时间工作或忙了一整天后都可以这么说。',
  exDe:'Ich bin nach dem Sport erschöpft.\nMama ist nach der Arbeit erschöpft.\nNach dem Umzug sind alle erschöpft.',
  exZh:'运动后我累坏了。\n妈妈下班后累坏了。\n搬家后大家都筋疲力尽。'
 },
 {
  de:'Ich bin heute total müde.',zh:'我今天特别累。',type:'句型',
  usage:'常用语序：Ich（主语）+ bin（变位动词在第二位）+ heute（时间）+ total müde（状态）。想强调今天也可说 Heute bin ich total müde.，此时 heute 占第一位，bin 仍在第二位。',
  exDe:'Heute bin ich total müde.\nIch bin heute ein bisschen müde.\nMama ist heute auch sehr müde.',
  exZh:'今天我特别累。\n我今天有点累。\n妈妈今天也很累。'
 },
 {
  de:'Er ist jetzt total erschöpft.',zh:'他现在筋疲力尽。',type:'句型',
  usage:'主语换成 er 时，sein 变成 ist：ich bin，du bist，er/sie/es ist。jetzt 表示「现在」。Er ist jetzt total erschöpft. 和 Jetzt ist er total erschöpft. 都可以，变位动词都在第二位。',
  exDe:'Jetzt ist er total erschöpft.\nSie ist nach der Arbeit erschöpft.\nPapa ist jetzt auch total erschöpft.',
  exZh:'他现在筋疲力尽了。\n她下班后累坏了。\n爸爸现在也累坏了。'
 },
 {
  de:'Er ist jetzt nicht erschöpft.',zh:'他现在并没有累到精疲力尽。',type:'句型',
  usage:'nicht [nɪçt] 放在被否定的形容词 erschöpft 前面。nicht erschöpft 是「没有精疲力尽」，nicht total erschöpft 是「没到累坏的程度」。说「再也不累了／现在不累了」时，常用 nicht mehr müde。',
  exDe:'Ich bin heute nicht müde.\nSie ist jetzt nicht mehr müde.\nPapa ist heute gar nicht erschöpft.',
  exZh:'我今天不累。\n她现在不累了。\n爸爸今天一点也不累。'
 },
 {
  de:'Er ist jetzt total müde, weil er arbeitet.',zh:'他现在特别累，因为他在工作。',type:'句型',
  usage:'weil 是「因为」。主句和 weil 从句之间加逗号；在这个现在时从句里，变位动词 arbeitet 放末尾。强调「已经工作很久，而且还在工作」可以说 weil er schon lange arbeitet。',
  exDe:'Er ist müde, weil er schon lange arbeitet.\nIch bin müde, weil das Baby weint.\nSie bleibt zu Hause, weil sie krank ist.',
  exZh:'他很累，因为他已经工作很久了。\n我很累，因为宝宝在哭。\n她待在家，因为她生病了。'
 },
 {
  de:'Er ist jetzt total müde, weil er gearbeitet hat.',zh:'他现在特别累，因为他工作过了。',type:'句型',
  usage:'arbeiten 的完成时用 haben，过去分词是 gearbeitet [ɡəˈaʁbaɪtət]。主句：Er hat gearbeitet. 从句：weil er gearbeitet hat。过去分词在前，变位的助动词 hat 放句末。一般来说，德语完成时根据动词选 haben 或 sein。',
  exDe:'Er ist müde, weil er viel gearbeitet hat.\nIch bin müde, weil ich heute gearbeitet habe.\nSie ist müde, weil sie schlecht geschlafen hat.',
  exZh:'他很累，因为他工作得很多。\n我很累，因为我今天上班了。\n她很累，因为她没睡好。'
 },
 {
  de:'Sie ist total müde, weil sie gelernt hat.',zh:'她特别累，因为她学习了。',type:'句型',
  usage:'lernen → gelernt，助动词用 haben。普通主句是 Sie hat gelernt.；接在 weil 后面变成 weil sie gelernt hat。对比现在时 weil sie lernt（因为她在学习）与完成时 weil sie gelernt hat（因为她学过了）。要表达「学了很久」，可以说 weil sie lange gelernt hat。',
  exDe:'Sie ist müde, weil sie lange gelernt hat.\nIch bin froh, weil ich Deutsch gelernt habe.\nSie ist müde, weil sie viel gelernt hat.',
  exZh:'她很累，因为她学了很久。\n我很高兴，因为我学了德语。\n她很累，因为她学了很多。'
 }
];
const shelfCards=[
 {
  de:'mit',zh:'和……一起；用……；在某些搭配中引出所做的事',type:'单词',pos:'介词',
  prepCase:'第三格（Dativ）',prepPattern:'mit dem Regal / mit der Arbeit / mit dem Essen',
  usage:'mit 后面用第三格：中性的 das Regal → mit dem Regal；阳性的 der Bus → mit dem Bus；阴性的 die Arbeit → mit der Arbeit。mit 可以表示同伴或工具，也用在 fertig sein mit 这类搭配中。',
  exDe:'Ich fahre mit dem Bus.\nIch spiele mit meiner Tochter.\nIch bin mit der Arbeit fertig.',
  exZh:'我坐公交车。\n我和女儿一起玩。\n我做完工作了。'
 },
 {
  de:'Regal',zh:'架子、置物架',type:'单词',pos:'名词',article:'das',plural:'Regale',
  usage:'中性名词：das Regal，复数 die Regale。第三格单数是 dem Regal。常用搭配：ein Regal aufbauen（组装架子）。',
  exDe:'Das Regal steht im Flur.\nWir bauen heute ein Regal auf.\nIm Zimmer stehen zwei Regale.',
  exZh:'架子放在走廊里。\n我们今天组装一个架子。\n房间里有两个架子。'
 },
 {
  de:'mit dem Regal',zh:'用这个架子；在 fertig sein 的搭配中表示「架子这件事」',type:'词组',
  usage:'mit + 第三格。中性的 das 在第三格单数变成 dem，所以 das Regal → mit dem Regal。单数名词 Regal 的词形在这里不变。在 fertig sein mit dem Regal 中，mit dem Regal 说明「哪件事做完了」。',
  exDe:'Ich bin mit dem Regal fertig.\nBist du mit dem Regal fertig?\nMit dem Regal sind wir noch nicht fertig.',
  exZh:'我把架子这件事做完了。\n你把架子弄好了吗？\n这个架子我们还没弄好。'
 },
 {
  de:'Du bist fast fertig mit dem Regal.',zh:'你快把架子弄好了。',type:'句型',
  usage:'du + bist + fast fertig + mit dem Regal。bist 是 sein 对应 du 的变位；fast 表示「几乎、快要」。mit dem Regal 补充说明是哪件事。也可以说 Du bist mit dem Regal fast fertig.。',
  exDe:'Du bist mit dem Regal fast fertig.\nIch bin mit dem Regal fast fertig.\nWir sind mit dem Essen fast fertig.',
  exZh:'你快把架子弄好了。\n我快把架子弄好了。\n我们快吃完了。'
 },
 {
  de:'mit etwas fertig sein',zh:'做完某件事、把某件事弄好',type:'固定搭配',
  usage:'记作 fertig sein mit + Dativ。mit 短语说明哪件事结束了：mit der Arbeit（工作）、mit dem Essen（吃饭）、mit dem Regal（弄架子）。这个搭配强调完成后的状态。问别人进度可以说 Bist du mit … fertig?',
  exDe:'Ich bin mit der Arbeit fertig.\nBist du mit dem Essen fertig?\nWir sind mit den Hausaufgaben fertig.',
  exZh:'我做完工作了。\n你吃完了吗？\n我们做完作业了。'
 },
 {
  de:'Ich habe das Regal fertig gebaut.',zh:'我把架子做好了。',type:'句型',
  usage:'这是完成时：habe + gebaut（bauen 的第二分词）。das Regal 是 bauen 的第四格宾语，中性定冠词在第四格仍用 das。fertig 表示做到了完成。这句强调「做架子」这个动作已经结束；Ich bin mit dem Regal fertig. 更侧重「架子这件事已经弄好了」的状态。',
  exDe:'Wir haben das Regal fertig gebaut.\nHast du das Regal fertig gebaut?\nPapa hat den Tisch fertig gebaut.',
  exZh:'我们把架子做好了。\n你把架子做好了吗？\n爸爸把桌子做好了。'
 }
];
const installationCards=[
 {
  de:'Metallteil',zh:'金属零件、金属部件',type:'单词',pos:'名词',article:'das',plural:'Metallteile',
  compound:'das Metall（金属）＋ das Teil（零件）→ das Metallteil。两个名词直接连写，最后一部分 das Teil 决定整个词用 das。复数是 die Metallteile，跟 die Teile 一样加 -e。',
  usage:'Metallteile [meˈtalˌtaɪlə] 是复数。在说明书中写 Metallteile einbauen. 时，可以省略冠词；在完整句中指那几个具体部件时，说 die Metallteile。',
  exDe:'Das Metallteil ist sehr klein.\nWo sind die Metallteile?\nIn der Box sind zwei Metallteile.',
  exZh:'这个金属零件很小。\n金属零件在哪里？\n盒子里有两个金属零件。'
 },
 {
  de:'einbauen',zh:'装入、安装到里面、嵌入',type:'单词',pos:'动词',inf:'einbauen',present:'baut ein',
  preterite:'baute ein',participle:'eingebaut',aux:'haben',govern:'etwas einbauen（第四格宾语）',
  usage:'einbauen [ˈaɪnˌbaʊən] 是可分动词：ein- + bauen。不定式连写，陈述主句中 ich baue … ein，du baust … ein，er/sie/es baut … ein。跟情态动词时，einbauen 连写并放句末；完成时是 hat … eingebaut。einbauen 强调把部件装进一个整体。installieren 常见于软件、设备或系统，两者在某些设备语境中会重叠。',
  verbExamples:'Ich baue ein neues Schloss ein. | 我装一个新锁。\nWir müssen die Metallteile einbauen. | 我们得把金属零件装进去。\nPapa hat die Spülmaschine eingebaut. | 爸爸把洗碗机装好了。'
 },
 {
  de:'Metallteile einbauen.',zh:'安装金属零件。',type:'固定搭配',
  usage:'说明书或任务清单常用「宾语 + 不定式」写操作步骤，省略主语。这里 Metallteile 是第四格复数宾语，einbauen 保持原形并连写。对一个人直接发指令时可以说 Bau die Metallteile ein!',
  exDe:'Zuerst die Metallteile einbauen.\nDanach die Schrauben festziehen.\nZum Schluss die Tür einsetzen.',
  exZh:'先安装金属零件。\n然后拧紧螺丝。\n最后把门装进去。'
 },
 {
  de:'Ich baue die Metallteile ein.',zh:'我把金属零件装进去。',type:'句型',
  usage:'Ich（主语）+ baue（变位动词在第二位）+ die Metallteile（第四格复数宾语）+ ein（可分前缀，放句末）。复数冠词在第一格和第四格都是 die。对照说明书用的 Metallteile einbauen.，这里加了主语，动词也跟 ich 变位并分开。',
  exDe:'Heute baue ich die Metallteile ein.\nPapa baut das Schloss ein.\nWir bauen die Teile zusammen ein.',
  exZh:'我今天把金属零件装进去。\n爸爸在装锁。\n我们一起把零件装进去。'
 }
];
const persistenceCards=[
 {
  de:'dranbleiben',zh:'坚持下去；继续关注、继续收看',type:'单词',pos:'动词',inf:'dranbleiben',present:'bleibt dran',
  preterite:'blieb dran',participle:'drangeblieben',aux:'sein',govern:'an etwas dranbleiben（an + 第三格）',
  usage:'dranbleiben [dʁanˌblaɪ̯bn̩] 是可分动词，由以下两部分组成： dran（daran 的口语形式）+ bleiben（留下、保持）。主句中分开：ich bleibe dran，du bleibst dran，er/sie/es bleibt dran。跟 müssen 时，原形连写放句末（Ich muss dranbleiben.）。完成时用 sein（Ich bin drangeblieben.）。学习中表示坚持，节目中表示继续收看或收听。',
  verbExamples:'Deutsch ist schwer, aber ich bleibe dran. | 德语很难，但我会坚持。\nIch muss beim Lernen einfach dranbleiben. | 学习时我就是得坚持下去。\nEs war schwer, aber ich bin drangeblieben. | 虽然很难，但我坚持下来了。'
 },
 {
  de:'Bleib bitte dran!',zh:'请坚持下去！别放弃！',type:'预制语块',
  usage:'对熟悉的一个人说的话。Bleib 是 bleiben 的 du 命令式，dran 放在末尾。bitte 表示「请」，也可以省略。鼓励多位熟人时说 Bleibt dran!',
  exDe:'Bleib dran, du schaffst das!\nBleib bitte dran, du machst das gut!\nBleib dran und übe jeden Tag.',
  exZh:'坚持下去，你能做到！\n请继续坚持，你做得很好！\n坚持下去，每天练习。'
 },
 {
  de:'Bleiben Sie dran!',zh:'请继续收看／收听！',type:'预制语块',
  usage:'节目主持人对观众或听众的礼貌说法，意思类似「别走开，稍后继续」。礼貌命令式是 Bleiben + Sie + dran，Sie 大写。同一句也能在其他场景礼貌地鼓励某人继续坚持。',
  exDe:'Bleiben Sie dran, gleich geht es weiter!\nBleiben Sie dran, wir sind gleich zurück.\nBleiben Sie dran, gleich kommt das Interview.',
  exZh:'请继续收看，节目马上继续！\n请别走开，我们马上回来。\n请继续收看，采访马上开始。'
 },
 {
  de:'an etwas dranbleiben',zh:'继续做某件事、坚持跟进某件事',type:'固定搭配',
  usage:'an + 第三格用来交代具体要坚持做的事，例如 an der Sache（这件事）或 an dem Thema（这个话题）。dran 是动词 dranbleiben 的可分部分。跟 müssen 时说 Man muss an der Sache dranbleiben.，普通主句可以说 Ich bleibe an der Sache dran.',
  exDe:'Man muss an der Sache dranbleiben.\nIch bleibe an der Sache dran.\nWir müssen an unserem Ziel dranbleiben.',
  exZh:'这件事得坚持做下去。\n这件事我会继续跟进。\n我们得坚持朝自己的目标努力。'
 }
];
const whyStateCard={
 "de": "Warum ist es …?",
 "zh": "为什么会……？为什么这么……？",
 "type": "预制语块",
 "usage": "逐词：[vaˈʁʊm] warum「为什么」，[ɪst] ist「是」（sein 的第三人称单数），[ɛs] es。\n语序：Warum + ist + es + 状态描述？这个带疑问词的直接问句里，Warum 占第一位，变位动词 ist 占第二位。陈述句 Es ist hier so laut. 可以改成 Warum ist es hier so laut? 一般疑问句则可以让动词开头，如 Ist es hier laut?\n天气、时间和环境表达里，es 可以作形式主语，如 Es ist kalt.、Es ist spät.、Es ist laut.。在完整句子里，后面的内容说明你在问什么，如 so kalt 或 so spät。\nes 也能指前文提到的中性名词。例如 Das Fenster ist offen. Warum ist es offen?（窗户开着。为什么开着？）直接指着眼前的东西时，可以说 Warum ist das kaputt?（这个为什么坏了？）问「为什么会这样？」可以说 Warum ist das so?",
 "exDe": "Warum ist es heute so kalt?\nWarum ist es hier so laut?\nWarum ist es schon so spät?",
 "exZh": "今天为什么这么冷？\n这里为什么这么吵？\n为什么已经这么晚了？"
};
const moonSentenceCard={
 "de": "Der Mond scheint.",
 "zh": "月亮在照耀。／月光很亮。",
 "type": "句型",
 "usage": "逐词：der [deːɐ̯] 是阳性单数第一格定冠词。Mond [moːnt] 是「月亮」，单数 der Mond，复数 die Monde（指多颗卫星或不同天体的月亮）。scheint [ʃaɪ̯nt] 是 scheinen「照耀、发光」的第三人称单数形式。\n语序：Der Mond 是主语，整个名词短语占第一位。scheint 是变位动词，占第二位。Der Mond 和 die Sonne 都是第三人称单数，所以都用 scheint。\n动词形式：scheinen → scheint → schien → hat geschienen。过去式是 schien，第二分词是 geschienen，完成时助动词是 haben。\n对照：Die Sonne scheint. 是「太阳在照耀／有阳光」。Der Mond scheint. 描写月光。Der Mond geht auf. 是「月亮升起了」。aufgehen 由可分前缀 auf- 和 gehen 组成，主句里 geht 在第二位，auf 在句末。过去式 ging auf，第二分词 aufgegangen，完成时用 sein：Der Mond ist aufgegangen.",
 "exDe": "Heute Nacht scheint der Mond sehr hell.\nAm Morgen scheint die Sonne ins Zimmer.\nDer Mond geht heute Abend spät auf.",
 "exZh": "今晚月亮特别亮。\n早上阳光照进房间。\n今晚月亮升起得很晚。"
};
const famousAdjectiveCard={
 "de": "berühmt",
 "zh": "著名的、出名的、有名的",
 "type": "单词",
 "pos": "形容词",
 "comparative": "berühmter",
 "superlative": "am berühmtesten",
 "antonym": "unbekannt",
 "usage": "发音：[bəˈʁyːmt]，重音在 rühmt。\n词源：berühmt 源自早期新高地德语动词 berûhmen 的过去分词。历史形式有「自夸」之意。可以联想 der Ruhm（名声、声望）辅助记忆。词源参考：Duden。\n搭配：berühmt sein für + 第四格（因……而闻名），如 Berlin ist für seine Museen berühmt.（柏林因其博物馆而闻名。）berühmt werden 表示「成名」。\n辨析：bekannt 可以表示「知名的」，也可以表示「熟悉的」，如 Das Lied ist mir bekannt.（这首歌我熟悉。）berühmt 强调名气大，用于人、地方或事物。unbekannt 是常用反义词。namenlos 表示「无名的、没有名字的」，也可以用于形容默默无闻的人。\n词尾：放在 sein 或 werden 后作表语时，直接用 berühmt。放在名词前作定语时，要根据冠词、性、数和格变化，如 ein berühmter Schauspieler（一位著名男演员）、eine berühmte Sängerin（一位著名女歌手）。这里的 berühmter 是原级 berühmt 加定语词尾 -er。比较级在表语里可用 Er ist berühmter als sein Bruder.（他比他哥哥更有名。）",
 "exDe": "Berlin ist für seine Museen berühmt.\nEr möchte berühmt werden.\nSie ist eine berühmte Sängerin.",
 "exZh": "柏林因其博物馆而闻名。\n他想成名。\n她是一位著名的女歌手。"
};
const knowingCards=[
 {
  "de": "Ich wusste es doch.",
  "zh": "我就知道！／果然没猜错。",
  "type": "预制语块",
  "usage": "逐词：Ich「我」＋ wusste [ˈvʊstə]（wissen 的过去式）＋ es [ɛs]（指前面说的事或刚发生的结果）＋ doch [dɔx]（语气词）。wissen「知道」的常用形式：ich weiß／er weiß → ich wusste／er wusste → ich habe gewusst／er hat gewusst。wusste 在口语里也很自然。\n用法：看到结果和自己想的一样时，doch 让句子有「看吧，我就知道」的语气。根据语调和场景，可以是得意、无奈，或在提醒、反驳对方。Ich wusste es. 可以平静地说「我当时知道」，也能靠语调表达「我就知道！」。如果要明确说「早就知道」，可用 schon lange：Ich wusste es schon lange.\n接 dass 从句时，可以说 Ich wusste doch, dass er das tun würde.（我就知道他会这么做。）dass 从句里的变位动词 würde 放在末尾。单独回答否定问句时，Doch! 还可以用来反驳否定，例如 Du weißt das nicht? – Doch!（你不知道吗？——我知道啊！）",
  "exDe": "Der Bus ist weg. Ich wusste es doch!\nIch wusste doch, dass er heute kommt.\nIch wusste es schon lange.",
  "exZh": "公交车走了。我就知道！\n我就知道他今天会来。\n我早就知道了。"
 },
 {
  "de": "Ich habe es gewusst.",
  "zh": "我当时就知道。／我就知道会这样。",
  "type": "预制语块",
  "usage": "逐词：Ich「我」＋ habe [ˈhaːbə]（haben 的第一人称单数，在这里作助动词）＋ es [ɛs]（指那件事）＋ gewusst [ɡəˈvʊst]（wissen 的第二分词）。wissen「知道」的常用形式：ich weiß／er weiß → ich wusste／er wusste → ich habe gewusst／er hat gewusst。\n语序：完成时（Perfekt）用助动词和第二分词。wissen 用 haben，主句中 habe 在第二位，gewusst 在句末。Ich wusste es. 是过去时（Präteritum）。这两种形式都能谈过去，也都能用于口语。是否在说「果然」要看前后文、语调和 doch 等语气词。\n口语：Ich habe es doch gewusst! 常说成 Hab ich’s doch gewusst!（我就知道！）。这里 Hab 是 habe 的口语省略，ich’s 里的 ’s 代表 es。想说「我之前不知道」，可以用 Das habe ich nicht gewusst.。",
  "exDe": "Ich habe es schon vorher gewusst.\nDas habe ich nicht gewusst.\nHab ich’s doch gewusst!",
  "exZh": "我之前就知道了。\n这我之前不知道。\n我就知道！"
 }
];
const deathVocabularyCards=[
 {
  "de": "sterben",
  "zh": "死去、死亡",
  "type": "单词",
  "pos": "动词",
  "inf": "sterben",
  "present": "stirbt",
  "preterite": "starb",
  "participle": "gestorben",
  "aux": "sein",
  "govern": "an + Dativ（死于……）；vor Angst sterben（吓得要死，夸张说法）",
  "usage": "发音：[ˈʃtɛʁbən]。这是强变化动词。现在时：ich sterbe、du stirbst、er/sie/es stirbt、wir sterben、ihr sterbt、sie/Sie sterben。只有 du 和 er/sie/es 的词干在这些形式中由 e 变成 i。\n过去式用 starb，完成时用 sein + gestorben，例如 Er ist gestorben.（他去世了。）\nan + 第三格表示死因，如 an einer Krankheit sterben（死于某种疾病）。vor Angst sterben 是「吓得要死」的夸张说法。\nsterben 或 gestorben 是直接、常用的表达。versterben 语气较正式，也常见于讣告、通知等场合。entschlafen 带有「安详离世」的委婉意味。",
  "verbExamples": "Er ist an einer Krankheit gestorben. | 他死于一种疾病。\nDie Pflanze stirbt ohne Wasser. | 植物没有水就会死。\nIch sterbe vor Angst! | 我快吓死了！"
 },
 {
  "de": "Sterben",
  "zh": "死亡的过程、临终过程",
  "type": "单词",
  "pos": "名词",
  "article": "das",
  "genitive": "Sterbens",
  "usage": "发音：[ˈʃtɛʁbən]。sterben 的不定式作名词时写成 Sterben，使用中性冠词 das。这里把「死去」这个动作作为一个过程来谈。这个名词通常只用单数。\n在 im Sterben liegen 里，im 是 in + dem，意思是「病危、濒死」。das Sterben 侧重死去的过程，der Tod 常指死亡这一事件、结果或状态。",
  "exDe": "Das Sterben ist ein Teil des Lebens.\nDer Patient liegt im Sterben.\nWir sprechen über das Sterben.",
  "exZh": "死亡是生命的一部分。\n这位病人已到临终阶段。\n我们在谈论死亡的过程。"
 },
 {
  "de": "Tod",
  "zh": "死亡、逝世",
  "type": "单词",
  "pos": "名词",
  "article": "der",
  "plural": "Tode",
  "genitive": "Todes / Tods",
  "usage": "发音：[toːt]，词尾 d 听起来像 t。der Tod 是名词「死亡」，常用单数。复数 die Tode 较少见。das Sterben 侧重于死去的过程。\n注意拼写：der Tod 是名词，tot 是形容词「死了的」，如 Der Vogel ist tot.（鸟死了。）动词 sterben 表达「死去」，如 Der Vogel ist gestorben.（鸟死了。）",
  "exDe": "Der Tod ist unvermeidlich.\nNach seinem Tod war sie sehr traurig.\nViele Menschen haben Angst vor dem Tod.",
  "exZh": "死亡是不可避免的。\n他去世后，她很伤心。\n很多人害怕死亡。"
 }
];
const nothingElseCard={
 "de": "sonst nichts",
 "zh": "除此之外什么都没有／仅此而已／别的不用了",
 "type": "预制语块",
 "usage": "发音：sonst [zɔnst]，nichts [nɪçts]。在这个语块中，sonst 表示「除此之外」，nichts 是否定代词「什么都没有」。sonst nichts 可以用在整句话里，例如 Es gibt sonst nichts.（除此之外什么都没有。）也可以独立回答，省略的内容由语境决定。\n点单时，店员问 Sonst noch etwas?（还需要别的吗？），可以答 Nein, danke. Das ist alles.（不用了，谢谢。就这些。）也可以说 Sonst nichts, danke.（别的不用了，谢谢。）\n近义：nichts weiter 表示「没有别的了」。说「除此之外没有别人」用 sonst niemand，例如 Hier ist sonst niemand.（这里没有其他人。）\n语气：在点单时通常只是说明「就这些」。用来概括人物眼中的生活时，结合上下文和语调，也可能听出无奈或感叹。",
 "exDe": "Ich möchte nur Wasser, sonst nichts.\nSonst noch etwas? – Sonst nichts, danke.\nHier sind nur wir, sonst niemand.",
 "exZh": "我只要水，别的不用了。\n还需要别的吗？——别的不用了，谢谢。\n这里只有我们，没有其他人。"
};
const newsAndPendingCards=[
 {
  "de": "Nachrichtensendung",
  "zh": "新闻节目（电视或广播）",
  "type": "单词",
  "pos": "名词",
  "article": "die",
  "plural": "Nachrichtensendungen",
  "genitive": "Nachrichtensendung",
  "compound": "die Nachricht（消息）→ die Nachrichten（消息、新闻）＋ die Sendung（节目）→ die Nachrichtensendung（新闻节目）。前半部分用 Nachrichten-，形式与复数 Nachrichten 一样，中间不另加连接字母。它说明节目播什么。最后的 Sendung 是中心词，决定整词是阴性。复数跟 die Sendungen 一样加 -en：die Nachrichtensendungen。Sendung 又可以拆成动词词干 send-（来自 senden「发送、播送」）＋名词后缀 -ung。",
  "usage": "发音：[ˈnaːxʁɪçtn̩ˌzɛndʊŋ]。die Nachrichten 通常指新闻内容，也常用来称呼新闻时段。die Nachrichtensendung 明确指一档新闻节目。复合词整体连写，只把开头的 N 大写。\n单数四格：主格 die Nachrichtensendung、宾格 die Nachrichtensendung、与格 der Nachrichtensendung、属格 der Nachrichtensendung。名词本身不变。例如 in der Nachrichtensendung（在新闻节目里）是与格。\n搭配：eine Nachrichtensendung moderieren（主持一档新闻节目）、eine Nachrichtensendung sehen（看新闻节目）、die Nachrichtensendung einschalten（打开收看新闻节目）。类似构词：Nachrichten + Sprecher → der Nachrichtensprecher（新闻播音员），冠词跟 der Sprecher。",
  "exDe": "Die Nachrichtensendung beginnt um 20 Uhr.\nIch sehe abends oft die Nachrichtensendung.\nIch höre morgens im Radio die Nachrichten.",
  "exZh": "新闻节目晚上八点开始。\n我晚上经常看新闻节目。\n我早上在广播里听新闻。"
 },
 {
  "de": "Strumpfhose",
  "zh": "连裤袜",
  "type": "单词",
  "pos": "名词",
  "article": "die",
  "plural": "Strumpfhosen",
  "genitive": "Strumpfhose",
  "compound": "der Strumpf（长袜）＋ die Hose（裤子）→ die Strumpfhose（连裤袜）。两个词直接连写，中间没有连接字母。Strumpf 表明这类裤袜带有连着的袜脚。最后的 Hose 决定整个词用 die，复数也跟着 die Hosen 加 -n：die Strumpfhosen。",
  "usage": "发音：[ˈʃtʁʊmpfˌhoːzə]。eine Strumpfhose tragen 是「穿着连裤袜」，eine Strumpfhose anziehen 是「穿上连裤袜」。eine feine Strumpfhose 指薄款，eine dicke Strumpfhose 指厚款。这个词既适用于薄丝袜，也适用于保暖的厚裤袜。在《Extra》的这段情节里，Sascha 穿的是 Versace 的连裤袜。",
  "exDe": "Ich trage heute eine schwarze Strumpfhose.\nZieh bitte deine dicke Strumpfhose an.\nSascha trägt eine Strumpfhose von Versace.",
  "exZh": "我今天穿着黑色连裤袜。\n请穿上你的厚连裤袜。\n萨莎穿着一条范思哲连裤袜。"
 },
 {
  "de": "Wir sprechen uns noch.",
  "zh": "咱们回头再聊。语气强硬时：这事还没完。",
  "type": "预制语块",
  "usage": "逐词：wir [viːɐ̯]「我们」，sprechen [ˈʃpʁɛçn̩]「说话」，uns [ʊns] 在这里表示「彼此」，noch [nɔx] 表示之后还会再谈。陈述句里 Wir 占第一位，变位动词 sprechen 在第二位。\n语气随场景而变。和朋友约定下次再聊时可以是普通的告别。争执后用强硬语气说，则可能暗示「这事还没完」。想明确说「我们晚点再谈这件事」，可以用 Wir sprechen später darüber.\nsprechen 的常见形式：er spricht、er sprach、er hat gesprochen。",
  "exDe": "Wir sprechen uns noch. Ich rufe dich morgen an.\nDas ist noch nicht vorbei. Wir sprechen uns noch!\nWir sprechen später darüber. Jetzt muss ich los.",
  "exZh": "咱们回头再聊。我明天给你打电话。\n这事还没完。你等着瞧！\n我们晚点再谈这件事。我现在得走了。"
 }
];
const strongerMeasuresCard={
 "de": "Dann müssen wohl härtere Geschütze dran.",
 "zh": "那看来得使出更厉害的招了。／看来得动用重炮了（比喻）。",
 "type": "预制语块",
 "usage": "按提供的词汇整理的口语例句。Dann「那、那么」，müssen [ˈmʏsn̩]「必须、得」，wohl [voːl]「大概、看来」，härtere [ˈhɛʁtəʁə]「更强硬的」，Geschütze [ɡəˈʃʏtsə]「火炮（复数）」，dran [dʁan] 是 daran 的口语形式。\n语序：Dann 占第一位，变位动词 müssen 在第二位。härtere Geschütze 是复数主语，所以用 müssen。wohl 表示说话者根据情况推测「看来得……」。\n词形：hart → härter。härtere 是比较级 härter 加上形容词词尾 -e，在这里修饰没有冠词的复数主语 Geschütze。das Geschütz → die Geschütze。\n口语结构：dran 可让人想到 Jetzt bist du dran.（现在轮到你了。）这里把更厉害的办法说成「该轮到它们上场了」。这句话表达接下来要用什么办法，属于口语里的省略表达。\n常见惯用语：schwere Geschütze auffahren，字面是「搬出重炮」，比喻使出更厉害的办法或采取更强硬的措施。在叫孩子起床的场景里，是把开灯等做法说得很夸张。中性说法：Dann muss ich etwas anderes versuchen.（那我得试试别的办法。）",
 "exDe": "Du schläfst noch? Dann mache ich das Licht an!\nDann müssen wir wohl etwas anderes versuchen.\nJetzt bist du dran!",
 "exZh": "你还在睡呀？那我开灯啦！\n看来我们得试试别的办法了。\n现在轮到你啦！"
};
const hartAndWohlCards=[
 {
  "de": "hart",
  "zh": "硬的、严厉的、艰难的",
  "type": "单词",
  "pos": "形容词",
  "comparative": "härter",
  "superlative": "am härtesten",
  "antonym": "weich",
  "usage": "发音：[haːɐ̯t]。描述质地时是「硬的」，相反是 weich（软的）。形容人、态度或做法时可以是「严厉、强硬」，如 ein harter Lehrer、hart durchgreifen。形容生活或工作时表示「艰难、艰苦」，如 ein hartes Stück Arbeit。\n词形：Das Brot ist hart. 里的 hart 作表语，用原形。放在名词前时加词尾，如 ein harter Lehrer、ein hartes Brot。比较级 härter，最高级 am härtesten。härtere Geschütze 里的 härtere 是 härter 加词尾 -e。\n搭配：hart arbeiten（辛苦工作、努力工作）、hart bleiben（坚持立场、不让步）、mit der harten Realität konfrontiert werden（面对严酷现实）。auf hartem Boden landen 字面是「落在硬地上」，能否理解为比喻要看上下文。",
  "exDe": "Das Brot ist schon ganz hart.\nUnser Lehrer ist hart, aber fair.\nDas Leben ist manchmal wirklich hart.",
  "exZh": "面包已经硬邦邦了。\n我们的老师很严厉，但很公平。\n生活有时确实很艰难。"
 },
 {
  "de": "wohl",
  "zh": "大概、看来、想必（情态小品词）",
  "type": "单词",
  "usage": "发音：[voːl]。作情态小品词时通常不重读。陈述句里表示推测，如 Er ist wohl krank.（他大概病了。）Da müssen wohl härtere Geschütze dran.（看来得使出更厉害的招了。）这里的 müssen 表示「得」，wohl 表示说话人根据情况作判断。省去 wohl 后，判断更肯定。\n疑问句 Wo ist er wohl?（他会在哪儿呢？）表示说话人在想答案，也可以是自问。Das mag wohl sein.（这倒有可能。）可用来承认对方说的话可能成立。sich wohlfühlen 里的 wohl 表示「舒服、自在」，是另一种用法。",
  "exDe": "Er ist wohl krank.\nWo ist er wohl?\nDas mag wohl sein.",
  "exZh": "他大概病了。\n他会在哪儿呢？\n这倒有可能。"
 }
];
const disbeliefCard={
 "de": "Das kann nicht wahr sein!",
 "zh": "这不可能是真的！／这也太离谱了！",
 "type": "预制语块",
 "usage": "逐词：das [das]「这」，在这里指刚听到的消息或刚发生的事。kann [kan] 是情态动词 können 的第三人称单数形式。nicht [nɪçt]「不」，wahr [vaːɐ̯]「真的」，sein [zaɪn]「是」。\n语序：主语 Das 在第一位，变位的情态动词 kann 在第二位，原形 sein 在句末。对照肯定句 Das kann wahr sein.（这可能是真的。）加上 nicht 后，nicht 放在 wahr 前，整句话表达「这不可能是真的」。nicht 的位置随它的否定范围和句子结构而变。\n语气：Das kann nicht wahr sein! 本身就可以表达震惊、难以置信或懊恼。加上 ja wohl 的 Das kann ja wohl nicht wahr sein! 通常更像在说「这也太离谱了吧！」。语调和上下文会影响它听起来是惊讶、抱怨还是无奈。想真诚地问消息是否属实，可以说 Ist das wirklich wahr?（这是真的吗？）\n使用场景：听到出乎意料的消息、碰见荒唐的事，或者突然发现自己忘了带眼镜，都能用这句话。",
 "exDe": "Schon wieder kein Bus? Das kann nicht wahr sein!\nDas kann nicht wahr sein! Meine Brille fehlt.\nDie Kita ist schon wieder zu? Das kann ja wohl nicht wahr sein!",
 "exZh": "又没公交车？这也太离谱了！\n真不敢相信！我的眼镜不在这儿。\n幼儿园又关门了？这也太离谱了吧！"
};
const ownFaultCard={
 "de": "Selber schuld!",
 "zh": "活该！／自作自受！",
 "type": "预制语块",
 "usage": "发音：selber [ˈzɛlbɐ]，schuld [ʃʊlt]。这是口语省略句，常补成 Du bist selber schuld.（这得怪你自己。）省去了主语 du 和动词 bist。selber 表示「自己」，也可以说 Du bist selbst schuld.\n拼写：在 schuld sein 里，schuld 小写，意思是「有过错、负有责任」。名词 die Schuld 大写，例如 Das ist deine Schuld.（这是你的错。）schuldig 是另一个形容词，如 Er ist schuldig.（他有罪。）\n语气：熟人之间可以是调侃。对方正难过时，说 Selber schuld! 容易让人觉得冷漠或在责怪。也可以对自己说 Da bin ich selber schuld.（这得怪我自己。）更完整的说法还有 Das hast du dir selbst zuzuschreiben.（这是你自己造成的。）",
 "exDe": "Du hast nicht aufgepasst. Selber schuld!\nDu bist selber schuld, dass du nass bist.\nIch habe den Bus verpasst. Selber schuld!",
 "exZh": "你没留神。活该！\n你淋湿了，这得怪你自己。\n我错过了公交车。都怪我自己！"
};
const blameNounCard={
 "de": "Schuld",
 "zh": "过错、罪责；对坏结果负有责任",
 "type": "单词",
 "pos": "名词",
 "article": "die",
 "genitive": "Schuld",
 "usage": "发音：[ʃʊlt]，词尾 d 听起来像 t。die Schuld 表示「过错、罪责」或「对坏结果负有责任」，这个意思不用复数。die Schulden 表示「债务、欠款」。Schulden haben 是「欠债」，可以用同一词族的动词 schulden（欠某人钱或东西）来记。\n搭配与大小写：an etwas Schuld haben（对某事负有责任），例如 Wer hat Schuld am Unfall?（谁该为事故负责？）这里 an 支配第三格，am = an + dem。schuld sein 中的 schuld 小写，例如 Du bist schuld daran!（这是你的错！）daran 指前面说的事。对照 Das ist deine Schuld.，这里 Schuld 是名词，大写。\njemandem die Schuld geben 表示「责怪某人、把过错归到某人身上」。jemandem 用第三格，所以 Gib mir nicht die Schuld! 里用 mir。die Schuld auf sich nehmen 表示「把责任承担下来」。\n辨析：der Fehler 指具体的错误或失误，die Schuld 侧重出了事该归责于谁。做错题可以说 Ich habe einen Fehler gemacht.（我犯了一个错误。）问「这是谁的错」可以说 Wer ist schuld?",
 "exDe": "Das ist nicht deine Schuld.\nWer hat Schuld am Unfall?\nGib mir nicht die Schuld!",
 "exZh": "这不是你的错。\n谁该为这场事故负责？\n别把责任推给我！"
};
const trueAdjectiveCard={
 "de": "wahr",
 "zh": "真的、真实的、符合事实的",
 "type": "单词",
 "pos": "形容词",
 "antonym": "unwahr",
 "usage": "发音：[vaːɐ̯]。wahr 说明一句话、一个消息或一件事是否符合事实。问消息是不是真的，可以说 Ist das wahr?。说某道题的答案正确，通常用 richtig，例如 Die Antwort ist richtig.。\n语法：作表语时不加词尾，如 Das ist wahr.（这事是真的。）放在名词前时，词尾随冠词、性、数和格变化，如 ein wahrer Freund（一位真正的朋友）、eine wahre Geschichte（一个真实的故事）、ein wahres Wort（一句实话）。这里的 -er、-e、-es 是形容词词尾。\n搭配：wahr sein（是真的）、nicht wahr?（对吧？／不是吗？）。后一句用在陈述句末尾，邀请对方确认或同意。Das kann nicht wahr sein!（这不可能是真的！）也可以表达惊讶或懊恼。\n辨析：Das ist wahr.（这事是真的。）里的 wahr 是形容词。Ist das wirklich wahr?（这事真的是真的吗？）里的 wirklich 是副词，给 wahr 加上「确实、真的」的强调。wirklich 放在名词前也可以作形容词，例如 das wirkliche Leben（真实生活）。\n词族：wahr + 名词后缀 -heit → die Wahrheit [ˈvaːɐ̯haɪ̯t]（真相、真理）。sich bewahrheiten [bəˈvaːɐ̯haɪ̯tn̩] 意为「后来证实是真的、应验」，例如 Die Vorhersage hat sich bewahrheitet.（预测应验了。）",
 "exDe": "Ist das wirklich wahr?\nDas ist eine wahre Geschichte.\nHeute ist es schön, nicht wahr?",
 "exZh": "这事是真的吗？\n这是一个真实的故事。\n今天天气很好，对吧？"
};
const fassenCard={
 de:'Nicht zu fassen!',
 zh:'简直难以置信！／这也太离谱了！',
 type:'预制语块',
 usage:'逐词发音：nicht [nɪçt]「不」，zu [tsuː] 引出不定式，fassen [ˈfasn̩] 本义是「抓住」，这里是「理解、相信」。\n完整句是 Das ist nicht zu fassen!，口语中可以省去 Das ist，直接用作感叹。在这里，sein + zu + 不定式 整体表示「能被……」，加上 nicht 就成了「无法理解、难以相信」。对照 Ich versuche, das zu verstehen.（我试着理解这件事。）这里的 zu 只引出不定式。\nDas kann nicht wahr sein! 更强调「这怎么可能是真的」，Das ist nicht zu fassen! 更突出事情带来的震惊。两句都能表达惊讶、懊恼或愤怒，具体语气看上下文。遇到意想不到的好消息也可以用。类似感叹：Unglaublich! [ˈʊnɡlaʊplɪç]（不可思议！）、Wahnsinn! [ˈvaːnzɪn]（太夸张了！／太棒了！）。\n朋友把钥匙锁在车里又遇上大雨时，语气重容易听起来像在责怪他。表达同情可以说 Oh nein! Kann ich dir helfen?（哎呀！我能帮你吗？）',
 exDe:'Schon wieder zu spät? Nicht zu fassen!\nWir haben gewonnen! Das ist nicht zu fassen!\nDer Schlüssel ist im Auto, und es regnet. Das ist nicht zu fassen!',
 exZh:'又迟到了？这也太离谱了！\n我们赢了！简直不敢相信！\n钥匙锁在车里了，还下着雨。真让人难以置信！'
};
const truthNounCard={
 de:'Wahrheit',
 zh:'真相、事实、真理',
 type:'单词',
 pos:'名词',
 article:'die',
 plural:'Wahrheiten',
 genitive:'Wahrheit',
 usage:'发音：[ˈvaːɐ̯haɪ̯t]。wahr（真实的）＋ -heit → die Wahrheit（真相、真理）。-heit 是构成阴性抽象名词的后缀，例如 frei → die Freiheit。谈某件事的真相时用单数。复数 die Wahrheiten 可指多条真理或事实。\n搭配：die Wahrheit sagen（说实话）、die ganze Wahrheit（全部真相）、in Wahrheit（实际上，这个固定搭配不用冠词）。Die Wahrheit kommt immer ans Licht. 表示「真相终会大白」。ans = an das。\n辨析：Das ist wahr.（这是真的。）用形容词 wahr。Das ist die Wahrheit.（这就是真相。）用名词 die Wahrheit。wahrhaftig 可以形容人诚实、真诚，也可以表示真实。nicht wahr? 是句尾的「对吧？」。\nSag mir bitte die Wahrheit. 中，Sag 是 sagen 对 du 的命令式，放句首，du 可省略。mir 是第三格（告诉谁），die Wahrheit 是第四格（告诉什么），bitte 让语气更礼貌。Ich will nur die Wahrheit. 中，will 是 wollen 的第一人称单数变位，可以直接接第四格名词宾语。nur 限定 die Wahrheit，意为「只要真相」。',
 exDe:'Sag mir bitte die Wahrheit.\nIch will nur die Wahrheit.\nDie Wahrheit kommt immer ans Licht.',
 exZh:'请告诉我真相。\n我只想知道真相。\n真相总会大白。'
};
const fassenVerbCard={
 de:'fassen',zh:'抓住、握住；容纳；理解、相信',type:'单词',pos:'动词',
 inf:'fassen',present:'fasst',preterite:'fasste',participle:'gefasst',aux:'haben',
 govern:'etwas fassen（第四格）；auf etwas gefasst sein（auf + 第四格）',
 usage:'发音：fassen [ˈfasn̩]，fasse [ˈfasə]，gefasst [ɡəˈfast]。现在时：ich fasse、du fasst、er/sie/es fasst、wir fassen、ihr fasst、sie/Sie fassen。过去式 ich fasste，完成时 ich habe gefasst。\n词义：可以表示「抓住」，例如 jemanden am Arm fassen（抓住某人的胳膊），也可以表示「容纳」，例如 Die Flasche fasst einen Liter.（这个瓶子能装一升。）einen Gedanken fassen 是「形成一个想法」。\nIch fasse es nicht!（我简直不敢相信！）中 es 指刚刚听到或发生的事。Das ist nicht zu fassen! 和口语省略式 Nicht zu fassen! 可以表达类似的惊讶，句型不同。把 Ich fasse es nicht! 直接改为过去时是 Ich fasste es nicht.。口语叙述中也常说 Ich konnte es einfach nicht fassen.（我当时简直不敢相信。）\ngefasst 既是 fassen 的第二分词，也可以作形容词表示「镇定的」。auf etwas gefasst sein 表示「对某事有心理准备」，如 Ich war darauf gefasst.，darauf 是对前面提到的事的指代。',
 verbExamples:'Ich fasse es nicht! | 我简直不敢相信！\nIch konnte es einfach nicht fassen. | 我当时简直不敢相信。\nIch war darauf gefasst. | 我对此有心理准备。'
};
const preparedForCard={
 de:'auf etwas gefasst sein',zh:'对某事有心理准备；预料到某事',type:'固定搭配',
 usage:'auf + 第四格，例如 auf die Nachricht gefasst sein（对这个消息有心理准备）。darauf [daˈʁaʊ̯f] 可以代替 auf + 前文提到的事。Ich war darauf nicht gefasst. 表示「我当时没料到会这样」，意外的好消息或坏消息都可以用。war 是 sein 的过去式。单说 Ich war nicht gefasst. 时，gefasst 可以表示「镇定的」，整句可理解为「我当时不够镇定」。',
 exDe:'Ich war darauf nicht gefasst.\nIch bin auf die Nachricht gefasst.\nBist du auf die Überraschung gefasst?',
 exZh:'我当时没料到会这样。\n我对这个消息有心理准备。\n你有心理准备迎接这个惊喜吗？'
};
const closeDoorCard={
 de:'Mach die Tür zu!',zh:'把门关上！',type:'预制语块',
 usage:'zumachen（关上）是可分动词。对熟悉的一个人说时，命令式 mach 放在句首，前缀 zu 放在句末。die Tür 是第四格宾语。Mach die Tür bitte zu! 加上 bitte，语气更柔和。也可以问 Kannst du bitte die Tür zumachen?，情态动词后面用连写的原形 zumachen。\n门窗用 aufmachen（打开）／zumachen（关上）。灯和电视的开关常用 anmachen（打开）／ausmachen（关掉）。Mach die Tür aus! 用来表达关门时搭配不对。ausmachen 还有其他意思，如 einen Termin ausmachen（约定时间）。',
 exDe:'Mach die Tür bitte zu!\nMach bitte das Fenster auf!\nMach bitte das Licht aus!',
 exZh:'请把门关上！\n请把窗户打开！\n请把灯关掉！'
};
const departByVehicleCard={
 de:'wegfahren',zh:'开车或乘车离开；出门一趟',type:'单词',pos:'动词',
 inf:'wegfahren',present:'fährt weg',preterite:'fuhr weg',participle:'weggefahren',aux:'sein',
 usage:'发音：[ˈvɛkˌfaːʁən]。weg- 表示「离开」，fahren 表示「开车、乘车、行驶」。合起来表示乘交通工具离开，主语可以是司机、乘客或车辆。der Postwagen ist weggefahren 表示「邮车开走了」。\n可分动词：主句里 Er fährt jetzt weg.，变位动词 fährt 在第二位，weg 在句末。跟情态动词时原形连写，如 Er muss jetzt wegfahren.。过去式是 fuhr weg。表示自己或车辆离开时，完成时用 sein + weggefahren，如 Er ist schon weggefahren.。第二分词的 ge 放在 weg 和 fahren 之间。\n对照：weggehen 常指走开、离开，weglaufen 常指跑开、跑掉，wegwerfen 是扔掉某物。Wir fahren morgen für eine Woche weg. 表示明天出门一周，具体是不是度假要看上下文。',
 verbExamples:'Er fährt jetzt weg. | 他现在开车走了。\nDer Postwagen ist schon weggefahren. | 邮车已经开走了。\nWir fahren morgen für eine Woche weg. | 我们明天出门一周。'
};
const ovenSourceCard={
 de:'aus dem Ofen',zh:'从烤箱里（出来或取出）',type:'固定搭配',
 usage:'逐词发音：aus [aʊs]「从……里面出来」，dem [deːm] 是这里的第三格定冠词，Ofen [ˈoːfn̩] 是「烤箱、炉子」。烤箱也可说 der Backofen。\naus 固定接第三格（Dativ），表示来源，可用 Woher?（从哪儿？）来问。der Ofen → aus dem Ofen。带定冠词时，阳性和中性用 dem，如 aus dem Haus；阴性用 der，如 aus der Tasche；复数用 den，名词通常再加 -n，如 aus den Schränken。复数已经以 -n 或 -s 结尾时，无需再加 -n。\n厨房里的三个方向和位置：aus dem Ofen holen＝从烤箱取出来；in den Ofen schieben＝推入烤箱，in 在这里表示去向，用第四格；im Ofen sein＝在烤箱里，in 在这里表示位置，用第三格，im = in + dem。',
 exDe:'Ich hole die Pizza aus dem Ofen.\nIch schiebe das Brot in den Ofen.\nDer Kuchen ist noch im Ofen.',
 exZh:'我把披萨从烤箱里拿出来。\n我把面包推进烤箱。\n蛋糕还在烤箱里。'
};
const washingMachineCard={
 de:'Waschmaschine',zh:'洗衣机',type:'单词',pos:'名词',article:'die',plural:'Waschmaschinen',genitive:'Waschmaschine',
 compound:'waschen（洗）去掉不定式词尾 -en，得到词干 Wasch-。Wasch- ＋ die Maschine（机器）直接连写成 die Waschmaschine，中间没有连接字母。最后的中心词 Maschine 决定整个复合词用 die，复数也跟随 die Maschinen：die Waschmaschinen。',
 usage:'发音：[ˈvaʃmaˌʃiːnə]。aus 固定接第三格，阴性定冠词 die 变成 der：aus der Waschmaschine holen（从洗衣机里取出）。把衣物放进去可说 die Wäsche in die Waschmaschine tun 或 stecken。这里 in 表示去向，用第四格，阴性冠词仍是 die。说衣物已经在里面时，用第三格 in der Waschmaschine。上下文明确在洗衣时，口语可简称 die Maschine。',
 exDe:'Ich stecke die Wäsche in die Waschmaschine.\nIch hole die Wäsche aus der Waschmaschine.\nDie Wäsche ist noch in der Waschmaschine.',
 exZh:'我把衣物放进洗衣机。\n我把衣物从洗衣机里拿出来。\n衣物还在洗衣机里。'
};
const acceptanceParticleCard={
 de:'halt',zh:'（口语语气词）就是这样、没办法、那就……吧',type:'单词',
 usage:'发音：[halt]。作语气词时通常不重读，常用于口语，表示说话者接受眼前情况，把它当作既成事实，或者顺势提出应对办法。中文可以用「就是」「那就……吧」，也可以只通过语气来体现。\n蛋糕的例句：Ja, der ist halt ein bisschen angebrannt. 这里 der 代指前面提到的 der Kuchen。angebrannt 是 anbrennen 的第二分词，这里表示「烤糊了」。ein bisschen 表示「有点」，halt 让句子带上「唉，也就有点糊嘛」的接受或轻描淡写。对照 Der ist ein bisschen angebrannt.，这句直接描述状况。具体的原因、责任或是否在开玩笑，要看上下文。\nhalt 常放在变位动词之后，如 Das ist halt so.。也可以用于应对办法，如 Dann warten wir halt.。语气平和时表示接受现实，语气生硬时也可能让人觉得敷衍。单独的 Halt! 则是「停！」。',
 exDe:'Das ist halt so.\nJa, der ist halt ein bisschen angebrannt.\nDer Bus ist weg. Dann warten wir halt.',
 exZh:'事情就是这样，没办法。\n是啊，蛋糕是有点烤糊了嘛。\n公交车已经走了。那我们就等一等吧。'
};
const scorchVerbCard={
 de:'anbrennen',zh:'（食物）烧糊、烤糊、焦在锅底',type:'单词',pos:'动词',
 inf:'anbrennen',present:'brennt an',preterite:'brannte an',participle:'angebrannt',aux:'sein',
 usage:'构词：可分前缀 an- ＋ brennen（燃烧）。烹饪时常指食物因受热而焦掉，如锅底焦了或蛋糕表面糊了。\n变位：Das Essen brennt an.（饭正在烧焦。）主句里 brennt 放在第二位，an 放在句末。过去式是 brannte an。第二分词 angebrannt 由 an + ge + brannt 构成。食物作主语时，完成时用 sein：Das Essen ist angebrannt.（饭烧糊了。）\n原句 Ja, der ist halt ein bisschen angebrannt. 中，der 指前面提到的 der Kuchen，angebrannt 描述烤糊的结果，halt 表示说话人接受现状或轻描淡写。\n辨析：anbrennen 常用于食物局部烧焦或焦在锅底。verbrennen 可表示烧坏、烧毁或烫伤，如 Ich habe mir die Hand verbrannt.（我把手烫伤了。）食物烧得很厉害也可以说 Der Toast ist verbrannt.（吐司烤焦了。）形容人筋疲力尽，常说 erschöpft sein。意味长期耗竭时可用 ausgebrannt sein。',
 verbExamples:'Pass auf, die Milch brennt an! | 小心，牛奶快烧糊了！\nDer Reis ist am Topfboden angebrannt. | 米饭在锅底烧糊了。\nJa, der ist halt ein bisschen angebrannt. | 是啊，蛋糕是有点烤糊了嘛。'
};
const notThatBadCard={
 de:'So schlimm ist das ja jetzt nicht.',
 zh:'这事儿现在也没那么严重吧。／其实没那么糟。',
 type:'预制语块',
 usage:'逐词发音：so [zoː]「那么」，schlimm [ʃlɪm]「严重、糟糕」，ist [ɪst]「是」，das [das] 指前文的事，ja [jaː] 是语气词，jetzt [jɛt͡st]「现在」，nicht [nɪçt]「不」。\n语序：Das ist ja jetzt nicht so schlimm. 的表语 so schlimm 可以整体移到句首，强调「那么严重」。变位动词 ist 仍在第二位，主语 das 放在它后面。这里 nicht 和 so schlimm 即使分开，合起来仍表示「没那么严重」。\n语气：ja 通常不重读，表示说话人把这个判断当作对方也能认同的事。jetzt 联系眼前情况，在这里不一定需要单独译成「现在」。根据语调和场景，可以是安慰，也可能是为自己开脱或淡化别人的担心。Nilo 用它淡化后果，母亲后来用同一句回敬他，就带有反讽。更简短的说法是 So schlimm ist das nicht.（没那么严重。）',
 exDe:'Der Kuchen ist etwas dunkel. So schlimm ist das ja jetzt nicht.\nKeine Sorge. So schlimm ist das nicht.\nDu hast nur einen Fehler gemacht. Das ist nicht so schlimm.',
 exZh:'蛋糕烤得有点黑。其实也没那么糟。\n别担心。没那么严重。\n你只犯了一个错。没什么大不了的。'
};
const urgentAdjectiveCard={
 de:'dringend',zh:'紧急的、迫切的；急需、务必（作状语）',type:'单词',pos:'形容词',
 comparative:'dringender',superlative:'am dringendsten',
 usage:'发音：[ˈdʁɪŋənt]。修饰名词时加形容词词尾，如 ein dringender Fall（一个紧急情况）、eine dringende Nachricht（一条紧急消息）、eine dringende Angelegenheit（一件紧急的事）。ein dringender Fall 中的 -er 是词尾。作表语或状语时用原形，如 Das ist dringend.（这事很急。）Ich brauche dringend Hilfe.（我急需帮助。）\n常用搭配：dringend brauchen／benötigen（急需），jemanden dringend bitten, etwas zu tun（郑重请求某人做某事），如 Ich bitte dich dringend, das zu tun.（我恳请你做这件事。）可用 sehr dringend、ganz dringend、äußerst dringend 加强语气。\n辨析：dringend 强调事情或需求很紧迫。eilig 常用来表示赶时间，如 Ich habe es eilig.（我赶时间。）eilig 也可以形容一件事急着办。母亲催 Nilo 去看烤箱时，dringend 强调需要尽快处理。',
 exDe:'Ich brauche dringend Hilfe.\nDas ist eine dringende Nachricht.\nDu musst dringend nach dem Kuchen sehen.',
 exZh:'我急需帮助。\n这是一条紧急消息。\n你得赶紧去看看蛋糕。'
};
const costumeNounCard={
 de:'Kostüm',zh:'戏服、化装服；女式裙装套装',type:'单词',pos:'名词',article:'das',plural:'Kostüme',genitive:'Kostüms',
 usage:'发音：[kɔsˈtyːm]，重音在第二音节。标准德语用中性 das Kostüm，复数 die Kostüme。派对或戏剧里常指化装服、戏服。谈女装时，ein Kostüm 通常指配套的外套和裙子，裤装套装通常叫 der Hosenanzug。\nTolles Kostüm! 是「这身装扮真棒！」。这里省去了冠词，形容词 toll 在中性单数这个短语里用强变化词尾 -es。有 ein 时也说 ein tolles Kostüm，因为这里的 ein 自身没有词尾。有定冠词时说 das tolle Kostüm。\n搭配：ein Kostüm tragen（穿着一套服装），ein Kostüm anziehen（穿上一套服装）。在《Extra@》的派对语境里，可以把 Tolles Kostüm! 理解为对化装服的赞美。',
 compound:'Karneval + 连接成分 -s- + Kostüm → das Karnevalskostüm（狂欢节化装服）。最后的 Kostüm 决定冠词 das，复数 die Karnevalskostüme。',
 exDe:'Tolles Kostüm!\nMein Kind zieht sein Kostüm an.\nSie trägt im Büro ein schickes Kostüm.',
 exZh:'这身装扮真棒！\n我的孩子穿上了化装服。\n她在办公室穿着一套时髦的裙装。'
};
const reallyNowCard={
 de:'Ernsthaft jetzt?',zh:'你是认真的吗？／你现在来真的？',type:'预制语块',
 usage:'发音：ernsthaft [ˈɛʁnsthaft]「认真地」，jetzt [jɛt͡st]「现在」。这是口语简短问法。完整问法可以说 Meinst du das jetzt ernst?（你现在是认真的吗？）。jetzt 把反应放到眼前的情况，常加强惊讶或不耐烦。语气和场景决定它是惊喜、质疑还是抱怨。剧里母亲用它回应 Nilo 的拖延，带有「你这时候还来这套？」的反问语气。',
 exDe:'Du hast morgen frei? Ernsthaft jetzt?\nErnsthaft jetzt? Wir müssen gleich los!\nMeinst du das jetzt ernst?',
 exZh:'你明天休息？真的啊？\n你来真的？我们马上要出门了！\n你现在是认真的吗？'
};
const nationalTeamCard={
 de:'Nationalmannschaft',zh:'国家队（体育）',type:'单词',pos:'名词',article:'die',plural:'Nationalmannschaften',genitive:'Nationalmannschaft',
 compound:'national（国家的）＋ die Mannschaft（队伍）直接连写成 die Nationalmannschaft。national 说明这支队伍代表一个国家。最后的中心词 Mannschaft 决定整词的冠词和复数：die Mannschaft → die Mannschaften，所以 die Nationalmannschaft → die Nationalmannschaften。Mannschaft 本身可拆成 Mann + 后缀 -schaft，今天可指任何性别的队伍。',
 usage:'常用搭配：in der Nationalmannschaft spielen（在国家队效力），das Spiel der Nationalmannschaft（国家队的比赛）。前一个 der 是第三格，表示在队里。后一个 der 是第二格，说明是谁的比赛。\n同类构词：Frauen（女性，复数）＋ Mannschaft → die Frauenmannschaft（女子队）。Jugend（青少年）＋ Mannschaft → die Jugendmannschaft（青少年队）。两词的复数都在词尾加 -en。',
 exDe:'Die Nationalmannschaft spielt heute Abend.\nWir sehen das Spiel der Nationalmannschaft.\nSie spielt in der Nationalmannschaft.',
 exZh:'国家队今晚有比赛。\n我们看国家队的比赛。\n她在国家队效力。'
};
const instructionNounCard={
 de:'Unterricht',zh:'课、上课、教学',type:'单词',pos:'名词',article:'der',genitive:'Unterrichts',
 usage:'der Unterricht 通常用单数，泛指上课或教学。一节课可以说 eine Unterrichtsstunde。Unterricht 和动词 unterrichten（教、授课）是同一词族。\n常用搭配：Unterricht haben（有课、要上课），Unterricht geben（授课），den Unterricht vorbereiten（备课），im Unterricht（在课堂上，im = in dem）。\nIch bereite am Abend den Unterricht vor. 表示「我晚上备课」。Unterricht 是阳性名词，在这里作第四格宾语，冠词由 der 变成 den。vorbereiten 是可分动词，主句里 bereite 在第二位，vor 在句末。',
 exDe:'Ich habe morgen Unterricht.\nDer Unterricht beginnt um acht.\nIch bereite am Abend den Unterricht vor.',
 exZh:'我明天有课。\n八点开始上课。\n我晚上备课。'
};
export const entryKey=value=>value.trim().replace(/^(der|die|das)\s+/i,'').toLocaleLowerCase('de');
function addRequestedWord(next,word,complete=false,matchPartOfSpeech=false){
 const matchKey=complete?value=>entryKey(value).replace(/[.!?]+$/,'').replace(/\s+/g,' '):entryKey;
 const existing=next.words.find(w=>{
  if(matchKey(w.de)!==matchKey(word.de))return false;
  if(!matchPartOfSpeech)return true;
  const existingPos=w.article||/^(der|die|das)\s+/i.test(w.de.trim())?'名词':w.pos;
  if(existingPos&&existingPos!=='普通')return existingPos===word.pos;
  return w.de.trim()===word.de;
 });
 if(!existing){
  next.words.push(initial(word));
  return true;
 }
 if(!complete)return false;
 let changed=false;
 for(const [key,value] of Object.entries(word)){
  if(key==='de'||(existing[key]&&(key!=='pos'||existing[key]!=='普通')))continue;
  existing[key]=value;
  changed=true;
 }
 return changed;
}
const homeworkCorrection={
 id:'homework-dativ-plural',
 original:'Ich bin fertig mit meinem Hausaufgaben.',
 correct:'Ich bin fertig mit meinen Hausaufgaben.',
 zh:'我做完作业了。',
 inferred:true,
 reason:'mit 支配第三格（Dativ）。Hausaufgaben 是 die Hausaufgabe 的复数。作业常用复数表示，也可以说 eine Hausaufgabe 指一项作业。第三格复数的物主冠词用 meinen、deinen、seinen 等形式，词尾是 -en。meinem 用于阳性或中性单数第三格，比如 mit meinem Buch。\n复数名词在第三格通常要加 -n。Hausaufgaben 已以 -n 结尾，无需再加。记住搭配 fertig sein mit + Dativ。mit meinen Hausaufgaben 也可以放在 fertig 前面。',
 examples:'mit meinen Freunden — 和我的朋友们一起。\nIch bin gerade mit meinen Hausaufgaben fertig geworden. — 我刚做完作业。\nIch bin endlich mit meinen Hausaufgaben fertig. — 我终于做完作业了。\nIch habe meine Hausaufgaben erledigt. — 我完成了作业。erledigen 也可以在日常口语里用。'
};
const learningCorrection={
 id:'dranbleiben-deutschlernen',
 original:'ich bleibe an learn Deutsch dran',
 correct:'Ich bleibe beim Deutschlernen dran.',
 zh:'我会坚持学德语。',
 reason:'句首 Ich 大写。learn 是英语，德语说 Deutsch lernen。在 bei 后面，需要用名词形式表达「学德语这件事」：Deutsch lernen → das Deutschlernen（连写、大写）。bei 支配第三格，das Deutschlernen → dem Deutschlernen，bei + dem 缩写为 beim。dranbleiben 是可分动词，主句里 bleibe 在第二位，dran 在句末。\n对照：am = an + dem，如 am Thema dranbleiben。这里优先记 beim Deutschlernen dranbleiben。如果想用动词 lernen，可以说 Ich lerne weiter Deutsch. 或 Ich lerne Deutsch und bleibe dran.',
 examples:'Ich bleibe beim Deutschlernen dran. — 我会坚持学德语。\nDeutsch ist schwer, aber ich bleibe dran. — 德语很难，但我会坚持。\nIch lerne jeden Tag ein bisschen Deutsch. — 我每天学一点德语。'
};
const errorLearningCorrection={
 "id": "durch-den-fehler-v2",
 "original": "Durch den Fehler, ich viel draus gelernt habe.",
 "correct": "Durch den Fehler habe ich viel gelernt.",
 "zh": "通过那个错误，我学到了很多。",
 "reason": "主句语序：Durch den Fehler 是一个完整的介词短语，整体占第一位。紧接着是变位动词 habe（第二位），然后是主语 ich，过去分词 gelernt 放句末。句首这个介词短语后面不加逗号。durch 支配第四格（Akkusativ），所以 der Fehler 在这里变成 den Fehler。\n完成时的对照：主句用 habe ... gelernt，weil 引导的从句里用 ... gelernt habe，例如 Ich habe viel gelernt, weil ich den Fehler gemacht habe.\ndraus 是 daraus 的口语形式，意思是「从中」。既然用 Durch den Fehler 交代了来源，就可以省去 draus。如果上文已经提到那个错误，可以单独说 Ich habe viel daraus gelernt. 口语里也可以说 Ich habe viel draus gelernt.",
 "examples": "Aus diesem Fehler habe ich viel gelernt. — 我从这个错误中学到了很多。\nHeute habe ich viel gelernt. — 今天我学到了很多。\nIch habe viel daraus gelernt, weil ich den Fehler selbst gemacht habe. — 我从中学到了很多，因为那个错误是我自己犯的。"
};
const hartWordOrderComparison={
 "id": "hart-wirklich-manchmal",
 "original": "Das Leben ist wirklich manchmal hart.",
 "correct": "Das Leben ist manchmal wirklich hart.",
 "zh": "生活有时确实很艰难。",
 "comparison": true,
 "reason": "两句都符合语法。本条用于对照副词语序。Das Leben 占第一位，变位动词 ist 在第二位。manchmal wirklich hart 把时间副词 manchmal 放在前面，wirklich 紧跟在 hart 前，容易听成「有时真的很艰难」。wirklich manchmal hart 也成立，wirklich 可以强调说话者对整个判断的确认。实际强调哪里还取决于上下文和语调。",
 "examples": "Das Leben ist manchmal hart. — 生活有时很艰难。\nDas Leben ist wirklich hart. — 生活确实很艰难。\nDie Arbeit ist manchmal wirklich hart. — 这份工作有时真的很辛苦。"
};
const wahrCorrections=[
 {
  id:'war-wahr-sein',
  original:'das war nicht wahr sein',
  correct:'Das kann ja wohl nicht wahr sein!',
  zh:'这不可能是真的！／这也太离谱了！',
  reason:'要表达「这不可能是真的」，用变位的情态动词 kann，原形 sein 放在句末。wahr 是形容词「真的」。如果说「那不是真的」，用 Das war nicht wahr.，这里 war 已经是 sein 的过去式，句末无需再加 sein。句首 Das 大写。',
  examples:'Das ist wahr. — 这是真的。\nDas war nicht wahr. — 那不是真的。\nDas ist ja wohl nicht zu fassen! — 这简直让人难以置信！'
 },
 {
  id:'wahrheit-article',
  original:'das ist Wahrheit',
  correct:'Das ist die Wahrheit.',
  zh:'这就是真相。',
  reason:'Wahrheit 是阴性名词。这里用定冠词 die，指所说事情的真相。Das ist wahr. 则用形容词 wahr，意思是「这是真的」。',
  examples:'Das ist wahr. — 这是真的。\nDas ist die Wahrheit. — 这就是真相。\nSag mir bitte die Wahrheit. — 请告诉我真相。'
 }
];
const closeDoorCorrection={
 id:'tuer-aus-zu',
 original:'Mach die Tür aus!',
 correct:'Mach die Tür zu!',
 zh:'把门关上！',
 reason:'关上门用 die Tür zumachen。zumachen 是可分动词，在这个命令句里 mach 在句首，zu 在句末。关灯才用 das Licht ausmachen。和熟人说 Mach die Tür bitte zu! 是自然的请求，语气也取决于说话方式。',
 examples:'Kannst du bitte die Tür zumachen? — 你能把门关上吗？\nMach bitte das Fenster auf! — 请把窗户打开！\nMach bitte das Licht aus! — 请把灯关掉！'
};
const windowDirectionCorrection={
 id:'fenster-zum-ans',
 original:'kannst du bitte an der Fenster gehen',
 correct:'Kannst du bitte zum Fenster gehen?',
 zh:'你能去窗边一下吗？',
 reason:'Fenster 是中性名词，单数是 das Fenster，第三格是 dem Fenster。zu 固定接第三格，zu + dem = zum，所以 zum Fenster gehen 表示「走到窗边」。也可以自然地说 Kannst du bitte ans Fenster gehen?，这里 an 表示朝窗边去（wohin），用第四格，an + das = ans。描述位置（wo）时用第三格：an + dem = am，例如 am Fenster stehen。两种走到窗边的说法都成立。问句以 Kannst 开头，原形 gehen 在末尾，最后加问号。',
 examples:'Geh bitte ans Fenster. — 请走到窗边。\nIch stehe am Fenster. — 我站在窗边。\nKannst du bitte das Fenster aufmachen? — 你能把窗户打开吗？'
};
const householdCorrections=[
 {
  "id": "fernseher-den-ausmachen",
  "original": "kannst du mal bitte die Fernsehe ausmachen",
  "correct": "Kannst du mal bitte den Fernseher ausmachen?",
  "zh": "你能把电视关一下吗？",
  "reason": "Fernseher 末尾有 -r。阳性名词 der Fernseher 作第四格宾语时用 den。阴性名词 die Lampe 在第四格仍用 die。",
  "examples": "Kannst du bitte die Lampe ausmachen? — 你能把灯关掉吗？"
 },
 {
  "id": "lampe-anmachen-example",
  "original": "kannst du mal bitte die Lampe anmachen",
  "correct": "Kannst du mal bitte die Lampe anmachen?",
  "zh": "你能把灯打开一下吗？",
  "reason": "原句的语法和搭配都正确。书写时句首大写，末尾加问号。",
  "examples": "Mach bitte die Lampe an! — 请把灯打开！",
  "comparison": true
 },
 {
  "id": "fenster-mach-auf",
  "original": "mach bitte das Fenster aufmachen",
  "correct": "Mach bitte das Fenster auf!",
  "zh": "请把窗户打开！",
  "reason": "命令式 Mach 与分开的前缀 auf 构成一个动词。用 Kannst du 提问时，句末放连写的原形 aufmachen。",
  "examples": "Kannst du bitte das Fenster aufmachen? — 你能把窗户打开吗？"
 },
 {
  "id": "tuer-an-die-gehen",
  "original": "kannst du mal bitte zu die Tür gehen",
  "correct": "Kannst du mal bitte an die Tür gehen?",
  "zh": "你能去应一下门吗？",
  "reason": "an die Tür gehen 在有人敲门时可以表示去应门。an 表示方向，这里用第四格 die。zu 固定接第三格，zu der Tür 可缩写成 zur Tür，表示走到门那儿。",
  "examples": "Es klingelt. Geh bitte an die Tür. — 门铃响了。请去应门。"
 },
 {
  "id": "tuer-dann-lampe",
  "original": "kannst du die Tür aufmachen, dann die Lampe ausmachen",
  "correct": "Kannst du bitte die Tür aufmachen und dann die Lampe ausmachen?",
  "zh": "你能先开门，再关灯吗？",
  "reason": "口语里原句可以理解为按顺序列出两个动作。加上 und dann，顺序更明确。两个动词原形共用 Kannst du。",
  "examples": "Mach bitte die Tür auf und dann die Lampe aus! — 请先开门，再关灯！",
  "comparison": true
 },
 {
  "id": "fenster-auf-lampe-aus",
  "original": "kannst du das Fenster anmachen und die Lampe ausmachen",
  "correct": "Kannst du das Fenster aufmachen und die Lampe ausmachen?",
  "zh": "你能把窗户打开，再把灯关掉吗？",
  "reason": "开窗用 das Fenster aufmachen，关灯用 die Lampe ausmachen。两个原形共用 Kannst du。und 连接两个动作，强调先后可用 und dann。",
  "examples": "Kannst du das Fenster zumachen und die Lampe anmachen? — 你能把窗户关上，再把灯打开吗？"
 }
];
function addSeedCorrection(next,seed){
 const items=next.corrections||=[];
 if(items.some(item=>item.id===seed.id||
   (compare(item.original)===compare(seed.original)&&compare(item.correct)===compare(seed.correct))))return false;
 items.push({...seed,added:day()});
 return true;
}
export function seedVocabulary(db){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('app','readwrite');
  const store=tx.objectStore('app');
  const saved=store.get('state');
  let next;
  saved.onsuccess=()=>{next=saved.result||{words:[],log:[],corrections:[],version:1}};
  for(const word of [...requestedWords,...preparedCards,...mealCards,...tiredCards,...shelfCards,...installationCards,...persistenceCards,whyStateCard,moonSentenceCard,famousAdjectiveCard,...knowingCards,...deathVocabularyCards,nothingElseCard,...newsAndPendingCards,strongerMeasuresCard,...hartAndWohlCards,disbeliefCard,ownFaultCard,blameNounCard,trueAdjectiveCard,fassenCard,truthNounCard,fassenVerbCard,preparedForCard,closeDoorCard,departByVehicleCard,ovenSourceCard,washingMachineCard,acceptanceParticleCard,scorchVerbCard,notThatBadCard,urgentAdjectiveCard,costumeNounCard,reallyNowCard,nationalTeamCard,instructionNounCard]){
   const wordKey=entryKey(word.de);
   // The infinitive and the nominalized form need separate cards and markers.
   const matchPartOfSpeech=wordKey==='sterben';
   const key='added-'+wordKey+(matchPartOfSpeech?'-'+word.pos:'');
   const marker=store.get(key);
   marker.onsuccess=()=>{
    if(marker.result)return;
    if(addRequestedWord(next,word,!requestedWords.includes(word),matchPartOfSpeech))store.put(next,'state');
    store.put(true,key);
   };
  }
  for(const seed of [homeworkCorrection,learningCorrection,errorLearningCorrection,hartWordOrderComparison,...wahrCorrections,closeDoorCorrection,windowDirectionCorrection,...householdCorrections]){
   const key='added-correction-'+seed.id;
   const marker=store.get(key);
   marker.onsuccess=()=>{
    if(marker.result)return;
    if(addSeedCorrection(next,seed))store.put(next,'state');
    store.put(true,key);
   };
  }
  tx.oncomplete=()=>resolve(next);
  tx.onabort=()=>reject(tx.error);
 });
}

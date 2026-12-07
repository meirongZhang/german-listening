import { mountModuleNav, setCurrentModule } from '../navigation.js';
import { lookupDictionary } from './dictionary.js';

'use strict';
const app=document.querySelector('#app'),nav=document.querySelector('#nav'),notice=document.querySelector('#notice');
const DAY=86400000, zone='Europe/Berlin';
const dateFormat=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'});
const day=(d=Date.now())=>dateFormat.format(d);
const dayOffset=(offset,key=day())=>new Date(Date.parse(key+'T00:00:00Z')+offset*DAY).toISOString().slice(0,10);
const e=(s='')=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+Math.random().toString(36).slice(2);
const editablePosDetails=[
 {pos:'形容词',id:'adjective',fields:[['比较级','comparative',true],['最高级','superlative',true],['反义词','antonym',true]]},
 {pos:'介词',id:'preposition',fields:[['支配格','prepCase',false],['常用搭配','prepPattern',true]]}
];
const posDetailKeys=editablePosDetails.flatMap(({fields})=>fields.map(([,key])=>key));
const partsOfSpeech=['普通','名词','动词','形容词','介词'];
const types=['单词','固定搭配','词组','短语','预制语块','句型'];
const nounArticles=['der','die','das'];
const category={gender:'名词冠词',case:'变格',blank:'语块填空',listen:'听写'};
const pageLabels={library:'词库',home:'复习',practice:'练习',stats:'统计'};
const iconPaths=['M4 5h7v15H4zm9 0h7v15h-7z','M3 7h18M5 7v13h14V7M8 7V4h8v3m-7 5h6','M4 12h4l3-7 4 14 2-7h3','M4 20h16M6 17v-5m6 5V8m6 9V4'];
let state={words:[],log:[],corrections:[],version:1},db,page='library',view='',session=null,question=null,editId='',search='',busy=false,timer;
function toast(msg){notice.textContent=msg;clearTimeout(timer);timer=setTimeout(()=>notice.textContent='',2800)}
function openDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open('pocket-deutsch',1);r.onupgradeneeded=()=>r.result.createObjectStore('app');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function change(fn){if(busy||!db)return false;busy=true;try{const next=structuredClone(state);fn(next);await new Promise((resolve,reject)=>{const tx=db.transaction('app','readwrite');tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);tx.objectStore('app').put(next,'state')});state=next;return true}catch(err){toast('保存失败，请检查浏览器空间后重试');return false}finally{busy=false}}
const button=(label,action,cls='')=>'<button type="button" class="'+cls+'" data-act="'+action+'">'+label+'</button>';
const due=(today=day())=>state.words.filter(w=>w.due<=today).sort((a,b)=>a.due.localeCompare(b.due));
const dueTomorrow=(today=day())=>state.words.filter(w=>w.due===dayOffset(1,today));
const reviewSelections={today:new Set(),tomorrow:new Set(),new:new Set()};
const addedOn=date=>state.words.filter(w=>w.added===date).reverse();
let reviewAddedDay='';
let reviewListDay='today';
function reviewListWords(){return reviewListDay==='new'?addedOn(reviewAddedDay||day()):reviewListDay==='tomorrow'?dueTomorrow():due()}
const wordLabel=w=>[w.article,w.de].filter(Boolean).join(' ');
// Each entry gives the original words, the spelling used in the compound, and its meaning.
const compounds = new Map([
 ['weihnachtsmarkt',['Weihnachten（圣诞节）','der Markt（市场、集市）','Weihnacht + s + Markt','左边用构词形式 Weihnacht-，再加连接音 -s-，最后接 Markt。','圣诞节前后举办的集市','der Weihnachtsmarkt','Wir gehen heute auf den Weihnachtsmarkt.','我们今天去圣诞集市。']],
 ['bratwurst',['braten（煎、烤）','die Wurst（香肠）','Brat + Wurst','braten 去掉不定式词尾 -en，留下动词词干 Brat-，直接接 Wurst。','适合煎或烤着吃的香肠','die Bratwurst','Möchtest du eine Bratwurst?','你想来一根烤香肠吗？']],
 ['kinderzimmer',['die Kinder（孩子们，das Kind 的复数）','das Zimmer（房间）','Kinder + Zimmer','直接使用 Kinder 这个复数形式，再接 Zimmer。','给孩子用的房间','das Kinderzimmer','Die Kinder spielen im Kinderzimmer.','孩子们在儿童房里玩。']],
 ['kinderwagen',['die Kinder（孩子们，das Kind 的复数）','der Wagen（车）','Kinder + Wagen','直接使用 Kinder 这个复数形式，再接 Wagen。','推着宝宝或小孩用的车','der Kinderwagen','Der Kinderwagen steht im Flur.','婴儿车在走廊里。']],
 ['kinderarzt',['die Kinder（孩子们，das Kind 的复数）','der Arzt（医生）','Kinder + Arzt','直接使用 Kinder 这个复数形式，再接 Arzt。','给孩子看病的医生','der Kinderarzt','Morgen gehen wir zum Kinderarzt.','我们明天去看儿科医生。']],
 ['kinderärztin',['die Kinder（孩子们，das Kind 的复数）','die Ärztin（女医生）','Kinder + Ärztin','直接使用 Kinder 这个复数形式，再接 Ärztin。','给孩子看病的女医生','die Kinderärztin','Die Kinderärztin hat heute Zeit.','儿科女医生今天有空。']],
 ['kindergarten',['die Kinder（孩子们，das Kind 的复数）','der Garten（花园）','Kinder + Garten','直接使用 Kinder 这个复数形式，再接 Garten。','幼儿园','der Kindergarten','Mein Kind geht in den Kindergarten.','我的孩子上幼儿园。']],
 ['apfelsaft',['der Apfel（苹果）','der Saft（果汁）','Apfel + Saft','两个部分直接拼接。','用苹果做的果汁','der Apfelsaft','Ich trinke gern Apfelsaft.','我喜欢喝苹果汁。']],
 ['haustür',['das Haus（房子）','die Tür（门）','Haus + Tür','两个部分直接拼接。','房屋的入口门','die Haustür','Die Haustür ist noch offen.','大门还开着。']],
 ['badezimmer',['baden（洗澡）','das Zimmer（房间）','Bade + Zimmer','baden 去掉末尾 -n，构词形式为 Bade-。','用来洗澡的房间','das Badezimmer','Das Badezimmer ist gleich hier.','浴室就在这儿。']],
 ['schlafzimmer',['schlafen（睡觉）','das Zimmer（房间）','Schlaf + Zimmer','用 schlafen 的动词词干 schlaf-，去掉 -en。','用来睡觉的房间','das Schlafzimmer','Das Baby schläft im Schlafzimmer.','宝宝在卧室里睡觉。']],
 ['waschmaschine',['waschen（洗）','die Maschine（机器）','Wasch + Maschine','用 waschen 的动词词干 wasch-，去掉 -en。','用来洗衣服的机器','die Waschmaschine','Die Waschmaschine läuft schon.','洗衣机已经在转了。']],
 ['arbeitszeit',['die Arbeit（工作）','die Zeit（时间）','Arbeit + s + Zeit','中间加连接成分 -s-，把两部分接起来。','用来工作的时间','die Arbeitszeit','Meine Arbeitszeit beginnt um acht.','我的工作时间从八点开始。']],
 ['geburtstag',['die Geburt（出生）','der Tag（日子）','Geburt + s + Tag','中间加连接成分 -s-，把两部分接起来。','纪念出生的日子，也就是生日','der Geburtstag','Heute ist mein Geburtstag.','今天是我的生日。']],
 ['geburtstagskuchen',['der Geburtstag（生日，由 Geburt + s + Tag 组成）','der Kuchen（蛋糕）','Geburtstag + s + Kuchen','先组成 Geburtstag，再用 -s- 接上 Kuchen。','为生日准备的蛋糕','der Geburtstagskuchen','Der Geburtstagskuchen ist schon fertig.','生日蛋糕已经做好了。']],
 ['straßenbahn',['die Straße（街道）','die Bahn（有轨交通）','Straße + n + Bahn','Straße 后面加 -n-，出现 Straßen- 这个构词形式。','在城市街道上行驶的有轨电车','die Straßenbahn','Ich fahre mit der Straßenbahn.','我坐有轨电车。']],
 ['handschuh',['die Hand（手）','der Schuh（鞋）','Hand + Schuh','两个部分直接拼接。','戴在手上的保暖或防护用品，也就是手套','der Handschuh','Wo ist mein anderer Handschuh?','我的另一只手套在哪儿？']],
 ['mittagessen',['der Mittag（中午）','das Essen（饭、食物）','Mittag + Essen','两个部分直接拼接。','中午吃的饭','das Mittagessen','Das Mittagessen ist schon fertig.','午饭已经做好了。']],
 ['abendessen',['der Abend（晚上）','das Essen（饭、食物）','Abend + Essen','两个部分直接拼接。','晚上吃的饭','das Abendessen','Was gibt es heute zum Abendessen?','今天晚饭吃什么？']]
]);
function compoundFor(w) {
 const key=w.de.trim().replace(/^(der|die|das)\s+/i,'').toLocaleLowerCase('de');
 return compounds.get(key);
}
function tapText(text,translation='',keepExample=true){
 const parts=text.split(/([A-Za-zÄÖÜäöüßẞ]+(?:[’'-][A-Za-zÄÖÜäöüßẞ]+)*)/g);
 const context=keepExample&&parts.length>3&&!text.includes('___')?text:'';
 return '<span class="tap-source" lang="de" data-example="'+e(context)+'" data-translation="'+e(context?translation:'')+'">'+
  parts.map((part,i)=>i%2?'<button type="button" class="tap-token" data-act="tap-word" data-word="'+e(part)+'">'+e(part)+'</button>':e(part)).join('')+'</span>';
}
function voiceAttrs(value){
 return value&&value!=='—'?' data-voice-text="'+e(value)+'"':'';
}
function voiceButton(value,label='朗读'){
 return value?'<button type="button" class="voice-replay" data-act="speak-text"'+voiceAttrs(value)+'>'+e(label)+'</button>':'';
}
function compoundDetails(w, open=false) {
 const entry=compoundFor(w);
 if(!entry&&!w.compound?.trim())return '';
 let content='';
 if(entry){
  const [first,last,spelling,joining,meaning,articleWord,example,translation]=entry;
  content='<div class="compound-body"><p class="compound-form" lang="de"'+voiceAttrs(spelling.replaceAll('+',','))+ '>'+e(spelling)+' = '+e(articleWord.split(' ')[1])+'</p><dl>'+
  [['前一部分',first,first.split('（')[0]],['最后一部分',last,last.split('（')[0]],['怎么拼起来',joining],['整个词的意思',meaning],
   ['冠词怎么来','最后一部分是 '+last+'，所以整个词用 '+articleWord.split(' ')[0]+'。'],
   ['怎么写','作为一个名词连写，整个词的首字母大写。']].map(([label,value,german])=>'<dt>'+label+'</dt><dd'+voiceAttrs(german)+'>'+e(value)+'</dd>').join('')+
  '</dl><p lang="de"'+voiceAttrs(example)+'>'+tapText(example,translation)+'</p><p class="muted">'+e(translation)+'</p></div>';
 }
 if(w.compound?.trim())content+='<p class="compound-note">'+e(w.compound)+'</p>';
 return '<details class="panel compound" data-voice-section '+(open?'open':'')+'><summary>复合词拆解</summary>'+content+'</details>';
}
function compoundGuide(){
 return '<section class="stack">'+heading('复合词拆解示例','library')+'<div class="panel">先看最后一部分，确定它是什么东西，再看前面的部分补充用途、时间或材料。点开下面任一词查看完整拆解。</div>'+
 [...compounds.values()].map(entry=>'<div class="stack"><h2 lang="de"'+voiceAttrs(entry[5])+'>'+tapText(entry[5],'',false)+'</h2>'+compoundDetails({de:entry[5]})+'</div>').join('')+'</section>';
}
const activities=()=>state.log.reduce((m,l)=>(m[l.day]=(m[l.day]||0)+1,m),{});
const shuffle=xs=>{const items=[...xs];for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]]}return items};
const pick=xs=>xs[Math.floor(Math.random()*xs.length)];
const heading=(title,action='back')=>'<div class="row"><h1>'+title+'</h1>'+button('返回',action)+'</div>';
function heat(){const counts=activities();let html='';for(let i=-29;i<=0;i++){const k=dayOffset(i),n=counts[k]||0;html+='<div class="day" data-level="'+(n===0?0:n<3?1:n<6?2:3)+'" title="'+k+' · '+n+' 次" aria-label="'+k+'，'+n+' 次"></div>'}return '<div class="panel"><div class="row"><h2>近 30 天</h2><small>学习记录</small></div><div class="heat">'+html+'</div><div class="row"><small>'+dayOffset(-29).slice(5)+'</small><small>今天</small></div></div>'}
function queueTabs(active=''){
 const today=day();
 return '<div class="grid queue-tabs">'+[
  ['today','今日词卡',due(today).length],['tomorrow','明日词卡',dueTomorrow(today).length],
  ['new','每日新增',addedOn(today).length]
 ].map(([key,label,count])=>'<button type="button" data-act="review-list:'+key+'" aria-pressed="'+(active===key)+'">'+label+
  '<small>'+(key==='new'?'今日 ':'')+count+' 张</small></button>').join('')+'</div>';
}
function reviewQueue(){
 const pool=reviewListWords(),selected=reviewSelections[reviewListDay];
 return '<section class="stack">'+heading(reviewListDay==='new'?'每日新增词卡':'复习词卡')+queueTabs(reviewListDay)+
  (reviewListDay==='new'?'<label>添加日期<input id="review-added-day" type="date" value="'+e(reviewAddedDay||day())+'" max="'+day()+'"></label><b>当天新增 '+pool.length+' 张</b>':'')+
  '<small>'+ (reviewListDay==='today'?'今日清单含今天到期及以前尚未复习的词卡。':'从这份清单复习时，将按今天的评分重新安排下次日期。')+'</small>'+
  (pool.length?'<div class="panel stack queue-actions"><div class="row"><b id="queue-selected" aria-live="polite"></b>'+button('全选','review-select-all')+'</div>'+
   button('复习选中的卡','review-selected','primary')+'</div><div class="stack" id="queue-cards">'+
   pool.map(w=>'<label class="panel queue-card"><input type="checkbox" name="reviewCard" value="'+e(w.id)+'"'+(selected.has(w.id)?' checked':'')+'>'+
    '<span><b lang="de">'+e(wordLabel(w))+'</b><small>'+e(w.type+' · '+w.zh)+'</small></span></label>').join('')+'</div>':
   '<div class="panel muted">'+(reviewListDay==='new'?'这一天没有新增词卡。':'这一天没有待复习词卡。')+'</div>')+'</section>';
}
function updateQueueSelection(){
 const label=app.querySelector('#queue-selected');
 if(!label)return;
 const pool=reviewListWords(),selected=reviewSelections[reviewListDay];
 const count=pool.filter(w=>selected.has(w.id)).length;
 label.textContent='已选 '+count+' / '+pool.length+' 张';
 app.querySelector('[data-act="review-select-all"]').textContent=count===pool.length?'取消全选':'全选';
 app.querySelector('[data-act="review-selected"]').disabled=count===0;
}
function home(){const pending=due(),days=activities();let n=0,i=days[day()]?0:-1;while(days[dayOffset(i--)])n++;return '<section class="stack"><div class="hero"><small>'+day()+'</small><h1>今日复习</h1><div class="row"><div><strong>'+pending.length+'</strong><small>待复习词条</small></div><div class="streak"><b>'+n+' 天</b><small>连续打卡</small></div></div></div>'+queueTabs()+heat()+'<div class="stack bottom">'+button('开始复习','review','primary')+'<div class="grid">'+button('＋ 添加词条','add','tile')+button('名词冠词练习','gender','tile')+'</div></div></section>'}
function cardDetailList(title,rows){
 const available=rows.filter(([,value])=>value);
 if(!available.length)return '';
 return '<section class="panel card-details"><h2>'+title+'</h2><dl>'+
  available.map(([label,value,german])=>'<dt>'+label+'</dt><dd>'+(german?tapText(value,'',false):e(value))+'</dd>').join('')+'</dl></section>';
}
function reviewCardDetails(w){
 const word=wordWithVerbForms(w);
 const noun=cardDetailList('名词资料',[
  ['冠词',word.article,true],['复数',word.plural,true],
  ['弱变化名词',word.weak],['第二格单数',word.genitive,true]
 ]);
 const examples=word.exDe||word.exZh?'<section class="panel stack card-details"><h2>例句</h2>'+
  (word.exDe?'<p class="card-example">'+tapText(word.exDe,word.exZh)+'</p>':'')+
  (word.exZh?'<p class="muted card-example">'+e(word.exZh)+'</p>':'')+voiceButton(word.exDe,'朗读例句')+'</section>':'';
 const usage=word.usage?'<section class="panel stack card-details"><h2>用法说明</h2><p class="card-example">'+e(word.usage)+'</p></section>':'';
 const special=editablePosDetails.find(detail=>detail.pos===word.pos);
 const specialInfo=special?cardDetailList(special.pos+'资料',special.fields.map(([label,key,german])=>[label,word[key],german])):'';
 return noun+verbForms(word,true)+specialInfo+examples+usage+compoundDetails(word,true)+cardDetailList('词条资料',[
  ['类型',word.type],['词性',word.pos],['标签',word.tags],['备注',word.notes],
  ['添加日期',word.added],['下次复习',word.due]
 ]);
}
function reviewCard(){
 const w=state.words.find(word=>word.id===session.ids[0]);
 if(!w)return '<section class="stack">'+heading('复习完成')+'<div class="panel">本轮已复习 '+session.done+' 张。</div>'+button('完成','back','primary')+'</section>';
 const front=session.reverse?e(w.zh):tapText(wordLabel(w),w.zh);
 const face=session.flipped
  ?'<small>答案</small><strong>'+tapText(wordLabel(w),w.zh)+'</strong><p class="card-meaning">'+e(w.zh)+'</p>'
  :'<small>'+e(w.type)+'</small><strong>'+front+'</strong>';
 return '<section class="stack">'+heading(session.training?'翻卡练习':'间隔复习')+
  '<p class="muted">'+(session.reverse?'中文 → 德语':'德语 → 中文')+' · 剩余 '+session.ids.length+' 张</p>'+
  '<div class="panel card'+(session.flipped?' card-back':'')+'" id="flash" data-act="flip">'+face+'</div>'+
  '<div class="row">'+button('翻面','flip')+button('朗读','speak-card')+'</div>'+
  '<small>点德语单词加入词库 · 左滑忘了 · 右滑记得</small><div class="grid score">'+
  ['忘了','模糊','记得','很熟'].map((label,i)=>button(label,'grade:'+i)).join('')+'</div>'+
  (session.flipped?reviewCardDetails(w):'')+'</section>';
}
function schedule(w,g){const ease=w.ease??2.5, reps=w.reps??0, interval=w.interval??0;const quality=[1,3,4,5][g];w.ease=Math.max(1.3,ease+.1-(5-quality)*(.08+(5-quality)*.02));w.reps=g===0?0:reps+1;w.interval=g===0?1:g===1?(reps<2?1:Math.max(1,Math.round(interval*1.2))):reps===0?(g===3?3:1):reps===1?(g===3?8:6):Math.max(interval+1,Math.round(interval*w.ease*(g===3?1.3:1)));w.due=dayOffset(w.interval)}
const modes=[['flip','翻转卡片','德中双向'],['gender','名词冠词','der · die · das'],['case','四格变格','Nom · Akk · Dat · Gen'],['blank','语块填空','选词补全'],['listen','德语听力','朗读与听写'],['mistakes','练习错题','重练最近答错的题'],['corrections','句子错题集','原句、正确句和错因'],['grammar','语法速查','四格表与连接词语序']];
function practice(){
 return '<section class="stack"><h1>练习</h1><div class="grid">'+modes.map(([mode,title,description])=>{
  const [count,unit]=mode==='grammar'?[2,'个主题']:mode==='mistakes'?[mistakeEntries().length,'道错题']:mode==='corrections'?[(state.corrections||[]).length,'条纠错']:[practiceWords(mode).length,'条可练'];
  return button('<span><b>'+title+'</b><small>'+description+'</small></span><small class="chip practice-count" data-empty="'+(count===0)+'">'+count+' '+unit+'</small>',mode,'tile practice-tile');
 }).join('')+'</div></section>';
}
function field(label,name,value='',type='text'){return '<label>'+label+'<input name="'+name+'" type="'+type+'" value="'+e(value)+'" '+(['de','zh'].includes(name)?'required maxlength="500"':'')+'></label>'}
function select(label,name,options,value){return '<label>'+label+'<select name="'+name+'">'+options.map(o=>'<option '+(o===value?'selected':'')+'>'+e(o)+'</option>').join('')+'</select></label>'}
const verbFormFields=[['不定式','inf'],['现在时（er/sie/es）','present'],['过去式','preterite'],['过去分词','participle'],['完成时助动词','aux']];
function examplesForVerb(word){
 if(word.verbExamples?.trim())return word.verbExamples;
 const examples=typeof commonVerbExamples==='undefined'?null:commonVerbExamples;
 return examples?.get(word.inf||word.de)||'';
}
function verbExampleCards(word){
 const seen=new Set(word.exDe?[compare(word.exDe)]:[]);
 const examples=[];
 for(const line of examplesForVerb(word).split(/\r?\n/)){
  const [de,...translation]=line.split(/[|｜]/).map(part=>part.trim());
  if(!de||seen.has(compare(de)))continue;
  seen.add(compare(de));
  const zh=translation.join('｜');
  examples.push('<div class="verb-example-item"><p>'+tapText(de,zh)+'</p>'+
   (zh?'<p class="muted">'+e(zh)+'</p>':'')+voiceButton(de,'朗读例句')+'</div>');
 }
 return examples.length?'<div class="verb-example-list"><b>动词例句</b>'+examples.join('')+'</div>':'';
}
function wordWithVerbForms(word){
 if(!['普通','动词',undefined].includes(word.pos)||word.type!=='单词')return word;
 const fallback=typeof commonGermanVerbs==='undefined'?null:commonGermanVerbs.get(word.inf||word.de);
 if(!fallback)return word;
 const result={...word,pos:'动词'};
 for(const [,key] of verbFormFields)if(!result[key])result[key]=fallback[key];
 return result;
}
function verbForms(word,open=false){
 const w=wordWithVerbForms(word);
 if(w.pos!=='动词')return '';
 const perfect=w.participle&&w.aux&&w.aux.split(' / ').map(aux=>aux==='haben'?'hat':aux==='sein'?'ist':aux).join(' / ')+' '+w.participle;
 const forms=[...verbFormFields.map(([label,key])=>[label,w[key]|| (key==='inf'?w.de:'')]),['完成时（er/sie/es）',perfect],['搭配',w.govern]].filter(([,value])=>value);
 return forms.length?'<details class="panel verb-forms"'+(open?' open':'')+'><summary>动词形式</summary><dl>'+
  forms.map(([label,value])=>'<dt>'+label+'</dt><dd>'+tapText(value,'',false)+'</dd>').join('')+'</dl>'+
  voiceButton(spokenParts(w.inf||w.de,w.present,w.preterite,perfect||w.participle),'朗读动词形式')+verbExampleCards(w)+'</details>':'';
}
function editorExampleFields(word){
 return '<fieldset class="panel stack entry-examples"><legend>例句与用法</legend>'+
  '<label>德语例句<textarea name="exDe" lang="de" rows="2" maxlength="2400">'+e(word.exDe)+'</textarea></label>'+
  '<label>中文翻译<textarea name="exZh" rows="2" maxlength="2400">'+e(word.exZh)+'</textarea></label>'+
  '<label>用法说明<textarea name="usage" rows="2" maxlength="4000" placeholder="可写常用搭配、语法或使用场景">'+e(word.usage)+'</textarea></label></fieldset>';
}
function posDetailsEditor(word,prefix=''){
 return editablePosDetails.map(({pos,id,fields})=>'<details id="'+prefix+id+'"'+(word.pos===pos?' open':'')+'><summary>'+pos+'资料</summary><div class="grid">'+
  fields.map(([label,key])=>field(label,key,word[key])).join('')+'</div>'+
  '<small>'+ (pos==='形容词'?'如 schnell → schneller → am schnellsten。':'如 mit + Dativ；auf + Dativ 或 Akkusativ。')+'</small></details>').join('');
}
function togglePosDetails(form,pos,prefix=''){
 for(const detail of editablePosDetails)form.querySelector('#'+prefix+detail.id).open=detail.pos===pos;
}
function editor(){const w=wordWithVerbForms(state.words.find(w=>w.id===editId)||{});return '<section class="stack">'+heading(editId?'编辑词条':'添加词条','library')+(!editId?button('从文本取词','paste-words'):'')+'<form class="stack" id="entry">'+
'<div class="grid">'+select('类型','type',types,w.type)+field('添加日期','added',w.added||day(),'date')+'</div>'+
'<div class="grid">'+field('德语','de',w.de)+field('中文释义','zh',w.zh)+'</div>'+editorExampleFields(w)+
'<div class="grid">'+select('词性','pos',partsOfSpeech,w.pos)+field('标签','tags',w.tags)+'</div>'+
'<details id="noun" '+(w.pos==='名词'?'open':'')+'><summary>名词资料</summary><div class="grid">'+select('冠词','article',['',...nounArticles],w.article)+field('复数','plural',w.plural)+select('弱变化','weak',['否','是'],w.weak)+field('第二格单数（可选）','genitive',w.genitive)+'</div></details>'+
'<details id="verb" '+(w.pos==='动词'?'open':'')+'><summary>动词资料</summary><div class="grid">'+field('不定式','inf',w.inf)+field('第三人称现在时','present',w.present)+field('过去式','preterite',w.preterite)+field('过去分词','participle',w.participle)+select('助动词','aux',['','haben','sein','haben / sein'],w.aux)+field('支配格 / 介词搭配','govern',w.govern)+'</div>'+'<label>动词例句（每行一句，德语 | 中文）<textarea name="verbExamples" rows="4" maxlength="2400" placeholder="Er ist nach Hause gegangen. | 他回家了。">'+e(examplesForVerb(w))+'</textarea></label>'+button('查询动词形式和例句','editor-verb-lookup')+'<small id="editor-verb-status" role="status"></small></details>'+
posDetailsEditor(w)+
'<details '+(w.notes?'open':'')+'><summary>备注</summary>'+field('备注','notes',w.notes)+'</details>'+
'<details '+(w.compound?'open':'')+'><summary>复合词拆解笔记</summary><label>原词、拼接方式、冠词和整词意思<textarea name="compound" rows="4" placeholder="例：die Arbeit（工作）＋ -s- ＋ die Zeit（时间）。最后是 die Zeit，所以 die Arbeitszeit 表示工作时间。">'+e(w.compound)+'</textarea></label></details>'+
'<button class="primary" type="submit">保存词条</button></form></section>'}
function normalize(form){const w=Object.fromEntries(Object.entries(form).map(([k,v])=>[k,String(v).trim()]));const m=w.de.match(/^(der|die|das)\s+(.+)$/i);if(m&&w.type==='单词'&&['普通','名词'].includes(w.pos)){w.article=m[1].toLowerCase();w.de=m[2];w.pos='名词'}if(w.pos!=='名词')for(const k of ['article','plural','weak','genitive'])w[k]='';if(w.pos==='动词'&&!w.inf)w.inf=w.de;if(w.pos!=='动词')for(const k of ['inf','present','preterite','participle','aux','govern','verbExamples'])w[k]='';for(const detail of editablePosDetails)if(w.pos!==detail.pos)for(const [,key] of detail.fields)w[key]='';return w}
let selectingLibraryCards=false;
const librarySelection=new Set();
function filteredLibraryWords(){
 const key=search.trim().toLowerCase();
 return state.words.filter(w=>[wordLabel(w),w.zh,w.tags,w.type].some(v=>v?.toLowerCase().includes(key)));
}
function rows(){
 return filteredLibraryWords().reverse().map(w=>selectingLibraryCards
  ?'<label class="panel queue-card"><input type="checkbox" name="libraryCard" value="'+e(w.id)+'"'+(librarySelection.has(w.id)?' checked':'')+'><span><b lang="de">'+e(wordLabel(w))+'</b><small>'+e(w.zh)+'</small></span></label>'
  :'<div class="compound-entry"><div class="panel row word"><div><b lang="de">'+tapText(wordLabel(w),'',false)+'</b><div>'+e(w.zh)+'</div><small>'+e([w.type,w.tags,w.added].filter(Boolean).join(' · '))+'</small></div><div class="row">'+voiceButton(spokenParts(wordLabel(w),w.exDe))+button('编辑','edit:'+w.id)+'</div></div>'+verbForms(w)+compoundDetails(w)+'</div>'
 ).join('')||'<div class="panel muted">'+(state.words.length?'没有匹配的词条。':'词库是空的。添加自己的词条，或载入练习示例。')+'</div>';
}
function librarySelectionBar(){
 if(!selectingLibraryCards)return '';
 const visible=filteredLibraryWords();
 const all=visible.length>0&&visible.every(w=>librarySelection.has(w.id));
 return '<div id="library-selection" class="panel stack library-selection"><div class="row"><b id="library-selection-count" aria-live="polite">已选 '+librarySelection.size+' 张</b>'+
 button(all?'取消全选当前结果':'全选当前结果','select-filtered-cards')+'</div>'+
 '<button type="button" class="primary" data-act="delete-picked-cards"'+(librarySelection.size?'':' disabled')+'>删除选中词卡</button></div>';
}
function updateLibrarySelection(){
 const count=app.querySelector('#library-selection-count');
 if(!count)return;
 const visible=filteredLibraryWords();
 const toggle=app.querySelector('[data-act="select-filtered-cards"]');
 count.textContent='已选 '+librarySelection.size+' 张';
 toggle.disabled=!visible.length;
 toggle.textContent=visible.length&&visible.every(w=>librarySelection.has(w.id))?'取消全选当前结果':'全选当前结果';
 app.querySelector('[data-act="delete-picked-cards"]').disabled=!librarySelection.size;
}
const objectFeatures=[
 ["颜色", [
  ["rot","红色"],
  ["gelb","黄色"],
  ["blau","蓝色"],
  ["grün","绿色"],
  ["orange","橙色"],
  ["rosa","粉色"],
  ["lila","紫色"],
  ["braun","棕色"],
  ["grau","灰色"],
  ["schwarz","黑色"],
  ["weiß","白色"],
  ["beige","米色"],
  ["hellblau","浅蓝色"],
  ["dunkelblau","深蓝色"],
  ["türkis","青绿色"],
  ["golden","金色"],
  ["silbern","银色"],
  ["bunt","五颜六色"],
  ["hellgrün","浅绿色"],
  ["dunkelrot","深红色"],
 ]],
 ["形状", [
  ["rund","圆形的"],
  ["oval","椭圆形的"],
  ["quadratisch","正方形的"],
  ["rechteckig","长方形的"],
  ["dreieckig","三角形的"],
  ["rautenförmig","菱形的"],
  ["herzförmig","心形的"],
  ["sternförmig","星形的"],
  ["halbkreisförmig","半圆形的"],
  ["eckig","有棱角的"],
  ["kugelförmig","球形的"],
  ["zylinderförmig","圆柱形的"],
  ["gerade","直的"],
  ["krumm","弯曲的、歪的"],
  ["gebogen","弯曲的"],
  ["spitz","尖的"],
  ["flach","扁平的、浅的"],
 ]],
 ["大小与尺寸", [
  ["groß","大的"],
  ["klein","小的"],
  ["lang","长的"],
  ["kurz","短的"],
  ["breit","宽的"],
  ["schmal","窄的"],
  ["hoch","高的"],
  ["niedrig","低的"],
  ["dick","厚的、粗的"],
  ["dünn","薄的、细的"],
  ["tief","深的"],
  ["riesig","巨大的"],
  ["winzig","极小的"],
  ["mittelgroß","中等大小的"],
  ["eng","狭窄的、紧的"],
  ["weit","宽松的、宽阔的"],
  ["geräumig","宽敞的"],
 ]],
 ["重量与质感", [
  ["schwer","重的"],
  ["leicht","轻的"],
  ["hart","硬的"],
  ["weich","软的"],
  ["fest","结实的、紧固的"],
  ["locker","松的"],
  ["glatt","光滑的"],
  ["rau","粗糙的"],
  ["trocken","干燥的"],
  ["nass","湿的"],
  ["warm","暖的"],
  ["kalt","冷的"],
  ["heiß","热的、烫的"],
  ["kühl","凉爽的"],
  ["stabil","稳固的"],
  ["instabil","不稳固的"],
  ["elastisch","有弹性的"],
  ["unelastisch","无弹性的"],
  ["klebrig","黏的"],
  ["rutschig","容易打滑的"],
  ["feucht","潮湿的"],
  ["flauschig","毛茸茸、柔软的"],
 ]],
 ["图案", [
  ["gestreift","条纹的"],
  ["kariert","格子的"],
  ["gepunktet","波点的"],
  ["einfarbig","纯色的"],
  ["geblümt","花卉图案的"],
  ["gemustert","带图案的"],
 ]],
 ["材质", [
  ["aus Holz","木制的"],
  ["aus Metall","金属制的"],
  ["aus Glas","玻璃制的"],
  ["aus Kunststoff","塑料制的"],
  ["aus Plastik","塑料制的"],
  ["aus Baumwolle","棉制的"],
  ["aus Wolle","羊毛制的"],
  ["aus Leder","皮革制的"],
  ["aus Stoff","布制的"],
  ["aus Papier","纸制的"],
  ["aus Stein","石制的"],
  ["aus Silikon","硅胶制的"],
  ["aus Keramik","陶瓷制的"],
  ["aus Edelstahl","不锈钢制的"],
 ]],
 ["外观与状态", [
  ["schön","漂亮的"],
  ["hässlich","难看的"],
  ["neu","新的"],
  ["alt","旧的"],
  ["modern","现代的"],
  ["altmodisch","过时的"],
  ["sauber","干净的"],
  ["schmutzig","脏的"],
  ["ordentlich","整齐的"],
  ["unordentlich","凌乱的"],
  ["hell","明亮的"],
  ["dunkel","昏暗的"],
  ["glänzend","有光泽的"],
  ["matt","哑光的"],
  ["durchsichtig","透明的"],
  ["undurchsichtig","不透明的"],
  ["schlicht","简约的"],
  ["auffällig","显眼的"],
  ["ganz","完好的"],
  ["kaputt","坏的"],
  ["gebraucht","二手的"],
  ["unbenutzt","未使用的"],
 ]],
 ["功能与品质", [
  ["praktisch","实用的"],
  ["unpraktisch","不实用的"],
  ["bequem","舒适的"],
  ["unbequem","不舒适的"],
  ["gemütlich","舒适惬意的"],
  ["klappbar","可折叠的"],
  ["faltbar","可折叠的"],
  ["verstellbar","可调节的"],
  ["höhenverstellbar","高度可调节的"],
  ["waschbar","可清洗的"],
  ["abwaschbar","可擦洗的"],
  ["wasserdicht","防水的"],
  ["rutschfest","防滑的"],
  ["atmungsaktiv","透气的"],
  ["platzsparend","节省空间的"],
  ["tragbar","便携的"],
  ["robust","结实耐用的"],
  ["langlebig","使用寿命长的"],
  ["hochwertig","高品质的"],
  ["sicher","安全的"],
  ["gefährlich","危险的"],
  ["einfach","简单的"],
  ["kompliziert","复杂的"],
 ]],
 ["味道与口感", [
  ["süß","甜的"],
  ["sauer","酸的"],
  ["salzig","咸的"],
  ["bitter","苦的"],
  ["scharf","辣的"],
  ["mild","味道温和的"],
  ["lecker","美味的"],
  ["frisch","新鲜的"],
  ["reif","成熟的"],
  ["roh","生的"],
  ["gar","熟的"],
  ["saftig","多汁的"],
  ["knusprig","酥脆的"],
  ["knackig","清脆的"],
  ["cremig","绵密顺滑的"],
  ["zäh","难嚼的、有韧性的"],
  ["fettig","油腻的"],
  ["geschmacklos","没有味道的"],
 ]],
 ["程度", [
  ["sehr","非常"],
  ["zu","太、过于"],
  ["ziemlich","相当"],
  ["etwas","有点"],
  ["ein bisschen","一点点"],
  ["ganz schön","挺……的"],
  ["besonders","特别"],
  ["wirklich","确实"],
  ["genug","足够"],
  ["nicht so","不那么"],
  ["viel zu","实在太……"],
 ]],
 ["描述句型", [
  ["Der Tisch ist rund.","桌子是圆的。"],
  ["Das sieht schön aus.","这个看起来很漂亮。"],
  ["Das fühlt sich weich an.","这个摸起来很软。"],
  ["Das schmeckt süß.","这个尝起来很甜。"],
  ["Das riecht gut.","这个闻起来很香。"],
  ["Das ist aus Holz.","这是木制的。"],
  ["Das ist ein runder Tisch.","这是一张圆桌。"],
  ["Der Tisch ist braun, rund und aus Holz.","桌子是棕色的、圆形的，而且是木制的。"],
  ["Der Hochstuhl ist klein, leicht und faltbar.","宝宝餐椅很小、很轻，而且可折叠。"],
  ["Die Decke ist weich und dick, aber zu schwer.","毯子很柔软、很厚，但是太重了。"],
 ]],
];
function topicVocabulary(){
 return '<details class="panel"><summary>主题词汇</summary>'+
  '<details class="panel"><summary>事物特征 · 180 条</summary>'+
  objectFeatures.map(([label,entries])=>'<details class="panel"><summary>'+e(label)+' · '+entries.length+' 条</summary><ul>'+
   entries.map(([de,zh])=>'<li><span lang="de">'+e(de)+'</span> · '+e(zh)+' '+voiceButton(de)+'</li>').join('')+
   '</ul></details>').join('')+'</details></details>';
}
function library(){
 return '<section class="stack"><div class="row"><h1>我的词库</h1><small>'+state.words.length+' 条</small>'+
 (state.words.length?button(selectingLibraryCards?'退出选择':'选择词卡','toggle-library-selection'):'')+'</div>'+
 '<div class="row toolbar">'+button('＋ 添加','add','primary')+button('从文本取词','paste-words')+button('批量导入','batch')+button('复合词示例','compounds')+'</div>'+
 '<div class="row dictionary-search"><input aria-label="搜索词库" id="search" value="'+e(search)+'" placeholder="搜索德语、中文、标签">'+button('查词','lookup')+'</div>'+
 topicVocabulary()+librarySelectionBar()+'<div class="stack" id="wordlist">'+rows()+'</div>'+
 (!state.words.length?button('载入练习示例','seed'):'')+'<div class="grid">'+button('导出 JSON','export')+button('导入 JSON','import')+'</div>'+'<a class="secondary legacy-listening" href="../#real">真人录音听辨</a>'+
 (state.words.length?button('清空词卡','clear-cards','clear-cards'):'')+
 (state.clearedWords?.length?button('恢复已删除的词卡 · '+state.clearedWords.length+' 张','restore-cleared'):'')+'</section>';
}
function batchForm(){return '<section class="stack">'+heading('批量录入','library')+'<form class="stack" id="batch"><label>每行一条，第三栏可填写复数<textarea name="lines" rows="7" required placeholder="der Tisch | 桌子 | Tische&#10;Hör auf zu grinsen. | 别再咧嘴笑了。"></textarea></label><button class="primary">导入词条</button></form></section>'}
const cases=['Nom','Akk','Dat','Gen'];
const caseNames=['第一格','第四格','第三格','第二格'];
const rules=['句子的主语用第一格。','这里是动作直接涉及的人或物，用第四格。','mit 后面用第三格。','这里表示归属，修饰前面的名词，用第二格。'];
const definite=[['der','die','das','die'],['den','die','das','die'],['dem','der','dem','den'],['des','der','des','der']];
const endings=[['','e','','e'],['en','e','','e'],['em','er','em','en'],['es','er','es','er']];
const strong=[['er','e','es','e'],['en','e','es','e'],['em','er','em','en'],['en','er','en','er']];
const weakAdj=[['e','e','e','en'],['en','e','e','en'],['en','en','en','en'],['en','en','en','en']];
const pronouns=[['ich','du','er','sie','es','wir','ihr','sie'],['mich','dich','ihn','sie','es','uns','euch','sie'],['mir','dir','ihm','ihr','ihm','uns','euch','ihnen'],['meiner','deiner','seiner','ihrer','seiner','unser','euer','ihrer']];
const grammarGenders=['阳性','阴性','中性','复数'];
const mixedAdj=[['er','e','es','en'],['en','e','es','en'],['en','en','en','en'],['en','en','en','en']];
const grammarExamples=[
 ['Der Hund schläft.','那只狗在睡觉。','der Hund 是主语，用第一格。'],
 ['Ich sehe den Hund.','我看见那只狗。','sehen 的直接宾语用第四格。'],
 ['Ich spiele mit dem Hund.','我和那只狗玩。','mit 后面用第三格。'],
 ['Das ist das Spielzeug des Hundes.','这是那只狗的玩具。','des Hundes 说明玩具属于谁，用第二格。']
];
const connectorGroups=[
 ['并列连词','und（和）、aber（但是）、oder（或者）、denn（因为）、sondern（而是）','连词后接完整主句时，主句里的变位动词仍占第二位。sondern 通常接在前面的否定之后。',[
  ['Mama arbeitet, aber Papa hat frei.','妈妈上班，但爸爸休息。','aber 后是 Papa + hat。'],
  ['Ich bleibe zu Hause, denn es regnet.','我待在家，因为在下雨。','denn 后是 es + regnet。'],
  ['Ich trinke keinen Kaffee, sondern ich trinke Tee.','我不喝咖啡，我喝茶。','sondern 后是 ich + trinke。口语里可以简化成 sondern Tee。']
 ]],
 ['从属连词','weil / da（因为）、dass（……）、wenn（如果／当）、als（过去某一次当……时）、ob（是否）、obwohl（虽然）、damit（为了让）、bevor（在……之前）、bis（直到）、nachdem（在……之后）、während（在……期间）、seit / seitdem（自从）、sobald（一……就）、solange（只要／在……期间）','从句里的变位动词通常放到末尾。遇到情态动词，常见结构是“不定式 + 变位的情态动词”。',[
  ['Ich bleibe zu Hause, weil es regnet.','我待在家，因为在下雨。','regnet 在 weil 从句末尾。'],
  ['Mama freut sich, weil Papa nicht arbeiten muss.','妈妈很高兴，因为爸爸不用上班。','arbeiten 在前，变位的 muss 在最后。'],
  ['Wenn es regnet, bleibe ich zu Hause.','如果下雨，我就待在家。','整个 wenn 从句占主句第一位，后面立刻接 bleibe。'],
  ['Ich weiß nicht, ob Papa heute arbeitet.','我不知道爸爸今天是否上班。','arbeitet 放在 ob 从句末尾。']
 ]],
 ['连接副词','deshalb / deswegen / darum / daher（所以）、trotzdem / dennoch（尽管如此）、dann / danach（然后）、außerdem（此外）、sonst（否则）、also（所以）、jedoch（然而）','连接副词放在主句句首时占第一位，变位动词紧接着占第二位，主语通常随后。',[
  ['Es regnet. Deshalb bleibe ich zu Hause.','下雨了，所以我待在家。','Deshalb + bleibe + ich。'],
  ['Es regnet. Trotzdem gehe ich spazieren.','下雨了，但我还是去散步。','Trotzdem + gehe + ich。'],
  ['Ich esse zuerst. Danach gehe ich einkaufen.','我先吃饭，然后去购物。','Danach + gehe + ich。']
 ]],
 ['成对连接词','entweder … oder（要么……要么）、weder … noch（既不……也不）、sowohl … als auch（既……也……）、nicht nur … sondern auch（不仅……而且）、zwar … aber（虽然……但是）、je … desto / umso（越……越……）','这些结构常连接同类成分。je 这一边用从句语序，desto / umso 这一边用主句语序。',[
  ['Ich trinke entweder Tee oder Wasser.','我要么喝茶，要么喝水。','entweder … oder 连接两个宾语。'],
  ['Es ist zwar kalt, aber wir gehen raus.','虽然很冷，但我们还是出门。','aber 后是 wir + gehen。'],
  ['Je mehr ich übe, desto besser spreche ich Deutsch.','我练得越多，德语说得就越好。','übe 在 je 从句末尾。desto besser 后紧接 spreche。']
 ]]
];
function grammarTable(columns,rows,language='de'){
 return '<div class="grammar-table-wrap"><table class="grammar-table"><thead><tr>'+columns.map(c=>'<th scope="col">'+e(c)+'</th>').join('')+'</tr></thead><tbody>'+
 rows.map(([label,...cells])=>'<tr><th scope="row">'+e(label)+'</th>'+cells.map(value=>'<td lang="'+language+'"'+(language==='de'?voiceAttrs(value.replace(/^-/,' ')):'')+'>'+(language==='de'&&!value.startsWith('-')?tapText(value,'',false):e(value))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function grammarExample([de,zh,note]){
 return '<div class="grammar-example"><p lang="de"><b'+voiceAttrs(de)+'>'+tapText(de,zh)+'</b></p><p>'+e(zh)+'</p><p class="muted">'+e(note)+'</p>'+voiceButton(de,'朗读例句')+'</div>';
}
function grammarSection(title,content,open=false){
 return '<details class="panel grammar" data-voice-section'+(open?' open':'')+'><summary>'+e(title)+'</summary>'+content+'</details>';
}
function grammarGuide(){
 const caseOrder=[0,1,2,3];
 const caseTable=forms=>grammarTable(['格',...grammarGenders],caseOrder.map(i=>[cases[i],...forms[i]]));
 const stemTable=stem=>endings.map(row=>row.map(ending=>stem+ending));
 const indefinite=stemTable('ein').map(row=>[...row.slice(0,3),'—']);
 const personal=pronouns[0].map((p,i)=>[i===3?'sie（她）':i===7?'sie（他们）':p,...caseOrder.map(c=>pronouns[c][i])]);
 personal.push(['Sie（您）','Sie','Sie','Ihnen','Ihrer']);
 const weakNoun=grammarTable(['格','der Junge','das Kind','die Kinder'],[
  ['Nom','der Junge','das Kind','die Kinder'],['Akk','den Jungen','das Kind','die Kinder'],
  ['Dat','dem Jungen','dem Kind','den Kindern'],['Gen','des Jungen','des Kindes','der Kinder']
 ]);
 const wordOrder=connectorGroups.map(([title,words,rule,examples],i)=>grammarSection(title,
  '<p><b'+voiceAttrs(words.replace(/（[^）]*）/g,'').replaceAll('、',', ').replaceAll('/',', '))+'>'+e(words)+'</b></p><p>'+e(rule)+'</p><div class="stack">'+examples.map(grammarExample).join('')+'</div>',i===0));
 const showOrder = location.hash === '#grammar-order';
 const tabs = '<nav class="grid grammar-selector" aria-label="语法子模块">' +
   '<a class="secondary" href="#grammar-cases"' + (showOrder ? '' : ' aria-current="page"') + '>四格表</a>' +
   '<a class="secondary" href="#grammar-order"' + (showOrder ? ' aria-current="page"' : '') + '>连接词语序</a></nav>';
 if (showOrder) return '<section class="stack">' + tabs + '<h1>连接词语序</h1>' + wordOrder.join('') + '</section>';
 return '<section class="stack">' + tabs + '<h1>四格表</h1>' +
 grammarSection('四个格怎么用',grammarTable(['格','中文','常见用法'],[
  ['Nom','第一格','主语'],['Akk','第四格','直接宾语'],['Dat','第三格','间接宾语或 mit 等介词之后'],['Gen','第二格','所属关系']
 ],'zh-CN')+'<div class="stack">'+grammarExamples.map(grammarExample).join('')+'</div>',true)+
 grammarSection('定冠词 der / die / das',caseTable(definite),true)+
 grammarSection('不定冠词 ein / eine',caseTable(indefinite)+'<p>复数没有 ein 类不定冠词，如 <b lang="de">ein Kind → Kinder</b>。</p>')+
 grammarSection('否定冠词 kein',caseTable(stemTable('kein')))+
 grammarSection('物主冠词 mein / dein / sein …',caseTable(stemTable('mein'))+
  '<p>mein（我的）、dein（你的）、sein（他的／它的）、ihr（她的／他们的）、unser（我们的）、euer（你们的）、Ihr（您的）都用同一组词尾。euer 加词尾时通常变成 eur-，例如 <b lang="de">eure Mutter</b>、<b lang="de">euren Vater</b>。</p>')+
 grammarSection('人称代词 ich / mich / mir …',grammarTable(['人称',...cases],personal)+'<p>人称代词的第二格较少用于日常口语。</p>')+
 grammarSection('形容词词尾：强变化、弱变化、混合变化',
  '<p><b>无冠词（强变化）</b>，例如 <b lang="de">kaltes Wasser</b>。</p>'+caseTable(strong.map(row=>row.map(x=>'-'+x)))+
  '<p><b>定冠词后（弱变化）</b>，例如 <b lang="de">das kalte Wasser</b>。</p>'+caseTable(weakAdj.map(row=>row.map(x=>'-'+x)))+
  '<p><b>ein / kein / mein 类词后（混合变化）</b>，例如 <b lang="de">ein kaltes Getränk</b>。复数栏适用于 kein 和物主冠词。</p>'+caseTable(mixedAdj.map(row=>row.map(x=>'-'+x))))+
 grammarSection('名词词尾与第三格复数',weakNoun+
  '<p>弱变化阳性名词在第四、第三、第二格单数通常加 -n 或 -en。多数其他阳性和中性名词在第二格单数加 -s 或 -es。第三格复数通常加 -n，复数已有 -n 或 -s 时保留原样，例如 <b lang="de">mit den Frauen</b>、<b lang="de">mit den Autos</b>。</p>')+'</section>';
}
const pronounVerbs=['komme','kommst','kommt','kommt','kommt','kommen','kommt','kommen'];
const nounFrames=['% ist da.','Ich sehe %.','Das geht mit %.','Hier ist ein Foto %.'];
function declined(w,c,g){if(g===3)return c===2&&!/[ns]$/i.test(w.plural)?w.plural+'n':w.plural;if(c===0)return w.de;if(w.weak==='是'&&g===0){if(c===3&&w.genitive)return w.genitive;return w.de+(/e$/i.test(w.de)?'n':'en')}if(c===3&&(g===0||g===2)){if(w.genitive)return w.genitive;if(/(?:s|ß|x|z|tz)$/i.test(w.de))return w.de+'es';if(/(?:er|el|en|chen|lein)$/i.test(w.de))return w.de+'s';return w.de+'(e)s'}return w.de}
function caseQuestion(w,forced='',forcedKind=''){const c=forced?cases.indexOf(forced):pick([0,1,2,3]);const kinds=['定冠词','不定冠词','kein','物主代词','人称代词','形容词词尾','复数'];const kind=forcedKind||pick(w.plural?kinds:kinds.slice(0,-1));let g=nounArticles.indexOf(w.article),answer,options,prompt;
if(kind==='人称代词'){
  const p=pick([0,1,2,3,5,6,7]);answer=pronouns[c][p];
  const sentence=['___ '+pronounVerbs[p]+' gleich.','Ich sehe ___.','Ich spreche mit ___.','Wir gedenken ___.'][c];
  prompt=sentence+'（'+pronouns[0][p]+(p===3?'，单数':p===7?'，复数':'')+'）';
  options=[...pronouns.map(r=>r[p]),...pronouns[c]];
}else{
  if(kind==='复数'||(w.plural&&kind!=='不定冠词'&&Math.random()<.28))g=3;
  const n=declined(w,c,g);
  if(kind==='形容词词尾'){
    const mode=pick(g===3?['定冠词','kein','无冠词']:['定冠词','不定冠词','无冠词']);
    const det=mode==='定冠词'?definite[c][g]:mode==='不定冠词'?'ein'+endings[c][g]:mode==='kein'?'kein'+endings[c][g]:'';
    const pluralOrOblique=g===3||c>=2||(c===1&&g===0);
    answer=(mode==='定冠词'?weakAdj:mode==='无冠词'?strong:null)?.[c][g]??(pluralOrOblique?'en':c===0||c===1?strong[c][g]:'en');
    prompt=nounFrames[c].replace('%',[det,'neu___',n].filter(Boolean).join(' '));options=['e','en','er','es','em'];
  }else if(kind==='复数'){
    answer=n;prompt=nounFrames[c].replace('%',definite[c][3]+' ___')+'（复数）';
    options=[w.de,w.plural,w.plural+'n',w.plural+'en',w.plural.replace(/n$/,'')];
  }else{
    const stem=kind==='不定冠词'?'ein':kind==='kein'?'kein':'mein';
    answer=kind==='定冠词'?definite[c][g]:stem+endings[c][g];
    options=kind==='定冠词'?definite.flat():endings.flat().map(x=>stem+x);
    prompt=nounFrames[c].replace('%','___ '+n);
  }
}
let why=kind==='人称代词'&&c===3?'gedenken（纪念）支配第二格，第二格人称代词多见于正式表达。':rules[c];
if(kind==='形容词词尾')why+=' 词尾还取决于冠词类型、名词的性和单复数。';
if(kind==='复数'&&c===2)why+=' 第三格复数通常加 -n，词尾已有 -n 或 -s 时保持原形。';
return {mode:'case',w,prompt,label:kind+' · '+cases[c]+'（'+caseNames[c]+'）',group:cases[c],kind,answer,options:choices(answer,options),why:why+' 正确形式是 '+answer+'。'}}
function choices(answer,options,max=4){return shuffle([answer,...shuffle([...new Set(options.filter(x=>x&&x!==answer))]).slice(0,max-1)])}
function genderHint(w){const rulesByArticle={die:[['ung','-ung'],['heit','-heit'],['keit','-keit'],['schaft','-schaft'],['tion','-tion'],['tät','-tät'],['ei','-ei'],['e','-e（常见，有例外）']],das:[['chen','-chen'],['lein','-lein'],['ment','-ment（常见，有例外）']],der:[['ling','-ling'],['ismus','-ismus'],['or','-or（常见，有例外）']]};const match=rulesByArticle[w.article].find(([s])=>w.de.toLowerCase().endsWith(s));return match?'词尾 '+match[1]+' 的名词通常用 '+w.article+'。':'这个词没有可靠的常见词尾提示，请把 '+wordLabel(w)+' 一起记。'}
function mistakeEntries(){const found=new Map();for(const l of [...state.log].reverse()){if(!l.mode||l.mode==='review')continue;const key=[l.mode,l.id,l.group,l.kind].join('|');if(!found.has(key))found.set(key,l)}return [...found.values()].filter(l=>!l.ok&&state.words.some(w=>w.id===l.id))}
const eligible=(mode,w)=>mode==='gender'||mode==='case'?w.pos==='名词'&&nounArticles.includes(w.article):mode==='blank'?w.type!=='单词'&&w.de.trim().split(/\s+/).length>1:true;
function weighted(mode,items){const mistakes=mistakeEntries().filter(l=>l.mode===mode);const weights=items.map(w=>1+2*mistakes.filter(l=>l.id===w.id).length);let x=Math.random()*weights.reduce((a,b)=>a+b,0);return items.find((w,i)=>(x-=weights[i])<0);}
const practiceWords=mode=>state.words.filter(word=>eligible(mode,word));
function makeQuestion(mode,retry){const items=practiceWords(mode);const pool=items.length>1?items.filter(w=>w.id!==question?.w.id):items;const w=retry?items.find(w=>w.id===retry.id):weighted(mode,pool);if(!w)return null;
if(mode==='case')return caseQuestion(w,retry?.group,retry?.kind);
if(mode==='gender')return {mode,w,prompt:w.de,label:w.zh,group:w.article,answer:w.article,options:nounArticles,why:genderHint(w)};
if(mode==='blank'){const tokens=w.de.split(/\s+/),i=pick(tokens.map((_,index)=>index)),a=tokens[i].replace(/[.,!?;:]+$/,'');const bank=[...tokens,...state.words.filter(x=>x.id!==w.id).flatMap(x=>x.de.split(/\s+/)),'doch','heute','gern','schon','noch','nicht'].map(x=>x.replace(/[.,!?;:]+$/,'')).filter(x=>x.toLowerCase()!==a.toLowerCase());return {mode,w,prompt:tokens.map((t,j)=>i===j?'___'+t.slice(a.length):t).join(' '),label:w.zh,answer:a,options:choices(a,bank),why:w.de+' · '+w.zh}}
return {mode,w,label:'点击喇叭，听完可输入德语',answer:wordLabel(w),why:w.zh}}
function questionView(){if(!question)return '<section class="stack">'+heading(category[view]||'德语练习')+'<div class="panel">这个模式还没有可用的词条。</div>'+button('前往词库','library','primary')+'</section>';const q=question;const opt=q.options?.map((v,i)=>button(e(v),'answer:'+i,q.result?(v===q.answer?'ok':v===q.result.value?'bad':''):'')).join('');return '<section class="stack">'+heading(q.mode==='listen'?'德语听力':category[q.mode],q.retry?'mistakes':'back')+'<div class="panel card"><small>'+e(q.label)+'</small>'+(q.mode==='listen'?button('🔊 播放德语','speak-question'):'<strong lang="de">'+tapText(q.prompt,'',false)+'</strong>'+voiceButton(questionSpeech(q,false),'朗读题目'))+'</div>'+(q.result?'<div class="panel '+(q.result.ok?'ok':'bad')+'"><b>'+(q.result.reveal?'原文':q.result.ok?'答对了':'答错了')+' · '+tapText(q.answer,'',false)+'</b><p>'+e(q.why)+'</p>'+voiceButton(questionSpeech(q,true),'朗读答案')+'</div>':'')+(q.mode==='listen'&&!q.result?'<form class="stack" id="dictation"><label>听写<input name="answer" autocomplete="off" spellcheck="false" required></label><button class="primary">核对听写</button>'+button('显示原文','reveal')+'</form>':'')+(opt&&!q.result?'<div class="choices '+(q.mode==='gender'?'three':'')+'">'+opt+'</div>':'')+(q.result?button(q.retry?'返回错题本':'下一题',q.retry?'mistakes':'next','primary'):'')+'</section>'}
const correctionFields=[
 ['你的原句','original',true,500],['正确句','correct',true,500],
 ['中文意思','zh',false,500],['错因与用法','reason',false,2400],['相关例句','examples',false,2400]
];
let correctionEditId='';
function correctionPage(){
 const items=state.corrections||[];
 return '<section class="stack">'+heading('句子错题集')+
  button('＋ 添加纠错','edit-correction','primary')+
  (items.length?[...items].reverse().map(record=>'<details class="panel correction-card">'+
   '<summary lang="de">'+e(record.original)+'</summary>'+
   '<div class="stack correction-body">'+
   '<div class="row"><small>'+e(record.added)+'</small>'+button('编辑','edit-correction:'+record.id)+'</div>'+
   '<div class="correction-original"><h2>原句</h2><p lang="de">'+e(record.original)+'</p>'+
   (record.inferred?'<small>根据你提供的错误词形还原，可编辑。</small>':'')+'</div>'+
   '<div class="correction-correct"><h2>'+(record.comparison?'推荐表达':'正确句')+'</h2><p lang="de">'+tapText(record.correct,record.zh)+'</p>'+
   (record.zh?'<p>'+e(record.zh)+'</p>':'')+voiceButton(record.correct,'朗读正确句')+'</div>'+
   (record.reason?'<div><h2>'+(record.comparison?'语序对照':'错因与用法')+'</h2><p class="card-example">'+e(record.reason)+'</p></div>':'')+
   (record.examples?'<div><h2>相关例句</h2><p class="card-example">'+e(record.examples)+'</p></div>':'')+'</div></details>').join(''):
   '<div class="panel muted">添加你想回看的纠错记录。</div>')+'</section>';
}
function correctionEditor(){
 const record=(state.corrections||[]).find(item=>item.id===correctionEditId)||{};
 return '<section class="stack">'+heading(correctionEditId?'编辑纠错':'添加纠错','corrections')+
  '<form id="correction-form" class="stack">'+correctionFields.map(([label,key,required,max])=>
   '<label class="correction-field">'+label+'<textarea name="'+key+'" rows="'+(max>500?3:2)+'" maxlength="'+max+'"'+(required?' required':'')+
   (key==='original'||key==='correct'?' lang="de"':'')+'>'+e(record[key])+'</textarea></label>').join('')+
  '<button class="primary" type="submit">保存纠错</button></form></section>';
}
function normalizeCorrection(data){
 return Object.fromEntries(correctionFields.map(([,key,,max])=>[key,String(data[key]||'').trim().slice(0,max)]));
}
async function saveCorrection(data){
 const fields=normalizeCorrection(data);
 if(!fields.original||!fields.correct){toast('请填写原句和正确句。');return}
 const id=correctionEditId;
 if(await change(next=>{
  const items=next.corrections||=[];
  const record=items.find(item=>item.id===id);
  if(record){
   if(record.original!==fields.original)record.inferred=false;
   Object.assign(record,fields);
  }else items.push({...fields,id:uid(),added:day()});
 })){
  navigate('practice','corrections');
  toast('纠错已保存');
 }
}
function mistakes(){const items=mistakeEntries();return '<section class="stack">'+heading('练习错题')+button('查看句子错题集','corrections')+(items.length?items.map((l,i)=>{const w=state.words.find(w=>w.id===l.id);return '<div class="panel row word"><div><small>'+e([category[l.mode],l.group,l.kind].filter(Boolean).join(' · '))+'</small><div><b>'+e(l.mode==='gender'?w.de:w.zh)+'</b></div></div>'+button('重练','retry:'+i)+'</div>'}).join(''):'<div class="panel muted">错题会出现在这里，答对后自动移出。</div>')+'</section>'}
function stats(){const attempts=state.log.filter(l=>l.mode!=='review'),correct=attempts.filter(l=>l.ok).length;function breakdown(mode,keys){return keys.map(k=>{const n=attempts.filter(l=>l.mode===mode&&l.group===k&&!l.ok).length;return [k,n]}).sort((a,b)=>b[1]-a[1]).map(([k,n])=>'<div class="row"><span>'+k+'</span><b>'+n+' 次</b></div>').join('')}return '<section class="stack"><h1>学习统计</h1><div class="hero"><small>练习正确率</small><strong>'+(attempts.length?Math.round(correct/attempts.length*100)+'%':'—')+'</strong><small>答对 '+correct+' / '+attempts.length+' 题</small></div>'+heat()+'<div class="grid"><div class="panel stack"><h2>冠词错题</h2>'+breakdown('gender',nounArticles)+'</div><div class="panel stack"><h2>变格错题</h2>'+breakdown('case',cases)+'</div></div>'+button('查看错题本','mistakes','primary')+'</section>'}
function render(top=true){nav.innerHTML=Object.entries(pageLabels).map(([k,v],i)=>'<button type="button" data-act="nav:'+k+'" '+(page===k?'aria-current="page"':'')+'><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+iconPaths[i]+'"/></svg>'+v+'</button>').join('');app.innerHTML=view==='review'?reviewCard():view==='review-list'?reviewQueue():view==='editor'?editor():view==='paste-words'?pasteWordsPage():view==='compounds'?compoundGuide():view==='batch'?batchForm():view==='mistakes'?mistakes():view==='corrections'?correctionPage():view==='correction-editor'?correctionEditor():view==='grammar'?grammarGuide():view==='flip'?'<section class="stack">'+heading('翻转卡片')+button('德语 → 中文','flip-de','primary')+button('中文 → 德语','flip-zh','primary')+'</section>':category[view]?questionView():({home,practice,library,stats}[page])();if(top)window.scrollTo(0,0);if(view==='review-list')updateQueueSelection();if(page==='library'&&!view)updateLibrarySelection();syncAutoVoice()}
function navigate(p,v=''){page=p;view=v;render()}
function start(training=false,reverse=false,selection=null){const words=selection??(training?shuffle(practiceWords('flip')):due());if(!words.length){toast(training?'请先添加词条':'今天暂时没有待复习词条');return}session={ids:words.map(w=>w.id),training,reverse,flipped:false,done:0,returnView:selection?'review-list':''};view='review';render()}
async function grade(g){if(busy||view!=='review')return;const id=session.ids[0];if(!id)return;const active=session;if(!await change(s=>{const w=s.words.find(w=>w.id===id);if(!active.training)schedule(w,g);s.log.push({id,day:day(),mode:'review',ok:g>=2})}))return;active.ids.shift();if(!active.training){for(const selection of Object.values(reviewSelections))selection.delete(id)}active.done++;active.flipped=false;if(session===active&&view==='review')render(false)}
let autoVoice=false;
try{autoVoice=localStorage.getItem('pocket-auto-voice')==='on'}catch{}
const voiceToggle=document.querySelector('#voice-toggle');
let spokenTarget='', currentUtterance=null;
function paintVoiceToggle(){
 voiceToggle.setAttribute('aria-pressed',String(autoVoice));
 voiceToggle.textContent='合成朗读：'+(autoVoice?'开':'关');
}
function stopVoice(){
 currentUtterance=null;
 window.speechSynthesis?.cancel();
}
function speak(text,manual=false){
 const value=text?.trim();
 if(!value||(!autoVoice&&!manual))return;
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){if(manual)toast('此浏览器无法朗读');return}
 stopVoice();
 const utterance=new SpeechSynthesisUtterance(value);
 currentUtterance=utterance;
 utterance.lang='de-DE';
 utterance.rate=.83;
 const germanVoices=speechSynthesis.getVoices().filter(voice=>/^de(?:[-_]|$)/i.test(voice.lang));
 const voice=germanVoices.find(voice=>voice.localService&&/^de[-_]de$/i.test(voice.lang))||
  germanVoices.find(voice=>/^de[-_]de$/i.test(voice.lang))||germanVoices.find(voice=>voice.localService)||germanVoices[0];
 if(voice)utterance.voice=voice;
 utterance.onend=()=>{if(currentUtterance===utterance)currentUtterance=null};
 utterance.onerror=event=>{
  if(currentUtterance!==utterance)return;
  currentUtterance=null;
  if(event.error==='not-allowed'&&!manual)toast('轻点「朗读」开启声音');
  else if(!['interrupted','canceled'].includes(event.error)&&(manual||event.error!=='not-allowed'))toast('朗读暂不可用，请检查手机的德语语音');
 };
 speechSynthesis.speak(utterance);
}
function spokenParts(...parts){
 return parts.filter(Boolean).map(part=>/[.!?]$/.test(part)?part:part+'.').join(' ');
}
function questionSpeech(q,solved){
 if(q.mode==='listen')return q.answer;
 if(solved&&q.mode==='gender')return wordLabel(q.w);
 if(solved&&q.mode==='blank')return q.w.de;
 const sentence=q.prompt.split('（')[0];
 if(solved)return sentence.replace('___',q.answer).replace(/\.\s*$/,'')+'.';
 return sentence.replace('___',' … ');
}
function syncAutoVoice(force=false){
 let target='',value='';
 if(view==='review'&&session?.ids.length){
  const w=state.words.find(word=>word.id===session.ids[0]);
  if(w){
   target='card:'+w.id+':'+session.flipped;
   if(!session.reverse||session.flipped)value=session.flipped
    ?spokenParts(session.reverse?wordLabel(w):'',w.exDe)
    :wordLabel(w);
  }
 }else if(category[view]&&question){
  target=question;
  if(question.result)target=question.result;
  value=questionSpeech(question,Boolean(question.result));
 }
 if(!force&&target===spokenTarget)return;
 spokenTarget=target;
 if(value&&autoVoice)speak(value);
 else stopVoice();
}
const compare=s=>s.normalize('NFC').trim().toLowerCase().replace(/[.!?,;:]/g,'').replace(/\s+/g,' ');
async function answer(value,reveal=false){const q=question;if(!q||q.result||busy)return;const ok=compare(value)===compare(q.answer);if(!reveal&&!await change(s=>s.log.push({id:q.w.id,day:day(),mode:q.mode,group:q.group||'',kind:q.kind||'',ok})))return;q.result={ok,value,reveal};if(question===q)render(false)}
const initial=(w)=>({type:'单词',pos:'普通',...w,id:uid(),added:w.added||day(),due:day(),reps:0,ease:2.5,interval:0});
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
const entryKey=value=>value.trim().replace(/^(der|die|das)\s+/i,'').toLocaleLowerCase('de');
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
function loadStudyState(){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('app','readwrite');
  const store=tx.objectStore('app');
  const saved=store.get('state');
  let next;
  saved.onsuccess=()=>{next=saved.result||state};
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
const samples=[{de:'Tisch',zh:'桌子',article:'der',plural:'Tische',genitive:'Tisches',pos:'名词'},{de:'Mütze',zh:'帽子',article:'die',plural:'Mützen',pos:'名词'},{de:'Zimmer',zh:'房间',article:'das',plural:'Zimmer',genitive:'Zimmers',pos:'名词'},{de:'Junge',zh:'男孩',article:'der',plural:'Jungen',weak:'是',pos:'名词'},{de:'Hör auf zu grinsen.',zh:'别再咧嘴笑了。',type:'预制语块'},{de:'Papa hat heute frei.',zh:'爸爸今天休息。',type:'句型'}];
const tapDialog=document.querySelector('#tap-dialog');
const tapForm=document.querySelector('#tap-entry');
document.querySelector('#tap-pos-details').innerHTML=posDetailsEditor({},'tap-');
const tapStatus=document.querySelector('#tap-status');
const tapLookup=document.querySelector('#tap-lookup');
const tapDictionarySource=document.querySelector('#tap-dictionary-source');
function showLookupResult(entry,word){
 const dictionary=entry.source==='wiktionary';
 const hasGrammar=Boolean(entry.pos||entry.article||entry.inf);
 tapDictionarySource.hidden=!dictionary;
 if(dictionary)tapDictionarySource.href='https://zh.wiktionary.org/wiki/'+encodeURIComponent(entry.de||word);
 tapLookup.textContent=entry.zh
  ?(dictionary?'已填入词典释义。':entry.source==='translation'?'已填入参考译义。':'已填入词义。')+(hasGrammar?'也已填入查到的语法资料。':'')+'可保存或修改。'
  :hasGrammar?'已找到部分语法资料，请补充中文释义。'
  :entry.unavailable?'在线翻译暂未返回结果，可以先填写中文释义。':'词典没有收录这个词或词组，可手动填写。';
}
const wordLookupCache=new Map();
const requestStems=new Map(Object.entries({
 bin:'sein', bist:'sein', ist:'sein', sind:'sein', seid:'sein',
 habe:'haben', hast:'haben', hat:'haben', habt:'haben',
 gehe:'gehen', gehst:'gehen', geht:'gehen', ging:'gehen',
 gewinne:'gewinnen', gewinnst:'gewinnen', gewinnt:'gewinnen', gewann:'gewinnen', gewonnen:'gewinnen',
 fährt:'fahren', fährst:'fahren', kann:'können', kannst:'können', könnt:'können',
 muss:'müssen', musst:'müssen', müsst:'müssen', möchte:'möchten', möchtest:'möchten',
 liest:'lesen', isst:'essen', sieht:'sehen', siehst:'sehen',
 spricht:'sprechen', sprichst:'sprechen', schläft:'schlafen', schläfst:'schlafen',
 kommt:'kommen', kommst:'kommen', arbeitet:'arbeiten', arbeitest:'arbeiten',
 kauft:'kaufen', kaufst:'kaufen', wartet:'warten', regnet:'regnen',
 spielt:'spielen', lernt:'lernen', wohnt:'wohnen', trinkt:'trinken'
}));
let tapLookupRequest=null;
function getLocalWord(word){
 const list=typeof commonGermanWords==='undefined'?new Map():commonGermanWords;
 const saved=state.words.find(w=>w.de===word||wordLabel(w)===word);
 const grammar=typeof commonGrammarWord==='function'?commonGrammarWord(word):null;
 if(grammar&&(!saved||saved.pos==='普通'||saved.pos===grammar.pos)){
  return {...grammar,...Object.fromEntries(Object.entries(saved||{}).filter(([key,value])=>key!=='pos'&&value))};
 }
 if(saved){
  const w=wordWithVerbForms(saved);
  const {de,zh,article,plural,inf,present,preterite,participle,aux}=w;
  return {de,zh,article,plural,inf,present,preterite,participle,aux,verbExamples:examplesForVerb(w),pos:w.pos==='普通'?'':w.pos,...Object.fromEntries(posDetailKeys.map(key=>[key,w[key]]))};
 }
 const exact=list.get(word);
 const lower=word.toLocaleLowerCase('de');
 const localVerbs=typeof commonGermanVerbs==='undefined'?null:commonGermanVerbs;
 const stem=requestStems.get(lower);
 const base=localVerbs?.get(word)||localVerbs?.get(stem)||(!exact&&(typeof commonVerbWord==='function')?commonVerbWord(lower):null);
 if(base&&!exact?.article)return {...(exact||list.get(base.inf)||{}),de:base.inf,...base,verbExamples:examplesForVerb(base)};
 if(exact)return exact;
 if(stem&&list.has(stem))return list.get(stem);
 if(word!==lower&&list.has(lower))return list.get(lower);
 const plurals=[...list.values()].filter(w=>w.plural.split('、').includes(word));
 return plurals.length===1?plurals[0]:null;
}
function fillTapFields(entry,word){
 const fields=tapForm.elements;
 if(fields.de.value!==word)return false;
 if(entry.de&&fields.de.value===word)fields.de.value=entry.de;
 if(!fields.zh.value&&entry.zh)fields.zh.value=entry.zh;
 if(fields.tapPos.value==='普通'){
  const pos=entry.article?'名词':entry.inf?'动词':entry.pos;
  if(partsOfSpeech.includes(pos))fields.tapPos.value=pos;
 }
 if(fields.tapPos.value==='名词'){
  if(!fields.article.value&&nounArticles.includes(entry.article))fields.article.value=entry.article;
  if(!fields.plural.value&&entry.plural)fields.plural.value=entry.plural;
 }
 const special=editablePosDetails.find(detail=>detail.pos===fields.tapPos.value);
 if(special){
  for(const [,key] of special.fields)if(!fields[key].value&&entry[key])fields[key].value=entry[key];
  togglePosDetails(tapForm,fields.tapPos.value,'tap-');
 }
 if(fields.tapPos.value==='动词'&&entry.inf){
  for(const [,key] of verbFormFields)if(!fields[key].value&&entry[key])fields[key].value=entry[key];
  if(!fields.verbExamples.value)fields.verbExamples.value=examplesForVerb(entry);
  document.querySelector('#tap-verb').open=true;
 }
 return true;
}
function hasCompleteGrammar(entry){
 if(entry.article&&entry.plural)return true;
 if(entry.inf&&entry.participle&&entry.verbExamples)return true;
 if(entry.pos==='形容词'&&entry.comparative&&entry.superlative)return true;
 return entry.pos==='介词'&&Boolean(entry.prepCase);
}
async function completeTapLookup(word){
 tapLookupRequest?.abort();
 tapLookupRequest=null;
 tapDictionarySource.hidden=true;
 const local=getLocalWord(word);
 if(local?.zh&&hasCompleteGrammar(local)){
  fillTapFields(local,word);
  tapLookup.textContent='已填入词义和语法资料，可以保存或修改。';
  return;
 }
 const cached=wordLookupCache.get(word);
 if(cached){
  fillTapFields(cached,word);
  showLookupResult(cached,word);
  return;
 }
 if(local)fillTapFields(local,word);
 if(new TextEncoder().encode(word).length>400){
  tapLookup.textContent='这段文本较长，请填写中文释义。';
  return;
 }
 const fields=tapForm.elements;
 const controller=new AbortController();
 tapLookupRequest=controller;
 let expected=fields.de.value;
 const active=()=>!controller.signal.aborted&&tapLookupRequest===controller&&tapDialog.open;
 const valid=()=>active()&&fields.de.value===expected;
 tapLookup.textContent=local?'已填入现有资料，正在查找其余信息…':'正在查词…';
 try{
  const remote=await lookupDictionary(word);
  if(!valid()){if(active())tapLookup.textContent='';return}
  const entry={...remote,...Object.fromEntries(Object.entries(local||{}).filter(([key,value])=>key!=='de'&&value))};
  entry.de=remote.de||local?.de||word;
  fillTapFields(entry,expected);
  expected=fields.de.value;
  if(entry.zh||entry.pos||entry.article||entry.inf)wordLookupCache.set(word,entry);
  showLookupResult(entry,word);
 }catch{
  if(active())tapLookup.textContent='未能补齐资料，已找到的内容已保留。';
 }
}
function openTapEntry(text,example='',translation='',type='单词'){
 tapForm.reset();
 tapForm.elements.exDe.value=example;
 tapForm.elements.exZh.value=translation;
 document.querySelector('#tap-verb').open=false;
 togglePosDetails(tapForm,'普通','tap-');
 tapForm.elements.de.value=text;
 tapForm.elements.type.value=type;
 document.querySelector('#tap-type-label').hidden=type==='单词';
 tapStatus.textContent='';
 tapDialog.showModal();
 speak(text);
 completeTapLookup(text);
}
function openTapWord(token){
 const source=token.closest('.tap-source');
 openTapEntry(token.dataset.word,source.dataset.example,source.dataset.translation);
}
const pastedText={draft:'',text:'',words:[],mode:'word',selected:new Set()};
const pastedWordPattern=/\p{L}[\p{L}\p{M}]*(?:[’'-]\p{L}[\p{L}\p{M}]*)*/gu;
function parsePastedWords(text){
 return [...text.matchAll(pastedWordPattern)].map(match=>({
  start:match.index,end:match.index+match[0].length,text:match[0]
 }));
}
function pasteWordsPage(){
 return '<section class="stack">'+heading('从文本取词','library')+
 '<form id="paste-words-form" class="stack"><label>粘贴德语文本<textarea name="text" id="paste-input" rows="4" maxlength="12000" required placeholder="在这里长按粘贴">'+e(pastedText.draft)+'</textarea></label>'+
 '<button type="submit" class="primary">开始选词</button></form><div id="paste-result" class="stack">'+pastedWordsResult()+'</div></section>';
}
function pastedWordsResult(){
 if(!pastedText.words.length)return '';
 let copy='',offset=0;
 pastedText.words.forEach((word,index)=>{
  copy+=e(pastedText.text.slice(offset,word.start))+'<button type="button" class="tap-token" data-act="paste-token:'+index+'">'+e(word.text)+'</button>';
  offset=word.end;
 });
 copy+=e(pastedText.text.slice(offset));
 return '<div class="grid paste-modes"><button type="button" data-act="paste-mode:word">单词</button><button type="button" data-act="paste-mode:phrase">词组</button></div>'+
 '<div class="panel paste-copy" lang="de">'+copy+'</div>'+
 '<div class="panel stack paste-actions"><small id="paste-hint" aria-live="polite"></small><strong id="paste-preview" lang="de" hidden></strong>'+
 '<div class="grid" id="paste-phrase-actions" hidden><button type="button" data-act="paste-clear">重选</button><button type="button" class="primary" data-act="paste-add">加入词库</button></div></div>';
}
function selectedPastePhrase(){
 const indices=[...pastedText.selected].sort((a,b)=>a-b);
 if(!indices.length)return null;
 const words=indices.map(index=>pastedText.words[index]);
 return {start:words[0].start,end:words.at(-1).end,count:words.length,text:words.map(word=>word.text).join(' ')};
}
function updatePasteSelection(){
 const result=document.querySelector('#paste-result');
 if(!result||!pastedText.words.length)return;
 const {mode,selected}=pastedText;
 const phrase=selectedPastePhrase();
 result.querySelectorAll('[data-act^="paste-mode:"]').forEach(node=>node.setAttribute('aria-pressed',String(node.dataset.act==='paste-mode:'+mode)));
 result.querySelectorAll('[data-act^="paste-token:"]').forEach((node,index)=>{
  if(mode==='word')node.removeAttribute('aria-pressed');
  else node.setAttribute('aria-pressed',String(selected.has(index)));
 });
 result.querySelector('#paste-hint').textContent=mode==='word'?'点一个单词，把它加入词库。':
  !phrase?'点选想保存的词，词之间可以有间隔。':
  phrase.count===1?'已选 1 个词。再点一个词组成词组。':'已选 '+phrase.count+' 个词。再点已选的词可取消。';
 const preview=result.querySelector('#paste-preview');
 preview.textContent=phrase?.text||'';
 preview.hidden=!phrase;
 result.querySelector('#paste-phrase-actions').hidden=!phrase||phrase.count<2;
}
function pastedExample(start,end){
 if(!Intl.Segmenter)return '';
 const sentence=new Intl.Segmenter('de',{granularity:'sentence'}).segment(pastedText.text).containing(start);
 const value=sentence?.segment.trim()||'';
 return sentence&&end<=sentence.index+sentence.segment.length&&value.length<=800?value:'';
}
function pickPasteWord(index){
 const word=pastedText.words[index];
 if(!word)return;
 if(pastedText.mode==='word'){
  openTapEntry(word.text,pastedExample(word.start,word.end));
  return;
 }
 if(pastedText.selected.has(index))pastedText.selected.delete(index);
 else pastedText.selected.add(index);
 updatePasteSelection();
}
function addPastedPhrase(){
 const phrase=selectedPastePhrase();
 if(!phrase||phrase.count<2)return;
 if(phrase.text.length>500){toast('这次选得太长，请选 500 字符以内。');return}
 openTapEntry(phrase.text,pastedExample(phrase.start,phrase.end),'','词组');
}
function previewPastedText(text){
 const words=parsePastedWords(text);
 if(!words.length){toast('请粘贴包含德语单词的文本。');return}
 Object.assign(pastedText,{text,draft:text,words});
 pastedText.selected.clear();
 document.querySelector('#paste-result').innerHTML=pastedWordsResult();
 updatePasteSelection();
 document.querySelector('#paste-result').scrollIntoView({block:'start'});
}
tapDialog.addEventListener('close',()=>{if(!tapDialog.open)tapLookupRequest?.abort()});
async function saveTappedWord(data){
 const {tapPos,...fields}=data;
 const pos=partsOfSpeech.includes(tapPos)&&tapPos!=='普通'?tapPos:data.article?'名词':'普通';
 const w=normalize({...fields,type:types.includes(data.type)?data.type:'单词',pos});
 if(!w.de||!w.zh){tapStatus.textContent='请填写德语和中文释义。';return}
 const key=w.type==='单词'?entryKey:entry=>entry.trim().replace(/\s+/g,' ').toLocaleLowerCase('de');
 if(state.words.some(old=>key(old.de)===key(w.de))){
  tapStatus.textContent='词库已收录这个词。可修改上面的德语，再保存另一个词条。';
  return;
 }
 if(await change(next=>next.words.push(initial(w)))){
  tapDialog.close();
  if(page==='library'&&!view)render(false);
  toast('已加入词库');
 }
}
const editorVerbFill=new WeakMap();
function applyEditorVerb(form,entry){
 const fields=form.elements;
 const generated=editorVerbFill.get(form)||new Map();
 const values=[...verbFormFields.map(([,key])=>[key,entry[key]]),['zh',entry.zh],['verbExamples',examplesForVerb(entry)]];
 for(const [key,value] of values){
  if(!fields[key].value&&value){
   fields[key].value=value;
   generated.set(key,value);
  }
 }
 if(fields.pos.value==='普通'){
  fields.pos.value='动词';
  generated.set('pos','动词');
 }
 editorVerbFill.set(form,generated);
 form.querySelector('#verb').open=true;
 form.querySelector('#editor-verb-status').textContent=examplesForVerb(entry)
  ?'已填入查到的动词形式和例句。':'已填入查到的动词形式。';
}
function autoFillEditorVerb(form){
 const fields=form.elements;
 const generated=editorVerbFill.get(form);
 for(const [key,value] of generated||[]){
  if(fields[key].value===value)fields[key].value=key==='pos'?'普通':'';
 }
 generated?.clear();
 if(fields.type.value!=='单词'||!['普通','动词'].includes(fields.pos.value))return;
 const word=fields.de.value.trim();
 const entry=getLocalWord(word);
 if(entry?.inf)applyEditorVerb(form,entry);
 else form.querySelector('#editor-verb-status').textContent='';
}
async function fillEditorVerb(form=document.querySelector('#entry')){
 const fields=form.elements;
 const status=form.querySelector('#editor-verb-status');
 const word=(fields.inf.value||fields.de.value).trim();
 const originalGerman=fields.de.value;
 if(!word){status.textContent='请先填一个德语动词。';return}
 status.textContent='正在查动词形式…';
 try{
  let entry=getLocalWord(word);
  if(!entry?.participle||!examplesForVerb(entry)){
   entry={...await lookupDictionary(word),...Object.fromEntries(Object.entries(entry||{}).filter(([,value])=>value))};
  }
  if(!form.isConnected||fields.de.value!==originalGerman||!['普通','动词'].includes(fields.pos.value)||(fields.inf.value||fields.de.value).trim()!==word)return;
  if(!entry?.inf){status.textContent='词典未收录该动词的形式，可以手动填写。';return}
  applyEditorVerb(form,entry);
 }catch{
  status.textContent='暂时无法查询，可以手动填写。';
 }
}
function archiveStoredCards(next,ids){
 const cleared=new Map((next.clearedWords||[]).map(word=>[word.id,word]));
 next.words=next.words.filter(word=>{
  if(!ids.has(word.id))return true;
  cleared.set(word.id,word);
  return false;
 });
 next.clearedWords=[...cleared.values()];
}
function restoreStoredCards(next){
 const active=new Set(next.words.map(word=>word.id));
 next.words.push(...(next.clearedWords||[]).filter(word=>!active.has(word.id)));
 delete next.clearedWords;
}
const deleteDialog=document.querySelector('#delete-dialog');
let pendingCardRemoval=null;
function showCardRemoval(clearAll){
 const words=clearAll?state.words:state.words.filter(word=>librarySelection.has(word.id));
 if(!words.length||busy)return;
 pendingCardRemoval={ids:new Set(words.map(word=>word.id)),clearAll};
 document.querySelector('#delete-title').textContent=clearAll?'清空词库':'删除选中的词卡';
 document.querySelector('#delete-message').textContent='将'+(clearAll?'清空':'删除')+' '+words.length+' 张词卡，可在词库恢复。';
 document.querySelector('#delete-preview').innerHTML=words.slice(0,5).map(word=>'<li lang="de">'+e(wordLabel(word))+'</li>').join('')+
  (words.length>5?'<li>另有 '+(words.length-5)+' 张</li>':'');
 document.querySelector('#delete-commit').textContent=clearAll?'确认清空':'确认删除';
 document.querySelector('#delete-status').textContent='';
 deleteDialog.showModal();
}
function resetLibraryAfterArchive(){
 session=null;
 question=null;
 search='';
 selectingLibraryCards=false;
 librarySelection.clear();
 for(const selection of Object.values(reviewSelections))selection.clear();
 navigate('library');
}
async function commitCardRemoval(){
 if(!pendingCardRemoval||busy)return;
 const request=pendingCardRemoval;
 const confirmButton=document.querySelector('#delete-commit');
 const cancelButton=document.querySelector('#delete-cancel');
 confirmButton.disabled=cancelButton.disabled=true;
 const saved=await change(next=>archiveStoredCards(next,request.ids));
 confirmButton.disabled=cancelButton.disabled=false;
 if(!saved){
  document.querySelector('#delete-status').textContent='保存失败，请重试。';
  return;
 }
 pendingCardRemoval=null;
 deleteDialog.close();
 resetLibraryAfterArchive();
 toast(request.clearAll?'词库已清空':'已删除 '+request.ids.size+' 张词卡');
}
async function restoreArchivedCards(){
 if(busy||!state.clearedWords?.length)return;
 if(await change(restoreStoredCards)){
  resetLibraryAfterArchive();
  toast('词卡已恢复');
 }
}
document.addEventListener('click',async evt=>{const btn=evt.target.closest('[data-act]');if(!btn){
 const section=evt.target.closest('details[data-voice-section] > summary')?.parentElement;
 if(section&&autoVoice){
  if(section.open)stopVoice();
  else{
   const first=section.querySelector('[data-voice-text]');
   if(first)speak(first.dataset.voiceText);
  }
  return;
 }
 const item=evt.target.closest('[data-voice-text], .grammar [lang="de"], .compound-entry b[lang="de"], .compound-entry h2[lang="de"]');
 if(item)speak(item.dataset.voiceText||item.textContent,true);
 return;
}const [a,b]=btn.dataset.act.split(':');
if(a==='paste-words'){
 navigate('library','paste-words');
 updatePasteSelection();
 return;
}
if(a==='paste-token')return pickPasteWord(Number(b));
if(a==='paste-mode'||a==='paste-clear'){
 if(a==='paste-mode')pastedText.mode=b;
 pastedText.selected.clear();
 return updatePasteSelection();
}
if(a==='paste-add')return addPastedPhrase();
if(a==='editor-verb-lookup')return fillEditorVerb();
if(a==='tap-word')return openTapWord(btn);
if(a==='lookup'){
 const query=document.querySelector('#search').value.trim();
 if(!query){document.querySelector('#search').focus();toast('输入要查的德语词条');return}
 if(query.length>200){toast('请输入较短的德语词条');return}
 return openTapEntry(query);
}
if(a==='tap-close')return tapDialog.close();
if(a==='tap-speak')return speak(tapForm.elements.de.value,true);
if(a==='corrections')return navigate('practice','corrections');
if(a==='edit-correction'){
 correctionEditId=b||'';
 return navigate('practice','correction-editor');
}
if(a==='toggle-voice'){
 autoVoice=!autoVoice;
 try{localStorage.setItem('pocket-auto-voice',autoVoice?'on':'off')}catch{}
 paintVoiceToggle();
 if(autoVoice)syncAutoVoice(true);else stopVoice();
 return;
}
if(a==='speak-text')return speak(btn.dataset.voiceText,true);
if(a==='grammar'){location.hash='grammar-cases';return;}
if(a==='nav')return navigate(b);
if(a==='back')return navigate(page,view==='review'?session?.returnView:'');
if(a==='library')return navigate('library');
if(a==='add'||a==='edit'){editId=b||'';return navigate('library','editor')}
if(a==='compounds')return navigate('library','compounds');
if(a==='batch')return navigate('library','batch');
if(a==='review-list'){
 reviewListDay=Object.hasOwn(reviewSelections,b)?b:'today';
 return navigate('home','review-list');
}
if(a==='review-select-all'){
 const pool=reviewListWords(),selected=reviewSelections[reviewListDay];
 const clear=pool.every(w=>selected.has(w.id));
 for(const word of pool){if(clear)selected.delete(word.id);else selected.add(word.id)}
 for(const box of app.querySelectorAll('input[name="reviewCard"]'))box.checked=selected.has(box.value);
 return updateQueueSelection();
}
if(a==='review-selected'){
 const words=reviewListWords().filter(w=>reviewSelections[reviewListDay].has(w.id));
 if(words.length)return start(false,false,words);
 return updateQueueSelection();
}
if(a==='review')return start();
if(a==='flip'&&view==='review'){session.flipped=!session.flipped;return render(false)}
if(a==='flip-de'||a==='flip-zh')return start(true,a==='flip-zh');
if(a==='grade')return grade(Number(b));
if(a==='speak-card'){const w=state.words.find(w=>w.id===session.ids[0]);if(w)speak(spokenParts(wordLabel(w),session.flipped?w.exDe:''),true);return}
if(a==='speak-question')return speak(question.answer,true);
if(a==='reveal')return answer('',true);
if(a==='answer')return answer(question.options[Number(b)]);
if(a==='retry'){const l=mistakeEntries()[Number(b)];if(l){question=makeQuestion(l.mode,l);if(question)question.retry=true;return navigate('practice',l.mode)}return}
if(a==='next'){question=makeQuestion(view);return render()}
if(a==='flip'||a==='mistakes')return navigate('practice',a);
if(category[a]){question=makeQuestion(a);return navigate('practice',a)}
if(a==='seed'){if(await change(s=>{s.words.push(...samples.filter(w=>!s.words.some(x=>wordLabel(x)===wordLabel(w))).map(initial))})){render();toast('已添加示例')}return}
if(a==='toggle-library-selection'){
 selectingLibraryCards=!selectingLibraryCards;
 librarySelection.clear();
 render(false);
 return updateLibrarySelection();
}
if(a==='select-filtered-cards'){
 const visible=filteredLibraryWords();
 const clear=visible.every(word=>librarySelection.has(word.id));
 for(const word of visible){if(clear)librarySelection.delete(word.id);else librarySelection.add(word.id)}
 for(const box of app.querySelectorAll('input[name="libraryCard"]'))box.checked=librarySelection.has(box.value);
 return updateLibrarySelection();
}
if(a==='clear-cards'||a==='delete-picked-cards')return showCardRemoval(a==='clear-cards');
if(a==='cancel-delete-cards'){
 if(!busy){pendingCardRemoval=null;deleteDialog.close()}
 return;
}
if(a==='commit-delete-cards')return commitCardRemoval();
if(a==='restore-cleared')return restoreArchivedCards();
if(a==='export'){const {clearedWords,...backup}=state;const url=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='deutsch-'+day()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);return}
if(a==='import')document.querySelector('#backup').click();
});
document.addEventListener('submit',async evt=>{evt.preventDefault();const form=evt.target,data=Object.fromEntries(new FormData(form));
if(form.id==='paste-words-form')return previewPastedText(data.text.trim());
if(form.id==='tap-entry')return saveTappedWord(data);
if(form.id==='correction-form')return saveCorrection(data);
if(form.id==='dictation')return answer(data.answer);
if(form.id==='entry'){
 const w=normalize(data);if(!w.de||!w.zh){toast('请填写德语和中文');return}
 if(w.pos==='名词'&&!w.article){toast('请选择名词冠词');return}
 const id=editId;if(await change(s=>{if(id){const index=s.words.findIndex(x=>x.id===id);s.words[index]={...s.words[index],...w}}else s.words.push(initial(w))})){if(!id){render(false);document.querySelector('[name=de]')?.focus()}toast('词条已保存')}return;
}
if(form.id==='batch'){const lines=data.lines.split(/\r?\n/).map((s,i)=>[s.trim(),i+1]).filter(([s])=>s);let added=[];
for(const [line,i] of lines){const [de,zh,plural='',...extra]=line.split('|').map(x=>x.trim());if(!de||!zh||extra.length){toast('第 '+i+' 行格式有误，请检查');return}const type=/^(der|die|das)\s+\S+$/i.test(de)||!de.includes(' ')?'单词':'短语';added.push(initial(normalize({de,zh,plural,type,pos:'普通'})))}
if(!added.length){toast('请输入至少一条词条');return}
if(await change(s=>s.words.push(...added))){form.reset();toast('已导入 '+added.length+' 条')}
}});
document.addEventListener('input',evt=>{
 if(evt.target.form?.id==='entry'){
  if(evt.target.name==='de')autoFillEditorVerb(evt.target.form);
  else editorVerbFill.get(evt.target.form)?.delete(evt.target.name);
 }
 if(evt.target.id==='paste-input')pastedText.draft=evt.target.value;if(evt.target.id==='search'){search=evt.target.value;document.querySelector('#wordlist').innerHTML=rows();updateLibrarySelection()}});
document.addEventListener('change',evt=>{if(evt.target.name==='libraryCard'){
 if(evt.target.checked)librarySelection.add(evt.target.value);else librarySelection.delete(evt.target.value);
 return updateLibrarySelection();
}if(evt.target.id==='review-added-day'){
 const date=evt.target.value;
 if(!validDate(date)||date>day()){evt.target.value=reviewAddedDay||day();return}
 reviewAddedDay=date;
 reviewSelections.new.clear();
 return render(false);
}if(evt.target.name==='reviewCard'){
 const selected=reviewSelections[reviewListDay];
 if(evt.target.checked)selected.add(evt.target.value);else selected.delete(evt.target.value);
 return updateQueueSelection();
}if(evt.target.name==='tapPos'){document.querySelector('#tap-verb').open=evt.target.value==='动词';togglePosDetails(evt.target.form,evt.target.value,'tap-')}if(evt.target.form?.id==='entry'&&['de','exDe','plural','genitive','inf','present','preterite','participle'].includes(evt.target.name))speak(evt.target.value);if(evt.target.name==='pos'){togglePosDetails(evt.target.form,evt.target.value);editorVerbFill.get(evt.target.form)?.delete('pos');if(evt.target.value==='动词'&&evt.target.form.elements.de.value.trim())fillEditorVerb(evt.target.form);document.querySelector('#noun').open=evt.target.value==='名词';document.querySelector('#verb').open=evt.target.value==='动词'}});
const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v));
const validId=v=>typeof v==='string'&&/^[a-zA-Z0-9-]{1,100}$/.test(v);
function validCorrections(list){
 return Array.isArray(list)&&new Set(list.map(item=>item?.id)).size===list.length&&list.every(item=>
  item&&validId(item.id)&&validDate(item.added)&&(item.inferred===undefined||typeof item.inferred==='boolean')&&
  (item.comparison===undefined||typeof item.comparison==='boolean')&&
  correctionFields.every(([,key,required,max])=>typeof item[key]==='string'&&item[key].length<=max&&(!required||item[key].trim())));
}
function validBackup(b){return b?.version===1&&(b.corrections===undefined||validCorrections(b.corrections))&&Array.isArray(b.words)&&Array.isArray(b.log)&&new Set(b.words.map(w=>w?.id)).size===b.words.length&&b.words.every(w=>w&&validId(w.id)&&validDate(w.added)&&validDate(w.due)&&typeof w.de==='string'&&typeof w.zh==='string'&&w.de.trim()&&w.zh.trim()&&types.includes(w.type)&&partsOfSpeech.includes(w.pos)&&['article','plural','weak','genitive','inf','present','preterite','participle','aux','govern','verbExamples','tags','exDe','exZh','usage','notes','compound',...posDetailKeys].every(k=>w[k]===undefined||typeof w[k]==='string')&&(!w.article||nounArticles.includes(w.article))&&['interval','ease','reps'].every(k=>Number.isFinite(w[k])&&w[k]>=0))&&b.log.every(l=>l&&validId(l.id)&&validDate(l.day)&&typeof l.ok==='boolean'&&['review',...Object.keys(category)].includes(l.mode)&&['group','kind'].every(k=>l[k]===undefined||typeof l[k]==='string'))}
document.querySelector('#backup').addEventListener('change',async evt=>{const f=evt.target.files[0];evt.target.value='';if(!f)return;try{const b=JSON.parse(await f.text());if(!validBackup(b))throw Error('invalid');if(!confirm('导入备份将替换当前词库和学习记录。继续吗？'))return;if(await change(s=>{s.words=b.words;s.log=b.log;if(b.corrections!==undefined)s.corrections=b.corrections})){session=null;question=null;search='';selectingLibraryCards=false;librarySelection.clear();for(const selection of Object.values(reviewSelections))selection.clear();navigate('library');toast('备份已恢复')}}catch{toast('无法导入，请选择此应用导出的 JSON 备份')}});
let startTouch;
app.addEventListener('touchstart',evt=>{if(evt.target.closest('#flash')){const t=evt.changedTouches[0];startTouch=[t.clientX,t.clientY]}},{passive:true});
app.addEventListener('touchcancel',()=>startTouch=null);
app.addEventListener('touchend',evt=>{if(!startTouch)return;const t=evt.changedTouches[0],dx=t.clientX-startTouch[0],dy=t.clientY-startTouch[1];startTouch=null;if(Math.abs(dx)>52&&Math.abs(dx)>Math.abs(dy)*1.3){evt.preventDefault();grade(dx<0?0:2)}},{passive:false});
async function init(){paintVoiceToggle();try{db=await openDB();state=await loadStudyState();renderRoute()}catch{document.querySelector('#status').textContent='存储不可用';app.innerHTML='<div class="panel">无法打开本机词库。请在 Safari 中重新打开。</div>';return}
}
const moduleLinks = mountModuleNav(document.querySelector('#modules'), new URL('../', import.meta.url));

function renderRoute() {
 const grammar = ['#grammar-cases','#grammar-order'].includes(location.hash);
 document.body.dataset.mode = grammar ? 'grammar' : 'words';
 document.querySelector('#module-name').textContent = grammar ? '语法速查' : '单词本';
 document.title = (grammar ? '语法速查' : '单词本') + ' · Hörbar';
 setCurrentModule(moduleLinks, grammar ? 'grammar' : 'words');
 stopVoice();
 navigate(grammar ? 'practice' : 'library', grammar ? 'grammar' : '');
}

window.addEventListener('hashchange', () => { if (db) renderRoute(); });
init();

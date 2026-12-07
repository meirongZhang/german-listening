import { objectFeatures } from './topics.js';
import { isSentence } from '../study/word-kinds.js';
import { openDB, updateVocabulary, recordPractice, readStudy, subscribeStudy } from '../study/store.js';
import { day, dayOffset, scheduleWord } from '../study/calendar.js';
import { seedVocabulary, initial, entryKey, uid } from '../study/vocabulary.js';
import { commonGermanWords, commonGermanVerbs, commonVerbExamples, commonGrammarWord, commonVerbWord } from './word-lookup.js?v=2';
import { mountModuleNav, setCurrentModule } from '../navigation.js?v=2';
import { lookupDictionary } from './dictionary.js?v=2';

'use strict';
const app=document.querySelector('#app'),nav=document.querySelector('#nav'),notice=document.querySelector('#notice');
const e=(s='')=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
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
let sharedErrors=0;
function toast(msg){notice.textContent=msg;clearTimeout(timer);timer=setTimeout(()=>notice.textContent='',2800)}
async function change(fn) {
 if (busy || !db) return false;
 busy = true;
 try {
  state = await updateVocabulary(fn);
  return true;
 } catch {
  toast('保存失败，请检查浏览器空间后重试');
  return false;
 } finally { busy = false; }
}
const button=(label,action,cls='')=>'<button type="button" class="'+cls+'" data-act="'+action+'">'+label+'</button>';
const wordbookWords=()=>state.words.filter(word=>!isSentence(word));
const due=(today=day())=>wordbookWords().filter(w=>w.due<=today).sort((a,b)=>a.due.localeCompare(b.due));
const dueTomorrow=(today=day())=>wordbookWords().filter(w=>w.due===dayOffset(1,today));
const reviewSelections={today:new Set(),tomorrow:new Set(),new:new Set()};
const addedOn=date=>wordbookWords().filter(w=>w.added===date).reverse();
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
function schedule(w,g){scheduleWord(w,g>=2,day(),g===3 ? 2 : 1)}
const modes=[['flip','翻转卡片','德中双向'],['gender','名词冠词','der · die · das'],['case','四格变格','Nom · Akk · Dat · Gen'],['blank','语块填空','听写或填写缺词'],['listen','德语听力','合成朗读与听写'],['mistakes','练习错题','重练最近答错的题'],['corrections','句子错题集','原句、正确句和错因'],['grammar','语法速查','四格表与连接词语序']];
function practice(){
 return '<section class="stack"><h1>练习</h1><div class="grid">'+modes.map(([mode,title,description])=>{
  const [count,unit]=mode==='grammar'?[2,'个主题']:mode==='mistakes'?[sharedErrors,'道错题']:mode==='corrections'?[(state.corrections||[]).length,'条纠错']:[practiceWords(mode).length,'条可练'];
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
 return wordbookWords().filter(w=>[wordLabel(w),w.zh,w.tags,w.type].some(v=>v?.toLowerCase().includes(key)));
}
function rows(){
 return filteredLibraryWords().reverse().map(w=>selectingLibraryCards
  ?'<label class="panel queue-card"><input type="checkbox" name="libraryCard" value="'+e(w.id)+'"'+(librarySelection.has(w.id)?' checked':'')+'><span><b lang="de">'+e(wordLabel(w))+'</b><small>'+e(w.zh)+'</small></span></label>'
  :'<div class="compound-entry"><div class="panel row word"><div><b lang="de">'+tapText(wordLabel(w),'',false)+'</b><div>'+e(w.zh)+'</div><small>'+e([w.type,w.tags,w.added].filter(Boolean).join(' · '))+'</small></div><div class="row">'+voiceButton(spokenParts(wordLabel(w),w.exDe))+button('编辑','edit:'+w.id)+'</div></div>'+verbForms(w)+compoundDetails(w)+'</div>'
 ).join('')||'<div class="panel muted">'+(wordbookWords().length?'没有匹配的词条。':'词库是空的。添加自己的词条，或载入练习示例。')+'</div>';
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
function topicVocabulary(){
 return '<details class="panel"><summary>主题词汇</summary>'+
  '<details class="panel"><summary>事物特征 · 180 条</summary>'+
  objectFeatures.map(([label,entries])=>'<details class="panel"><summary>'+e(label)+' · '+entries.length+' 条</summary><ul>'+
   entries.map(([de,zh])=>'<li><span lang="de">'+e(de)+'</span> · '+e(zh)+' '+voiceButton(de)+'</li>').join('')+
   '</ul></details>').join('')+'</details></details>';
}
function library(){
 const count=wordbookWords().length;
 return '<section class="stack"><div class="row"><h1>我的词库</h1><small>'+count+' 条</small>'+
 (count?button(selectingLibraryCards?'退出选择':'选择词卡','toggle-library-selection'):'')+'</div>'+
 '<div class="row toolbar">'+button('＋ 添加','add','primary')+button('从文本取词','paste-words')+button('批量导入','batch')+button('复合词示例','compounds')+'</div>'+
 '<div class="row dictionary-search"><input aria-label="搜索词库" id="search" value="'+e(search)+'" placeholder="搜索德语、中文、标签">'+button('查词','lookup')+'</div>'+
 topicVocabulary()+librarySelectionBar()+'<div class="stack" id="wordlist">'+rows()+'</div>'+
 (!count?button('载入练习示例','seed'):'')+'<div class="grid">'+button('导出 JSON','export')+button('导入 JSON','import')+'</div>'+
 '<div class="grid"><a class="secondary legacy-listening" href="../#everyday">生活口语 · 句子本</a><a class="secondary legacy-listening" href="../#real">真人录音听辨</a></div>'+
 (count?button('清空词卡','clear-cards','clear-cards'):'')+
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
const practiceWords=mode=>wordbookWords().filter(word=>eligible(mode,word));
function makeQuestion(mode,retry){const items=practiceWords(mode);const pool=items.length>1?items.filter(w=>w.id!==question?.w.id):items;const w=retry?items.find(w=>w.id===retry.id):weighted(mode,pool);if(!w)return null;
if(mode==='case')return caseQuestion(w,retry?.group,retry?.kind);
if(mode==='gender')return {mode,w,prompt:w.de,label:w.zh,group:w.article,answer:w.article,options:nounArticles,why:genderHint(w)};
if(mode==='blank'){const tokens=w.de.split(/\s+/),i=pick(tokens.map((_,index)=>index)),a=tokens[i].replace(/[.,!?;:]+$/,'');const bank=[...tokens,...state.words.filter(x=>x.id!==w.id).flatMap(x=>x.de.split(/\s+/)),'doch','heute','gern','schon','noch','nicht'].map(x=>x.replace(/[.,!?;:]+$/,'')).filter(x=>x.toLowerCase()!==a.toLowerCase());return {mode,w,prompt:tokens.map((t,j)=>i===j?'___'+t.slice(a.length):t).join(' '),label:w.zh,answer:a,options:choices(a,bank),why:w.de+' · '+w.zh}}
return {mode,w,label:'点击喇叭，听完可输入德语',answer:wordLabel(w),why:w.zh}}
function questionView(){
 if(!question)return '<section class="stack">'+heading(category[view]||'德语练习')+'<div class="panel">这个模式还没有可用的词条。</div>'+button('前往词库','library','primary')+'</section>';
 const q=question;
 const input='<form class="stack" id="dictation"><label>你的答案<input name="answer" lang="de" autocomplete="off" spellcheck="false" required></label><button class="primary">核对答案</button>'+button('显示原文','reveal')+'</form>';
 const result=q.result?'<div class="panel '+(q.result.ok?'ok':'bad')+'"><b>'+(q.result.reveal?'原文':q.result.ok?'答对了':'答错了')+' · '+tapText(q.answer,'',false)+'</b><p>'+e(q.why)+'</p>'+voiceButton(questionSpeech(q,true),'朗读答案')+'</div>'+button(q.retry?'返回错题本':'下一题',q.retry?'mistakes':'next','primary'):input;
 return '<section class="stack">'+heading(q.mode==='listen'?'合成语音听写':category[q.mode],q.retry?'mistakes':'back')+
 '<div class="panel card"><small>'+e(q.label)+'</small>'+(q.mode==='listen'?button('🔊 播放德语','speak-question'):
 '<strong lang="de">'+tapText(q.prompt,'',false)+'</strong>'+voiceButton(questionSpeech(q,false),'朗读题目'))+'</div>'+result+'</section>';
}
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
async function answer(value,reveal=false){
 const q=question;if(!q||q.result||busy)return;
 const ok=!reveal&&compare(value)===compare(q.answer);
 if(!reveal&&!await change(s=>s.log.push({id:q.w.id,day:day(),mode:q.mode,group:q.group||'',kind:q.kind||'',ok})))return;
 try {
  await recordPractice({id:['pocket',q.w.id,q.mode,q.group||'',q.kind||''].join(':'),answer:q.answer,
   prompt:q.mode==='listen'?'中译德 · '+q.w.zh:q.prompt,schedule:true},ok,'pocket');
  sharedErrors=Object.keys((await readStudy()).progress.errors).length;
 } catch {toast('判题完成，但无法保存共用错题');}
 q.result={ok,value,reveal};
 if(question===q)render(false);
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
 const words=wordbookWords().filter(word=>clearAll||librarySelection.has(word.id));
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
if(a==='retry'){const l=mistakeEntries()[Number(b)];if(l){question=makeQuestion(l.mode,l);if(question)question.retry=true;return navigate('practice',l.mode)}return}
if(a==='next'){question=makeQuestion(view);return render()}
if(a==='mistakes'){location.href='../daily/#errors';return;}
if(a==='flip')return navigate('practice',a);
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
async function init(){paintVoiceToggle();try{db=await openDB();state=await seedVocabulary(db);sharedErrors=Object.keys((await readStudy()).progress.errors).length;renderRoute()}catch{document.querySelector('#status').textContent='存储不可用';app.innerHTML='<div class="panel">无法打开本机词库。请在 Safari 中重新打开。</div>';return}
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
subscribeStudy(async()=>{
 if (!db || busy || view) return;
 try {
  const {vocabulary,progress} = await readStudy();
  if (!busy && !view) {state=vocabulary;sharedErrors=Object.keys(progress.errors).length;render(false);}
 } catch {toast('暂时无法刷新学习数据');}
});
init();

import { mountModuleNav, setCurrentModule } from '../navigation.js?v=2';
import { day, dayOffset, berlinTime, weekStart } from '../study/calendar.js';
import { openDB, readStudy, changeStudy, subscribeStudy, saveRecording, readRecording, exportStudy, restoreStudy } from '../study/store.js';
import { seedVocabulary, uid } from '../study/vocabulary.js';
import { definitions, settingsOf, currentPlan, createPlan, taskStats, planStatus,
  estimatedMinutes, nextQuestion, nextTask, weeklyExam, grade } from '../study/plan.js';
import { stockVocabulary, speakingPrompts, dictionaryReserve, addReserve } from '../study/questions.js';
import { beginSpeaking } from '../study/speaking.js';
import { migrateMistakes } from '../study/legacy.js';
import { isSentence } from '../study/word-kinds.js';

const byId = id => document.getElementById(id);
const root = byId('study');
const notice = byId('study-notice');
const base = new URL('../',import.meta.url);
const nav = mountModuleNav(byId('modules'),base);
setCurrentModule(nav,'daily');
const text = value => String(value ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const button = (label, action, className = 'secondary') => '<button type="button" class="'+className+'" data-do="'+action+'">'+label+'</button>';
const link = (label, href) => '<a class="secondary" href="'+text(href)+'">'+label+'</a>';
const defOf = id => definitions.find(def=>def.id===id);
const duration = seconds => Math.floor(seconds/60)+' 分 '+(seconds%60)+' 秒';
const digits = (value,min,max) => '<input type="number" min="'+min+'" max="'+max+'" value="'+value+'" required';
const hash = () => location.hash.slice(1);
let model, date, feedback, stopRecording, currentMedia, busy = false, startedRecording = false;
let reportMonth;
const heard = new Set();

function message(value = '') {
  notice.textContent = value;
}

function update(fn = () => {}) {
  return changeStudy(data => {
    const today = day();
    const plan = currentPlan(data,today);
    fn(data,plan);
    return {data,date:today};
  }).then(value=>{ model=value.data; date=value.date; });
}

const planNow = () => model.progress.plans[date];
const weekly = () => model.progress.exams[weekStart(date)];
const main = () => { if (location.hash) location.hash=''; else render(); };

async function replenish(dateKey) {
  const snapshot = await readStudy();
  const config = settingsOf(snapshot.progress.settings);
  if (!config.tasks.words.enabled || snapshot.progress.plans[dateKey]) return;
  const fresh = snapshot.vocabulary.words.filter(w=>w.type==='单词'&&!isSentence(w)&&!w.memory&&!w.interval&&!w.reps).length;
  const needed = config.tasks.words.count-fresh;
  if (needed<=0) return;
  try {
    const reserve = await dictionaryReserve();
    if (reserve.length) await changeStudy(data=>addReserve(data.vocabulary,reserve,needed,dateKey));
  } catch {
    message('词库暂时无法自动补充，仍可使用现有词条。');
  }
}

function dashboard(plan) {
  const completed = plan.tasks.filter(task=>taskStats(task,plan).done).length;
  const resumed = plan.current || plan.tasks.some(task=>Object.keys(task.results).length) || plan.automaticSeconds || plan.manualSeconds;
  const first = nextTask(plan);
  const todayStats = planStatus(plan);
  const planned = plan.settings.busy ? plan.settings.busyMinutes : plan.settings.dailyMinutes;
  return '<section class="study-hero"><p class="study-meta">德国当地日期 · '+date+'</p><h1>每日作业</h1>'+
    '<p>'+todayStats+' · '+completed+' / '+plan.tasks.length+' 项 · 预计还需 '+estimatedMinutes(plan)+' 分钟</p>'+
    '<p class="study-meta">'+(plan.settings.busy?'忙碌日 · ':'')+'今日时间预算 '+planned+' 分钟'+
    (plan.carried?' · 接续 '+plan.carried+' 项':'')+'</p>'+
    '<div class="study-actions">'+(first?button(resumed?'继续学习':'开始今日学习','continue','play'):'')+
    button('睡前验收','bedtime','secondary')+'</div></section>'+
    '<section class="study-card"><h2>今日作业</h2><ol class="tasks">'+plan.tasks.map(task=>{
      const def = defOf(task.id);
      const stats = taskStats(task,plan);
      const oral = task.id==='speak';
      const count = oral ? Math.floor(stats.count/60) : stats.count;
      const total = oral ? Math.ceil(stats.total/60) : stats.total;
      const remaining = oral ? Math.ceil(stats.remaining/60) : stats.remaining;
      const title = def.title;
      return '<li><div><strong>'+title+'</strong><p>'+
        (!stats.total?'今日无需完成':(stats.done?'已完成 · ':'')+count+' / '+total+' '+def.unit+' · 余 '+remaining+' '+def.unit)+
        (stats.percent!==null&&stats.percent!==undefined?' · 正确率 '+stats.percent+'%':'')+
        (stats.shortage?' · 缺 '+stats.shortage+' '+def.unit+'可用题':'')+'</p></div>'+
        ((!stats.done||stats.count) ? link(stats.done?'查看':'进入','#task-'+task.id) : '')+'</li>';
    }).join('')+'</ol></section>'+
    '<div class="study-links">'+link('作业设置','#settings')+link('学习日历','#calendar')+
    link('每周考试','#weekly')+link('月度报告','#report')+link('错题本','#errors')+link('备份与恢复','#backup')+'</div>';
}

function settings() {
  const values = settingsOf({...model.progress.settings,busy:model.progress.busyDate===date});
  const checked = value => value ? ' checked' : '';
  const check = (name,label,value)=>'<label class="study-check"><input type="checkbox" name="'+name+'"'+checked(value)+'>'+label+'</label>';
  const num = (name,label,value,min,max)=>'<label class="study-field">'+label+digits(value,min,max)+' name="'+name+'"></label>';
  return '<form id="study-settings" class="study-card"><h1>作业设置</h1>'+
    '<div class="study-fields">'+num('dailyMinutes','每日计划时间（分钟）',values.dailyMinutes,10,240)+
    num('busyMinutes','忙碌日时间（分钟）',values.busyMinutes,5,90)+num('carryLimit','结转上限（练习数）',values.carryLimit,0,40)+
    '<label class="study-field">睡前验收时间（德国）<input type="time" name="bedtime" value="'+values.bedtime+'" required></label>'+
    '<label class="study-field">难度<select name="difficulty">'+[['easy','入门 · 慢速听写'],['standard','标准 · 原速听写'],['hard','进阶 · 名词含冠词']].map(([value,label])=>
      '<option value="'+value+'"'+(values.difficulty===value?' selected':'')+'>'+label+'</option>').join('')+'</select></label></div>'+
    check('strict','严格模式 · 按顺序学习，最后验收',values.strict)+
    check('carry','结转未完成的练习题',values.carry)+check('busy','今日使用忙碌日减量',values.busy)+
    check('allowManual','允许手动补录计入口语达标',values.allowManual)+
    '<div class="study-settings">'+definitions.map(def=>{
      const row = values.tasks[def.id];
      return '<fieldset class="study-setting"><legend>'+def.title+'</legend>'+check(def.id+'-enabled','列入作业',row.enabled)+
        '<div class="study-fields">'+num(def.id+'-count',def.id==='review'?'数量（0＝全部）':'数量（'+def.unit+'）',row.count,def.id==='review'?0:1,({listen:10,reductions:3,speak:120,words:120,chunks:30,errors:50,test:40})[def.id]??500)+
        (def.id==='speak'?'':num(def.id+'-target','正确率（%）',row.target,0,100))+'</div></fieldset>';
    }).join('')+'</div><p>保存后更新今日尚未答完的作业，已提交的答案会保留。</p>'+
    '<div class="study-actions"><button class="primary" type="submit">保存设置</button>'+link('返回作业','#')+'</div></form>';
}

function questionView(task,plan,sequence = task.questions) {
  const stats = taskStats(task,plan);
  const result = feedback?.task===task.id ? feedback : null;
  const q = result?.question ?? nextQuestion(task,plan);
  const title = defOf(task.id)?.title ?? (task.id==='weekly'?'每周考试':'错题重测');
  const def = defOf(task.id);
  const reference = def?.link ? '<a href="'+new URL(def.link,base).href+'">打开对应学习模块</a>' : '';
  if (!q) {
    return '<section class="study-card"><h1>'+title+'</h1><p>'+
      (stats.done ? (stats.total?'已完成。':'今日没有到期内容。') : '当前题库不足，请补充词条或调整作业数量。')+
      '</p>'+(stats.percent===null?'':'<p>本轮正确率 '+stats.percent+'% · 首次正确率 '+stats.first+'%</p>')+
      '<div class="study-actions">'+link('返回作业','#')+(nextTask(plan)?button('继续学习','continue','primary'):'')+
      '</div>'+reference+'</section>';
  }
  const shown = sequence.findIndex(item=>item.id===q.id)+1;
  const noPreview = ['test','weekly','errors','review','retry'].includes(task.id);
  const preview = !noPreview && !q.audio ? '<details><summary>先学习</summary><p lang="de">'+text(q.answer)+'</p>'+
    (q.hint?'<p lang="de">'+text(q.hint)+'</p>':'')+button('合成朗读','speak-word')+'</details>' : '';
  const media = q.audio ? '<div class="player"><div class="player-top"><span class="source-label">'+text(q.source)+'</span></div>'+
    '<div class="player-controls">'+(q.chunk?button('▶ 词组','audio-chunk','secondary'):'')+
    button('▶ 播放录音','audio','play')+'</div><audio id="question-audio" preload="none"></audio></div>' : '';
  const response = result ?
    '<div class="answer study-reveal"><p><strong>'+(result.correct?'答对了':'需要重练')+'</strong></p><p lang="de">'+text(q.answer)+'</p>'+
      (q.hint && q.audio?'<p>'+text(q.hint)+'</p>':'')+'</div>'+button(stats.done?'查看结果':'下一题','next-question','primary') :
    '<form id="study-answer" class="study-card"><label class="study-field">你的答案<textarea name="answer" rows="2" lang="de" autocapitalize="off" autocomplete="off" spellcheck="false" required></textarea></label>'+
      '<div class="study-actions"><button class="primary" type="submit">检查答案</button>'+button('不会，记入错题','skip')+'</div></form>';
  return '<section class="study-card"><h1>'+title+'</h1><p>第 '+shown+' / '+sequence.length+' 项 · 完成 '+stats.count+' / '+stats.total+
    (stats.percent!==null?' · 正确率 '+stats.percent+'%':'')+'</p><p>'+text(q.prompt)+'</p>'+
    preview+media+response+'<div class="study-actions">'+link('返回作业','#')+reference+'</div></section>';
}

function speaking(task,plan) {
  const stats = taskStats(task,plan);
  const prompt = speakingPrompts[(model.progress.recordings.length+Number(date.slice(-2)))%speakingPrompts.length];
  const saved = model.progress.recordings.filter(item=>item.date===date);
  return '<section class="study-card"><h1>德语口语</h1><p>'+prompt+'</p>'+
    '<p>目标 '+task.requested+' 分钟 · 自动 '+duration(stats.auto)+' · 手动 '+duration(stats.manual)+'</p>'+
    '<p>录音期间按麦克风语音频段活动估算有效时长。手动记录单独显示'+(plan.settings.allowManual?'，本计划计入达标。':'，本计划只用自动时长达标。')+'</p>'+
    '<progress aria-label="口语时长" max="'+stats.total+'" value="'+Math.min(stats.total,stats.count)+'"></progress>'+
    '<div class="study-actions">'+button('开始录音','record','play')+button('停止并保存','stop-record')+
    '<span id="recording-clock" aria-live="off"></span></div>'+
    '<audio id="recording-preview" class="study-audio" controls hidden></audio>'+
    '<ul class="tasks">'+saved.map(item=>'<li><span>录音 '+text(item.time)+' · '+duration(item.seconds)+' 有效</span>'+
      '<button class="secondary" type="button" data-play-recording="'+text(item.id)+'">回放</button></li>').join('')+'</ul>'+
    '<details><summary>手动补录</summary><form id="study-manual" class="study-card">'+
    '<label class="study-field">实际练习分钟数<input type="number" name="minutes" min="1" max="120" required></label>'+
    '<label class="study-field">练习内容<textarea name="note" rows="2" maxlength="240" required></textarea></label>'+
    '<button type="submit" class="primary">保存手动记录</button></form></details>'+
    '<div class="study-actions">'+link('返回作业','#')+'<a href="'+new URL('#everyday',base).href+'">打开生活口语</a></div></section>';
}

function report(view) {
  const progress = model.progress;
  const plans = Object.values(progress.plans).sort((a,b)=>a.date.localeCompare(b.date));
  const month = reportMonth || date.slice(0,7);
  const selector = '<label class="study-field">月份<input type="month" id="report-month" value="'+text(month)+'" max="'+date.slice(0,7)+'"></label>';
  const monthPlans = plans.filter(plan=>plan.date.startsWith(month));
  const count = status=>monthPlans.filter(plan=>planStatus(plan)===status).length;
  let streak = 0;
  let cursor = planStatus(planNow())==='完整达标' ? date : dayOffset(-1,date);
  while (progress.plans[cursor] && planStatus(progress.plans[cursor])==='完整达标') {
    streak++;cursor=dayOffset(-1,cursor);
  }
  if (view==='calendar') {
    const first = month+'-01';
    const start = weekStart(first);
    const days = Array.from({length:42},(_,index)=>dayOffset(index,start));
    return '<section class="study-card"><h1>学习日历</h1>'+selector+'<p>连续完整达标 '+streak+' 天</p>'+
      '<div class="study-calendar">'+['一','二','三','四','五','六','日'].map(day=>'<span>'+day+'</span>').join('')+
      days.map(key=>{
        const status = progress.plans[key] ? planStatus(progress.plans[key]) : '无记录';
        return '<span data-level="'+status+'" title="'+key+' · '+status+'" aria-label="'+key+'，'+status+'"'+
          (date===key?' aria-current="date"':'')+'>'+(key.startsWith(month)?Number(key.slice(-2)):'')+'</span>';
      }).join('')+'</div><p>绿色完整达标，黄色减量完成，红色未完成。</p>'+link('返回作业','#')+'</section>';
  }
  const allTasks = monthPlans.flatMap(plan=>plan.tasks);
  const totals = allTasks.flatMap(task=>Object.values(task.results));
  const firstRate = totals.length ? Math.round(totals.filter(result=>result.first).length*100/totals.length)+'%' : '—';
  return '<section class="study-card"><h1>月度学习报告</h1>'+selector+'<div class="study-metrics">'+
    ['完整达标','减量完成','未完成'].map(status=>'<span>'+status+' '+count(status)+' 天</span>').join('')+'</div>'+
    '<p>首次正确率 '+firstRate+' · 累计答题 '+totals.length+' 项 · 连续完整达标 '+streak+' 天</p>'+
    '<p>口语自动记录 '+duration(monthPlans.reduce((sum,plan)=>sum+plan.automaticSeconds,0))+
    ' · 手动补录 '+duration(monthPlans.reduce((sum,plan)=>sum+plan.manualSeconds,0))+'</p>'+
    '<p>本月通过周考 '+Object.entries(progress.exams).filter(([key,task])=>key.startsWith(month)&&taskStats(task,planNow()).done).length+' 次</p>'+
    link('返回作业','#')+'</section>';
}

function errors() {
  const entries = Object.values(model.progress.errors).sort((a,b)=>a.due.localeCompare(b.due));
  return '<section class="study-card"><h1>错题本</h1><p>重测到期后可在每日作业中复练。</p>'+
    (entries.length ? '<ul class="tasks">'+entries.map(entry=>'<li><div><strong>'+text(entry.question.prompt)+'</strong><p>'+
      '答错 '+entry.missed+' 次 · '+entry.due+' 到期</p></div><button type="button" class="secondary" data-retry="'+
      text(entry.question.id)+'"'+(entry.due>date?' disabled':'')+'>重测</button></li>').join('')+'</ul>' :
      '<p class="study-empty">暂无错题。</p>')+link('返回作业','#')+'</section>';
}

function bedtime(plan) {
  const available = !plan.settings.strict || berlinTime() >= plan.settings.bedtime;
  return '<section class="study-card"><h1>睡前验收</h1><p>德国当地时间 '+berlinTime()+' · 验收安排在 '+plan.settings.bedtime+'</p>'+
    '<p>今日状态：'+planStatus(plan)+(plan.bedtime?' · '+text(plan.bedtime.time)+' 已验收':'')+'</p>'+
    (available?button('核对今天的学习结果','verify-bedtime','primary'):'<p>到设定时间后可记录验收结果。</p>')+
    (nextTask(plan)?button('继续未完成作业','continue'):'')+link('返回作业','#')+'</section>';
}

function weeklyView(plan) {
  const exam = weekly();
  return '<section class="study-card"><h1>每周考试</h1><p>从近期词条、语块和录音中混合出题。用听写和中译德作答。</p>'+
    '<p>'+weekStart(date)+' 至 '+dayOffset(6,weekStart(date))+' · 90% 达标'+(exam&&taskStats(exam,plan).done?' · 已通过':'')+'</p>'+
    button(exam?'查看或继续考试':'开始本周考试','weekly-start','primary')+link('返回作业','#')+'</section>';
}

function backup() {
  return '<section class="study-card"><h1>备份与恢复</h1><p>备份包含词库、错题、进度、设置和本机录音。文件只保存在你选择的位置。</p>'+
    '<div class="study-actions">'+button('导出完整备份','export','primary')+button('导入并恢复','import')+link('返回作业','#')+'</div></section>';
}

let retryId = '';
function activeTask() {
  if (hash()==='weekly-test') return weekly();
  const plan = planNow();
  if (hash()==='retry') {
    const entry = model.progress.errors[retryId];
    if (entry?.due<=date) return {id:'retry',questions:[entry.question],results:{},target:100,requested:1};
  }
  return plan.tasks.find(task=>hash()==='task-'+task.id);
}

function render() {
  if (!model) return;
  const plan = planNow();
  const route = hash();
  const task = activeTask();
  setCurrentModule(nav,['errors','retry'].includes(route)?'notebook':'daily');
  if (task && plan.settings.strict && defOf(task.id) && !taskStats(task,plan).done && nextTask(plan)?.id!==task.id) {
    const first = nextTask(plan);
    root.innerHTML = '<section class="study-card"><h1>'+defOf(task.id).title+
      '</h1><p>请先完成「'+defOf(first.id).title+'」。</p>'+
      button('继续学习','continue','primary')+link('返回作业','#')+'</section>';
    return;
  }
  const previousURL = currentMedia;
  currentMedia = undefined;
  if (previousURL) URL.revokeObjectURL(previousURL);
  if (route==='settings') root.innerHTML = settings();
  else if (['calendar','report'].includes(route)) root.innerHTML = report(route);
  else if (route==='errors'||(route==='retry'&&!task)) root.innerHTML = errors();
  else if (route==='bedtime') root.innerHTML = bedtime(plan);
  else if (route==='weekly') root.innerHTML = weeklyView(plan);
  else if (route==='backup') root.innerHTML = backup();
  else if (task?.id==='speak') root.innerHTML = speaking(task,plan);
  else if (task) root.innerHTML = questionView(task,plan);
  else root.innerHTML = dashboard(plan);
  root.setAttribute('aria-busy','false');
}

function moveToTask(task) {
  if (!task) return main();
  return update((data,plan)=>{plan.current=task.id;}).then(()=>{
    feedback = undefined;
    if (hash()==='task-'+task.id) render();
    else location.hash='task-'+task.id;
  });
}

async function submitAnswer(value,skipped) {
  const task = activeTask();
  const plan = planNow();
  const question = task && nextQuestion(task,plan);
  if (!question || feedback) return;
  if (plan.settings.strict && defOf(task.id) && nextTask(plan)?.id!==task.id) return;
  if (!skipped && question.audio && (!heard.has(question.audio) || (question.chunk && !heard.has(question.chunk)))) {
    message(question.chunk?'请先听词组和整句，再提交。':'请先播放题目录音，再提交。');
    return;
  }
  let result;
  await update((data,current)=>{
    if (current.date!==date) throw new Error('已进入德国当地新的一天。请返回今日作业。');
    let updated = task.id==='weekly'?data.progress.exams[weekStart(date)]:
      current.tasks.find(item=>item.id===task.id);
    if (task.id==='retry') {
      if (data.progress.errors[question.id]?.due>date || !data.progress.errors[question.id]) throw new Error('此题已更新。');
      updated = {...task,id:'errors'};
    } else if (!updated || nextQuestion(updated,current)?.id!==question.id) {
      throw new Error('学习位置已在其他标签更新，请重新进入任务。');
    }
    result = grade(data,current,updated,question,value,skipped);
  });
  if (task.id==='retry') { message(result?'重测通过，已移出错题本。':'已安排明天重测。'); location.hash='errors'; return; }
  feedback = {task:task.id,question,correct:result};
  render();
}

function playQuestion(chunk) {
  const task = activeTask();
  const q = feedback?.question ?? (task && nextQuestion(task,planNow()));
  const file = chunk ? q?.chunk : q?.audio;
  const audio = byId('question-audio');
  if (!file || !audio) return;
  const src = new URL(file,base).href;
  if (audio.src!==src) audio.src=src;
  else audio.currentTime=0;
  audio.playbackRate=planNow().settings.difficulty==='easy'?.8:1;
  audio.onended=()=>heard.add(file);
  return audio.play().catch(()=>message('录音无法播放，请重试。'));
}

function speakWord() {
  const task = activeTask();
  const q = task && nextQuestion(task,planNow());
  if (!q || !window.speechSynthesis) return;
  const utterance = new SpeechSynthesisUtterance(q.answer);
  utterance.lang='de-DE';
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

async function sendRecording(result,recordingDate) {
  stopRecording = undefined;
  startedRecording = false;
  if (!result.blob.size || !result.duration) {
    message('录音太短，未保存。');
    return;
  }
  const id = uid();
  await saveRecording(id,result.blob,({progress})=>{
    const plan = progress.plans[recordingDate];
    if (!plan) throw new Error('找不到对应的作业。');
    progress.recordings.push({id,date:recordingDate,time:berlinTime(),seconds:result.seconds,duration:result.duration});
    plan.automaticSeconds += result.seconds;
  });
  model = await readStudy();
  render();
  message('录音已保存在本机，有效时长 '+duration(result.seconds)+'。');
}

async function record() {
  if (startedRecording) return;
  startedRecording = true;
  const recordingDate = date;
  message('请允许麦克风访问。');
  try {
    stopRecording = await beginSpeaking((active,total)=>{
      const display = byId('recording-clock');
      if (display) display.textContent='正在录音 · '+duration(total)+' · 有效 '+duration(active);
    },result=>{ sendRecording(result,recordingDate).catch(error=>message(error.message)); },
    error=>{ startedRecording=false;stopRecording=undefined;message(error.message); });
    if (hash()!=='task-speak') stopRecording();
    else message('录音中。结束后点「停止并保存」。');
  } catch (error) {
    startedRecording=false;
    message(error.name==='NotAllowedError'?'没有获得麦克风权限；尚未记录时长。':error.message);
  }
}

async function download() {
  const file = await exportStudy();
  const url = URL.createObjectURL(new Blob([JSON.stringify(file)],{type:'application/json'}));
  const a = document.createElement('a');
  a.href=url;
  a.download='horbar-'+date+'.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
  message('备份已生成。');
}

const actions = {
  continue:()=>{
    const plan=planNow();
    const saved=plan.tasks.find(task=>task.id===plan.current&&!taskStats(task,plan).done);
    return moveToTask(!plan.settings.strict&&saved?saved:nextTask(plan));
  },
  bedtime:()=>{location.hash='bedtime';},
  'verify-bedtime':()=>update((data,plan)=>{
    plan.bedtime={time:berlinTime(),status:planStatus(plan)};
  }).then(()=>{ render();message('已按真实作业结果记录验收。'); }),
  'weekly-start':()=>update((data,plan)=>weeklyExam(data,plan)).then(()=>{location.hash='weekly-test';}),
  'next-question':()=>{feedback=undefined;heard.clear();render();},
  skip:()=>submitAnswer('',true),
  audio:()=>playQuestion(false),
  'audio-chunk':()=>playQuestion(true),
  'speak-word':speakWord,
  record,
  'stop-record':()=>stopRecording?.(),
  export:download,
  import:()=>byId('backup-file').click(),
};

async function perform(fn) {
  if (busy) return;
  busy = true;
  try { await fn(); }
  catch(error) { message(error.message || '操作失败，请重试。'); }
  finally { busy = false; }
}

root.addEventListener('click',event=>{
  const control = event.target.closest('button');
  if (!control) return;
  const {do:action,retry,playRecording} = control.dataset;
  if (actions[action]) {
    if (!['stop-record','record'].includes(action)) message();
    perform(actions[action]);
  } else if (retry) {
    retryId= retry;
    location.hash='retry';
  } else if (playRecording) {
    perform(async()=>{
      const blob = await readRecording(playRecording);
      if (!blob) throw new Error('这段录音不在当前设备上。');
      if (currentMedia) URL.revokeObjectURL(currentMedia);
      currentMedia=URL.createObjectURL(blob);
      const player=byId('recording-preview');
      player.hidden=false;
      player.src=currentMedia;
    });
  }
});

root.addEventListener('change',event=>{
  if (event.target.id==='report-month' && /^\d{4}-(0[1-9]|1[0-2])$/.test(event.target.value) &&
      event.target.value<=date.slice(0,7)) {
    reportMonth=event.target.value;
    render();
  }
});

root.addEventListener('submit',event=>{
  event.preventDefault();
  const data = new FormData(event.target);
  if (event.target.id==='study-answer') {
    const answer=String(data.get('answer')).trim();
    if (answer) perform(()=>submitAnswer(answer,false));
  }
  if (event.target.id==='study-manual') perform(async()=>{
    const minutes=Number(data.get('minutes'));
    const note=String(data.get('note')).trim();
    if (!Number.isInteger(minutes)||minutes<1||minutes>120||!note) throw new Error('请输入实际时长和练习内容。');
    await update((_,plan)=>{
      plan.manualSeconds+=minutes*60;
      (plan.manualEntries ??= []).push({minutes,note,time:berlinTime()});
    });
    render();message('已保存手动记录。');
  });
  if (event.target.id==='study-settings') perform(async()=>{
    const fields = Object.fromEntries(data);
    for (const key of ['strict','busy','carry','allowManual']) fields[key]=data.has(key);
    fields.tasks=Object.fromEntries(definitions.map(({id})=>[id,{
      enabled:data.has(id+'-enabled'),count:data.get(id+'-count'),target:data.get(id+'-target'),
    }]));
    await update((snapshot,plan)=>{
      snapshot.progress.settings=settingsOf({...fields,busy:false});
      snapshot.progress.busyDate=fields.busy?plan.date:null;
      createPlan(snapshot,plan.date,plan);
    });
    main();message('作业设置已保存。');
  });
});

byId('backup-file').addEventListener('change',event=>{
  const file=event.target.files?.[0];
  event.target.value='';
  if (!file) return;
  perform(async()=>{
    const parsed=JSON.parse(await file.text());
    if (!confirm('导入会替换当前设备上的作业、词库、错题和录音。继续恢复吗？')) return;
    await restoreStudy(parsed);
    feedback=undefined;
    await update();
    main();message('学习数据已恢复。');
  });
});

window.addEventListener('hashchange',()=>{
  if (!model) return;
  window.scrollTo(0,0);
  if (hash()!=='task-speak') stopRecording?.();
  feedback=undefined;
  heard.clear();
  const task=activeTask();
  const plan=planNow();
  if (task && defOf(task.id) && (!plan.settings.strict || nextTask(plan)?.id===task.id)) {
    update((_,saved)=>{saved.current=task.id;}).catch(error=>message(error.message));
  }
  render();
});
document.addEventListener('visibilitychange',()=>{
  if (document.hidden) stopRecording?.();
  else refresh();
});
function refresh() {
  if (!model || busy || startedRecording || byId('study-answer') || hash()==='settings') return;
  readStudy().then(data=>{
    if (!data.progress.plans[day()]) return replenish(day()).then(()=>update());
    date=day();
    model=data;
    currentPlan(data,date);
  }).then(render).catch(error=>message(error.message));
}
subscribeStudy(refresh);
setInterval(()=>{
  if (model && date!==day() && !startedRecording) {
    replenish(day()).then(()=>update()).then(()=>{feedback=undefined;main();}).catch(error=>message(error.message));
  }
},30000);

try {
  const db = await openDB();
  await seedVocabulary(db);
  await migrateMistakes();
  await changeStudy(data=>{
    if (!data.progress.stocked) {
      stockVocabulary(data.vocabulary,day());
      data.progress.stocked=true;
    }
  });
  await replenish(day());
  await update();
  render();
} catch (error) {
  root.textContent='无法读取本机学习数据：'+error.message;
  root.setAttribute('aria-busy','false');
}

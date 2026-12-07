import { dayOffset, scheduleWord, weekStart } from './calendar.js';
import { isCorrect, listening, reductions, sentences, wordQuestion } from './questions.js';
import { noteResult } from './store.js';
import { isSentence } from './word-kinds.js';

export const definitions = [
  {id:'review', title:'到期复习', count:0, target:90, minutes:.42, unit:'项', link:'pocket/'},
  {id:'words', title:'新单词', count:30, target:90, minutes:.68, unit:'词', link:'pocket/'},
  {id:'chunks', title:'日常语块', count:5, target:90, minutes:.9, unit:'组', link:'pocket/'},
  {id:'listen', title:'真人听力', count:10, target:80, minutes:.8, unit:'题', link:'#real'},
  {id:'reductions', title:'连读弱读', count:3, target:80, minutes:1, unit:'组', link:'#reductions'},
  {id:'speak', title:'德语口语', count:30, target:0, minutes:1, unit:'分钟', link:'#everyday'},
  {id:'errors', title:'历史错题复练', count:5, target:100, minutes:.7, unit:'题', link:'#notebook'},
  {id:'test', title:'每日综合验收', count:10, target:90, minutes:.8, unit:'题', link:''},
];
const limits = {review:500, words:120, chunks:30, listen:10, reductions:3, speak:120, errors:50, test:40};
const defaults = {difficulty:'standard', dailyMinutes:85, busy:false, busyMinutes:25, carry:true, carryLimit:12, strict:true,
  bedtime:'21:30', allowManual:false, tasks:{}};
const busyCounts = {review:12, words:8, chunks:2, listen:3, reductions:1, speak:8, errors:2, test:5};
const integer = (value, fallback, min, max) => value === '' || !Number.isFinite(Number(value ?? NaN))
  ? fallback : Math.min(max, Math.max(min, Math.round(Number(value))));

export function settingsOf(raw = {}) {
  const result = {...defaults};
  for (const key of ['busy','carry','allowManual','strict']) if (typeof raw[key] === 'boolean') result[key] = raw[key];
  if (['easy','standard','hard'].includes(raw.difficulty)) result.difficulty = raw.difficulty;
  for (const [key,min,max] of [['dailyMinutes',10,240],['busyMinutes',5,90],['carryLimit',0,40]]) {
    result[key] = integer(raw[key],defaults[key],min,max);
  }
  if (/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(raw.bedtime)) result.bedtime = raw.bedtime;
  result.tasks = Object.fromEntries(definitions.map(({id,count,target}) => {
    const saved = raw.tasks?.[id] ?? {};
    return [id,{count:integer(saved.count,count,id==='review'?0:1,limits[id]),
      target:integer(saved.target,target,0,100), enabled:saved.enabled !== false}];
  }));
  return result;
}

const isChunk = word => word.type !== '单词' || isSentence(word);
const learned = word => Boolean(word.memory || word.reps || word.interval);
const unique = items => [...new Map(items.map(item => [item.id,item])).values()];
const shift = (items, offset) => items.map((_,i) => items[(offset+i)%items.length]);
const mix = (...queues) => {
  const copied = queues.map(queue => [...queue]);
  const result = [];
  while (copied.some(queue => queue.length)) for (const queue of copied) if (queue.length) result.push(queue.shift());
  return unique(result);
};

function priorUnfinished(progress,date,limit) {
  if (!limit) return [];
  const plans = Object.values(progress.plans).filter(plan => plan.date < date)
    .sort((a,b) => b.date.localeCompare(a.date)).slice(0,7);
  return unique(plans.flatMap(plan => plan.tasks.filter(task => ['words','chunks','listen','reductions','review','errors'].includes(task.id) &&
    !taskStats(task,plan).done).flatMap(task => task.questions.filter(q => !task.results[q.id]?.correct)))).slice(0,limit);
}

const createTask = (def, config, requested, questions) => ({
  id:def.id, requested, target:config.target, questions, results:{}, cursor:0,
});

export function taskStats(task, plan) {
  if (task.id === 'speak') {
    const automatic = plan.automaticSeconds ?? 0;
    const manual = plan.manualSeconds ?? 0;
    const count = automatic + (plan.settings.allowManual ? manual : 0);
    const goal = task.requested * 60;
    return {count, total:goal, remaining:Math.max(0,goal-count), done:count>=goal, auto:automatic, manual};
  }
  const total = task.questions.length;
  const answers = task.questions.map(q => task.results[q.id]).filter(Boolean);
  const correct = answers.filter(result => result.correct).length;
  const percent = answers.length ? Math.round(correct / answers.length * 100) : null;
  const first = answers.length ? Math.round(answers.filter(result => result.first).length/answers.length*100) : null;
  const required = ['review','errors'].includes(task.id) ? total : Math.max(total,task.requested);
  return {count:answers.length, total:required, remaining:required-answers.length, shortage:required-total,
    done:!required || (answers.length===required && correct*100>=task.target*required), percent, first};
}

export function planStatus(plan) {
  const complete = plan.tasks.length && plan.tasks.every(task => taskStats(task,plan).done);
  return complete ? (plan.settings.busy || plan.reduced ? '减量完成' : '完整达标') : '未完成';
}

export function estimatedMinutes(plan) {
  return Math.ceil(plan.tasks.reduce((sum, task) => {
    const stats = taskStats(task,plan);
    if (stats.done) return sum;
    const def = definitions.find(def => def.id===task.id);
    return sum + (task.id==='speak' ? stats.remaining/60 : Math.max(1,stats.remaining)*def.minutes);
  },0));
}

export function createPlan(data,date,previous) {
  const {vocabulary,progress} = data;
  const settings = settingsOf({...progress.settings,busy:progress.busyDate===date});
  const strict = settings.difficulty==='hard';
  const offset = Math.floor(Date.parse(date)/86400000);
  const carry = settings.carry ? priorUnfinished(progress,date,settings.carryLimit) : [];
  const orderedWords = vocabulary.words.filter(word => word.de && word.zh).sort((a,b) => a.due.localeCompare(b.due));
  const toQuestions = words => words.map(word => wordQuestion(word,strict));
  const material = {
    review: unique([...toQuestions(orderedWords.filter(word => learned(word) && word.due<=date)),
      ...Object.values(progress.memory).filter(entry => entry.due<=date).map(entry => entry.question)]),
    words: toQuestions(orderedWords.filter(word => !learned(word) && !isChunk(word))),
    chunks: toQuestions(orderedWords.filter(word => !learned(word) && isChunk(word))),
    listen: shift(listening,offset % listening.length),
    reductions,
    errors: Object.values(progress.errors).filter(entry => entry.due<=date)
      .sort((a,b) => a.due.localeCompare(b.due) || b.missed-a.missed).map(entry => entry.question),
  };
  for (const group of Object.keys(material)) {
    const rank = new Map(carry.map((entry,i) => [entry.id,i]));
    material[group].sort((a,b) => (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity));
  }
  const tasks = [];
  for (const def of definitions) {
    const config = settings.tasks[def.id];
    if (!config.enabled) continue;
    let count = config.count || material.review.length;
    if (settings.busy) {
      count = Math.min(count,Math.max(1,Math.floor(busyCounts[def.id]*Math.min(1,settings.busyMinutes/25))));
      if (def.id === 'speak') count = Math.min(count,Math.max(1,Math.floor(settings.busyMinutes*.33)));
    }
    if (def.id === 'test') {
      material.test = mix(shift(sentences,offset % sentences.length),...['listen','words','chunks','reductions','review','errors']
        .map(id => tasks.find(task => task.id===id)?.questions ?? []),
        material.listen,material.reductions,toQuestions(orderedWords.slice(0,30)));
    }
    const before = previous?.tasks.find(task => task.id===def.id);
    const answered = before?.questions.filter(q => before.results[q.id]) ?? [];
    const questions = def.id==='speak' ? [] : unique([...answered,...(material[def.id] ?? [])])
      .slice(0,Math.max(count,answered.length));
    const task = createTask(def,config,count,questions);
    if (before) task.results = {...before.results};
    tasks.push(task);
  }
  const plan = {
    date, settings, tasks, current:previous?.current ?? '',
    automaticSeconds:previous?.automaticSeconds ?? 0, manualSeconds:previous?.manualSeconds ?? 0,
    carried:unique(tasks.filter(task=>task.id!=='test').flatMap(task=>task.questions)).filter(q=>carry.some(item=>item.id===q.id)).length,
    reduced:previous?.reduced || Boolean(settings.busy && previous),
  };
  progress.plans[date] = plan;
  return plan;
}

export function currentPlan(data,date) {
  const plan = data.progress.plans[date] ?? createPlan(data,date);
  const tasks = plan.tasks.filter(task => !['test','speak','errors'].includes(task.id));
  for (const entry of data.progress.external.filter(entry => entry.date===date)) {
    for (const task of tasks) {
      const question = task.questions.find(question => question.id===entry.question.id);
      const saved = question && task.results[question.id];
      if (question && (!saved || saved.source==='练习模块')) {
        task.results[question.id] = {first:entry.first ?? entry.correct,correct:entry.correct,tries:entry.tries ?? 1,source:'练习模块'};
      }
    }
  }
  return plan;
}

export function nextQuestion(task,plan) {
  if (taskStats(task,plan).done) return null;
  return task.questions.find(q => !task.results[q.id]) ??
    task.questions.filter(q=>!task.results[q.id].correct)
      .sort((a,b)=>task.results[a.id].tries-task.results[b.id].tries)[0];
}

export function nextTask(plan) {
  return plan.tasks.find(task => !taskStats(task,plan).done);
}

export function grade(data,plan,task,question,answer,skipped = false) {
  const correct = !skipped && isCorrect(question,answer);
  const previous = task.results[question.id];
  task.results[question.id] = {first:previous?.first ?? correct, correct, tries:(previous?.tries ?? 0)+1};
  noteResult(data.progress,question,correct,plan.date,task.id==='errors'||task.id==='review');
  if (question.wordId) {
    const word = data.vocabulary.words.find(word => word.id===question.wordId);
    if (word && (word.memory?.last!==plan.date || (correct && word.reps===0))) {
      scheduleWord(word,correct,plan.date);
      data.vocabulary.log.push({id:word.id,day:plan.date,mode:'review',ok:correct});
    }
  } else if (question.schedule) {
    const item = data.progress.memory[question.id] ?? {};
    if (item.memory?.last!==plan.date || (correct && !item.reps)) scheduleWord(item,correct,plan.date);
    data.progress.memory[question.id] = {...item,question};
  }
  return correct;
}

export function weeklyExam(data,plan) {
  const key = weekStart(plan.date);
  if (data.progress.exams[key]) return data.progress.exams[key];
  const recent = Object.values(data.progress.plans)
    .filter(day => day.date>=dayOffset(-6,plan.date) && day.date<=plan.date).reverse();
  const pools = ['words','chunks','listen','reductions','review','errors'].map(id =>
    recent.flatMap(day => day.tasks.find(task=>task.id===id)?.questions ?? []));
  const questions = mix(...pools,sentences,listening,reductions).slice(0,15);
  return (data.progress.exams[key] = {id:'weekly', requested:15,target:90,questions,results:{},cursor:0});
}

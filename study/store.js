import { day, dayOffset, scheduleWord } from './calendar.js';

let connection;
const updates = typeof BroadcastChannel === 'function' ? new BroadcastChannel('horbar-study') : null;
const blankVocabulary = () => ({words:[], log:[], corrections:[], version:1});
const blankProgress = () => ({plans:{}, errors:{}, memory:{}, external:[], exams:{}, settings:{}, recordings:[]});

export function openDB() {
  connection ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('pocket-deutsch', 2);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('app')) db.createObjectStore('app');
      if (!db.objectStoreNames.contains('recordings')) db.createObjectStore('recordings');
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => { db.close(); connection = undefined; };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('请关闭仍打开旧版网站的标签页，再重新加载。'));
  }).catch(error => { connection = undefined; throw error; });
  return connection;
}

async function transaction(mutator, media) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(media ? ['app','recordings'] : ['app'], mutator ? 'readwrite' : 'readonly');
    const store = tx.objectStore('app');
    const words = store.get('state');
    const study = store.get('daily-study');
    let result;
    let error;
    study.onsuccess = () => {
      const data = {vocabulary:words.result ?? blankVocabulary(), progress:study.result ?? blankProgress()};
      try {
        result = mutator ? mutator(data) : data;
        if (mutator) {
          store.put(data.vocabulary, 'state');
          store.put(data.progress, 'daily-study');
          if (media) media(tx.objectStore('recordings'));
        }
      } catch (reason) {
        error = reason;
        tx.abort();
      }
    };
    tx.oncomplete = () => {
      if (mutator) updates?.postMessage('changed');
      resolve(result);
    };
    tx.onabort = () => reject(error ?? tx.error ?? new Error('保存被中断'));
  });
}

export const readStudy = () => transaction();
export const changeStudy = mutator => transaction(mutator);
export const updateVocabulary = fn => changeStudy(({vocabulary}) => { fn(vocabulary); return vocabulary; });
export const subscribeStudy = fn => updates?.addEventListener('message', fn);

export function noteResult(progress, question, correct, date, retry = false) {
  const entry = progress.errors[question.id];
  if (!correct) {
    progress.errors[question.id] = {question, due:dayOffset(1,date), missed:(entry?.missed ?? 0)+1};
  } else if (retry && entry && entry.due <= date) {
    delete progress.errors[question.id];
  }
}

export function recordPractice(question, correct, category) {
  return changeStudy(({progress}) => {
    const date = day();
    noteResult(progress, question, correct, date, true);
    if (question.schedule) {
      const memory = progress.memory[question.id] ?? {};
      if (memory.memory?.last !== date || !correct) scheduleWord(memory, correct, date);
      progress.memory[question.id] = {...memory, question};
    }
    const previous = progress.external.find(item=>item.date===date && item.question.id===question.id);
    if (previous) { previous.correct=correct; previous.tries=(previous.tries ?? 1)+1; }
    else progress.external.push({date,question,correct,first:correct,tries:1,category});
  });
}

export const saveRecording = (id, blob, fn) => transaction(fn, store => store.put(blob,id));
export async function readRecording(id) {
  const db = await openDB();
  return new Promise((resolve,reject) => {
    const request = db.transaction('recordings').objectStore('recordings').get(id);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function fileData(blob) {
  return new Promise((resolve,reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function exportStudy() {
  const data = await readStudy();
  const recordings = await Promise.all(data.progress.recordings.map(async ({id}) => {
    const blob = await readRecording(id);
    return [id, blob ? await fileData(blob) : null];
  }));
  return {format:'horbar-study', version:1, ...data, recordings};
}

const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const dateKey = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
const audioPath = value => typeof value === 'string' && /^(audio|numbers\/audio|reductions\/audio)\/[a-z\d-]+\.mp3$/.test(value);
const questionShape = value => object(value) && ['id','prompt','answer'].every(key => typeof value[key] === 'string')
  && (!value.audio || audioPath(value.audio)) && (!value.chunk || audioPath(value.chunk))
  && (value.alternatives===undefined || Array.isArray(value.alternatives) &&
    value.alternatives.every(answer=>typeof answer==='string'));

export async function restoreStudy(backup) {
  const {vocabulary, progress, recordings} = backup ?? {};
  if (backup?.format !== 'horbar-study' || backup.version !== 1 ||
    !object(vocabulary) || !Array.isArray(vocabulary.words) ||
    !vocabulary.words.every(word => object(word) && ['id','de','zh','added','due'].every(key => typeof word[key] === 'string')) ||
    !Array.isArray(vocabulary.log) || !Array.isArray(vocabulary.corrections) ||
    !object(progress) || !['plans','errors','memory','exams','settings'].every(key => object(progress[key])) ||
    !Array.isArray(progress.external) || !Array.isArray(progress.recordings) || !Array.isArray(recordings) ||
    !Object.values(progress.errors).every(entry => questionShape(entry?.question) && dateKey(entry.due)) ||
    !Object.values(progress.memory).every(entry => questionShape(entry?.question) && dateKey(entry.due)) ||
    !progress.external.every(entry => questionShape(entry?.question) && dateKey(entry.date)) ||
    !Object.entries(progress.plans).every(([date, plan]) => dateKey(date) && date === plan?.date &&
      Array.isArray(plan.tasks) && plan.tasks.every(task => object(task) && typeof task.id === 'string' &&
        Array.isArray(task.questions) && task.questions.every(questionShape) && object(task.results))) ||
    !Object.values(progress.exams).every(task => object(task) && Array.isArray(task.questions) &&
      task.questions.every(questionShape) && object(task.results))) {
    throw new Error('无法恢复，请选择有效的 Hörbar 完整备份。');
  }
  const media = await Promise.all(recordings.map(async ([id,data]) => {
    if (typeof id !== 'string' || (data !== null && !/^data:(audio|video)\/[\w.+-]+;base64,/.test(data))) {
      throw new Error('备份的录音格式无效。');
    }
    return [id, data ? await (await fetch(data)).blob() : null];
  }));
  await transaction(data => Object.assign(data,{vocabulary,progress}), store => {
    store.clear();
    for (const [id,blob] of media) if (blob) store.put(blob,id);
  });
}

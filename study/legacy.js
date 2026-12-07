import { day } from './calendar.js';
import { changeStudy } from './store.js';
import { clips, practice } from '../lessons.js';
import { banks } from '../numbers/questions.js';
import { listeningQuestion } from './questions.js';

export function numberQuestion(question) {
  return {id:'number:'+question.id, answer:question.answer, audio:'numbers/audio/'+question.audio,
    prompt:'听写 · '+banks[question.category].label, format:question.category,
    source:'ElevenLabs 合成语音', schedule:true};
}

function savedList(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? '[]');
    return new Set(Array.isArray(value) ? value : []);
  } catch {
    return new Set();
  }
}

export function migrateMistakes() {
  return changeStudy(({progress,vocabulary})=>{
    if (progress.migratedMistakes) return;
    const first = day();
    const legacy = savedList('horbar-mistakes-v1');
    const numbers = savedList('a1-listening-errors');
    const migrated = [
      ...practice.filter(item=>legacy.has(item.id)&&clips[item.clip]).map(item=>listeningQuestion(item.clip)),
      ...Object.entries(banks).flatMap(([category,bank])=>bank.questions.filter(q=>numbers.has(q.id))
        .map(q=>numberQuestion({...q,category}))),
    ];
    for (const word of vocabulary.words) {
      const last = [...vocabulary.log].reverse().find(item=>item.id===word.id && item.mode!=='review');
      if (last && !last.ok) migrated.push({id:'word:'+word.id,wordId:word.id,syllabus:'words',
        prompt:'中译德 · '+word.zh,answer:[word.article,word.de.replace(/^(der|die|das)\s+/i,'')].filter(Boolean).join(' '),schedule:true});
    }
    for (const question of migrated) progress.errors[question.id] ??= {question,due:first,missed:1};
    progress.migratedMistakes=true;
  });
}

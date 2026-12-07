import { clips } from '../lessons.js';
import { cards } from '../reductions/cards.js';
import { commonGermanWords, commonGermanVerbs, commonVerbExamples } from '../pocket/word-lookup.js?v=2';
import { objectFeatures } from '../pocket/topics.js';
import { entryKey, initial } from './vocabulary.js';

const chunks = [
  ['Wie geht es dir?', '你好吗？'],
  ['Vielen Dank für deine Hilfe.', '非常感谢你的帮助。'],
  ['Kannst du mir bitte helfen?', '你能帮我一下吗？'],
  ['Ich hätte gern einen Kaffee.', '我想要一杯咖啡。'],
  ['Was kostet das?', '这个多少钱？'],
  ['Wo ist der Bahnhof?', '火车站在哪里？'],
  ['Ich habe das nicht verstanden.', '我没听懂。'],
  ['Können Sie das bitte wiederholen?', '您能再说一遍吗？'],
  ['Sprechen Sie bitte etwas langsamer.', '请您说慢一点。'],
  ['Ich bin auf dem Weg.', '我在路上。'],
  ['Das macht nichts.', '没关系。'],
  ['Bis morgen!', '明天见！'],
  ['Ich weiß es nicht.', '我不知道。'],
  ['Ich muss jetzt los.', '我现在得走了。'],
  ['Ich komme gleich zurück.', '我马上回来。'],
  ['Ich nehme das.', '我要这个。'],
  ['Die Rechnung, bitte.', '请结账。'],
  ['Wie komme ich zum Bahnhof?', '我怎么去火车站？'],
  ['Ich melde mich später.', '我晚点联系你。'],
  ['Hast du heute Zeit?', '你今天有空吗？'],
  ['Das klingt gut.', '听起来不错。'],
  ['Ich bin damit einverstanden.', '我同意。'],
  ['Ich warte auf den Bus.', '我在等公交。'],
  ['Gute Besserung!', '祝你早日康复！'],
  ['Viel Spaß!', '玩得开心！'],
  ['Mach dir keine Sorgen.', '别担心。'],
  ['Ich möchte einen Termin vereinbaren.', '我想预约。'],
  ['Darf ich hier sitzen?', '我可以坐这儿吗？'],
  ['Ich brauche noch etwas Zeit.', '我还需要一点时间。'],
  ['Das passt mir gut.', '这个时间很适合我。'],
];

export function stockVocabulary(vocabulary, date) {
  const keys = new Set(vocabulary.words.map(word => entryKey(word.de)));
  const candidates = [
    ...[...commonGermanWords.values()].map(word => {
      const verb = commonGermanVerbs.get(word.de);
      return verb && !word.article ? {...word,...verb,pos:'动词'} : word;
    }),
    ...chunks.map(([de,zh]) => ({de,zh,type:'预制语块',tags:'日常口语'})),
    ...[...commonVerbExamples.values()].flatMap(lines=>lines.split('\n').map(line=>{
      const [de,zh]=line.split('|').map(value=>value.trim());
      return {de,zh,type:'句型',tags:'日常语块'};
    })),
    ...objectFeatures.flatMap(([label,entries]) => entries.map(([de,zh])=>({de,zh,tags:label,type:de.includes(' ')?'词组':'单词'}))),
  ];
  for (const word of candidates) {
    if (!word.de || !word.zh || keys.has(entryKey(word.de))) continue;
    vocabulary.words.push(initial({...word, added:date, ...(word.article ? {pos:'名词'} : {})}));
    keys.add(entryKey(word.de));
  }
}

export async function dictionaryReserve() {
  const response = await fetch(new URL('../pocket/dictionary/zh-de.json',import.meta.url));
  if (!response.ok) return [];
  const entries = Object.entries(await response.json());
  return entries.filter(([de,row])=>Array.isArray(row) && /^[\p{L}]{3,10}$/u.test(de) &&
      ['der','die','das'].includes(row[1]) && row[0] && row[0].length<=36)
    .map(([de,[zh,article,plural]])=>({de,zh,article,plural,pos:'名词',tags:'词典补充'}));
}

export function addReserve(vocabulary,candidates,count,date) {
  const seen = new Set(vocabulary.words.map(word=>entryKey(word.de)));
  const offset = Math.floor(Date.parse(date)/86400000)%candidates.length;
  for (let i=0;i<candidates.length && count>0;i++) {
    const word = candidates[(offset+i)%candidates.length];
    if (seen.has(entryKey(word.de))) continue;
    vocabulary.words.push(initial({...word,added:date}));
    seen.add(entryKey(word.de));
    count--;
  }
}

export function wordQuestion(word, strict = false) {
  const bare = word.article ? word.de.replace(/^(der|die|das)\s+/i,'') : word.de;
  return {
    id:'word:'+word.id, wordId:word.id, schedule:true,
    prompt:'中译德 · '+word.zh+(word.article && strict ? '（含冠词）' : ''),
    answer:[word.article,bare].filter(Boolean).join(' '),
    alternatives:word.article && !strict ? [bare] : [],
    hint:word.exDe?.split('\n')[0] ?? '',
  };
}

export const listeningQuestion = clip => ({
  id:'human:'+clip, audio:'audio/'+clip+'.mp3',
  prompt:'听录音，写出你听到的德语。数字可填写阿拉伯数字。',
  answer:clips[clip][1], alternatives:/^\d+$/.test(clips[clip][2]) ? [clips[clip][2]] : [],
  source:'德国母语者真人录音', schedule:true, clipId:clip,
});
export const listening = Object.keys(clips).filter(id => id !== 'morning2').map(listeningQuestion);

export const reductions = [
  ...cards.map(card => ({
    id:'reduction:'+card.id, answer:card.spoken, alternatives:card.full ? [card.full] : [],
    chunk:'reductions/audio/'+card.id+'-chunk.mp3', audio:'reductions/audio/'+card.id+'.mp3',
    prompt:'先听词组，再听整句，写出整句。', source:'Deutsch Hörlabor 合成语音',
    hint:card.tip, schedule:true,
  })),
  {...listeningQuestion('morning'), id:'reduction:morning', chunk:'audio/morning2.mp3',
    prompt:'对照两种发音，听写这句问候。', hint:'留意 guten 和 Morgen 的 -en 词尾。'},
];

export const speakingPrompts = [
  '在咖啡馆点单、问价格并结账。用德语说完整句子。',
  '介绍自己今天做过的三件事，再说说明天的计划。',
  '模拟问路和指路。说出目的地、方向和大致时间。',
  '对照生活口语录音跟读，然后脱离原句复述。',
  '模拟预约。说明来意、日期、时间并确认对方的答复。',
];

export const sentences = [
  {id:'sentence:cafe',prompt:'在咖啡馆点单。用 ich hätte gern 说「我想要一杯咖啡」。',
    answer:'Ich hätte gern einen Kaffee.', alternatives:['Ich hätte gerne einen Kaffee.']},
  {id:'sentence:bill',prompt:'在餐厅吃完饭。用 bitte 和 Rechnung 礼貌地请店员结账。',
    answer:'Die Rechnung, bitte.', alternatives:['Bitte die Rechnung.']},
  {id:'sentence:repeat',prompt:'填空 · Können Sie das bitte ___?（您能再说一遍吗？）',
    answer:'wiederholen'},
  {id:'sentence:wait',prompt:'填空 · Ich warte ___ den Bus.（我在等公交。）',
    answer:'auf'},
  {id:'sentence:appointment',prompt:'给诊所打电话。用 vereinbaren 说「我想预约」。',
    answer:'Ich möchte einen Termin vereinbaren.'},
  {id:'sentence:station',prompt:'问路。用 Wie komme ich … 说「我怎么去火车站？」',
    answer:'Wie komme ich zum Bahnhof?', alternatives:['Wie komme ich zu dem Bahnhof?']},
].map(item=>({...item,schedule:true}));

export function normalizeAnswer(value, format) {
  const text = value.normalize('NFKC').trim();
  if (format === 'codes') return text.replace(/[\s()-]/g,'');
  if (format === 'dates' || format === 'times') {
    const parts = text.match(/^(\d{1,2})\s*[.:／/-]\s*(\d{1,2})\.?$/);
    return parts ? Number(parts[1])+':'+Number(parts[2]) : '';
  }
  if (format === 'numbers' || format === 'prices') {
    const number = text.replace(/\s*€$/,'').replace(',','.');
    return /^\d+(\.\d{1,2})?$/.test(number) ? String(Number(number)) : '';
  }
  return text.toLocaleLowerCase('de').replace(/ß/g,'ss').replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue')
    .replace(/[’']/g,'').replace(/[.,!?;:“”„"]/g,' ').replace(/\s+/g,' ').trim();
}

export function isCorrect(question, input) {
  const typed = normalizeAnswer(input,question.format);
  return Boolean(typed && [question.answer,...(question.alternatives ?? [])]
    .some(answer => normalizeAnswer(answer,question.format) === typed));
}

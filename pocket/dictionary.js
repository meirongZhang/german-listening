import { commonGermanWords, commonVerbExamples, commonGrammarWord, commonVerbWord } from './word-lookup.js?v=2';

let dictionaries;

async function loadDictionaries() {
  const files = ['zh-de.json', 'verb-de.json', 'grammar-de.json'];
  return Promise.all(files.map(async file => {
    const response = await fetch(new URL('./dictionary/' + file, import.meta.url));
    if (!response.ok) throw new Error('词典暂不可用');
    return response.json();
  }));
}

export async function lookupDictionary(text) {
  const query = text.normalize('NFC').trim();
  if (!query || query.length > 200) return {};
  dictionaries ??= loadDictionaries().catch(error => {
    dictionaries = undefined;
    throw error;
  });
  const [wordDictionary, verbDictionary, grammarDictionary] = await dictionaries;
  function lookupVerb(word){
    const common=commonVerbWord(word);
    if(common)return {...common,verbExamples:commonVerbExamples.get(common.inf)||''};
    if (!Object.hasOwn(verbDictionary,word)) return {};
    const item=verbDictionary[word];
    const inf=typeof item==='string'?item:word;
    return {inf,...(typeof item==='string'?verbDictionary[item]:item)};
  }

  function lookupGrammar(word){
    const common=commonGrammarWord(word);
    if(common)return common;
    if(!Object.hasOwn(grammarDictionary,word))return {};
    const item=grammarDictionary[word];
    const de=typeof item==='string'?item:word;
    const [kind,comparative='',superlative='',antonym='']=typeof item==='string'?grammarDictionary[de]:item;
    if(kind==='a')return {de,pos:'形容词',comparative,superlative,antonym};
    return {de,pos:kind==='p'?'介词':'名词'};
  }
  function dictionaryMeaning(word){
   const row=Object.hasOwn(wordDictionary,word)?wordDictionary[word]:null;
   return Array.isArray(row)?row[0]:'';
  }
  function bundledEntry(text) {
    const alternatives=[...new Set([text,text.toLocaleLowerCase('de')])];
    for(const word of alternatives){
      const hit=Object.hasOwn(wordDictionary,word)?wordDictionary[word]:null;
      const root=typeof hit==='string'?hit:word;
      const row=typeof hit==='string'?wordDictionary[root]:hit;
      const [zh='',article='',plural='',kind='']=Array.isArray(row)?row:[];
      if(article)return {de:root,zh,article,plural,pos:'名词',source:'wiktionary'};

      const commonNoun=commonGermanWords.get(root);
      if(commonNoun?.article)return {...commonNoun,pos:'名词',source:'built-in'};
      let grammar=lookupGrammar(word);
      if(!grammar.pos&&root!==word)grammar=lookupGrammar(root);
      const verb=lookupVerb(root);
      if(verb.inf&&(!grammar.pos||(!grammar.comparative&&verb.inf!==word)))return {de:verb.inf,zh:commonGermanWords.get(verb.inf)?.zh||dictionaryMeaning(verb.inf)||zh,pos:'动词',...verb,source:'wiktionary'};
      if(grammar.pos){
        const {de=root,...details}=grammar;
        return {de,...details,zh:details.zh||dictionaryMeaning(de)||zh,source:details.zh?'built-in':'wiktionary'};
      }
      if(zh)return {de:root,zh,...(kind==='n'?{pos:'名词'}:{}),source:'wiktionary'};
    }
    return null;
  }
  return bundledEntry(query) ?? {};
}

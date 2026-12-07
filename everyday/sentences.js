import { openDB, readStudy, subscribeStudy, updateVocabulary } from '../study/store.js';
import { initial, seedVocabulary } from '../study/vocabulary.js';
import { isSentence } from '../study/word-kinds.js';

const pageSize = 12;

export function mountSentences(root) {
  const byId = id => root.querySelector('#sentence-'+id);
  const form = byId('form');
  const list = byId('list');
  const notice = byId('notice');
  const search = byId('search');
  let words = [];
  let page = 0;
  let editId;
  let ready;
  let utterance;

  function draw() {
    const filter = search.value.trim().toLocaleLowerCase('de');
    const matches = words.filter(word => [word.de,word.zh,word.tags]
      .some(value => value?.toLocaleLowerCase('de').includes(filter)));
    const pages = Math.max(1,Math.ceil(matches.length/pageSize));
    page = Math.min(page,pages-1);
    list.replaceChildren(...matches.slice(page*pageSize,(page+1)*pageSize).map(sentenceCard));
    byId('count').textContent = matches.length ? matches.length+' 句 · '+(page+1)+' / '+pages+' 页' : '暂无符合条件的句子。';
    byId('previous').disabled = page===0;
    byId('next').disabled = page+1>=pages;
    byId('paging').hidden = pages<2;
  }

  function sentenceCard(word) {
    const card = document.createElement('li');
    const german = document.createElement('strong');
    const chinese = document.createElement('p');
    const controls = document.createElement('div');
    const play = document.createElement('button');
    const edit = document.createElement('button');
    german.lang = 'de';
    german.textContent = word.de;
    chinese.textContent = word.zh;
    controls.className = 'player-controls';
    play.type = edit.type = 'button';
    play.className = edit.className = 'secondary';
    play.textContent = '合成朗读';
    edit.textContent = '编辑';
    play.onclick = () => pronounce(word.de);
    edit.onclick = () => showEditor(word);
    controls.append(play,edit);
    card.append(german,chinese,controls);
    return card;
  }

  function pronounce(german) {
    if (!window.speechSynthesis || typeof SpeechSynthesisUtterance !== 'function') {
      notice.textContent = '当前浏览器不支持合成朗读。';
      return;
    }
    stop();
    utterance = new SpeechSynthesisUtterance(german);
    utterance.lang = 'de-DE';
    const germanVoice = speechSynthesis.getVoices().find(voice=>voice.lang==='de-DE');
    if (germanVoice) utterance.voice = germanVoice;
    utterance.onerror = event => {
      if (!['canceled','interrupted'].includes(event.error)) notice.textContent = '暂时无法朗读。';
    };
    speechSynthesis.speak(utterance);
  }

  function stop() {
    if (utterance) window.speechSynthesis?.cancel();
    utterance = undefined;
  }

  function showEditor(word) {
    editId = word?.id;
    form.elements.de.value = word?.de ?? '';
    form.elements.zh.value = word?.zh ?? '';
    form.hidden = false;
    form.elements.de.focus();
  }

  async function refresh() {
    try {
      ready ??= openDB().then(seedVocabulary).catch(error=>{ready=undefined;throw error;});
      await ready;
      const {vocabulary} = await readStudy();
      words = vocabulary.words.filter(isSentence).reverse();
      draw();
    } catch (error) {
      notice.textContent = '无法读取本机句子：'+error.message;
    }
  }

  search.oninput = () => { page=0;draw(); };
  byId('previous').onclick = () => { page--;draw(); };
  byId('next').onclick = () => { page++;draw(); };
  byId('add').onclick = () => showEditor();
  byId('cancel').onclick = () => { form.hidden=true; };
  form.onsubmit = async event => {
    event.preventDefault();
    const de = form.elements.de.value.trim();
    const zh = form.elements.zh.value.trim();
    if (!de || !zh) return;
    const save = byId('save');
    save.disabled = true;
    try {
      await updateVocabulary(vocabulary=>{
        const duplicate = vocabulary.words.some(word=>word.id!==editId && word.de.trim().toLocaleLowerCase('de')===de.toLocaleLowerCase('de'));
        if (duplicate) throw new Error('已保存过这条德语内容。');
        if (editId) {
          const word = vocabulary.words.find(word=>word.id===editId);
          if (!word) throw new Error('找不到这张句子卡，请重新打开。');
          Object.assign(word,{de,zh});
        } else vocabulary.words.push(initial({de,zh,type:'句型'}));
      });
      form.hidden = true;
      search.value = '';
      page = 0;
      await refresh();
      notice.textContent = '句子已保存。';
    } catch (error) {
      notice.textContent = error.message || '句子未能保存，请重试。';
    } finally { save.disabled=false; }
  };
  subscribeStudy(()=>{ if (!root.hidden) refresh(); });
  return {refresh,stop};
}

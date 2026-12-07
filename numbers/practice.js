import { banks } from './questions.js';
import { day } from '../study/calendar.js';
import { readStudy, recordPractice } from '../study/store.js';
import { migrateMistakes, numberQuestion } from '../study/legacy.js';
import { isCorrect } from '../study/questions.js';

export function mountNumberPractice(root, onPlay) {
  const el = id => root.querySelector('#numbers-' + id);
  const audio = el('audio');
  const items = Object.entries(banks).flatMap(([category,bank])=>bank.questions.map(q=>({...q,category})));
  let errors = new Set();
  const ready = migrateMistakes().catch(()=>{});
  let filter = 'mixed', mode = 'dictation', queue = [], index = 0, generation = 0;
  let drafts = new Map(), timer, active = false;
  const current = () => queue[index];
  const categories = [['mixed','全部混合',items.length],...Object.entries(banks).map(([id,b])=>[id,b.label,b.questions.length])];
  const buttons = categories.map(([id,label,count])=>{
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'secondary';
    button.setAttribute('aria-label', label + ' · ' + count);
    const quantity = document.createElement('span');
    quantity.textContent = count + ' 题';
    button.append(label, quantity);
    button.onclick = () => { filter = id; reset(); };
    el('categories').append(button);
    return button;
  });
  function stop() {
    generation++;
    active = false;
    clearTimeout(timer);
    audio.pause();
    audio.loop = false;
    el('repeat').setAttribute('aria-pressed', 'false');
    audio.onended = null;
    audio.onerror = null;
    el('stop').disabled = true;
  }
  function reset(shuffle = false) {
    stop();
    queue = items.filter(q=>(filter==='mixed'||filter===q.category)&&(mode!=='errors'||errors.has(q.id)));
    if (shuffle || filter==='mixed') {
      for(let i=queue.length-1;i>0;i--) {
        const j = Math.floor(Math.random()*(i+1));
        [queue[i],queue[j]]=[queue[j],queue[i]];
      }
    }
    index = 0;
    render();
  }
  function render() {
    const q = current();
    const bank = q && banks[q.category];
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(categories[i][0]===filter)));
    el('progress').textContent = q ? bank.label+' · 第 '+(index+1)+' / '+queue.length+' 题' : '目前没有要重练的错题';
    el('source').textContent = q ? '合成语音 · ElevenLabs Marcus（标准德语）' : '';
    el('guide').textContent = bank?.hint || '';
    el('answer').placeholder = bank?.format || '';
    el('answer').inputMode = q?.category==='times' || q?.category==='dates' ? 'text' : q?.category==='prices' ? 'decimal' : 'numeric';
    el('answer').value = q ? drafts.get(q.id) || '' : '';
    el('practice').hidden = !q || mode==='loop';
    el('play').textContent = mode==='loop' ? '▶ 开始循环听' : '▶ 播放本题';
    el('play').disabled = !q;
    el('repeat').disabled = !q;
    el('prev').disabled = index===0;
    el('next').disabled = index>=queue.length-1;
    for (const id of ['notice','feedback','reveal']) el(id).textContent = '';
  }
  function move(step) {
    const target = index + step;
    if (target<0 || target>=queue.length) return;
    stop();
    index = target;
    render();
    if (step > 0) play();
  }
  function play(repeatQuestion = false) {
    stop();
    const q = current();
    if (!q) return;
    onPlay();
    active = true;
    el('stop').disabled = false;
    audio.loop = repeatQuestion;
    el('repeat').setAttribute('aria-pressed', String(repeatQuestion));
    el('notice').textContent = repeatQuestion ? '正在循环本题' : '正在播放…';
    const token = generation;
    let repeats = 0;
    function failed() {
      if (token!==generation) return;
      stop();
      el('notice').textContent = '这题未能播放，请再点一次播放。';
    }
    function ended() {
      if (token!==generation || !active) return;
      if (mode!=='loop') {
        active = false;
        el('stop').disabled = true;
        el('notice').textContent = '播完了，答题时间不限。';
        return;
      }
      displayAnswer(el('reveal'),q);
      if (++repeats===1) timer = setTimeout(say,1100);
      else timer = setTimeout(()=>{
        if (token!==generation) return;
        index=(index+1)%queue.length;
        render();
        play();
      },1800);
    }
    function say() {
      if (token!==generation) return;
      const source = new URL('./audio/' + q.audio, import.meta.url).href;
      if (audio.src !== source) audio.src = source;
      audio.currentTime = 0;
      audio.playbackRate = Number(el('rate').value);
      audio.onended = ended;
      audio.onerror = failed;
      audio.play().catch(failed);
    }
    say();
  }
  function displayAnswer(target, q, right = false) {
    const germanLine = document.createElement('span');
    germanLine.lang = 'de';
    germanLine.textContent = q.speech;
    const value = q.category === 'prices' ? q.answer+' €' : q.answer;
    target.replaceChildren((right ? '✓ 答对了　' : '答案　')+value, document.createElement('br'), germanLine);
  }
  function grade(reveal) {
    const q = current();
    const value = el('answer').value;
    if (!reveal && !value.trim()) { el('feedback').textContent='先写下你听到的内容。'; return; }
    const question = numberQuestion(q);
    const right = !reveal && isCorrect(question,value);
    ready.then(()=>recordPractice(question,right,'numbers')).catch(()=>{
      el('notice').textContent='判题完成，但无法保存。';
    });
    displayAnswer(el('feedback'),q,right);
  }
  el('mode').onchange = async e=>{
    const selected = e.target.value;
    if (selected==='errors') {
      try {
        await ready;
        const {progress} = await readStudy();
        errors = new Set(items.filter(q=>progress.errors['number:'+q.id]?.due<=day()).map(q=>q.id));
      } catch {
        el('notice').textContent='暂时无法读取错题。';
        return;
      }
    }
    if (el('mode').value!==selected) return;
    mode=selected;
    reset();
  };
  el('shuffle').onclick = () => reset(true);
  el('play').onclick = () => play();
  el('repeat').onclick = () => {
    if (audio.loop) {
      stop();
      el('notice').textContent = '已停止循环。';
    } else play(true);
  };
  el('rate').onchange = () => { audio.playbackRate = Number(el('rate').value); };
  el('stop').onclick = () => { stop(); el('notice').textContent='已停止。'; };
  el('prev').onclick = () => move(-1);
  el('next').onclick = () => move(1);
  el('answer').oninput = e=>{ drafts.set(current().id,e.target.value); el('feedback').textContent=''; };
  el('show').onclick = () => grade(true);
  el('practice').onsubmit = e=>{ e.preventDefault(); grade(false); };
  reset();
  return () => {
    if (!active) return;
    stop();
    el('notice').textContent = '已停止。';
  };
}

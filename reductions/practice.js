import { cards } from './cards.js';
import { isCorrect, reductions } from '../study/questions.js';
import { recordPractice } from '../study/store.js';
export function mountReductionPractice(root) {
  const el = name => root.querySelector('#reduction-' + name);
  const sound = el('audio');
  const demo = el('demo');
  const notice = el('notice');
  const reveal = el('reveal');
  const answer = el('answer');
  let index = 0;
  let playback = 0;
  let slow = false;

  function stop() {
    playback++;
    sound.pause();
    demo.pause();
    notice.textContent = '';
  }

  function draw() {
    stop();
    sound.loop = false;
    el('loop').setAttribute('aria-pressed', 'false');
    if (sound.hasAttribute('src')) {
      sound.removeAttribute('src');
      sound.load();
    }
    const card = cards[index];
    el('counter').textContent = (index + 1) + ' / ' + cards.length;
    el('chunk-text').textContent = card.chunk;
    el('sentence-text').textContent = card.spoken;
    el('translation').textContent = card.zh;
    el('focus').textContent = card.focus;
    el('full').textContent = card.full ? '完整说法 · ' + card.full : '';
    el('tip').textContent = card.tip;
    el('input').value = '';
    el('result').textContent = '';
    el('demo-row').hidden = card.id !== 'kann-er';
    answer.hidden = true;
    reveal.setAttribute('aria-expanded', 'false');
    reveal.textContent = '看原句';
    el('previous').disabled = index === 0;
    el('next').disabled = index === cards.length - 1;
  }

  async function play(chunk) {
    stop();
    const attempt = playback;
    const file = cards[index].id + (chunk ? '-chunk' : '') + '.mp3';
    const url = new URL('./audio/' + file, import.meta.url).href;
    if (sound.src !== url) sound.src = url;
    else if (sound.currentTime) sound.currentTime = 0;
    sound.playbackRate = slow ? .75 : 1;
    notice.textContent = chunk ? '正在播放词组。' : '正在播放整句。';
    try {
      await sound.play();
    } catch (error) {
      if (attempt === playback) notice.textContent = '音频未能播放，请再试一次。';
    }
  }

  el('chunk').onclick = () => play(true);
  el('sentence').onclick = () => play(false);
  el('stop').onclick = stop;
  el('slow').onclick = event => {
    slow = !slow;
    sound.defaultPlaybackRate = slow ? .75 : 1;
    sound.playbackRate = slow ? .75 : 1;
    event.target.setAttribute('aria-pressed', String(slow));
  };
  el('loop').onclick = event => {
    sound.loop = !sound.loop;
    event.target.setAttribute('aria-pressed', String(sound.loop));
  };
  el('previous').onclick = () => { index--; draw(); };
  el('next').onclick = () => { index++; draw(); };
  reveal.onclick = () => {
    answer.hidden = !answer.hidden;
    reveal.setAttribute('aria-expanded', String(!answer.hidden));
    reveal.textContent = answer.hidden ? '看原句' : '隐藏原句';
  };
  el('dictation').onsubmit = async event => {
    event.preventDefault();
    const typed = el('input').value.trim();
    if (!typed) return;
    const question = reductions[index];
    const correct = isCorrect(question,typed);
    el('result').textContent = correct?'答对了。':'需要重练。';
    answer.hidden = false;
    reveal.setAttribute('aria-expanded','true');
    reveal.textContent = '隐藏原句';
    try { await recordPractice(question,correct,'reductions'); }
    catch { el('result').textContent = '判题完成，但无法保存。'; }
  };
  demo.addEventListener('play', () => {
    playback++;
    sound.pause();
    notice.textContent = '正在播放慢速与原速示范。';
  });
  sound.addEventListener('ended', () => { notice.textContent = '播放完毕。'; });
  draw();
  return stop;
}

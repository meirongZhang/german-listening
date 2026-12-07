import { clips, license, modules, practice, source } from './lessons.js?v=3';
import { mountNumberPractice } from './numbers/practice.js';
import { mountReductionPractice } from './reductions/practice.js';
import { mountModuleNav, setCurrentModule } from './navigation.js';

const byId = id => document.getElementById(id);
const audio = byId('audio');
const exercise = byId('exercise');
const status = byId('status');
const credits = byId('sources');
const nav = byId('modules');
const numberPractice = byId('number-practice');
const stopNumberPractice = mountNumberPractice(numberPractice, () => audio.pause());
const reductionPractice = byId('reduction-practice');
const stopReductionPractice = mountReductionPractice(reductionPractice);
const savedKey = 'horbar-mistakes-v1';
const rates = [0.75, 1, 1.25];
const positions = {};
let section = 'real';
let mistakes = readMistakes();
let activeReview = null;
let choice = null;
let revealed = false;
let loopClip = 'morning';
let looping = true;
let rate = 1;
let bars = [];
let mediaToken = 0;

function readMistakes() {
  try {
    const saved = JSON.parse(localStorage.getItem(savedKey) || '[]');
    return new Set(Array.isArray(saved) ? saved.filter(id => practice.some(item => item.id === id)) : []);
  } catch {
    return new Set();
  }
}

function saveMistakes() {
  try {
    localStorage.setItem(savedKey, JSON.stringify([...mistakes]));
    return true;
  } catch {
    return false;
  }
}

function lessonList() {
  return practice.filter(item => item.module === section);
}

function currentLesson() {
  return section === 'notebook' ? activeReview : lessonList()[positions[section] || 0];
}

const moduleLinks = mountModuleNav(nav, new URL('./', import.meta.url));

credits.innerHTML = '<h2>录音来源与授权</h2><p>标注为真人录音的音频由德国柏林母语者 ' +
  '<a href="https://commons.wikimedia.org/wiki/User:Jeuwre">Jeuwre</a>。音频由 Wikimedia Commons 提供，采用 ' +
  '<a href="' + license + '">CC BY-SA 4.0</a> 授权。本站使用 Commons 转码的 MP3，保留原始录音内容。</p>' +
  '<p>数字听力题库使用原站的 ElevenLabs Marcus 合成语音，播放器会标注语音来源。</p>' +
  '<p>连读弱读使用 Deutsch Hörlabor 的德语合成示范音频。</p>' +
  '<ul>' + Object.entries(clips).map(([id, [, text]]) => '<li><a href="' + source(id) +
    '" lang="de">' + text + (id === 'morning2' ? ' (2)' : '') + '</a></li>').join('') + '</ul>';

function renderRoute() {
  const hash = location.hash.slice(1);
  if (!hash) {
    location.replace(new URL('./pocket/', import.meta.url));
    return;
  }
  if (section === 'numbers' && hash !== 'numbers') stopNumberPractice();
  if (section === 'reductions' && hash !== 'reductions') stopReductionPractice();
  if (hash === 'sources') {
    if (!byId('module-title').textContent) {
      section = 'reductions';
      setCurrentModule(moduleLinks, section);
      render();
    }
    credits.hidden = false;
    credits.scrollIntoView();
    return;
  }
  credits.hidden = true;
  section = Object.hasOwn(modules, hash) ? hash : 'real';
  activeReview = null;
  setCurrentModule(moduleLinks, section);
  render();
}

function render() {
  mediaToken++;
  audio.pause();
  bars = [];
  choice = null;
  revealed = false;
  status.textContent = '';
  const isNumbers = section === 'numbers';
  const isReductions = section === 'reductions';
  numberPractice.hidden = !isNumbers;
  reductionPractice.hidden = !isReductions;
  byId('section-head').hidden = isNumbers;
  exercise.hidden = isNumbers || isReductions;
  numberPractice.parentElement.setAttribute('aria-labelledby', isNumbers ? 'numbers-title' : 'module-title');
  byId('module-title').textContent = modules[section].title;
  const description = byId('module-description');
  description.textContent = modules[section].description ?? '';
  description.hidden = !description.textContent;
  const counter = byId('counter');
  if (isNumbers || isReductions) {
    counter.textContent = '';
    exercise.replaceChildren();
    audio.removeAttribute('src');
    audio.load();
    return;
  }

  const item = currentLesson();
  const isLoop = section === 'loop';
  if (!item && !isLoop) {
    audio.removeAttribute('src');
    audio.load();
    if (section !== 'notebook') {
      counter.textContent = '';
      exercise.innerHTML = '<p>暂无练习。</p>';
      return;
    }

    counter.textContent = mistakes.size + ' 题';
    exercise.innerHTML = mistakes.size ? '<ul class="review-list">' + practice
      .filter(lesson => mistakes.has(lesson.id))
      .map(lesson => '<li><span>' + modules[lesson.module].title + ' · 第 ' +
        (modules[lesson.module].exercises.findIndex(row => row[0] === lesson.clip) + 1) +
        ' 题</span><button class="secondary" data-review="' + lesson.id + '">复习这题</button></li>').join('') +
      '</ul>' : '<p>还没有待复习的题目。</p><a href="#real">去做真人听力</a>';
    return;
  }
  const id = isLoop ? loopClip : item.clip;
  counter.textContent = isLoop ? '' : section === 'notebook' ? '复习中' :
    ((positions[section] || 0) + 1) + ' / ' + lessonList().length;
  exercise.innerHTML = (isLoop ? '<div class="actions"><label for="clip">练习录音</label>' +
    '<select id="clip">' + Object.entries(clips).map(([key, [, text]]) =>
      '<option lang="de" value="' + key + '"' + (key === id ? ' selected' : '') + '>' +
      text + (key === 'morning2' ? ' (2)' : '') + '</option>').join('') + '</select></div>' : '') +
    player(id, isLoop) + (isLoop ? answer(id) : quiz(item));
  bars = [...exercise.querySelectorAll('.wave span')];
  audio.src = './audio/' + id + '.mp3';
  audio.loop = isLoop && looping;
  audio.playbackRate = rate;
  updatePlayer();
}

function player(id, isLoop) {
  return '<div class="player"><div class="player-top"><span class="source-label">● 真人录音 · 德国母语者</span>' +
    '<a href="' + source(id) + '" target="_blank" rel="noopener" aria-label="在新标签页查看原始录音">原始录音 ↗</a></div>' +
    '<div class="wave" aria-hidden="true">' + Array.from({length: 54}, (_, i) =>
      '<span style="height:' + (13 + Math.round(68 * Math.abs(Math.sin(i * 1.67) * Math.sin(i * .15)))) + '%"></span>').join('') +
    '</div><div class="player-controls"><button class="play" data-action="play">▶ 播放</button>' +
    '<button class="secondary" data-action="restart">重听</button>' +
    '<select id="rate" aria-label="播放速度">' + rates.map(value => '<option value="' + value + '"' +
      (value === rate ? ' selected' : '') + '>' + value + '×</option>').join('') + '</select>' +
    (isLoop ? '<button class="secondary" data-action="loop" aria-pressed="' + looping +
      '">循环 ' + (looping ? '开' : '关') + '</button>' : '') +
    '<span class="time">0:00 / –:––</span></div></div>';
}

function answer(id, note, hidden = false) {
  const [, text, translation] = clips[id];
  return '<div class="answer"' + (hidden ? ' hidden' : '') + '><p><strong lang="de">' +
    text + '</strong> · ' + translation + '</p>' + (note ? '<p>' + note + '</p>' : '') + '</div>';
}

function quiz(item) {
  return '<div class="quiz"><p>' + modules[item.module].prompt + '</p><div class="choices">' +
    item.choices.map((value, i) => '<button class="choice" data-choice="' + i + '"' +
      (item.module === 'real' ? ' lang="de"' : '') + '>' + value + '</button>').join('') + '</div>' +
    answer(item.clip, item.note, true) + '<div class="actions"><button class="secondary" data-action="answer">显示原文</button>' +
    (section === 'notebook' ? '<button class="primary" data-action="back">返回错题本</button>' :
      '<button class="secondary" data-action="previous"' + ((positions[section] || 0) === 0 ? ' disabled' : '') +
      '>上一题</button><button class="primary" data-action="next">' +
      ((positions[section] || 0) === lessonList().length - 1 ? '回到第一题' : '下一题') +
      '</button>') + '</div></div>';
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '–:––';
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}

function updatePlayer() {
  const play = exercise.querySelector('[data-action="play"]');
  if (!play) return;
  play.textContent = audio.paused ? '▶ 播放' : 'Ⅱ 暂停';
  exercise.querySelector('.time').textContent = formatTime(audio.currentTime) + ' / ' + formatTime(audio.duration);
  const progress = audio.duration > 0 ? audio.currentTime / audio.duration : 0;
  bars.forEach((bar, i) => bar.classList.toggle('heard', (i + 1) / bars.length <= progress));
}

async function playAudio(restart = false) {
  const token = ++mediaToken;
  if (restart || audio.ended) audio.currentTime = 0;
  if (audio.error) audio.load();
  try {
    await audio.play();
    return true;
  } catch (error) {
    if (token === mediaToken && error.name !== 'AbortError') {
      status.textContent = '录音暂时无法播放。请点重听，或打开原始录音。';
    }
    return false;
  }
}

function selectChoice(button) {
  if (choice !== null || revealed) return;
  const item = currentLesson();
  choice = Number(button.dataset.choice);
  const correct = choice === item.correct;
  let message = '答对了。';
  if (!correct) {
    mistakes.add(item.id);
    message = saveMistakes() ? '已加入错题本。' : '已记录错题，本次关闭页面后无法保存。';
  } else if (section === 'notebook') {
    mistakes.delete(item.id);
    message = saveMistakes() ? '答对了，已移出错题本。' : '本次已移出错题本，无法保存更改。';
  }
  showAnswer();
  status.textContent = message;
}

function showAnswer() {
  revealed = true;
  const item = currentLesson();
  exercise.querySelectorAll('[data-choice]').forEach((button, i) => {
    button.disabled = true;
    if (i === item.correct) button.dataset.result = 'correct';
    else if (i === choice) button.dataset.result = 'wrong';
  });
  exercise.querySelector('.answer').hidden = false;
  exercise.querySelector('[data-action="answer"]').disabled = true;
}

exercise.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.choice !== undefined) selectChoice(button);
  if (button.dataset.review) {
    activeReview = practice.find(item => item.id === button.dataset.review);
    render();
  }
  switch (button.dataset.action) {
    case 'play':
      if (audio.paused) playAudio();
      else audio.pause();
      break;
    case 'restart':
      playAudio(true);
      break;
    case 'loop':
      looping = !looping;
      audio.loop = looping;
      button.setAttribute('aria-pressed', looping);
      button.textContent = '循环 ' + (looping ? '开' : '关');
      break;
    case 'answer':
      showAnswer();
      break;
    case 'next':
      positions[section] = ((positions[section] || 0) + 1) % lessonList().length;
      render();
      break;
    case 'previous':
      positions[section]--;
      render();
      break;
    case 'back':
      activeReview = null;
      render();
      break;
  }
});

exercise.addEventListener('change', event => {
  if (event.target.id === 'rate') {
    rate = Number(event.target.value);
    audio.playbackRate = rate;
  }
  if (event.target.id === 'clip') {
    const wasPlaying = !audio.paused;
    loopClip = event.target.value;
    render();
    exercise.querySelector('#clip').focus();
    if (wasPlaying) playAudio();
  }
});

for (const event of ['play', 'pause', 'timeupdate', 'loadedmetadata', 'ended', 'emptied']) {
  audio.addEventListener(event, updatePlayer);
}
audio.addEventListener('error', () => {
  if (audio.getAttribute('src')) status.textContent = '录音加载失败。请点重听，或打开原始录音。';
});
audio.addEventListener('play', stopNumberPractice);
window.addEventListener('hashchange', renderRoute);
renderRoute();

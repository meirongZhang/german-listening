// Each audio ID maps to an MP3 transcode of the linked Commons recording.
export const clips = {
  morning: ['guten_Morgen', 'Guten Morgen!', '早上好！'],
  morning2: ['guten_Morgen2', 'Guten Morgen!', '早上好！'],
  goodbye: ['auf_Wiedersehen', 'Auf Wiedersehen!', '再见！'],
  german: ['ich_bin_Deutsche', 'Ich bin Deutsche.', '我是德国人。（女性自述）'],
  nineteen: ['Neunzehn', 'neunzehn', '19'],
  seven: ['Sieben', 'sieben', '7'],
  twenty: ['Zwanzig', 'zwanzig', '20'],
  seventeen: ['Siebzehn', 'siebzehn', '17'],
  twentyfour: ['Vierundzwanzig', 'vierundzwanzig', '24'],
  sorry: ['Entschuldigung', 'Entschuldigung!', '不好意思！'],
  evening: ['guten_Abend', 'Guten Abend!', '晚上好！'],
};

export const license = 'https://creativecommons.org/licenses/by-sa/4.0/';
export const source = clip => 'https://commons.wikimedia.org/wiki/File:De-' + clips[clip][0] + '.ogg';

export const modules = {
  real: {
    title: '真人听力',
    description: '先听录音，再选出你听到的德语。',
    prompt: '你听到了哪一句？',
    exercises: [
      ['morning', ['Guten Morgen!', 'Guten Abend!', 'Gute Nacht!'], 0],
      ['german', ['Ich lerne Deutsch.', 'Ich bin Deutsche.', 'Ich bin in Deutschland.'], 1],
      ['goodbye', ['Bis morgen!', 'Guten Abend!', 'Auf Wiedersehen!'], 2],
    ],
  },
  reductions: {
    title: '连读弱读',
    description: '听重音之间的词尾变化，留意哪些音节变短了。',
    prompt: '根据录音，哪项描述最贴切？',
    exercises: [
      ['morning', ['重读词尾 -en', '-en 的 e 弱化，n 承担音节', '两个词都以 m 开头'], 1,
        '在录音里，guten 的尾部接近 [tn̩]。Morgen 的末尾也听不到完整的 e。'],
      ['morning2', ['首个词的尾部比 gu- 更重', 'Morgen 的尾部有清楚的长元音', 'Morgen 的尾部可听成 [ɡŋ̍]'], 2,
        '这段录音中，Morgen 末尾的鼻音发音位置接近前面的 g，相比第一段的 [ɡn̩] 更靠后。'],
      ['evening', ['guten 的 -en 较弱，Abend 的首音节较突出', 'guten 的最后一节最重', '两个词都省掉了起始音'], 0,
        '对比 Guten Morgen 和 Guten Abend，留意 Guten 的弱尾以及下一词首音节的重音。'],
    ],
  },
  numbers: {
    title: '数字听力',
    description: '听写数字、欧元金额、号码、日期和时间，也可以练习真人数字辨听。',
    prompt: '录音里的数字是几？',
    exercises: [
      ['nineteen', ['90', '19', '9'], 1],
      ['seven', ['7', '17', '70'], 0],
      ['twenty', ['12', '22', '20'], 2],
      ['seventeen', ['70', '7', '17'], 2],
      ['twentyfour', ['42', '24', '14'], 1, 'vier-und-zwanzig 是“四和二十”，也就是 24。'],
    ],
  },
  everyday: {
    title: '生活口语',
    description: '把听到的表达用到问候、道歉和告别场景。',
    prompt: '这句适合用在哪个场景？',
    exercises: [
      ['sorry', ['向别人道歉', '早上打招呼', '自我介绍'], 0, '也可以在向陌生人问路前用这句话引起对方注意。'],
      ['evening', ['午餐时告别', '晚上见面打招呼', '听到好消息时道贺'], 1],
      ['goodbye', ['询问方向', '确认价格', '离开时道别'], 2],
      ['morning', ['早上见面打招呼', '向别人道谢', '晚上道别'], 0],
    ],
  },
  loop: {
    title: '洗脑循环',
    description: '选一句反复听。可以先放慢，再用原速跟读。',
  },
  notebook: {
    title: '错题本',
    description: '答错的题会保存在此浏览器，复习答对后自动移出。',
  },
};

export const practice = Object.entries(modules).flatMap(([module, info]) =>
  (info.exercises ?? []).map(([clip, choices, correct, note], index) => ({
    id: module + '-' + index, module, clip, choices, correct, note,
  })));

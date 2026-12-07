const units = ['null','eins','zwei','drei','vier','fünf','sechs','sieben','acht','neun'];
const small = [...units,'zehn','elf','zwölf','dreizehn','vierzehn','fünfzehn','sechzehn','siebzehn','achtzehn','neunzehn'];
const tens = ['','','zwanzig','dreißig','vierzig','fünfzig','sechzig','siebzig','achtzig','neunzig'];
function german(n) {
  if (n < 20) return small[n];
  if (n < 100) return (n % 10 ? (n % 10 === 1 ? 'ein' : units[n % 10]) + 'und' : '') + tens[Math.floor(n / 10)];
  const base = n < 1000 ? 100 : 1000;
  const lead = Math.floor(n / base);
  return (lead === 1 ? 'ein' : german(lead)) + (base === 100 ? 'hundert' : 'tausend') + (n % base ? german(n % base) : '');
}
const make = (answer, speech, audio) => ({answer:String(answer),speech,audio});
const originalPrices = [
  'Das kostet neunundneunzig Cent.', 'Das kostet drei Euro.',
  'Das kostet einen Euro fünfzig.', 'Das kostet vier Euro zwanzig.',
  'Das kostet zwei Euro fünf.', 'Das kostet zwölf Euro neunzig.',
  'Das macht zwei neunundvierzig.', 'Das macht fünf achtzig.',
  'Das macht eins neunundneunzig.', 'Das macht drei vierzig.',
  'Das macht acht fünfzig.', 'Das macht sieben zehn.',
  'Das macht elf fünfundsiebzig.', 'Das macht vierzehn neunundneunzig.',
  'Das macht achtunddreißig sechzig.', 'Das macht dreiundachtzig sechzig.'
];
const old = (answers, prefix) => answers.split(' ').map((answer,i) => {
  const word = prefix === 'zahlen' ? german(Number(answer)) : '';
  const speech = word ? word[0].toUpperCase()+word.slice(1)+'.' : originalPrices[i];
  return make(answer,speech,prefix+'-'+(i+1)+'.mp3');
});
const pad = n => String(n).padStart(2,'0');
const money = (e,c,style) => {
  const full = e === 1 ? 'einen Euro' : german(e)+' Euro';
  let speech;
  if (!e) speech = 'Das kostet '+german(c)+' Cent.';
  else if (!c) speech = 'Das kostet '+full+'.';
  else if (style && c>=10) speech = 'Das macht '+german(e)+' '+german(c)+'.';
  else speech = 'Das kostet '+full+' und '+german(c)+' Cent.';
  return make(e+','+pad(c),speech);
};
const months = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const ordinal = ['','ersten','zweiten','dritten','vierten','fünften','sechsten','siebten','achten','neunten','zehnten','elften','zwölften','dreizehnten','vierzehnten','fünfzehnten','sechzehnten','siebzehnten','achtzehnten','neunzehnten'];
const date = (d,m) => make(pad(d)+'.'+pad(m)+'.','Der Termin ist am '+(ordinal[d] || german(d)+'sten')+' '+months[m-1]+'.');
const clock = (h,m,casual) => {
  const hour = n => n===1 ? 'ein' : german(n);
  const local = n => german(n%12 || 12);
  let speech = 'Es ist '+hour(h)+' Uhr'+(m ? ' '+german(m) : '')+'.';
  if (h===0) speech = m===30 ? 'Es ist dreißig Minuten nach Mitternacht.' : 'Es ist Mitternacht.';
  if (casual) {
    if (m===30) speech = 'Es ist halb '+local(h+1)+'.';
    else if (m>=40) speech = 'Es ist '+(m===45 ? 'Viertel' : german(60-m))+' vor '+local(h+1)+'.';
    else speech = 'Es ist '+(m===15 ? 'Viertel' : german(m))+' nach '+local(h)+'.';
  }
  return make(pad(h)+':'+pad(m),speech);
};
const numberSpeech = (n, label) => make(n,label+' '+german(n)+'.');
const sequence = (s,label) => make(s,label.replace(/\.$/,'')+' '+Array.from(s.replace(/ /g,''), c=>units[Number(c)]).join(', ') + '.');
const banks = {
  numbers:{label:'数字',hint:'写阿拉伯数字，例如 38。',format:'38', questions:[
    ...old('38 15 83 31 13 24 43 50 30 42 34 16 67 76 17 70 99 100 105 150','zahlen'),
    ...[0,2,7,9,10,11,12,14,18,19,20,21,23,26,27,29,32,36,37,39,45,46,47,51,54,56,58,59,60,62,65,68,71,73,74,79,80,82,85,87,89,90,92,94,96,98,101,110,115,117,131,138,183,199,205,250,302,430,503,670,706,760,999,1000,1008,1042,1099,1234,2026,3183].map((n,i)=>make(n,german(n)+'.','number-only-'+(i+1)+'.mp3'))
  ]},
  prices:{label:'欧元金额',hint:'写欧元金额，例如 2,49。也可以写 2.49。',format:'2,49',questions:[
    ...old('0,99 3,00 1,50 4,20 2,05 12,90 2,49 5,80 1,99 3,40 8,50 7,10 11,75 14,99 38,60 83,60','euro'),
    ...[[0,5],[0,19],[0,49],[0,79],[1,0],[1,9],[1,29],[2,19],[2,79],[2,99],[3,15],[3,50],[3,99],[4,49],[4,89],[5,0],[5,5],[5,59],[6,16],[6,60],[7,17],[7,70],[8,8],[8,80],[9,9],[9,90],[10,20],[12,35],[13,30],[15,13],[19,95],[23,45],[28,38],[31,13],[38,83],[83,38],[45,90],[54,90],[100,0],[125,50]].map(([e,c],i)=>money(e,c,i%2))
  ]},
  codes:{label:'号码',hint:'写号码，保留开头的 0。空格和连字符可省略。',format:'0721 304 829',questions:[
    ...[13,31,24,42,38,83,56,65,67,76,108,180,215,251].map(n=>numberSpeech(n,'Die Hausnummer ist')),
    ...[3,7,16,17,30,37,70,73].map(n=>numberSpeech(n,'Die Bestellnummer ist')),
    ...['0721 304 829','0721 380 836','030 513 781','069 607 716','0151 2383 6734','0176 3107 7031','0160 4204 2402','0157 5912 9519','0170 8060 6080','0152 3301 1303','76187','76133','60311','10115','04109','80331','0836','3813','0170','7667'].map((s,i)=>sequence(s,i<10?'Die Telefonnummer lautet.':i<16?'Die Postleitzahl lautet.':'Der Code lautet.'))
  ]},
  dates:{label:'日期',hint:'写日和月，例如 07.12。',format:'07.12',questions:[
    ...[[7,12],[12,7],[3,4],[4,3],[13,1],[31,1],[15,2],[5,9],[9,5],[16,6],[17,7],[30,11],[11,3],[22,10],[2,10],[24,12],[31,12],[1,1],[6,12],[6,1],[8,3],[1,5],[29,2],[28,2],[3,10],[26,5],[19,8],[20,9],[21,11],[23,4],[25,6],[27,8],[14,2],[18,10],[10,10],[30,4]].map(([d,m])=>date(d,m))
  ]},
  times:{label:'时间',hint:'写 24 小时制时间，例如 07:30。口语报时没说上午或下午时，按 1–12 点写。',format:'07:30',questions:[
    ...[[7,0],[17,0],[6,16],[16,6],[8,13],[13,8],[9,45],[19,45],[12,24],[20,12],[15,30],[13,15],[21,50],[22,5],[0,30],[1,0],[0,0],[23,59],[10,10],[14,40],[18,35],[11,55],[6,30],[16,30],[12,0],[4,5]].map(([h,m])=>clock(h,m,false)),
    ...[[7,30],[8,30],[9,30],[12,30],[1,30],[3,15],[3,45],[5,15],[5,45],[1,5],[4,50],[6,10],[6,55],[8,20],[10,40],[11,45],[12,5],[2,55],[11,30],[12,45]].map(([h,m])=>clock(h,m,true))
  ]}
};
Object.entries(banks).forEach(([category,bank]) => {
  let recording = 0;
  bank.questions.forEach((q,i) => {
    q.id = bank.label + '-' + i;
    if (!q.audio) q.audio = 'eleven-' + category + '-' + (++recording) + '.mp3';
  });
});

export { banks };

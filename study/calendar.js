const DAY=86400000, zone='Europe/Berlin';
const dateFormat=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'});
export const day=(d=Date.now())=>dateFormat.format(d);
export const dayOffset=(offset,key=day())=>new Date(Date.parse(key+'T00:00:00Z')+offset*DAY).toISOString().slice(0,10);

const clock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export const berlinTime = (date = new Date()) => clock.format(date);
export const weekStart = date => dayOffset(-((new Date(date + 'T12:00Z').getUTCDay() + 6) % 7), date);
export const reviewDays = [1, 2, 4, 7, 15, 30];

export function scheduleWord(word, correct, date, advance = 1) {
  const previous = word.memory;
  const first = previous?.first || date;
  const step = correct
    ? Math.min((previous?.step ?? -1) + advance, reviewDays.length - 1)
    : Math.max(-1, (previous?.step ?? -1) - 1);
  const nominal = dayOffset(reviewDays[Math.max(0, step)], first);
  const due = !correct ? dayOffset(1, date) : nominal > date ? nominal
    : dayOffset(step === reviewDays.length - 1 ? 30 : Math.max(1, reviewDays[step] - (reviewDays[step - 1] ?? 0)), date);
  word.memory = {first, step, last:date};
  word.reps = correct ? (word.reps ?? 0) + 1 : 0;
  word.interval = Math.round((Date.parse(due) - Date.parse(date)) / DAY);
  word.due = due;
}

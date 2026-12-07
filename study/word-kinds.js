export function isSentence(word) {
  if (word.type === '句型' || word.type === '句子') return true;
  const german = word.de?.trim();
  return Boolean(german && /\s/.test(german) && /[.!?…][»”’"')\]]*$/.test(german)
    && !/^(?:\p{L}{1,2}\.\s*){2,}$/u.test(german));
}

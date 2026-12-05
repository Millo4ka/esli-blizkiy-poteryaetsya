// Проверка готовности семьи: ответы «да / нет / не знаю» превращаются в список дел.
import { READINESS_ITEMS } from '../data/content.js';

export const ANSWERS = ['yes', 'no', 'unknown'];

/**
 * @param {Record<string,'yes'|'no'|'unknown'>} answers
 * @returns {{done:object[], todo:object[], unanswered:object[], answered:number, total:number, level:'empty'|'start'|'partial'|'ready'}}
 */
export function evaluate(answers = {}, items = READINESS_ITEMS) {
  const done = [];
  const todo = [];
  const unanswered = [];
  for (const item of items) {
    const a = answers[item.id];
    if (a === 'yes') done.push(item);
    else if (a === 'no' || a === 'unknown') todo.push(item);
    else unanswered.push(item);
  }
  const answered = done.length + todo.length;
  let level = 'empty';
  if (answered > 0) {
    if (todo.length === 0 && unanswered.length === 0) level = 'ready';
    else if (done.length >= Math.ceil(items.length / 2)) level = 'partial';
    else level = 'start';
  }
  return { done, todo, unanswered, answered, total: items.length, level };
}

/** Короткая фраза-итог без оценок и упрёков. */
export function summary(result) {
  switch (result.level) {
    case 'ready':
      return 'Всё готово. Проверяйте список раз в месяц и при смене сезона.';
    case 'partial':
      return `Большая часть готова. Осталось: ${result.todo.length}.`;
    case 'start':
      return `Начало положено. В списке дел: ${result.todo.length}.`;
    default:
      return 'Ответьте на вопросы — получится список дел.';
  }
}

/** Только допустимые ответы на известные вопросы. */
export function sanitizeAnswers(raw, items = READINESS_ITEMS) {
  const out = {};
  const ids = new Set(items.map((i) => i.id));
  for (const [k, v] of Object.entries(raw ?? {})) {
    if (ids.has(k) && ANSWERS.includes(v)) out[k] = v;
  }
  return out;
}

// Тур за две минуты: шаги и переходы. Сама подсветка — в app.js.
import { buildHash } from './route.js';

export const TOUR_STEPS = [
  { hash: buildHash('home'), target: 'stat', title: 'Находка в числах фонда', text: '«Островки безопасности» вернули домой 9 522 человека. Детей среди них почти 500, а больше трёх четвертей обращений — пожилые люди с нарушениями памяти.' },
  { hash: buildHash('home'), target: 'privacy', title: 'Ничего не сохраняется', text: 'Нет сервера и базы. Отправка данных запрещена политикой самой страницы. Сайт работает и без интернета. Можно ничего не вводить и распечатать пустые бланки.' },
  { hash: buildHash('kit', 1), target: 'readiness', title: 'Шаг 1. Проверка готовности', text: 'Восемь вопросов по официальной памятке «Пятёрочки» и «ЛизаАлерт». Ответы «нет» превращаются в личный список дел.' },
  { hash: buildHash('kit', 2), target: 'profile', title: 'Шаг 2. Анкета', text: 'Поля повторяют заявку на поиск с сайта «ЛизаАлерт»: семья читает ответы оператору с листа. В форме сейчас пример, человек вымышлен.', demo: true },
  { hash: buildHash('kit', 3), target: 'note', title: 'Шаг 3. Записка и заставка', text: 'Имя и телефоны родных — на бумаге в карман и картинкой на экран блокировки телефона. Домашнего адреса нет: им могут воспользоваться мошенники.', demo: true },
  { hash: buildHash('kit', 4), target: 'print', title: 'Шаг 4. Печать', text: 'Три листа А4: анкета, записки и план первого часа. На анкете и плане — QR-код сайта.', demo: true },
  { hash: buildHash('missing'), target: 'call', title: 'Если близкий уже пропал', text: 'Две кнопки звонка и шесть шагов. Ждать три дня не нужно.' },
  { hash: buildHash('fund'), target: null, title: 'Для фонда', text: 'Как встроить страницу одной строкой, что уже есть у «Пятёрочки», честные ограничения и план пилота на четыре недели.' },
];

export function clampStep(i, steps = TOUR_STEPS) {
  if (!Number.isInteger(i)) return 0;
  return Math.max(0, Math.min(steps.length - 1, i));
}

export function isLast(i, steps = TOUR_STEPS) {
  return i >= steps.length - 1;
}

export function progressLabel(i, steps = TOUR_STEPS) {
  return `${clampStep(i, steps) + 1} из ${steps.length}`;
}

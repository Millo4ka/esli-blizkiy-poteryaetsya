// Печатные листы А4: анкета, записки, план первого часа, плакат.
import { h, svgFromString } from '../dom.js';
import { qrSvg } from '../core/qr.js';
import { PHONES } from '../data/facts.js';
import { MISSING_STEPS } from '../data/content.js';
import { NOTES_PER_SHEET } from '../core/notes.js';
import { formatDate } from '../core/text.js';

function lines(n) {
  return Array.from({ length: n }, () => h('span', { class: 'rule' }));
}

function sheetFooter(siteUrl, text) {
  return h(
    'footer',
    { class: 'sheet__footer' },
    h('div', { class: 'sheet__qr' }, svgFromString(qrSvg(siteUrl, { title: 'Адрес сайта' }))),
    h('p', {}, text, ' ', h('span', { class: 'nowrap' }, siteUrl.replace(/^https?:\/\//, ''))),
  );
}

export function anketaSheet(sheet, { photo, siteUrl, today }) {
  return h(
    'article',
    { class: 'sheet', dataset: { sheet: 'anketa' }, 'aria-label': 'Анкета для поисковиков' },
    h(
      'header',
      { class: 'sheet__head' },
      h('div', {}, h('p', { class: 'sheet__kicker' }, 'Хранить дома на видном месте'), h('h2', { class: 'sheet__title' }, 'Анкета на случай, если близкий потеряется'), h('p', { class: 'sheet__sub' }, 'При пропаже читайте с листа оператору 112 и «ЛизаАлерт»: здесь ответы на их вопросы.')),
      h('div', { class: 'photo' }, photo ? h('img', { src: photo, alt: 'Фото близкого' }) : h('span', {}, 'Место для свежего фото'), h('p', { class: 'photo__date' }, 'Фото от: ', photo ? formatDate(today) : '____________')),
    ),
    h(
      'div',
      { class: 'sheet__grid' },
      sheet.sections.map((s) =>
        h(
          'section',
          { class: 'sheet__section' },
          h('h3', {}, s.title, s.optional ? h('span', { class: 'sheet__optional' }, ' — по желанию') : null),
          s.rows.map((r) => h('p', { class: 'row' }, h('span', { class: 'row__label' }, r.label), r.value ? h('span', { class: 'row__value' }, r.value) : h('span', { class: 'row__blank' }, lines(r.lines)))),
        ),
      ),
      h(
        'section',
        { class: 'sheet__section' },
        h('h3', {}, 'Кому звонить'),
        sheet.contacts.map((c) =>
          c.empty
            ? h('p', { class: 'row' }, h('span', { class: 'row__blank' }, lines(1)))
            : h('p', { class: 'row' }, h('span', { class: 'row__label' }, [c.name, c.relation].filter(Boolean).join(', ') || 'Близкий'), h('span', { class: 'row__value' }, c.phone)),
        ),
      ),
      h('section', { class: 'sheet__section sheet__section--today' }, h('h3', {}, 'Заполнить от руки в день пропажи'), sheet.today.map((t) => h('p', { class: 'row' }, h('span', { class: 'row__label' }, t), h('span', { class: 'row__blank' }, lines(1))))),
    ),
    h('p', { class: 'sheet__phones' }, `Полиция: ${PHONES.emergency.number} · «ЛизаАлерт»: ${PHONES.lizaAlert.number} · Правила «трёх дней» не существует`),
    sheetFooter(siteUrl, `Обновлено ${formatDate(today)}. Проверяйте лист раз в месяц. Такой же комплект можно собрать на`),
  );
}

export function noteCard(note) {
  return h('div', { class: 'note-card' }, note.parts.map((p) => h('p', { class: `note-card__${p.kind}` }, p.text)));
}

export function notesSheets(note, count) {
  const total = Math.max(1, count);
  const sheets = [];
  for (let start = 0; start < total; start += NOTES_PER_SHEET) {
    const n = Math.min(NOTES_PER_SHEET, total - start);
    sheets.push(
      h(
        'article',
        { class: 'sheet sheet--notes', dataset: { sheet: 'notes' }, 'aria-label': 'Записки в карманы' },
        h('p', { class: 'sheet__kicker' }, 'Разрежьте по линиям и разложите по карманам, в сумку и под чехол телефона'),
        h('div', { class: 'notes-grid' }, Array.from({ length: n }, () => noteCard(note))),
      ),
    );
  }
  return sheets;
}

export function planSheet(result, { siteUrl, today }) {
  return h(
    'article',
    { class: 'sheet', dataset: { sheet: 'plan' }, 'aria-label': 'План первого часа' },
    h('p', { class: 'sheet__kicker' }, 'Повесьте рядом с анкетой'),
    h('h2', { class: 'sheet__title' }, 'Если близкий не вернулся: первый час'),
    h('ol', { class: 'plan' }, MISSING_STEPS.map((s) => h('li', {}, h('strong', {}, s.title, s.phone ? ` — ${s.phone}` : ''), h('span', {}, s.text)))),
    h('h3', {}, 'Кто что делает в нашей семье'),
    h('p', { class: 'row' }, h('span', { class: 'row__label' }, 'Звонит в полицию и «ЛизаАлерт»'), h('span', { class: 'row__blank' }, lines(1))),
    h('p', { class: 'row' }, h('span', { class: 'row__label' }, 'Остаётся дома'), h('span', { class: 'row__blank' }, lines(1))),
    h('p', { class: 'row' }, h('span', { class: 'row__label' }, 'Обзванивает родных и соседей'), h('span', { class: 'row__blank' }, lines(1))),
    result && result.todo.length
      ? h('div', {}, h('h3', {}, 'Что ещё подготовить'), h('ul', { class: 'checklist' }, result.todo.map((i) => h('li', {}, i.todo))))
      : null,
    sheetFooter(siteUrl, `Составлено ${formatDate(today)} по «Урокам безопасности» «Пятёрочки» и «ЛизаАлерт». Подробнее —`),
  );
}

export function posterSheet({ siteUrl }) {
  return h(
    'article',
    { class: 'sheet sheet--poster', dataset: { sheet: 'poster' }, 'aria-label': 'Плакат' },
    h('p', { class: 'poster__kicker' }, 'Памятка для семей'),
    h('h2', { class: 'poster__title' }, 'Близкий стал забывать дорогу домой?'),
    h('p', { class: 'poster__lead' }, 'Подготовьтесь заранее. За три минуты вы соберёте анкету для поисковиков и записки в карманы с вашим телефоном.'),
    h('div', { class: 'poster__qr' }, svgFromString(qrSvg(siteUrl, { title: 'Адрес сайта' }))),
    h('p', { class: 'poster__url' }, siteUrl.replace(/^https?:\/\//, '')),
    h('ul', { class: 'poster__points' }, h('li', {}, 'Бесплатно и без регистрации'), h('li', {}, 'Сайт ничего не сохраняет и не отправляет'), h('li', {}, 'Можно распечатать пустые бланки и заполнить от руки')),
    h('p', { class: 'poster__phones' }, `Человек пропал? Звоните сразу: ${PHONES.emergency.number} и «ЛизаАлерт» ${PHONES.lizaAlert.number}`),
    h('p', { class: 'poster__small' }, 'Независимый проект. Не является официальным материалом фонда «Выручаем», X5 и «ЛизаАлерт».'),
  );
}

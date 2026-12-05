import { h, link } from '../dom.js';
import { TOTAL, MONTHLY, SOURCES, EXISTING, ELDERLY, FUND_SITE_LABEL } from '../data/facts.js';
import { monthlySummary, adultShareAtLeast, chartBars } from '../core/stats.js';
import { formatInt, monthName, monthShort, formatDate, plural } from '../core/text.js';
import { buildHash } from '../core/route.js';

export function chart(rows) {
  const W = 640;
  const H = 220;
  const bars = chartBars(rows, { width: W, height: H });
  return h(
    'svg',
    { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': 'Сколько человек вернулись домой по месяцам 2026 года: взрослые и дети' },
    bars.map((b) =>
      h(
        'g',
        {},
        h('rect', { x: b.x, y: b.adults.y, width: b.width, height: b.adults.height, rx: 6, class: 'chart__adults' }),
        b.kids.height > 0 ? h('rect', { x: b.x, y: b.kids.y, width: b.width, height: Math.max(b.kids.height, 3), rx: 2, class: 'chart__kids' }) : null,
        h('text', { x: b.x + b.width / 2, y: b.labelY, class: 'chart__value', 'text-anchor': 'middle' }, String(b.people)),
        h('text', { x: b.x + b.width / 2, y: b.axisY, class: 'chart__axis', 'text-anchor': 'middle' }, monthShort(b.month)),
      ),
    ),
  );
}

function monthlyTable(rows) {
  return h(
    'table',
    { class: 'table' },
    h('caption', { class: 'visually-hidden' }, 'Вернулись домой через «Островки безопасности», 2026 год'),
    h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Месяц'), h('th', { scope: 'col' }, 'Всего'), h('th', { scope: 'col' }, 'Из них дети'), h('th', { scope: 'col' }, 'Источник'))),
    h(
      'tbody',
      {},
      rows.map((r) =>
        h(
          'tr',
          {},
          h('th', { scope: 'row' }, monthName(r.month)),
          h('td', {}, String(r.people)),
          h('td', {}, Number.isInteger(r.children) ? String(r.children) : 'не указано'),
          h('td', {}, link(r.url, 'отчёт фонда')),
        ),
      ),
    ),
  );
}

export function homeView(ctx) {
  const s = monthlySummary(MONTHLY);
  const adults = adultShareAtLeast(TOTAL);

  return h(
    'div',
    { class: 'page' },
    h(
      'section',
      { class: 'hero' },
      h(
        'div',
        { class: 'hero__body' },
        h('p', { class: 'eyebrow' }, '«Островки безопасности» · для семей'),
        h('h1', { tabindex: '-1' }, 'Если близкий потеряется'),
        h('p', { class: 'lead' }, 'За три минуты соберите то, что понадобится в первый час: анкету для поисковиков и записки в карманы с вашим телефоном.'),
        h(
          'div',
          { class: 'actions' },
          h('a', { class: 'button button--primary', href: buildHash('kit', 1), dataset: { tour: 'start' } }, 'Собрать комплект'),
          h('button', { class: 'button button--light', type: 'button', onclick: () => ctx.openBlank() }, 'Распечатать пустые бланки'),
        ),
        h('p', { class: 'privacy', dataset: { tour: 'privacy' } }, 'Сайт ничего не сохраняет и никуда не отправляет. Всё, что вы введёте, исчезнет, когда вы закроете вкладку.'),
      ),
    ),

    h(
      'section',
      { class: 'section', dataset: { tour: 'stat' } },
      h('h2', {}, 'Кого на самом деле возвращают домой'),
      h(
        'div',
        { class: 'stats' },
        h('div', { class: 'stat stat--yellow' }, h('p', { class: 'stat__value' }, formatInt(TOTAL.people)), h('p', { class: 'stat__label' }, `${plural(TOTAL.people, ['человек вернулся', 'человека вернулись', 'человек вернулись'])} домой через «Островки безопасности» с ${TOTAL.sinceYear} года`)),
        h('div', { class: 'stat stat--green' }, h('p', { class: 'stat__value' }, `свыше ${ELDERLY.shareOver}%`), h('p', { class: 'stat__label' }, 'обращений — пожилые люди с нарушениями памяти, по данным «Пятёрочки»')),
        h('div', { class: 'stat stat--blue' }, h('p', { class: 'stat__value' }, `почти ${formatInt(TOTAL.childrenUpTo)}`), h('p', { class: 'stat__label' }, `из вернувшихся — дети. Взрослых — больше ${adults}%`)),
      ),
      h('p', { class: 'source' }, 'Источники: ', link(TOTAL.source.url, TOTAL.source.title), '; ', link(ELDERLY.source.url, ELDERLY.source.title), `. Доля взрослых — расчёт. Помогают в ${formatInt(TOTAL.stores)}+ магазинах «Пятёрочка» и «Перекрёсток».`),

      h(
        'div',
        { class: 'card card--plain' },
        h('h3', {}, 'По месяцам 2026 года'),
        chart(MONTHLY),
        h('p', { class: 'legend' }, h('span', { class: 'legend__dot legend__dot--adults' }), ' взрослые ', h('span', { class: 'legend__dot legend__dot--kids' }), ' дети'),
        h('p', {}, `За ${s.months} ${plural(s.months, ['месяц', 'месяца', 'месяцев'])}, где фонд выделил детей отдельно (${monthName(s.from)}–${monthName(s.to)}), домой вернулись ${formatInt(s.people)} ${plural(s.people, ['человек', 'человека', 'человек'])}. Детей среди них ${s.children} — это ${String(s.childrenPercent).replace('.', ',')}%.`),
        h('details', { class: 'details' }, h('summary', {}, 'Таблица и источники'), monthlyTable(MONTHLY), h('p', { class: 'source' }, `Числа взяты из ежемесячных отчётов на сайте ${FUND_SITE_LABEL}. Проценты — расчёт.`)),
      ),
      h('p', { class: 'note' }, 'О программе чаще рассказывают как о помощи детям. По числам фонда и «Пятёрочки» в магазин чаще приводят пожилых людей. Этот сайт — для их семей.'),
    ),

    h(
      'section',
      { class: 'section' },
      h('h2', {}, 'Что можно сделать прямо сейчас'),
      h(
        'div',
        { class: 'tiles' },
        h('a', { class: 'tile tile--green', href: buildHash('kit', 1) }, h('h3', {}, 'Собрать комплект заранее'), h('p', {}, 'Проверка готовности, анкета для поисковиков, записки в карманы. Три минуты.'), h('span', { class: 'tile__more' }, 'Начать')),
        h('a', { class: 'tile tile--yellow', href: buildHash('missing') }, h('h3', {}, 'Близкий пропал'), h('p', {}, 'Кому звонить и что делать в первый час. Ждать три дня не нужно.'), h('span', { class: 'tile__more' }, 'Открыть')),
        h('a', { class: 'tile tile--blue', href: buildHash('found') }, h('h3', {}, 'Вы встретили растерянного человека'), h('p', {}, 'Как понять, что ему нужна помощь, и куда его проводить.'), h('span', { class: 'tile__more' }, 'Открыть')),
      ),
    ),

    h(
      'section',
      { class: 'section' },
      h('h2', {}, 'На чём основан сайт'),
      h(
        'ul',
        { class: 'list' },
        h('li', {}, 'Советы взяты из официальных ', link(SOURCES.lessons.url, '«Уроков безопасности»'), ' «Пятёрочки» и «ЛизаАлерт» и пересказаны своими словами.'),
        h('li', {}, 'Анкета повторяет поля ', link(SOURCES.lizaForm.url, 'заявки на поиск'), ' на сайте «ЛизаАлерт» и дополнена по образцу ', link(SOURCES.herbert.url, 'Herbert Protocol'), ' — листа, который британская полиция просит семьи заполнять заранее.'),
        h('li', {}, `У «Пятёрочки» есть браслет «Амулет» с контактами родных: выдано больше ${formatInt(EXISTING.amuletIssued)}, бесплатно — в городе ${EXISTING.amuletFreeCity}. `, link(SOURCES.amulet.url, 'Подробнее'), '. Записки в карманы работают там, где браслета нет.'),
      ),
      h('p', { class: 'source' }, `Данные проверены ${formatDate(ctx.checkedOn)}. Независимый проект: это не официальный продукт фонда «Выручаем», X5 и «ЛизаАлерт».`),
    ),
  );
}

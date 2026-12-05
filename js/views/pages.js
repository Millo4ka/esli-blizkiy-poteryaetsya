// Остальные экраны: «Близкий пропал», «Встретили растерянного», «Для фонда и жюри», «Плакат».
import { h, link } from '../dom.js';
import { MISSING_STEPS, FOUND_STEPS, FOUND_IF_REFUSES, MEMO_SOURCE, READINESS_ITEMS, LIZA_FORM_FIELDS } from '../data/content.js';
import { PHONES, TOTAL, ELDERLY, MONTHLY, SOURCES, EXISTING, FUND_SITE_LABEL, DATA_CHECKED_ON } from '../data/facts.js';
import { telHref } from '../core/phone.js';
import { monthlySummary } from '../core/stats.js';
import { formatInt, formatDate } from '../core/text.js';
import { buildHash, embedCode } from '../core/route.js';
import { ALL_FIELDS } from '../core/profile.js';
import { posterSheet } from './sheets.js';

function callButton(phone, label, kind = 'primary') {
  return h('a', { class: `button button--${kind} button--call`, href: telHref(phone) }, h('span', { class: 'button__sub' }, label), h('span', { class: 'button__num' }, phone));
}

export function missingView(ctx) {
  return h(
    'div',
    { class: 'page' },
    h(
      'section',
      { class: 'hero hero--yellow' },
      h(
        'div',
        { class: 'hero__body' },
        h('p', { class: 'eyebrow' }, 'Не ждите. Правила «трёх дней» не существует'),
        h('h1', { tabindex: '-1' }, 'Близкий пропал — что делать сейчас'),
        h('div', { class: 'actions', dataset: { tour: 'call' } }, callButton(PHONES.emergency.number, 'Полиция и службы', 'danger'), callButton(PHONES.lizaAlert.number, '«ЛизаАлерт»', 'primary')),
      ),
    ),
    h(
      'section',
      { class: 'section' },
      h('ol', { class: 'steps' }, MISSING_STEPS.map((s) => h('li', { class: 'steps__item' }, h('h2', { class: 'steps__title' }, s.title), h('p', {}, s.text), s.phone ? h('p', {}, h('a', { class: 'phone-link', href: telHref(s.phone) }, s.phone)) : null))),
      h('div', { class: 'actions no-print' }, h('button', { class: 'button button--light', type: 'button', onclick: () => ctx.print('page') }, 'Распечатать эту страницу'), h('a', { class: 'button button--light', href: buildHash('kit', 2) }, 'Заполнить анкету сейчас')),
      h('p', { class: 'source' }, 'Составлено по памятке ', link(MEMO_SOURCE.url, MEMO_SOURCE.title), '. Сайт не заменяет полицию и поисковый отряд.'),
    ),
  );
}

export function foundView() {
  return h(
    'div',
    { class: 'page' },
    h('section', { class: 'hero' }, h('div', { class: 'hero__body' }, h('p', { class: 'eyebrow' }, 'Пожилой человек выглядит потерянным'), h('h1', { tabindex: '-1' }, 'Вы встретили растерянного человека'), h('p', { class: 'lead' }, 'Говорите спокойно и доброжелательно. Специальных навыков не нужно.'))),
    h(
      'section',
      { class: 'section' },
      h('ol', { class: 'steps' }, FOUND_STEPS.map((s) => h('li', { class: 'steps__item' }, h('h2', { class: 'steps__title' }, s.title), h('p', {}, s.text)))),
      h('div', { class: 'card card--yellow' }, h('h2', {}, 'Если человек отказывается идти'), h('ul', { class: 'list' }, FOUND_IF_REFUSES.map((t) => h('li', {}, t))), h('div', { class: 'actions' }, callButton(PHONES.emergency.number, 'Службы', 'danger'), callButton(PHONES.lizaAlert.number, '«ЛизаАлерт»', 'primary'))),
      h('p', { class: 'source' }, 'Составлено по памятке ', link(MEMO_SOURCE.url, MEMO_SOURCE.title), '.'),
    ),
  );
}

export function posterView(ctx) {
  return h(
    'div',
    { class: 'page' },
    h('div', { class: 'no-print' }, h('h1', { tabindex: '-1' }, 'Плакат для магазина и НКО'), h('p', { class: 'lead' }, 'Лист А4 с QR-кодом. Его можно повесить рядом со знаком «Островка безопасности», в «Центре местного сообщества» или вложить в набор для пожилого человека.'), h('div', { class: 'actions' }, h('button', { class: 'button button--primary', type: 'button', onclick: () => ctx.print('poster') }, 'Напечатать плакат'))),
    h('div', { class: 'sheets' }, posterSheet({ siteUrl: ctx.siteUrl })),
  );
}

export function fundView(ctx) {
  const s = monthlySummary(MONTHLY);
  const code = embedCode(ctx.siteUrl);
  const memoItems = READINESS_ITEMS.filter((i) => i.src === 'memo').length;

  return h(
    'div',
    { class: 'page' },
    h('section', { class: 'hero hero--green' }, h('div', { class: 'hero__body' }, h('p', { class: 'eyebrow' }, 'Для фонда «Выручаем» и жюри конкурса'), h('h1', { tabindex: '-1' }, 'Комплект для семьи к «Островкам безопасности»'), h('p', { class: 'lead' }, 'Один пользователь — взрослый сын или дочь пожилого человека. Одно действие — за три минуты подготовить листы, которые понадобятся в первый час после пропажи.'), h('div', { class: 'actions' }, h('a', { class: 'button button--primary', href: '?tour=1#/' }, 'Тур за две минуты'), h('a', { class: 'button button--light', href: '?demo=1#/komplekt/4' }, 'Готовые листы на примере')))),

    h(
      'section',
      { class: 'section' },
      h('h2', {}, 'Задача числами фонда'),
      h(
        'ul',
        { class: 'list' },
        h('li', {}, `С ${TOTAL.sinceYear} года через «Островки безопасности» домой вернулись ${formatInt(TOTAL.people)} человека, из них почти ${TOTAL.childrenUpTo} — дети (`, link(TOTAL.source.url, 'новость фонда'), ').'),
        h('li', {}, `За ${s.months} месяцев 2026 года с разбивкой: ${s.people} человек, детей ${s.children} — ${String(s.childrenPercent).replace('.', ',')}% (расчёт по ежемесячным отчётам).`),
        h('li', {}, `По данным «Пятёрочки», свыше ${ELDERLY.shareOver}% обращений — пожилые люди с когнитивными нарушениями, всего порядка ${formatInt(ELDERLY.people)} человек (`, link(ELDERLY.source.url, 'пресс-релиз'), ').'),
        h('li', {}, 'Уроки безопасности для школьников прошли больше ', formatInt(EXISTING.lessonsPupils), ' детей. Для семей пожилых есть текстовые памятки, но нет инструмента, который превращает их в готовые листы.'),
      ),
    ),

    h(
      'section',
      { class: 'section' },
      h('h2', {}, 'Что уже есть и что добавляет сайт'),
      h(
        'div',
        { class: 'tiles' },
        h('div', { class: 'tile tile--gray' }, h('h3', {}, 'Уже есть'), h('ul', { class: 'list' }, h('li', {}, link(SOURCES.lessons.url, '«Уроки для старшего поколения»'), ': что подготовить и что делать при пропаже.'), h('li', {}, link(SOURCES.amulet.url, 'Браслет «Амулет»'), `: выдано больше ${formatInt(EXISTING.amuletIssued)}, бесплатно — в городе ${EXISTING.amuletFreeCity}.`))),
        h('div', { class: 'tile tile--green' }, h('h3', {}, 'Добавляет сайт'), h('ul', { class: 'list' }, h('li', {}, 'Анкету для поисковиков: приметы, одежда, привычные маршруты, прежние адреса. В памятках её нет.'), h('li', {}, 'Готовые записки в карманы и заставку на экран блокировки телефона.'), h('li', {}, 'План первого часа с ролями в семье и личным списком дел.'), h('li', {}, 'Напоминание в календарь: раз в месяц обновить фото.'), h('li', {}, 'Работает в любом регионе, без браслета и без интернета.'))),
      ),
    ),

    h(
      'section',
      { class: 'section' },
      h('h2', {}, 'Анкета повторяет заявку «ЛизаАлерт»'),
      h('p', {}, `В форме `, link(SOURCES.lizaForm.url, '«Заявка на поиск»'), ` на сайте отряда ${LIZA_FORM_FIELDS.length} полей. Каждое из них есть в комплекте: ${LIZA_FORM_FIELDS.filter((f) => f.where !== 'today').length} заполняются заранее, ${LIZA_FORM_FIELDS.filter((f) => f.where === 'today').length} — от руки в день пропажи. Семья читает ответы оператору с листа, а не вспоминает.`),
      h(
        'details',
        { class: 'details' },
        h('summary', {}, 'Соответствие по полям'),
        h(
          'table',
          { class: 'table' },
          h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Поле заявки «ЛизаАлерт»'), h('th', { scope: 'col' }, 'Где в комплекте'))),
          h('tbody', {}, LIZA_FORM_FIELDS.map((f) => h('tr', {}, h('th', { scope: 'row' }, f.label), h('td', {}, { field: 'анкета', contact: 'анкета, блок «Кому звонить»', today: 'анкета, строки «в день пропажи»' }[f.where])))),
        ),
      ),
      h('p', { class: 'source' }, `Сверх заявки в анкете ${ALL_FIELDS.filter((f) => !f.liza).length} полей по образцу Herbert Protocol: рост, волосы, поведение с незнакомыми, прежние адреса, транспорт.`),
    ),

    h(
      'section',
      { class: 'section' },
      h('h2', {}, 'Что получает фонд'),
      h(
        'ul',
        { class: 'list' },
        h('li', {}, h('strong', {}, 'Страницу для направления «Комфортная и безопасная среда».'), ' Цвета, кнопки и скругления повторяют сайт фонда; встраивается одной строкой.'),
        h('li', {}, h('strong', {}, 'Вкладыш к помощи для пожилых.'), ' НКО, которые передают сертификаты одиноким пожилым людям, могут вложить пустой бланк анкеты и записки в тот же конверт.'),
        h('li', {}, h('strong', {}, 'Плакат с QR-кодом.'), ' Для магазинов со знаком «Островка» и «Центров местного сообщества». ', h('a', { href: buildHash('poster') }, 'Открыть плакат'), '.'),
        h('li', {}, h('strong', {}, 'Точную историю для отчётов.'), ' Помесячный ряд с источником у каждого числа показывает, кому программа помогает на самом деле.'),
      ),
    ),

    h(
      'section',
      { class: 'section' },
      h('h2', {}, 'Как внедрить'),
      h(
        'ol',
        { class: 'steps steps--compact' },
        h('li', { class: 'steps__item' }, h('h3', { class: 'steps__title' }, 'Сегодня: вставить на сайт'), h('p', {}, 'Одна строка кода — и страница открывается внутри сайта фонда без своей шапки.'), h('pre', { class: 'code' }, h('code', {}, code)), h('button', { class: 'button button--light', type: 'button', onclick: (e) => ctx.copy(code, e.target) }, 'Скопировать код')),
        h('li', { class: 'steps__item' }, h('h3', { class: 'steps__title' }, 'За день: забрать к себе'), h('p', {}, 'Сайт — папка с файлами без сборки и без сервера. Её можно положить на хостинг фонда как есть.')),
        h('li', { class: 'steps__item' }, h('h3', { class: 'steps__title' }, 'Когда нужно: поправить тексты и числа'), h('p', {}, 'Все числа лежат в одном файле, все тексты — в другом. Программист для правки не нужен.')),
      ),
    ),

    h(
      'section',
      { class: 'section' },
      h('h2', {}, 'Личные сведения'),
      h(
        'ul',
        { class: 'list' },
        h('li', {}, 'Сайт ничего не сохраняет: нет ни сервера, ни базы, ни записи в память браузера.'),
        h('li', {}, 'Отправка данных запрещена на уровне браузера: в странице стоит политика, которая блокирует любые сетевые запросы из кода.'),
        h('li', {}, 'В записках нет домашнего адреса — только имя и телефоны родных.'),
        h('li', {}, 'Всё можно сделать без ввода: распечатать пустые бланки и заполнить от руки.'),
      ),
    ),

    h(
      'section',
      { class: 'section' },
      h('h2', {}, 'Честно об ограничениях'),
      h(
        'ul',
        { class: 'list' },
        h('li', {}, `Советы пересказаны по официальным «Урокам безопасности» (${memoItems} пунктов из ${READINESS_ITEMS.length}). Перед запуском тексты должны вычитать «ЛизаАлерт» и Центр поиска пропавших людей.`),
        h('li', {}, `Анкета сверена с формой заявки на сайте «ЛизаАлерт», но сам отряд её не вычитывал. Дополнительные поля (маршруты, прежние адреса, поведение) взяты из британского образца.`),
        h('li', {}, 'Сайт ещё не проверяли с семьями. Для этого нужен пилот.'),
        h('li', {}, 'Сколько среди взрослых именно пожилых — известно только из пресс-релиза «Пятёрочки»; в отчётах фонда выделены лишь дети.'),
        h('li', {}, 'Это не медицинский сервис и не замена полиции и поисковому отряду.'),
        h('li', {}, 'Независимая работа участника конкурса. Не официальный продукт фонда, X5 и «ЛизаАлерт».'),
      ),
    ),

    h(
      'section',
      { class: 'section' },
      h('h2', {}, 'Пилот за четыре недели'),
      h(
        'ol',
        { class: 'list list--num' },
        h('li', {}, h('strong', {}, 'Неделя 1.'), ' «ЛизаАлерт» вычитывает анкету, записку и план. Правки вносятся в два файла.'),
        h('li', {}, h('strong', {}, 'Неделя 2.'), ' Две-три НКО, работающие с пожилыми, раздают 100 пустых бланков вместе с сертификатами.'),
        h('li', {}, h('strong', {}, 'Неделя 3.'), ' Плакат с QR-кодом в 10 магазинах одного города.'),
        h('li', {}, h('strong', {}, 'Неделя 4.'), ' Разговор с 10 семьями и кураторами НКО: что заполнили, что было непонятно, что исправить.'),
      ),
      h('p', {}, 'Что измерять: сколько семей заполнили анкету; сколько разложили записки; сколько полей остались пустыми и почему; сколько переходов дал плакат. Бюджет не нужен, личные сведения не собираются.'),
      h('p', { class: 'source' }, `Числа на сайте проверены ${formatDate(DATA_CHECKED_ON)} по страницам ${FUND_SITE_LABEL}, zabota.5ka.ru и retail.ru.`),
    ),
  );
}

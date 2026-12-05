// Комплект за четыре шага: готовность → анкета → записки → печать.
import { h, link, clear } from '../dom.js';
import { READINESS_ITEMS, PROFILE_SECTIONS, MEMO_SOURCE } from '../data/content.js';
import { evaluate, summary } from '../core/readiness.js';
import { completeness, normalizeProfile, hasAnyData } from '../core/profile.js';
import { buildNote, blankNote, sheetsFor, placesFor, NOTES_PER_SHEET } from '../core/notes.js';
import { buildSheet } from '../core/sheet.js';
import { isValidPhone } from '../core/phone.js';
import { looksLikeAddress, plural } from '../core/text.js';
import { buildHash, KIT_STEPS } from '../core/route.js';
import { lockScreenLayout, wrapText, lineMetrics, fitCard, LOCK_SIZE, LOCK_FILE_NAME } from '../core/lockscreen.js';
import { buildReminderIcs, REMINDER_FILE_NAME } from '../core/reminder.js';
import { anketaSheet, notesSheets, planSheet, noteCard } from './sheets.js';

const STEP_TITLES = ['Проверка', 'Анкета', 'Записки', 'Печать'];
const ANSWER_LABELS = { yes: 'Да', no: 'Нет', unknown: 'Не знаю' };

function stepper(step) {
  return h(
    'ol',
    { class: 'stepper', 'aria-label': 'Шаги' },
    STEP_TITLES.map((t, i) => {
      const n = i + 1;
      const cls = n === step ? 'stepper__item is-current' : n < step ? 'stepper__item is-done' : 'stepper__item';
      return h('li', { class: cls, 'aria-current': n === step ? 'step' : null }, h('a', { href: buildHash('kit', n) }, h('span', { class: 'stepper__num' }, String(n)), h('span', { class: 'stepper__text' }, t)));
    }),
  );
}

function nav(step, { nextLabel } = {}) {
  return h(
    'div',
    { class: 'actions actions--between' },
    step > 1 ? h('a', { class: 'button button--light', href: buildHash('kit', step - 1) }, 'Назад') : h('span', {}),
    step < KIT_STEPS ? h('a', { class: 'button button--primary', href: buildHash('kit', step + 1) }, nextLabel ?? 'Дальше') : null,
  );
}

// ───────── Шаг 1 ─────────
function stepReadiness(ctx) {
  const { state } = ctx;
  const resultBox = h('div', { class: 'card card--green', 'aria-live': 'polite' });

  const paint = () => {
    const r = evaluate(state.answers);
    clear(resultBox).append(
      h('h3', {}, summary(r)),
      r.todo.length ? h('ul', { class: 'checklist' }, r.todo.map((i) => h('li', {}, i.todo))) : null,
      r.answered ? h('p', { class: 'source' }, 'Этот список попадёт на лист «План первого часа».') : null,
    );
  };

  const questions = READINESS_ITEMS.map((item, idx) =>
    h(
      'fieldset',
      { class: 'question' },
      h('legend', {}, h('span', { class: 'question__num' }, `${idx + 1}.`), ' ', item.question),
      h('p', { class: 'hint' }, item.why),
      h(
        'div',
        { class: 'segmented' },
        Object.entries(ANSWER_LABELS).map(([value, label]) =>
          h(
            'label',
            { class: 'segmented__item' },
            h('input', {
              type: 'radio',
              name: `q-${item.id}`,
              value,
              checked: state.answers[item.id] === value,
              onchange: () => {
                state.answers[item.id] = value;
                paint();
              },
            }),
            h('span', {}, label),
          ),
        ),
      ),
    ),
  );
  paint();

  return h(
    'div',
    {},
    h('h1', { tabindex: '-1' }, 'Что уже готово'),
    h('p', { class: 'lead' }, 'Восемь вопросов. Здесь нет правильных ответов: «нет» и «не знаю» просто попадут в список дел.'),
    h('div', { class: 'questions', dataset: { tour: 'readiness' } }, questions),
    resultBox,
    h('p', { class: 'source' }, 'Первые шесть вопросов — по памятке ', link(MEMO_SOURCE.url, MEMO_SOURCE.title), '. Последние два добавлены автором сайта.'),
    nav(1, { nextLabel: 'К анкете' }),
  );
}

// ───────── Шаг 2 ─────────
function field(ctx, f, onInput) {
  const { state } = ctx;
  const id = `f-${f.id}`;
  const common = {
    id,
    name: f.id,
    value: state.profile[f.id] ?? '',
    autocomplete: 'off',
    'aria-describedby': f.hint ? `${id}-hint` : null,
    oninput: (e) => {
      state.profile[f.id] = e.target.value;
      onInput();
    },
  };
  if (f.kind === 'choice') {
    return h(
      'fieldset',
      { class: 'field field--choice' },
      h('legend', {}, f.label),
      h(
        'div',
        { class: 'segmented' },
        f.options.map((opt) =>
          h('label', { class: 'segmented__item' }, h('input', { type: 'radio', name: f.id, value: opt, checked: state.profile[f.id] === opt, onchange: () => { state.profile[f.id] = opt; onInput(); } }), h('span', {}, opt)),
        ),
      ),
    );
  }
  const control =
    f.kind === 'area'
      ? h('textarea', { ...common, rows: 2, maxlength: 400 })
      : h('input', { ...common, type: f.kind === 'phone' ? 'tel' : 'text', inputmode: f.kind === 'birth' ? 'decimal' : f.kind === 'phone' ? 'tel' : null, maxlength: f.kind === 'birth' ? 10 : 120 });
  return h('div', { class: 'field' }, h('label', { for: id }, f.label, f.important ? h('span', { class: 'field__star', title: 'Важное поле' }, ' •') : null), control, f.hint ? h('p', { class: 'hint', id: `${id}-hint` }, f.hint) : null);
}

function stepProfile(ctx) {
  const { state } = ctx;
  const meter = h('p', { class: 'meter', 'aria-live': 'polite' });
  const warn = h('p', { class: 'warning', role: 'status' });

  const paint = () => {
    const c = completeness(normalizeProfile(state.profile));
    meter.textContent = c.ready ? 'Все важные поля заполнены.' : `Важных полей заполнено: ${c.filled} из ${c.total}. Не хватает: ${c.missing.join('; ')}.`;
    const badPhone = state.profile.contacts.some((x) => x.phone && !isValidPhone(x.phone));
    const addr = state.profile.contacts.some((x) => looksLikeAddress(x.name) || looksLikeAddress(x.relation));
    warn.textContent = badPhone ? 'Проверьте телефон: нужно 10 или 11 цифр.' : addr ? 'В контактах не нужен адрес — только имя и телефон.' : '';
    warn.hidden = !warn.textContent;
  };

  const photoBox = h('div', { class: 'photo-input' });
  const paintPhoto = () => {
    clear(photoBox).append(
      state.photo ? h('img', { src: state.photo, alt: 'Выбранное фото' }) : h('span', { class: 'photo-input__empty' }, 'Фото не выбрано'),
      h(
        'div',
        {},
        h('label', { class: 'button button--light', for: 'photo-file' }, state.photo ? 'Заменить фото' : 'Выбрать фото'),
        h('input', {
          id: 'photo-file',
          class: 'visually-hidden',
          type: 'file',
          accept: 'image/*',
          onchange: (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
              state.photo = String(reader.result);
              paintPhoto();
            };
            reader.readAsDataURL(file);
          },
        }),
        state.photo
          ? h('button', { class: 'button button--text', type: 'button', onclick: () => { state.photo = null; paintPhoto(); } }, 'Убрать')
          : null,
        h('p', { class: 'hint' }, 'Фото остаётся в этой вкладке и попадёт только на распечатку. Можно не выбирать и приклеить бумажное.'),
      ),
    );
  };
  paintPhoto();

  const contacts = state.profile.contacts.map((c, i) =>
    h(
      'div',
      { class: 'contact' },
      ['name', 'relation', 'phone'].map((key) => {
        const labels = { name: 'Имя', relation: 'Кем приходится', phone: 'Телефон' };
        const id = `c-${i}-${key}`;
        return h('div', { class: 'field' }, h('label', { for: id }, `${labels[key]}${i === 0 && key === 'phone' ? ' •' : ''}`), h('input', { id, type: key === 'phone' ? 'tel' : 'text', inputmode: key === 'phone' ? 'tel' : null, autocomplete: 'off', maxlength: key === 'phone' ? 24 : 60, value: c[key], oninput: (e) => { c[key] = e.target.value; paint(); } }));
      }),
    ),
  );
  paint();

  return h(
    'div',
    {},
    h('h1', { tabindex: '-1' }, 'Анкета для поисковиков'),
    h('p', { class: 'lead' }, 'Заполните то, что знаете. Пустые поля останутся на листе линиями — их можно дописать от руки.'),
    h(
      'div',
      { class: 'card card--blue' },
      h('p', {}, h('strong', {}, 'Данные остаются у вас.'), ' Сайт не сохраняет их и никуда не отправляет. Закроете вкладку — всё исчезнет, поэтому распечатайте листы на последнем шаге.'),
      h('p', {}, 'Вы решаете за близкого, что о нём написать. Если он может участвовать — заполните анкету вместе с ним.'),
      h(
        'div',
        { class: 'actions' },
        h('button', { class: 'button button--light', type: 'button', onclick: () => ctx.fillDemo() }, 'Показать на примере'),
        hasAnyData(state.profile) || state.photo ? h('button', { class: 'button button--text', type: 'button', onclick: () => ctx.wipe() }, 'Стереть всё') : null,
      ),
      state.demo ? h('p', { class: 'hint' }, 'Сейчас в форме пример: человек вымышлен, номера не существуют.') : null,
    ),
    h('form', { class: 'form', novalidate: true, onsubmit: (e) => e.preventDefault(), dataset: { tour: 'profile' } },
      PROFILE_SECTIONS.map((s) => h('fieldset', { class: 'form__section' }, h('legend', {}, s.title, s.optional ? h('span', { class: 'sheet__optional' }, ' — по желанию') : null), s.note ? h('p', { class: 'hint' }, s.note) : null, s.fields.map((f) => field(ctx, f, paint)))),
      h('fieldset', { class: 'form__section' }, h('legend', {}, 'Кому звонить'), h('p', { class: 'hint' }, 'Первые два номера попадут на записки в карманы. Домашний адрес не нужен.'), contacts),
      h('fieldset', { class: 'form__section' }, h('legend', {}, 'Свежее фото'), photoBox),
    ),
    meter,
    warn,
    h('p', { class: 'hint' }, '• — важные поля: без них лист мало поможет поиску.'),
    nav(2, { nextLabel: 'К запискам' }),
  );
}

// ───────── Шаг 3 ─────────
const SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";

/** Рисует заставку на холсте. Картинка создаётся в браузере и никуда не уходит. */
export function drawLockScreen(canvas, note) {
  const layout = lockScreenLayout(note, LOCK_SIZE);
  canvas.width = layout.width;
  canvas.height = layout.height;
  const g = canvas.getContext('2d');
  if (!g) return layout;
  // Сначала переносим строки и считаем высоту текста, потом подгоняем карточку.
  const rows = [];
  let contentHeight = 0;
  for (const b of layout.blocks) {
    g.font = `${b.weight} ${b.size}px ${SANS}`;
    const m = lineMetrics(b.size);
    const lines = wrapText(b.text, layout.maxTextWidth, (t) => g.measureText(t).width);
    rows.push({ ...b, lines, ...m });
    contentHeight += lines.length * m.line + m.gap;
  }
  const { x, y, w, h: ch, radius } = fitCard(layout, contentHeight);
  g.fillStyle = '#c5edfd';
  g.fillRect(0, 0, layout.width, layout.height);
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + w - radius, y);
  g.quadraticCurveTo(x + w, y, x + w, y + radius);
  g.lineTo(x + w, y + ch - radius);
  g.quadraticCurveTo(x + w, y + ch, x + w - radius, y + ch);
  g.lineTo(x + radius, y + ch);
  g.quadraticCurveTo(x, y + ch, x, y + ch - radius);
  g.closePath();
  g.fill();
  g.fillStyle = '#000000';
  g.textBaseline = 'top';
  let ty = y + layout.padding;
  for (const r of rows) {
    g.font = `${r.weight} ${r.size}px ${SANS}`;
    for (const line of r.lines) {
      g.fillText(line, x + layout.padding, ty);
      ty += r.line;
    }
    ty += r.gap;
  }
  return layout;
}

function lockScreenCard(ctx, note) {
  const canvas = h('canvas', { class: 'lock-preview__canvas', role: 'img', 'aria-label': 'Заставка на экран блокировки с именем и телефонами близких' });
  drawLockScreen(canvas, note);
  return h(
    'div',
    { class: 'card card--plain lock-preview', dataset: { tour: 'lock' } },
    canvas,
    h(
      'div',
      {},
      h('h3', {}, 'Заставка на телефон близкого'),
      h('p', {}, 'Если близкий носит телефон, поставьте эту картинку на экран блокировки. Её увидит любой, кто возьмёт телефон в руки, — даже без пароля.'),
      h('button', { class: 'button button--light', type: 'button', onclick: () => canvas.toBlob((blob) => blob && ctx.download(LOCK_FILE_NAME, blob), 'image/png') }, 'Скачать картинку'),
      h('p', { class: 'hint' }, 'Картинка создаётся в этой вкладке и сохраняется только на ваше устройство.'),
    ),
  );
}

function stepNotes(ctx) {
  const { state } = ctx;
  const profile = normalizeProfile(state.profile);
  const note = state.blank ? blankNote() : buildNote(profile, { currentYear: ctx.year });
  const places = placesFor(state.noteCount);
  const sheets = sheetsFor(state.noteCount);

  return h(
    'div',
    {},
    h('h1', { tabindex: '-1' }, 'Записки в карманы'),
    h('p', { class: 'lead' }, 'Записку прочитает прохожий или сотрудник магазина и позвонит вам. Домашнего адреса в ней нет: им могут воспользоваться мошенники.'),
    h('div', { class: 'note-preview', dataset: { tour: 'note' } }, noteCard(note)),
    note.warnings.length ? h('div', { class: 'card card--yellow', role: 'status' }, note.warnings.map((w) => h('p', {}, w)), h('a', { class: 'button button--light', href: buildHash('kit', 2) }, 'Вернуться к анкете')) : null,
    h(
      'fieldset',
      { class: 'question' },
      h('legend', {}, 'Сколько записок напечатать'),
      h(
        'div',
        { class: 'segmented' },
        [NOTES_PER_SHEET / 2, NOTES_PER_SHEET, NOTES_PER_SHEET * 2].map((n) =>
          h('label', { class: 'segmented__item' }, h('input', { type: 'radio', name: 'note-count', value: String(n), checked: state.noteCount === n, onchange: () => { state.noteCount = n; ctx.rerender(); } }), h('span', {}, String(n))),
        ),
      ),
      h('p', { class: 'hint' }, `Получится ${sheets} ${plural(sheets, ['лист', 'листа', 'листов'])} А4.`),
    ),
    h('div', { class: 'card card--plain' }, h('h3', {}, 'Куда разложить'), h('ul', { class: 'list list--cols' }, places.map((p) => h('li', {}, p)))),
    state.blank || !note.ready ? null : lockScreenCard(ctx, note),
    nav(3, { nextLabel: 'К печати' }),
  );
}

// ───────── Шаг 4 ─────────
function stepPrint(ctx) {
  const { state } = ctx;
  const profile = normalizeProfile(state.profile);
  const blank = state.blank || !hasAnyData(profile);
  const sheet = buildSheet(profile, { blank, currentYear: ctx.year });
  const note = blank ? blankNote() : buildNote(profile, { currentYear: ctx.year });
  const result = evaluate(state.answers);
  const opts = { photo: blank ? null : state.photo, siteUrl: ctx.siteUrl, today: ctx.today };

  return h(
    'div',
    {},
    h('h1', { tabindex: '-1' }, 'Распечатайте комплект'),
    h('p', { class: 'lead' }, blank ? 'Перед вами пустые бланки: распечатайте и заполните от руки.' : 'Проверьте листы и отправьте на печать. В окне печати можно выбрать «Сохранить как PDF».'),
    h(
      'div',
      { class: 'card card--plain no-print' },
      h(
        'div',
        { class: 'actions', dataset: { tour: 'print' } },
        h('button', { class: 'button button--primary', type: 'button', onclick: () => ctx.print('all') }, 'Напечатать всё'),
        h('button', { class: 'button button--light', type: 'button', onclick: () => ctx.print('anketa') }, 'Только анкету'),
        h('button', { class: 'button button--light', type: 'button', onclick: () => ctx.print('notes') }, 'Только записки'),
        h('button', { class: 'button button--light', type: 'button', onclick: () => ctx.print('plan') }, 'Только план'),
      ),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: state.blank, onchange: (e) => { state.blank = e.target.checked; ctx.rerender(); } }), h('span', {}, 'Пустые бланки для заполнения от руки')),
      !blank && !note.ready ? h('p', { class: 'warning' }, 'В записках нет телефона близких. ', h('a', { href: buildHash('kit', 2) }, 'Добавить')) : null,
    ),
    h('div', { class: 'sheets' }, anketaSheet(sheet, opts), notesSheets(note, state.noteCount), planSheet(result, opts)),
    h(
      'div',
      { class: 'card card--green no-print' },
      h('h3', {}, 'Что дальше'),
      h('ul', { class: 'list' }, h('li', {}, 'Анкету и план повесьте на видное место. Скажите родным, где они лежат.'), h('li', {}, 'Записки разрежьте и разложите по карманам.'), h('li', {}, 'Раз в месяц и при смене сезона обновляйте фото и описание одежды.')),
      h('div', { class: 'actions' }, h('button', { class: 'button button--light', type: 'button', dataset: { tour: 'reminder' }, onclick: () => ctx.download(REMINDER_FILE_NAME, new Blob([buildReminderIcs({ today: ctx.today, siteUrl: ctx.siteUrl })], { type: 'text/calendar' })) }, 'Напоминание в календарь раз в месяц')),
      h('p', { class: 'hint' }, 'Файл откроется в календаре телефона или компьютера. В нём нет ни имени, ни телефонов — только текст напоминания.'),
    ),
    nav(4),
  );
}

export function kitView(ctx) {
  const step = ctx.route.step ?? 1;
  const body = [stepReadiness, stepProfile, stepNotes, stepPrint][step - 1](ctx);
  return h('div', { class: 'page page--kit' }, h('div', { class: 'no-print' }, stepper(step)), body);
}

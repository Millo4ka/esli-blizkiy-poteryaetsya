// Точка входа. Состояние живёт только в памяти вкладки: нет ни localStorage, ни cookie, ни запросов.
import { h, clear } from './dom.js';
import { parseHash, parseQuery, buildHash, baseUrl } from './core/route.js';
import { emptyProfile, normalizeProfile } from './core/profile.js';
import { NOTES_PER_SHEET } from './core/notes.js';
import { TOUR_STEPS, clampStep, isLast, progressLabel } from './core/tour.js';
import { DEMO_PROFILE } from './data/content.js';
import { DATA_CHECKED_ON } from './data/facts.js';
import { homeView } from './views/home.js';
import { kitView } from './views/kit.js';
import { missingView, foundView, fundView, posterView } from './views/pages.js';

const VIEWS = { home: homeView, kit: kitView, missing: missingView, found: foundView, fund: fundView, poster: posterView };
const TITLES = { home: 'Если близкий потеряется', kit: 'Комплект для семьи', missing: 'Близкий пропал — что делать', found: 'Вы встретили растерянного человека', fund: 'Для фонда и жюри', poster: 'Плакат' };

const query = parseQuery(location.search);
const state = { answers: {}, profile: emptyProfile(), photo: null, noteCount: NOTES_PER_SHEET, blank: query.blank, demo: false };
const root = document.getElementById('app');
let tourIndex = query.tour ? 0 : -1;

function isoToday() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function fillDemo() {
  state.profile = normalizeProfile(DEMO_PROFILE);
  state.answers = { photo: 'no', notes: 'no', phone: 'yes', neighbors: 'unknown', clothes: 'yes', tracker: 'no', family: 'no', sheet: 'no' };
  state.demo = true;
  state.blank = false;
}

const ctx = {
  state,
  route: parseHash(location.hash),
  year: new Date().getFullYear(),
  today: isoToday(),
  checkedOn: DATA_CHECKED_ON,
  siteUrl: baseUrl(location.href),
  rerender: () => render({ keepScroll: true }),
  fillDemo: () => {
    fillDemo();
    render({ keepScroll: true });
  },
  wipe: () => {
    state.profile = emptyProfile();
    state.photo = null;
    state.answers = {};
    state.demo = false;
    render({ keepScroll: true });
  },
  openBlank: () => {
    state.blank = true;
    location.hash = buildHash('kit', 4);
  },
  print: (kind) => {
    document.body.dataset.print = kind;
    window.print();
  },
  download: (fileName, blob) => {
    const url = URL.createObjectURL(blob);
    const a = h('a', { href: url, download: fileName });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  },
  copy: async (text, button) => {
    const done = (ok) => {
      const old = button.textContent;
      button.textContent = ok ? 'Скопировано' : 'Выделите код и скопируйте вручную';
      setTimeout(() => (button.textContent = old), 2500);
    };
    try {
      await navigator.clipboard.writeText(text);
      done(true);
    } catch {
      done(false);
    }
  },
};

window.addEventListener('afterprint', () => delete document.body.dataset.print);

function render({ keepScroll = false } = {}) {
  ctx.route = parseHash(location.hash);
  const y = window.scrollY;
  clear(root).append(VIEWS[ctx.route.name](ctx));
  document.title = ctx.route.name === 'home' ? 'Если близкий потеряется — комплект для семьи' : `${TITLES[ctx.route.name]} — Если близкий потеряется`;
  for (const a of document.querySelectorAll('[data-nav]')) {
    const current = a.dataset.nav === ctx.route.name;
    a.classList.toggle('is-current', current);
    if (current) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  if (keepScroll) window.scrollTo(0, y);
  else {
    window.scrollTo(0, 0);
    root.querySelector('h1')?.focus({ preventScroll: true });
  }
  paintTour();
}

// ───────── Тур ─────────
const tourBox = document.getElementById('tour');

function paintTour() {
  for (const el of document.querySelectorAll('.is-tour-target')) el.classList.remove('is-tour-target');
  if (tourIndex < 0) {
    tourBox.hidden = true;
    return;
  }
  const step = TOUR_STEPS[tourIndex];
  tourBox.hidden = false;
  clear(tourBox).append(
    h('p', { class: 'tour__count' }, `Тур · ${progressLabel(tourIndex)}`),
    h('h2', { class: 'tour__title' }, step.title),
    h('p', { class: 'tour__text' }, step.text),
    h(
      'div',
      { class: 'actions' },
      tourIndex > 0 ? h('button', { class: 'button button--light', type: 'button', onclick: () => goTour(tourIndex - 1) }, 'Назад') : null,
      isLast(tourIndex) ? h('button', { class: 'button button--primary', type: 'button', onclick: endTour }, 'Закончить') : h('button', { class: 'button button--primary', type: 'button', onclick: () => goTour(tourIndex + 1) }, 'Дальше'),
      h('button', { class: 'button button--text', type: 'button', onclick: endTour }, 'Закрыть тур'),
    ),
  );
  if (step.target) {
    const el = document.querySelector(`[data-tour="${step.target}"]`);
    if (el) {
      el.classList.add('is-tour-target');
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }
}

function goTour(i) {
  tourIndex = clampStep(i);
  const step = TOUR_STEPS[tourIndex];
  if (step.demo && !state.demo) fillDemo();
  if (location.hash !== step.hash && !(step.hash === '#/' && (location.hash === '' || location.hash === '#'))) location.hash = step.hash;
  else render();
}

function endTour() {
  tourIndex = -1;
  paintTour();
}

// Работа без интернета: кэшируются только файлы сайта (см. sw.js), введённые данные — нет.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// ───────── Запуск ─────────
if (query.embed) document.documentElement.classList.add('is-embed');
if (query.demo) fillDemo();
window.addEventListener('hashchange', () => render());
if (tourIndex >= 0) goTour(0);
else render();

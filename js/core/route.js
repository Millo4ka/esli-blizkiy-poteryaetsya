// Адреса экранов. Сайт — одна страница, экран задаётся частью после #.

export const ROUTES = ['home', 'kit', 'missing', 'found', 'fund', 'poster'];
const PATHS = { home: '', kit: 'komplekt', missing: 'propal', found: 'vstretil', fund: 'fond', poster: 'plakat' };
const BY_PATH = Object.fromEntries(Object.entries(PATHS).map(([k, v]) => [v, k]));

export const KIT_STEPS = 4;

/** '#/komplekt/2' → {name:'kit', step:2}. Неизвестное ведёт на главную. */
export function parseHash(hash) {
  const parts = String(hash ?? '').replace(/^#\/?/, '').split('/').filter(Boolean);
  const name = BY_PATH[parts[0] ?? ''] ?? 'home';
  if (name !== 'kit') return { name, step: null };
  const n = Number(parts[1]);
  const step = Number.isInteger(n) && n >= 1 && n <= KIT_STEPS ? n : 1;
  return { name, step };
}

export function buildHash(name, step) {
  const path = PATHS[name];
  if (path === undefined || path === '') return '#/';
  return name === 'kit' && step ? `#/${path}/${step}` : `#/${path}`;
}

/** Параметры строки запроса: ?embed=1 — без шапки, ?tour=1 — тур, ?blank=1 — сразу пустые бланки. */
export function parseQuery(search) {
  const q = new URLSearchParams(String(search ?? '').replace(/^\?/, ''));
  const on = (k) => q.get(k) === '1' || q.get(k) === 'true';
  return { embed: on('embed'), tour: on('tour'), blank: on('blank'), demo: on('demo') };
}

/** Код для встраивания страницы на сайт фонда. */
export function embedCode(baseUrl, height = 900) {
  const url = String(baseUrl).split('#')[0].split('?')[0];
  return `<iframe src="${url}?embed=1" width="100%" height="${height}" style="border:0" loading="lazy" title="Если близкий потеряется: комплект для семьи"></iframe>`;
}

/** Адрес сайта без параметров и якоря — для QR на печатных листах. */
export function baseUrl(href) {
  return String(href).split('#')[0].split('?')[0];
}

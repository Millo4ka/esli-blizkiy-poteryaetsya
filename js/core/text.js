// Мелкие текстовые помощники.

/** Склонение: plural(3, ['шаг','шага','шагов']) → 'шага'. */
export function plural(n, forms) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b > 1 && b < 5) return forms[1];
  if (b === 1) return forms[0];
  return forms[2];
}

/** 9522 → «9 522» (неразрывный пробел). */
export function formatInt(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** Убирает лишние пробелы и обрезает до max символов. */
export function clean(input, max = 400) {
  return String(input ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max);
}

const MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

/** '2026-09' → 'сентябрь'. */
export function monthName(ym) {
  const m = Number(String(ym).slice(5, 7));
  return MONTHS[m - 1] ?? '';
}

export function monthShort(ym) {
  const m = Number(String(ym).slice(5, 7));
  return MONTHS_SHORT[m - 1] ?? '';
}

/** '2026-11-17' → '17.11.2026'. */
export function formatDate(iso) {
  const [y, m, d] = String(iso).split('-');
  return d && m && y ? `${d}.${m}.${y}` : String(iso);
}

/** Похоже ли на адрес: «ул.», «дом 5», «кв. 12» и подобное. */
export function looksLikeAddress(input) {
  const s = String(input ?? '').toLowerCase();
  return /(^|[\s,.])(ул|улица|пр-т|просп|проспект|пер|переулок|бульвар|б-р|шоссе|наб|набережная|д|дом|кв|квартира|корп|корпус|стр|подъезд)\.?\s*[№#]?\s*\d/.test(s)
    || /(^|[\s,])(улица|проспект|переулок|бульвар|шоссе|набережная)\s+[а-яё]/.test(s)
    || /(^|[\s,])(ул|пер|просп|пр-т|б-р|наб)\.\s*[а-яё]/.test(s);
}

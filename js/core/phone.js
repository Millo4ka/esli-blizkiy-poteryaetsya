// Российские телефонные номера: разбор, проверка, вывод.

/** Оставляет только цифры. */
export function digits(input) {
  return String(input ?? '').replace(/\D/g, '');
}

/**
 * Приводит номер к 11 цифрам, начинающимся с 7. Возвращает '' для того, что номером не является.
 * Короткие служебные номера (112, 102, 103) возвращаются как есть.
 */
export function normalizePhone(input) {
  const d = digits(input);
  if (d === '112' || d === '102' || d === '103') return d;
  if (d.length === 11 && (d[0] === '7' || d[0] === '8')) return '7' + d.slice(1);
  if (d.length === 10) return '7' + d;
  return '';
}

export function isValidPhone(input) {
  return normalizePhone(input) !== '';
}

/** «+7 900 123-45-67»; бесплатные номера — «8 800 700-54-52». */
export function formatPhone(input) {
  const n = normalizePhone(input);
  if (!n) return String(input ?? '').trim();
  if (n.length === 3) return n;
  const [a, b, c, e] = [n.slice(1, 4), n.slice(4, 7), n.slice(7, 9), n.slice(9, 11)];
  const prefix = a === '800' ? '8' : '+7';
  return `${prefix} ${a} ${b}-${c}-${e}`;
}

/** Значение для ссылки tel:. */
export function telHref(input) {
  const n = normalizePhone(input);
  if (!n) return '';
  return n.length === 3 ? `tel:${n}` : `tel:+${n}`;
}

// Записка в карман. Главное правило: в записке нет домашнего адреса —
// только имя и телефоны близких. Адресом в кармане могут воспользоваться мошенники.
import { displayName, validContacts, ageFromBirthYear } from './profile.js';
import { looksLikeAddress, plural } from './text.js';
import { PHONES } from '../data/facts.js';

export const NOTES_PER_SHEET = 8;
export const MAX_CONTACTS_ON_NOTE = 2;

/**
 * Собирает текст записки.
 * @returns {{ready:boolean, name:string, age:string, contacts:{label:string, phone:string}[], parts:{kind:string,text:string}[], lines:string[], warnings:string[]}}
 */
export function buildNote(profile, { currentYear = new Date().getFullYear(), includeAge = true } = {}) {
  const warnings = [];
  let name = displayName(profile);
  if (looksLikeAddress(name)) {
    warnings.push('В имени похоже указан адрес — в записку он не попал.');
    name = '';
  }
  const age = includeAge ? ageFromBirthYear(profile?.birthYear, currentYear) : null;
  const ageText = age ? `${age} ${plural(age, ['год', 'года', 'лет'])}` : '';

  const contacts = validContacts(profile)
    .slice(0, MAX_CONTACTS_ON_NOTE)
    .map((c) => {
      const who = [c.name, c.relation].filter((s) => s && !looksLikeAddress(s)).join(', ');
      return { label: who, phone: c.phone };
    });
  if (contacts.length === 0) warnings.push('Добавьте телефон хотя бы одного близкого: без него записка не поможет.');

  const parts = [
    { kind: 'name', text: name ? `Меня зовут ${name}.` : 'Здравствуйте!' },
    { kind: 'text', text: 'Я могу не помнить дорогу домой.' },
    { kind: 'text', text: 'Пожалуйста, позвоните моим близким:' },
    ...contacts.map((c) => ({ kind: 'phone', text: c.label ? `${c.label}: ${c.phone}` : c.phone, label: c.label, phone: c.phone })),
    { kind: 'small', text: `Не дозвонились — ${PHONES.emergency.number} или «ЛизаАлерт» ${PHONES.lizaAlert.number}.` },
    { kind: 'small', text: 'Рядом «Пятёрочка» или «Перекрёсток»? Там «Островок безопасности» — мне помогут.' },
  ];
  const lines = parts.map((p) => p.text);

  return { ready: contacts.length > 0, name, age: ageText, contacts, parts, lines, warnings };
}

/** Пустая записка для заполнения от руки. */
export function blankNote() {
  const parts = [
    { kind: 'name', text: 'Меня зовут ______________________.' },
    { kind: 'text', text: 'Я могу не помнить дорогу домой.' },
    { kind: 'text', text: 'Пожалуйста, позвоните моим близким:' },
    { kind: 'phone', text: '______________  __________________' },
    { kind: 'phone', text: '______________  __________________' },
    { kind: 'small', text: `Не дозвонились — ${PHONES.emergency.number} или «ЛизаАлерт» ${PHONES.lizaAlert.number}.` },
    { kind: 'small', text: 'Рядом «Пятёрочка» или «Перекрёсток»? Там «Островок безопасности» — мне помогут.' },
  ];
  return { ready: true, name: '', age: '', contacts: [], parts, lines: parts.map((p) => p.text), warnings: [] };
}

/** Сколько листов А4 нужно на count записок. */
export function sheetsFor(count, perSheet = NOTES_PER_SHEET) {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  return Math.ceil(n / perSheet);
}

/** Куда разложить записки — подсказка под количество. */
export function placesFor(count) {
  const all = [
    'левый карман куртки', 'правый карман куртки', 'внутренний карман', 'карман брюк или юбки',
    'сумка', 'под чехол телефона', 'кошелёк', 'карман второй куртки',
  ];
  return all.slice(0, Math.max(0, Math.min(all.length, count)));
}

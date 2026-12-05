// Модель печатной анкеты: из данных формы получаются разделы и строки листа А4.
import { PROFILE_SECTIONS } from '../data/content.js';
import { emptyProfile, ageFromBirthYear } from './profile.js';
import { formatPhone, isValidPhone } from './phone.js';
import { plural } from './text.js';

/** Сколько пустых линий оставить под поле на бланке. */
function blankLines(kind) {
  return kind === 'area' ? 2 : 1;
}

/**
 * @param {object} profile
 * @param {{blank?:boolean, currentYear?:number}} opts blank — пустой бланк для заполнения от руки
 */
export function buildSheet(profile, { blank = false, currentYear = new Date().getFullYear() } = {}) {
  const p = blank ? emptyProfile() : profile ?? emptyProfile();
  const sections = PROFILE_SECTIONS.map((s) => ({
    id: s.id,
    title: s.title,
    optional: Boolean(s.optional),
    rows: s.fields.map((f) => {
      let value = p[f.id] ?? '';
      if (f.kind === 'phone' && isValidPhone(value)) value = formatPhone(value);
      if (f.kind === 'year' && value) {
        const age = ageFromBirthYear(value, currentYear);
        if (age !== null) value = `${value} (${age} ${plural(age, ['год', 'года', 'лет'])})`;
      }
      return { id: f.id, label: f.label, value, lines: value ? 0 : blankLines(f.kind) };
    }),
  }));

  const contacts = p.contacts.map((c) => ({
    name: c.name,
    relation: c.relation,
    phone: isValidPhone(c.phone) ? formatPhone(c.phone) : c.phone,
    empty: !c.name && !c.relation && !c.phone,
  }));

  // На заполненном листе пустые строки контактов не печатаем, но одну оставляем под дописку.
  const shownContacts = blank ? contacts : [...contacts.filter((c) => !c.empty), { name: '', relation: '', phone: '', empty: true }].slice(0, contacts.length);

  return {
    blank,
    sections,
    contacts: shownContacts,
    // Эти строки всегда заполняются от руки в день пропажи.
    today: [
      'Во что одет сегодня',
      'Где и когда видели в последний раз',
      'Что было при себе',
    ],
  };
}

/** Число заполненных строк — для подписи «заполнено N из M». */
export function filledRows(sheet) {
  const rows = sheet.sections.flatMap((s) => s.rows);
  return { filled: rows.filter((r) => r.value).length, total: rows.length };
}

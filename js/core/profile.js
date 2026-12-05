// Анкета близкого: модель, очистка, полнота. Ничего не сохраняет и никуда не отправляет.
import { PROFILE_SECTIONS, CONTACT_SLOTS } from '../data/content.js';
import { clean } from './text.js';
import { isValidPhone, formatPhone } from './phone.js';

export const ALL_FIELDS = PROFILE_SECTIONS.flatMap((s) => s.fields.map((f) => ({ ...f, section: s.id })));
export const IMPORTANT_FIELDS = ALL_FIELDS.filter((f) => f.important);

const LIMITS = { text: 120, area: 400, birth: 10, choice: 20, phone: 24 };

export function emptyProfile() {
  const p = {};
  for (const f of ALL_FIELDS) p[f.id] = '';
  p.contacts = Array.from({ length: CONTACT_SLOTS }, () => ({ name: '', relation: '', phone: '' }));
  return p;
}

/** Очищает ввод: пробелы, длина, дата рождения только цифрами и точками. Неизвестные поля отбрасывает. */
export function normalizeProfile(raw) {
  const p = emptyProfile();
  const src = raw && typeof raw === 'object' ? raw : {};
  for (const f of ALL_FIELDS) {
    let v = clean(src[f.id], LIMITS[f.kind] ?? 120);
    if (f.kind === 'birth') v = clean(src[f.id], 40).replace(/[^\d.]/g, '').slice(0, 10);
    if (f.kind === 'choice' && !f.options.includes(v)) v = '';
    p[f.id] = v;
  }
  const contacts = Array.isArray(src.contacts) ? src.contacts : [];
  p.contacts = p.contacts.map((_, i) => {
    const c = contacts[i] && typeof contacts[i] === 'object' ? contacts[i] : {};
    return { name: clean(c.name, 60), relation: clean(c.relation, 40), phone: clean(c.phone, 24) };
  });
  return p;
}

/** Год из «12.03.1948» или «1948»; null, если года нет. */
export function birthYearOf(birth) {
  const m = String(birth ?? '').match(/(?:^|\.)(\d{4})$/);
  return m ? Number(m[1]) : null;
}

/** Возраст по дате или году рождения (с точностью до года); null, если год неправдоподобен. */
export function ageFromBirthYear(birth, currentYear) {
  const y = birthYearOf(birth);
  if (y === null || y < 1900 || y > currentYear) return null;
  return currentYear - y;
}

/** Контакты, по которым действительно можно дозвониться. */
export function validContacts(profile) {
  return (profile?.contacts ?? [])
    .filter((c) => isValidPhone(c.phone))
    .map((c) => ({ name: c.name, relation: c.relation, phone: formatPhone(c.phone) }));
}

/** Ввёл ли человек хоть что-нибудь. */
export function hasAnyData(profile) {
  if (!profile) return false;
  if (ALL_FIELDS.some((f) => profile[f.id])) return true;
  return (profile.contacts ?? []).some((c) => c.name || c.relation || c.phone);
}

/**
 * Насколько анкета готова помочь поиску.
 * Считаются важные поля и хотя бы один рабочий телефон родных.
 */
export function completeness(profile) {
  const p = profile ?? emptyProfile();
  const missing = IMPORTANT_FIELDS.filter((f) => !p[f.id]).map((f) => f.label);
  const hasContact = validContacts(p).length > 0;
  if (!hasContact) missing.push('Телефон хотя бы одного близкого');
  const total = IMPORTANT_FIELDS.length + 1;
  const filled = total - missing.length;
  return { filled, total, missing, percent: Math.round((filled / total) * 100), ready: missing.length === 0 };
}

/** Как называть человека в записке: обращение, иначе имя и отчество, иначе пусто. */
export function displayName(profile) {
  const p = profile ?? {};
  if (p.callName) return p.callName;
  const parts = String(p.fullName ?? '').split(/\s+/).filter(Boolean);
  if (parts.length >= 3) return `${parts[1]} ${parts[2]}`; // Фамилия Имя Отчество
  if (parts.length === 2) return parts[1];
  return parts[0] ?? '';
}

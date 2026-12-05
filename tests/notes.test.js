import { describe, test, expect } from 'bun:test';
import { buildNote, blankNote, sheetsFor, placesFor, NOTES_PER_SHEET, MAX_CONTACTS_ON_NOTE } from '../js/core/notes.js';
import { normalizeProfile, emptyProfile } from '../js/core/profile.js';
import { DEMO_PROFILE } from '../js/data/content.js';
import { looksLikeAddress } from '../js/core/text.js';
import { PHONES } from '../js/data/facts.js';

const demo = normalizeProfile(DEMO_PROFILE);

describe('записка в карман', () => {
  const note = buildNote(demo, { currentYear: 2026 });
  test('готова, если есть телефон близких', () => expect(note.ready).toBe(true));
  test('начинается с обращения', () => expect(note.lines[0]).toBe('Меня зовут Нина Ивановна.'));
  test('содержит телефоны близких', () => {
    expect(note.lines.join('\n')).toContain('+7 900 000-00-02');
    expect(note.lines.join('\n')).toContain('+7 900 000-00-03');
  });
  test('содержит 112 и «ЛизаАлерт»', () => {
    const text = note.lines.join('\n');
    expect(text).toContain(PHONES.emergency.number);
    expect(text).toContain(PHONES.lizaAlert.number);
  });
  test('упоминает «Островок безопасности»', () => expect(note.lines.join(' ')).toContain('Островок безопасности'));
  test('у каждой строки есть роль', () => expect(note.parts.every((p) => ['name', 'text', 'phone', 'small'].includes(p.kind))).toBe(true));
  test('возраст считается по году рождения', () => expect(note.age).toBe('78 лет'));
  test('возраст можно отключить', () => expect(buildNote(demo, { currentYear: 2026, includeAge: false }).age).toBe(''));
});

describe('записка: домашнего адреса нет никогда', () => {
  test('прежние адреса из анкеты в записку не попадают', () => {
    const text = buildNote(demo, { currentYear: 2026 }).lines.join(' ');
    expect(text).not.toContain('Садовой');
    expect(text).not.toContain('школе');
    expect(text).not.toContain('поликлиника');
  });
  test('ни одна строка примера не похожа на адрес', () => {
    for (const line of buildNote(demo, { currentYear: 2026 }).lines) expect(looksLikeAddress(line)).toBe(false);
  });
  test('адрес, вписанный вместо имени, отбрасывается с предупреждением', () => {
    const note = buildNote(normalizeProfile({ ...DEMO_PROFILE, callName: 'ул. Садовая, д. 5, кв. 12' }), { currentYear: 2026 });
    expect(note.lines.join(' ')).not.toContain('Садовая');
    expect(note.lines[0]).toBe('Здравствуйте!');
    expect(note.warnings.length).toBeGreaterThan(0);
  });
  test('адрес, вписанный в контакт, отбрасывается', () => {
    const p = normalizeProfile({ ...DEMO_PROFILE, contacts: [{ name: 'Ольга', relation: 'ул. Мира, д. 3', phone: '89000000002' }] });
    expect(buildNote(p, { currentYear: 2026 }).lines.join(' ')).not.toContain('Мира');
  });
});

describe('записка: неполные данные', () => {
  test('без телефона записка не готова и предупреждает', () => {
    const note = buildNote(normalizeProfile({ fullName: 'Петрова Нина Ивановна' }), { currentYear: 2026 });
    expect(note.ready).toBe(false);
    expect(note.warnings.join(' ')).toContain('телефон');
  });
  test('пустая анкета не ломает сборку', () => expect(buildNote(emptyProfile(), { currentYear: 2026 }).lines.length).toBeGreaterThan(3));
  test('без имени — нейтральное приветствие', () => expect(buildNote(emptyProfile(), { currentYear: 2026 }).lines[0]).toBe('Здравствуйте!'));
  test(`на записке не больше ${MAX_CONTACTS_ON_NOTE} контактов`, () => {
    const p = normalizeProfile({ ...DEMO_PROFILE, contacts: [1, 2, 3].map((i) => ({ name: `Б${i}`, relation: '', phone: `8900000000${i}` })) });
    expect(buildNote(p, { currentYear: 2026 }).contacts).toHaveLength(MAX_CONTACTS_ON_NOTE);
  });
  test('контакт без имени печатается одним номером', () => {
    const p = normalizeProfile({ contacts: [{ name: '', relation: '', phone: '89000000002' }] });
    expect(buildNote(p, { currentYear: 2026 }).lines).toContain('+7 900 000-00-02');
  });
  test('неверный номер на записку не попадает', () => {
    const p = normalizeProfile({ contacts: [{ name: 'Оля', phone: '12-34' }, { name: 'Серёжа', phone: '89000000003' }] });
    const note = buildNote(p, { currentYear: 2026 });
    expect(note.contacts).toHaveLength(1);
    expect(note.lines.join(' ')).not.toContain('12-34');
  });
});

describe('пустая записка и листы', () => {
  test('пустой бланк готов к печати и содержит линии', () => {
    const b = blankNote();
    expect(b.ready).toBe(true);
    expect(b.lines.join(' ')).toContain('____');
    expect(b.lines.join(' ')).toContain(PHONES.lizaAlert.number);
  });
  test.each([[0, 0], [1, 1], [4, 1], [8, 1], [9, 2], [16, 2], [17, 3]])('%i записок → %i лист(ов)', (n, sheets) => expect(sheetsFor(n)).toBe(sheets));
  test.each([-5, 'abc', null])('мусор %p → 0 листов', (n) => expect(sheetsFor(n)).toBe(0));
  test('на листе чётное число записок', () => expect(NOTES_PER_SHEET % 2).toBe(0));
  test.each([[4, 4], [8, 8], [16, 8], [0, 0]])('мест для %i записок: %i', (n, expected) => expect(placesFor(n)).toHaveLength(expected));
});

import { describe, test, expect } from 'bun:test';
import { buildSheet, filledRows } from '../js/core/sheet.js';
import { normalizeProfile, emptyProfile, ALL_FIELDS } from '../js/core/profile.js';
import { DEMO_PROFILE, PROFILE_SECTIONS, CONTACT_SLOTS, TODAY_LINES } from '../js/data/content.js';

const demo = normalizeProfile(DEMO_PROFILE);

describe('печатная анкета', () => {
  const sheet = buildSheet(demo, { currentYear: 2026 });
  test('разделы идут в том же порядке, что в форме', () => expect(sheet.sections.map((s) => s.id)).toEqual(PROFILE_SECTIONS.map((s) => s.id)));
  test('все поля формы есть на листе', () => expect(filledRows(sheet).total).toBe(ALL_FIELDS.length));
  test('у примера заполнены все строки', () => expect(filledRows(sheet).filled).toBe(ALL_FIELDS.length));
  test('дата рождения дополняется возрастом', () => expect(sheet.sections[0].rows.find((r) => r.id === 'birthYear').value).toBe('12.03.1948 (78 лет)'));
  test('телефон близкого приводится к единому виду', () => expect(sheet.sections.flatMap((s) => s.rows).find((r) => r.id === 'ownPhone').value).toBe('+7 900 000-00-01'));
  test('заполненные строки не оставляют пустых линий', () => expect(sheet.sections.flatMap((s) => s.rows).every((r) => r.lines === 0)).toBe(true));
  test('контакты: заполненные и одна строка под дописку', () => {
    expect(sheet.contacts.filter((c) => !c.empty)).toHaveLength(2);
    expect(sheet.contacts.filter((c) => c.empty)).toHaveLength(1);
  });
  test('строки «в день пропажи» берутся из общего списка', () => expect(sheet.today).toEqual(TODAY_LINES.map((t) => t.label)));
  test('раздел о здоровье помечен необязательным', () => expect(sheet.sections.find((s) => s.id === 'health').optional).toBe(true));
});

describe('пустой бланк', () => {
  const blank = buildSheet(demo, { blank: true, currentYear: 2026 });
  test('данные из формы в бланк не попадают', () => expect(filledRows(blank).filled).toBe(0));
  test('у каждой строки есть линии для письма', () => expect(blank.sections.flatMap((s) => s.rows).every((r) => r.lines >= 1)).toBe(true));
  test('у длинных полей по две линии', () => expect(blank.sections.flatMap((s) => s.rows).find((r) => r.id === 'marks').lines).toBe(2));
  test('все слоты контактов пусты', () => {
    expect(blank.contacts).toHaveLength(CONTACT_SLOTS);
    expect(blank.contacts.every((c) => c.empty)).toBe(true);
  });
  test('бланк строится и без анкеты', () => expect(buildSheet(null, { blank: true }).sections.length).toBe(PROFILE_SECTIONS.length));
  test('частично заполненная анкета: пустые поля остаются линиями', () => {
    const s = buildSheet({ ...emptyProfile(), hair: 'седые' }, { currentYear: 2026 });
    const f = filledRows(s);
    expect(f.filled).toBe(1);
    expect(s.sections.flatMap((x) => x.rows).filter((r) => r.lines > 0)).toHaveLength(f.total - 1);
  });
  test('неправдоподобный год печатается как есть, без возраста', () => {
    const s = buildSheet({ ...emptyProfile(), birthYear: '1700' }, { currentYear: 2026 });
    expect(s.sections[0].rows.find((r) => r.id === 'birthYear').value).toBe('1700');
  });
});

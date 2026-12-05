import { describe, test, expect } from 'bun:test';
import { emptyProfile, normalizeProfile, ageFromBirthYear, birthYearOf, validContacts, hasAnyData, completeness, displayName, ALL_FIELDS, IMPORTANT_FIELDS } from '../js/core/profile.js';
import { DEMO_PROFILE, PROFILE_SECTIONS, CONTACT_SLOTS } from '../js/data/content.js';

describe('анкета: модель', () => {
  test('пустая анкета содержит все поля и слоты контактов', () => {
    const p = emptyProfile();
    for (const f of ALL_FIELDS) expect(p[f.id]).toBe('');
    expect(p.contacts).toHaveLength(CONTACT_SLOTS);
  });
  test('в анкете нет поля домашнего адреса', () => {
    const labels = ALL_FIELDS.map((f) => f.label.toLowerCase());
    expect(labels.some((l) => /домашн|адрес проживания|где жив[её]т сейчас/.test(l))).toBe(false);
  });
  test('идентификаторы полей уникальны', () => expect(new Set(ALL_FIELDS.map((f) => f.id)).size).toBe(ALL_FIELDS.length));
  test('у каждого раздела есть название и поля', () => {
    for (const s of PROFILE_SECTIONS) {
      expect(s.title.length).toBeGreaterThan(1);
      expect(s.fields.length).toBeGreaterThan(0);
    }
  });
  test('раздел о здоровье помечен как необязательный', () => expect(PROFILE_SECTIONS.find((s) => s.id === 'health').optional).toBe(true));
  test('в разделе о здоровье нет важных полей', () => expect(IMPORTANT_FIELDS.some((f) => f.section === 'health')).toBe(false));
});

describe('анкета: очистка', () => {
  test('неизвестные поля отбрасываются', () => expect(normalizeProfile({ fullName: 'А', evil: '<script>' }).evil).toBeUndefined());
  test('дата рождения — только цифры и точки', () => expect(normalizeProfile({ birthYear: '12.03.1948 г.' }).birthYear).toBe('12.03.1948'));
  test('год рождения без даты тоже принимается', () => expect(normalizeProfile({ birthYear: '1948 год' }).birthYear).toBe('1948'));
  test('пол — только из списка', () => {
    expect(normalizeProfile({ sex: 'женский' }).sex).toBe('женский');
    expect(normalizeProfile({ sex: '<b>x</b>' }).sex).toBe('');
  });
  test('длинный текст обрезается', () => expect(normalizeProfile({ marks: 'я'.repeat(1000) }).marks).toHaveLength(400));
  test.each([[null], [undefined], ['строка'], [42], [[]]])('мусор %p превращается в пустую анкету', (raw) => expect(hasAnyData(normalizeProfile(raw))).toBe(false));
  test('контакты не из массива игнорируются', () => expect(normalizeProfile({ contacts: 'x' }).contacts).toHaveLength(CONTACT_SLOTS));
  test('лишние контакты отбрасываются', () => expect(normalizeProfile({ contacts: Array(9).fill({ name: 'А', phone: '89001234567' }) }).contacts).toHaveLength(CONTACT_SLOTS));
});

describe('анкета: возраст и имя', () => {
  test.each([['1948', 2026, 78], ['2000', 2026, 26], ['2026', 2026, 0], ['12.03.1948', 2026, 78], ['1.1.1950', 2026, 76]])('рождение %s в %i → %i', (y, now, age) => expect(ageFromBirthYear(y, now)).toBe(age));
  test.each([['12.03.1948', 1948], ['1948', 1948], ['12.03', null], ['', null], ['12.03.48', null]])('год из %p', (b, y) => expect(birthYearOf(b)).toBe(y));
  test.each(['', 'abc', '1800', '2099', '48'])('неправдоподобный год %p', (y) => expect(ageFromBirthYear(y, 2026)).toBeNull());
  test.each([
    [{ callName: 'баба Нина', fullName: 'Петрова Нина Ивановна' }, 'баба Нина'],
    [{ fullName: 'Петрова Нина Ивановна' }, 'Нина Ивановна'],
    [{ fullName: 'Петрова Нина' }, 'Нина'],
    [{ fullName: 'Нина' }, 'Нина'],
    [{}, ''],
  ])('обращение для %p', (p, expected) => expect(displayName(p)).toBe(expected));
});

describe('анкета: полнота', () => {
  test('пример заполнен полностью', () => {
    const c = completeness(normalizeProfile(DEMO_PROFILE));
    expect(c.ready).toBe(true);
    expect(c.percent).toBe(100);
  });
  test('пустая анкета: не хватает всех важных полей и телефона', () => {
    const c = completeness(emptyProfile());
    expect(c.filled).toBe(0);
    expect(c.total).toBe(IMPORTANT_FIELDS.length + 1);
    expect(c.missing).toContain('Телефон хотя бы одного близкого');
  });
  test('неверный телефон не считается контактом', () => {
    const p = normalizeProfile({ ...DEMO_PROFILE, contacts: [{ name: 'Оля', phone: '123' }] });
    expect(validContacts(p)).toHaveLength(0);
    expect(completeness(p).ready).toBe(false);
  });
  test('в примере два рабочих контакта', () => expect(validContacts(normalizeProfile(DEMO_PROFILE))).toHaveLength(2));
  test('hasAnyData видит одно заполненное поле', () => expect(hasAnyData({ ...emptyProfile(), hair: 'седые' })).toBe(true));
  test('hasAnyData видит контакт', () => {
    const p = emptyProfile();
    p.contacts[0].name = 'Оля';
    expect(hasAnyData(p)).toBe(true);
  });
});

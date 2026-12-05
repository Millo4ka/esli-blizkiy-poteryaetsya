import { describe, test, expect } from 'bun:test';
import { plural, formatInt, clean, monthName, monthShort, formatDate, looksLikeAddress } from '../js/core/text.js';

describe('склонение', () => {
  const forms = ['год', 'года', 'лет'];
  test.each([[1, 'год'], [2, 'года'], [4, 'года'], [5, 'лет'], [11, 'лет'], [12, 'лет'], [14, 'лет'], [21, 'год'], [22, 'года'], [78, 'лет'], [101, 'год'], [111, 'лет'], [0, 'лет']])('%i → %s', (n, expected) => expect(plural(n, forms)).toBe(expected));
});

describe('числа и даты', () => {
  test.each([[9522, '9 522'], [500, '500'], [27000, '27 000'], [1004142, '1 004 142'], [0, '0']])('formatInt(%i)', (n, expected) => expect(formatInt(n)).toBe(expected));
  test.each([['2026-03', 'март', 'мар'], ['2026-10', 'октябрь', 'окт'], ['2026-12', 'декабрь', 'дек']])('месяц %s', (ym, full, short) => {
    expect(monthName(ym)).toBe(full);
    expect(monthShort(ym)).toBe(short);
  });
  test('неизвестный месяц — пустая строка', () => expect(monthName('2026-13')).toBe(''));
  test('дата', () => expect(formatDate('2026-11-17')).toBe('17.11.2026'));
});

describe('очистка ввода', () => {
  test('обрезает пробелы и схлопывает повторы', () => expect(clean('  Нина   Ивановна \t ')).toBe('Нина Ивановна'));
  test('ограничивает длину', () => expect(clean('а'.repeat(500), 120)).toHaveLength(120));
  test('убирает управляющие символы', () => expect(clean('а\u0000б\u0007в')).toBe('абв'));
  test('оставляет один пустой абзац', () => expect(clean('а\n\n\n\nб')).toBe('а\n\nб'));
  test.each([null, undefined])('пустое значение %p → пустая строка', (v) => expect(clean(v)).toBe(''));
});

describe('похоже на адрес', () => {
  test.each(['ул. Садовая, д. 5', 'улица Ленина 12', 'проспект Мира', 'кв. 14', 'дом 3 корпус 2', 'пер. Тихий, 7', 'д.5 кв.12'])('адрес: %s', (s) => expect(looksLikeAddress(s)).toBe(true));
  test.each(['Нина Ивановна', 'Ольга, дочь', 'баба Нина', 'Сергей', '', 'сосед Дмитрий', 'подруга Клавдия'])('не адрес: %s', (s) => expect(looksLikeAddress(s)).toBe(false));
});

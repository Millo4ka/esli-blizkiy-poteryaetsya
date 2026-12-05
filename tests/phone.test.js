import { describe, test, expect } from 'bun:test';
import { digits, normalizePhone, isValidPhone, formatPhone, telHref } from '../js/core/phone.js';

describe('телефоны: разбор', () => {
  test.each([
    ['+7 900 123-45-67', '79001234567'],
    ['8 (900) 123 45 67', '79001234567'],
    ['9001234567', '79001234567'],
    ['8-800-700-54-52', '78007005452'],
    ['8800−700−54−52', '78007005452'],
    ['112', '112'],
    ['102', '102'],
    ['103', '103'],
  ])('%s → %s', (input, expected) => expect(normalizePhone(input)).toBe(expected));

  test.each(['', null, undefined, 'нет', '12345', '+1 202 555 0100 99', '900123456', '5 900 123 45 67'])('не номер: %p', (input) => {
    expect(normalizePhone(input)).toBe('');
    expect(isValidPhone(input)).toBe(false);
  });

  test('digits оставляет только цифры', () => expect(digits('a1 b2-(3)')).toBe('123'));
});

describe('телефоны: вывод', () => {
  test.each([
    ['89001234567', '+7 900 123-45-67'],
    ['+79001234567', '+7 900 123-45-67'],
    ['88007005452', '8 800 700-54-52'],
    ['112', '112'],
  ])('%s → %s', (input, expected) => expect(formatPhone(input)).toBe(expected));

  test('непонятный ввод возвращается как есть', () => expect(formatPhone(' спросить у Оли ')).toBe('спросить у Оли'));

  test.each([
    ['8 900 123-45-67', 'tel:+79001234567'],
    ['112', 'tel:112'],
    ['не номер', ''],
  ])('ссылка для %s', (input, expected) => expect(telHref(input)).toBe(expected));
});

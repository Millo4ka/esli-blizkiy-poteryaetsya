import { describe, test, expect } from 'bun:test';
import { hexToRgb, luminance, contrastRatio, passesAA } from '../js/core/contrast.js';
import { TOKENS, TEXT_PAIRS } from '../js/data/tokens.js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const css = readFileSync(join(import.meta.dir, '../css/site.css'), 'utf8');

describe('контраст: расчёт', () => {
  test('чёрный на белом — 21', () => expect(contrastRatio('#000', '#fff')).toBeCloseTo(21, 5));
  test('порядок цветов не важен', () => expect(contrastRatio('#3f8017', '#ffffff')).toBeCloseTo(contrastRatio('#ffffff', '#3f8017'), 10));
  test('короткая запись цвета', () => expect(hexToRgb('#fa0')).toEqual([255, 170, 0]));
  test('не цвет — ошибка', () => expect(() => hexToRgb('зелёный')).toThrow());
  test('яркость белого — 1, чёрного — 0', () => {
    expect(luminance('#ffffff')).toBeCloseTo(1, 5);
    expect(luminance('#000000')).toBe(0);
  });
  test('фирменный зелёный с белым текстом не проходит AA — поэтому есть тёмный оттенок', () => expect(passesAA('#ffffff', TOKENS['--primary-green'])).toBe(false));
});

describe('контраст: все пары «текст на фоне» проходят WCAG 2.1 AA', () => {
  test.each(TEXT_PAIRS)('%s на %s', (fg, bg) => expect(contrastRatio(TOKENS[fg], TOKENS[bg])).toBeGreaterThanOrEqual(4.5));
});

describe('цвета совпадают с таблицей стилей', () => {
  test.each(Object.entries(TOKENS))('%s = %s', (name, value) => {
    const m = css.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{3,6})`));
    expect(m?.[1].toLowerCase()).toBe(value);
  });
  test('цвета фонда повторяют его сайт', () => {
    expect(TOKENS['--primary-green']).toBe('#5faf2d');
    expect(TOKENS['--bg-blue']).toBe('#c5edfd');
    expect(TOKENS['--bg-yellow']).toBe('#ffeb98');
  });
});

describe('доступность разметки', () => {
  const html = readFileSync(join(import.meta.dir, '../index.html'), 'utf8');
  test('указан язык страницы', () => expect(html).toContain('<html lang="ru">'));
  test('есть ссылка «к содержанию»', () => expect(html).toContain('class="skip"'));
  test('область просмотра не запрещает масштаб', () => expect(html).not.toMatch(/user-scalable\s*=\s*no|maximum-scale\s*=\s*1/));
  test('навигация подписана', () => expect(html).toContain('aria-label="Разделы"'));
  test('в стилях есть видимый фокус', () => expect(css).toContain(':focus-visible'));
  test('учтён режим уменьшенного движения', () => expect(css).toContain('prefers-reduced-motion'));
  test('кнопки не ниже 44 px', () => expect(css).toMatch(/\.button\s*\{[^}]*min-height:\s*48px/));
});

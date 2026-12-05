import { describe, test, expect } from 'bun:test';
import { parseHash, buildHash, parseQuery, embedCode, baseUrl, ROUTES, KIT_STEPS } from '../js/core/route.js';
import { TOUR_STEPS, clampStep, isLast, progressLabel } from '../js/core/tour.js';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

describe('адреса экранов', () => {
  test.each([
    ['', 'home', null], ['#', 'home', null], ['#/', 'home', null],
    ['#/komplekt', 'kit', 1], ['#/komplekt/1', 'kit', 1], ['#/komplekt/4', 'kit', 4],
    ['#/komplekt/9', 'kit', 1], ['#/komplekt/abc', 'kit', 1], ['#/komplekt/0', 'kit', 1],
    ['#/propal', 'missing', null], ['#/vstretil', 'found', null], ['#/fond', 'fund', null], ['#/plakat', 'poster', null],
    ['#/nechto', 'home', null], ['#/../etc', 'home', null], [null, 'home', null],
  ])('%p → %s', (hash, name, step) => expect(parseHash(hash)).toEqual({ name, step }));

  test.each(ROUTES)('адрес экрана %s разбирается обратно', (name) => expect(parseHash(buildHash(name)).name).toBe(name));
  test('адреса шагов комплекта разбираются обратно', () => {
    for (let s = 1; s <= KIT_STEPS; s++) expect(parseHash(buildHash('kit', s))).toEqual({ name: 'kit', step: s });
  });
  test('неизвестный экран ведёт на главную', () => expect(buildHash('nope')).toBe('#/'));
});

describe('параметры', () => {
  test.each([
    ['?embed=1', { embed: true, tour: false, blank: false, demo: false }],
    ['?tour=1&demo=1', { embed: false, tour: true, blank: false, demo: true }],
    ['?blank=true', { embed: false, tour: false, blank: true, demo: false }],
    ['', { embed: false, tour: false, blank: false, demo: false }],
    ['?embed=0&tour=yes', { embed: false, tour: false, blank: false, demo: false }],
  ])('%p', (search, expected) => expect(parseQuery(search)).toEqual(expected));
});

describe('встраивание', () => {
  test('код — одна строка с iframe и режимом без шапки', () => {
    const code = embedCode('https://example.org/site/?tour=1#/fond');
    expect(code).toContain('src="https://example.org/site/?embed=1"');
    expect(code.split('\n')).toHaveLength(1);
    expect(code).toContain('title=');
  });
  test('адрес сайта очищается от параметров и якоря', () => expect(baseUrl('https://example.org/site/?demo=1#/komplekt/4')).toBe('https://example.org/site/'));
});

describe('тур', () => {
  const views = readdirSync(join(import.meta.dir, '../js/views')).map((f) => readFileSync(join(import.meta.dir, '../js/views', f), 'utf8')).join('\n');
  test('в туре от 6 до 10 шагов', () => {
    expect(TOUR_STEPS.length).toBeGreaterThanOrEqual(6);
    expect(TOUR_STEPS.length).toBeLessThanOrEqual(10);
  });
  test.each(TOUR_STEPS.map((s, i) => [i + 1, s]))('шаг %i ведёт на существующий экран и подсвечивает существующий блок', (_, step) => {
    expect(ROUTES).toContain(parseHash(step.hash).name);
    expect(step.title.length).toBeGreaterThan(3);
    expect(step.text.length).toBeLessThan(260);
    if (step.target) expect(views).toContain(`tour: '${step.target}'`);
  });
  test.each([[-3, 0], [0, 0], [3, 3], [99, TOUR_STEPS.length - 1], [1.5, 0], ['x', 0]])('clampStep(%p) = %i', (i, expected) => expect(clampStep(i)).toBe(expected));
  test('последний шаг определяется', () => {
    expect(isLast(TOUR_STEPS.length - 1)).toBe(true);
    expect(isLast(0)).toBe(false);
  });
  test('подпись прогресса', () => expect(progressLabel(0)).toBe(`1 из ${TOUR_STEPS.length}`));
});

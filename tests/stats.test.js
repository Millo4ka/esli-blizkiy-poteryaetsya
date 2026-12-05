import { describe, test, expect } from 'bun:test';
import { sumPeople, sumChildren, withChildren, sharePercent, adultShareAtLeast, monthlySummary, chartBars } from '../js/core/stats.js';
import { MONTHLY, TOTAL, ELDERLY, SOURCES, PHONES, EXISTING, FUND_SITE, DATA_CHECKED_ON } from '../js/data/facts.js';
import { isValidPhone } from '../js/core/phone.js';

describe('расчёты по числам фонда', () => {
  test('сумма по всем месяцам', () => expect(sumPeople(MONTHLY)).toBe(1168));
  test('дети выделены в шести месяцах', () => expect(withChildren(MONTHLY)).toHaveLength(6));
  test('сумма детей', () => expect(sumChildren(MONTHLY)).toBe(61));
  test('сводка за месяцы с разбивкой', () => {
    const s = monthlySummary(MONTHLY);
    expect(s).toMatchObject({ months: 6, people: 961, children: 61, adults: 900, childrenPercent: 6.3, adultsPercent: 93.7, from: '2026-05', to: '2026-10' });
  });
  test('доля взрослых за всё время — не меньше 94%', () => expect(adultShareAtLeast(TOTAL)).toBe(94));
  test.each([[61, 961, 6.3], [0, 100, 0], [1, 3, 33.3], [5, 0, 0]])('доля %i из %i = %f%%', (a, b, expected) => expect(sharePercent(a, b)).toBe(expected));
  test('пустой ряд не ломает сводку', () => expect(monthlySummary([])).toMatchObject({ months: 0, people: 0, from: null }));
});

describe('диаграмма', () => {
  const bars = chartBars(MONTHLY, { width: 640, height: 220 });
  test('столбец на каждый месяц', () => expect(bars).toHaveLength(MONTHLY.length));
  test('столбцы не выходят за ширину', () => expect(bars.at(-1).x + bars.at(-1).width).toBeLessThanOrEqual(640.1));
  test('самый высокий столбец — у максимума', () => {
    const tallest = bars.reduce((a, b) => (a.adults.height + a.kids.height > b.adults.height + b.kids.height ? a : b));
    expect(tallest.people).toBe(Math.max(...MONTHLY.map((m) => m.people)));
  });
  test('месяц без разбивки рисуется без детского сегмента', () => expect(bars[0].kids.height).toBe(0));
  test('высоты неотрицательны', () => expect(bars.every((b) => b.adults.height >= 0 && b.kids.height >= 0)).toBe(true));
  test('детский сегмент лежит поверх взрослого', () => {
    for (const b of bars.filter((x) => x.kids.height > 0)) expect(b.kids.y + b.kids.height).toBeCloseTo(b.adults.y, 0);
  });
});

describe('данные: каждое число с источником', () => {
  test('месяцы идут подряд и без повторов', () => {
    const months = MONTHLY.map((m) => m.month);
    expect([...months].sort()).toEqual(months);
    expect(new Set(months).size).toBe(months.length);
  });
  test.each(MONTHLY.map((m) => [m.month, m]))('%s: ссылка на отчёт фонда, дети не больше общего числа', (_, m) => {
    expect(m.url.startsWith(`${FUND_SITE}/news/otchet-`)).toBe(true);
    expect(m.people).toBeGreaterThan(0);
    if (m.children !== null) expect(m.children).toBeLessThanOrEqual(m.people);
  });
  test('итог с 2019 года согласован', () => {
    expect(TOTAL.people).toBe(9522);
    expect(TOTAL.childrenUpTo).toBeLessThan(TOTAL.people);
    expect(TOTAL.source.url).toContain('/news/');
  });
  test('данные «Пятёрочки» имеют источник', () => {
    expect(ELDERLY.shareOver).toBe(75);
    expect(ELDERLY.source.url.startsWith('https://')).toBe(true);
  });
  test.each(Object.entries(SOURCES))('источник %s: название и https-ссылка', (_, s) => {
    expect(s.title.length).toBeGreaterThan(5);
    expect(s.url.startsWith('https://')).toBe(true);
  });
  test.each(Object.entries(PHONES))('телефон %s разбирается', (_, p) => expect(isValidPhone(p.number)).toBe(true));
  test('дата проверки данных в формате ISO', () => expect(DATA_CHECKED_ON).toMatch(/^\d{4}-\d{2}-\d{2}$/));
  test('про браслет указан город и источник', () => {
    expect(EXISTING.amuletFreeCity).toBe('Уфа');
    expect(EXISTING.source.url).toContain('braslet-amulet');
  });
});

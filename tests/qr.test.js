import { describe, test, expect } from 'bun:test';
import { qrMatrix, qrSvg } from '../js/core/qr.js';

const URL1 = 'https://example.org/esli-blizkiy-poteryaetsya/';

describe('QR-код', () => {
  const m = qrMatrix(URL1);
  test('матрица квадратная', () => expect(m.every((row) => row.length === m.length)).toBe(true));
  test('размер соответствует версии QR (21 + 4k)', () => expect((m.length - 21) % 4).toBe(0));
  test('в трёх углах стоят поисковые квадраты', () => {
    const n = m.length;
    const finder = (r, c) => [0, 6].every((d) => m[r + d][c] && m[r][c + d] && m[r + 6][c + d] && m[r + d][c + 6]) && m[r + 3][c + 3] && !m[r + 1][c + 1];
    expect(finder(0, 0)).toBe(true);
    expect(finder(0, n - 7)).toBe(true);
    expect(finder(n - 7, 0)).toBe(true);
  });
  test('один и тот же адрес даёт один и тот же код', () => expect(qrMatrix(URL1)).toEqual(m));
  test('разные адреса дают разные коды', () => expect(qrMatrix(URL1 + '?a=1')).not.toEqual(m));
  test('длинный адрес помещается', () => expect(qrMatrix('https://example.org/' + 'a'.repeat(200)).length).toBeGreaterThan(m.length));
  test('кириллица в адресе не ломает код', () => expect(qrMatrix('https://выручаем.рф/').length).toBeGreaterThanOrEqual(21));
});

describe('QR-код как SVG', () => {
  const svg = qrSvg(URL1, { quiet: 2, title: 'Адрес сайта' });
  test('это SVG с подписью для скринридера', () => {
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('aria-label="Адрес сайта"');
  });
  test('учтены поля вокруг кода', () => {
    const n = qrMatrix(URL1).length + 4;
    expect(svg).toContain(`viewBox="0 0 ${n} ${n}"`);
  });
  test('в разметке нет скриптов и внешних ссылок', () => {
    expect(svg).not.toContain('<script');
    expect(svg.replace('http://www.w3.org/2000/svg', '')).not.toContain('http');
  });
  test('подпись очищается от разметки', () => expect(qrSvg(URL1, { title: '<b>x</b>' })).not.toContain('<b>'));
});

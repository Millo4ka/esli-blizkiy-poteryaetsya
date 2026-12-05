// Самые важные тесты проекта: сайт технически не может сохранить или отправить введённое.
import { describe, test, expect } from 'bun:test';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = join(import.meta.dir, '..');
function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const sources = walk(join(ROOT, 'js')).filter((f) => f.endsWith('.js')).map((f) => [relative(ROOT, f), readFileSync(f, 'utf8')]);
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
const csp = html.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/)?.[1] ?? '';

const FORBIDDEN = [
  ['сетевой запрос fetch', /\bfetch\s*\(/],
  ['XMLHttpRequest', /XMLHttpRequest/],
  ['WebSocket', /\bWebSocket\b/],
  ['EventSource', /\bEventSource\b/],
  ['sendBeacon', /sendBeacon/],
  ['localStorage', /localStorage/],
  ['sessionStorage', /sessionStorage/],
  ['indexedDB', /indexedDB/],
  ['cookie', /document\.cookie/],
  ['innerHTML', /\.innerHTML\s*=/],
  ['eval', /\beval\s*\(|new Function\s*\(/],
  ['встроенные стили', /\.style\.|style\s*:/],
];

describe('код сайта не сохраняет и не отправляет данные', () => {
  test('исходников больше десяти', () => expect(sources.length).toBeGreaterThan(10));
  for (const [what, re] of FORBIDDEN) {
    test(`нигде нет: ${what}`, () => {
      const hits = sources.filter(([, text]) => re.test(text.replace(/\/\/.*$/gm, ''))).map(([f]) => f);
      expect(hits).toEqual([]);
    });
  }
  test('библиотека QR-кода тоже не обращается к сети', () => {
    const vendor = readFileSync(join(ROOT, 'vendor/qrcode.mjs'), 'utf8');
    expect(vendor).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|WebSocket|localStorage|document\.cookie/);
  });
});

describe('работа без интернета не затрагивает данные человека', () => {
  const sw = readFileSync(join(ROOT, 'sw.js'), 'utf8');
  const listed = [...sw.matchAll(/^\s+'([^']+)',$/gm)].map((m) => m[1]);
  test('в кэш попадают все файлы сайта', () => {
    const need = ['index.html', 'favicon.svg', ...['css', 'js', 'vendor'].flatMap((d) => walk(join(ROOT, d)).map((f) => relative(ROOT, f)))];
    expect(need.filter((f) => !listed.includes(f))).toEqual([]);
  });
  test('в списке нет несуществующих файлов', () => {
    for (const f of listed.filter((x) => x !== './')) expect(statSync(join(ROOT, f)).isFile()).toBe(true);
  });
  test('обрабатываются только запросы чтения к своему сайту', () => {
    expect(sw).toContain("req.method !== 'GET'");
    expect(sw).toContain('self.location.origin');
  });
  test('нет отправки данных и внешних адресов', () => {
    expect(sw).not.toMatch(/POST|https?:\/\/|postMessage|IndexedDB|indexedDB/);
  });
  test('онлайн всегда отдаётся свежая версия', () => expect(sw.indexOf("fetch(req, { cache: 'no-cache' })")).toBeGreaterThan(0) && expect(sw.indexOf('fetch(req,')).toBeLessThan(sw.indexOf('caches.match(req')));
});

describe('политика безопасности страницы', () => {
  test.each([
    ["default-src 'none'"], ["connect-src 'none'"], ["form-action 'none'"], ["script-src 'self'"], ["style-src 'self'"], ["base-uri 'none'"], ["object-src 'none'"], ["worker-src 'self'"],
  ])('%s', (rule) => expect(csp).toContain(rule));
  test('нет unsafe-inline и unsafe-eval', () => expect(csp).not.toMatch(/unsafe-inline|unsafe-eval/));
  test('картинки — только свои и выбранное фото', () => expect(csp).toContain("img-src 'self' data:"));
  test('страница не раскрывает адрес при переходе по ссылкам', () => expect(html).toContain('name="referrer" content="no-referrer"'));
});

describe('страница не тянет ничего со стороны', () => {
  test('скрипты и стили — только локальные', () => {
    const urls = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
    expect(urls.filter((u) => /^(https?:)?\/\//.test(u))).toEqual([]);
  });
  test('нет встроенных скриптов', () => expect(html).not.toMatch(/<script(?![^>]*src=)[^>]*>[^<]+<\/script>/));
  test('нет счётчиков и аналитики', () => expect(html + sources.map(([, t]) => t).join('')).not.toMatch(/metrika|googletagmanager|google-analytics|gtag\(|ym\(/i));
  test('в стилях нет внешних шрифтов и картинок', () => {
    for (const f of ['css/site.css', 'css/print.css']) expect(readFileSync(join(ROOT, f), 'utf8')).not.toMatch(/url\(\s*['"]?https?:|@import/);
  });
  test('внешние ссылки открываются без передачи источника', () => expect(readFileSync(join(ROOT, 'js/dom.js'), 'utf8')).toContain('noopener noreferrer'));
});

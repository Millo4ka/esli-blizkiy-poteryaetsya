import { describe, test, expect } from 'bun:test';
import { lockScreenLayout, wrapText, fitCard, lineMetrics, LOCK_SIZE, SAFE_AREA, LOCK_FILE_NAME } from '../js/core/lockscreen.js';
import { buildReminderIcs, icsDate, nextMonth, REMINDER_FILE_NAME } from '../js/core/reminder.js';
import { buildNote, blankNote } from '../js/core/notes.js';
import { normalizeProfile } from '../js/core/profile.js';
import { DEMO_PROFILE } from '../js/data/content.js';

const note = buildNote(normalizeProfile(DEMO_PROFILE), { currentYear: 2026 });

describe('заставка на экран блокировки', () => {
  const l = lockScreenLayout(note);
  test('размер — вертикальный экран телефона', () => expect([l.width, l.height]).toEqual([LOCK_SIZE.width, LOCK_SIZE.height]));
  test('текст не заходит под часы и нижние кнопки', () => {
    expect(l.card.y).toBeGreaterThanOrEqual(l.height * SAFE_AREA.top - 1);
    expect(l.card.y + l.card.h).toBeLessThanOrEqual(l.height * SAFE_AREA.bottom + 1);
  });
  test('карточка не выходит за края', () => expect(l.card.x + l.card.w).toBeLessThanOrEqual(l.width));
  test('на заставке есть имя и оба телефона', () => {
    const text = l.blocks.map((b) => b.text).join(' ');
    expect(text).toContain('Нина Ивановна');
    expect(text).toContain('+7 900 000-00-02');
    expect(text).toContain('+7 900 000-00-03');
  });
  test('телефоны — самый крупный текст после имени', () => {
    const phone = l.blocks.find((b) => b.kind === 'phone').size;
    expect(phone).toBeGreaterThan(l.blocks.find((b) => b.kind === 'text').size);
    expect(phone).toBeGreaterThanOrEqual(70);
  });
  test('на заставке нет адреса и строки про магазины', () => {
    const text = l.blocks.map((b) => b.text).join(' ');
    expect(text).not.toContain('Садовой');
    expect(text).not.toContain('Пятёрочка');
  });
  test('раскладка масштабируется под другой экран', () => {
    const small = lockScreenLayout(note, { width: 540, height: 960 });
    expect(small.blocks[0].size).toBe(Math.round(l.blocks[0].size / 2));
    expect(small.maxTextWidth).toBeLessThan(l.maxTextWidth);
  });
  test('номер стоит отдельной строкой, подпись — над ним', () => {
    const kinds = l.blocks.map((b) => b.kind);
    const i = kinds.indexOf('label');
    expect(kinds[i + 1]).toBe('phone');
    expect(l.blocks[i + 1].text).toBe('+7 900 000-00-02');
    expect(l.blocks[i].text).toBe('Ольга, дочь');
  });
  test('карточка подгоняется под текст и стоит по центру безопасной зоны', () => {
    const card = fitCard(l, 600);
    expect(card.h).toBe(600 + l.padding * 2);
    expect(Math.abs(card.y - l.safe.top - (l.safe.bottom - (card.y + card.h)))).toBeLessThanOrEqual(1);
  });
  test('слишком длинный текст не выводит карточку за безопасную зону', () => {
    const card = fitCard(l, 5000);
    expect(card.y).toBe(l.safe.top);
    expect(card.y + card.h).toBe(l.safe.bottom);
  });
  test('высота строки больше размера шрифта', () => expect(lineMetrics(80).line).toBeGreaterThan(80));
  test('пустая записка не ломает раскладку', () => expect(lockScreenLayout(null).blocks).toEqual([]));
  test('пустой бланк тоже раскладывается', () => expect(lockScreenLayout(blankNote()).blocks.length).toBeGreaterThan(3));
  test('в имени файла нет личных сведений', () => expect(LOCK_FILE_NAME).toBe('zastavka-na-telefon.png'));
});

describe('перенос строк', () => {
  const measure = (t) => t.length * 10;
  test('короткая строка остаётся одной', () => expect(wrapText('Меня зовут Нина', 400, measure)).toEqual(['Меня зовут Нина']));
  test('длинная строка переносится по словам', () => expect(wrapText('один два три четыре', 90, measure)).toEqual(['один два', 'три', 'четыре']));
  test('ни одна строка не шире предела, если слова помещаются', () => {
    for (const line of wrapText('Пожалуйста, позвоните моим близким как можно скорее', 200, measure)) expect(measure(line)).toBeLessThanOrEqual(200);
  });
  test('слишком длинное слово остаётся целым', () => expect(wrapText('оченьдлинноесловобезпробелов', 50, measure)).toEqual(['оченьдлинноесловобезпробелов']));
  test('пустая строка — нет строк', () => expect(wrapText('   ', 100, measure)).toEqual([]));
});

describe('напоминание в календарь', () => {
  const ics = buildReminderIcs({ today: '2026-12-06', siteUrl: 'https://example.org/site/' });
  test('это файл календаря с одним событием', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
  });
  test('строки разделены CRLF', () => expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/));
  test('первое напоминание — через месяц, на весь день', () => expect(ics).toContain('DTSTART;VALUE=DATE:20270106'));
  test('повторяется каждый месяц', () => expect(ics).toContain('RRULE:FREQ=MONTHLY'));
  test('в файле нет имени и телефонов близкого', () => {
    expect(ics).not.toContain('Нина');
    expect(ics).not.toMatch(/\+7|8 800|900 000/);
  });
  test('есть адрес сайта', () => expect(ics).toContain('https://example.org/site/'));
  test('запятые в тексте экранированы', () => expect(ics).toContain('выходит на улицу. Проверьте записки'));
  test.each([['2026-12-06', '20261206'], ['2027-01-31', '20270131']])('дата %s → %s', (iso, out) => expect(icsDate(iso)).toBe(out));
  test('не дата — ошибка', () => expect(() => icsDate('завтра')).toThrow());
  test.each([['2026-12-06', '2027-01-06'], ['2026-01-31', '2026-02-28'], ['2028-01-31', '2028-02-29'], ['2026-03-31', '2026-04-30'], ['2026-06-15', '2026-07-15']])('через месяц от %s — %s', (a, b) => expect(nextMonth(a)).toBe(b));
  test('в имени файла нет личных сведений', () => expect(REMINDER_FILE_NAME).toBe('obnovit-foto.ics'));
});

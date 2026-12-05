import { describe, test, expect } from 'bun:test';
import { MISSING_STEPS, FOUND_STEPS, FOUND_IF_REFUSES, DEMO_PROFILE, READINESS_ITEMS, PROFILE_SECTIONS } from '../js/data/content.js';
import { PHONES } from '../js/data/facts.js';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '..');
const allText = ['js/data/content.js', 'js/core/tour.js', 'index.html', ...readdirSync(join(ROOT, 'js/views')).map((f) => `js/views/${f}`)].map((f) => readFileSync(join(ROOT, f), 'utf8')).join('\n');

describe('памятка «близкий пропал»', () => {
  test('первый шаг — полиция', () => expect(MISSING_STEPS[0].phone).toBe(PHONES.emergency.number));
  test('второй шаг — «ЛизаАлерт»', () => expect(MISSING_STEPS[1].phone).toBe(PHONES.lizaAlert.number));
  test('сказано, что ждать три дня не нужно', () => expect(MISSING_STEPS[0].text).toContain('трёх дней'));
  test('есть предупреждение о мошенниках', () => expect(MISSING_STEPS.map((s) => s.text).join(' ')).toContain('мошенник'));
  test('шагов не больше семи', () => expect(MISSING_STEPS.length).toBeLessThanOrEqual(7));
  test.each(MISSING_STEPS.map((s) => [s.title, s]))('«%s»: коротко и по делу', (_, s) => {
    expect(s.title.length).toBeLessThan(60);
    expect(s.text.length).toBeLessThan(200);
  });
});

describe('памятка «встретили растерянного»', () => {
  test('ведёт в магазин с «Островком безопасности»', () => expect(FOUND_STEPS.map((s) => s.text).join(' ')).toContain('Островок безопасности'));
  test('запрещает сажать в такси по названному адресу', () => expect(FOUND_IF_REFUSES.join(' ')).toContain('такси'));
  test('называет 112', () => expect(FOUND_IF_REFUSES.join(' ')).toContain('112'));
});

describe('язык без жалости и давления', () => {
  test.each(['несчастн', 'бедняг', 'жертв', 'беспомощн', 'обуза', 'маразм', 'слабоум', 'дементн', 'больной человек', 'вы обязаны', 'немедленно сделайте'])('в текстах нет слова «%s»', (word) => expect(allText.toLowerCase()).not.toContain(word));
  test('слово «деменция» не используется как ярлык человека', () => expect(allText).not.toMatch(/дементик|старик[а-я]* с деменцией/i));
  test('в интерфейсе нет слова «пациент»', () => expect(allText.toLowerCase()).not.toContain('пациент'));
});

describe('пример для тура', () => {
  test('номера примера заведомо несуществующие', () => {
    const phones = [DEMO_PROFILE.ownPhone, ...DEMO_PROFILE.contacts.map((c) => c.phone)].filter(Boolean);
    expect(phones.every((p) => p.startsWith('+7 900 000-00-'))).toBe(true);
  });
  test('в примере нет точного домашнего адреса', () => expect(JSON.stringify(DEMO_PROFILE)).not.toMatch(/д\.\s*\d|кв\.\s*\d|дом\s+\d/));
  test('пример заполняет каждое поле формы', () => {
    for (const f of PROFILE_SECTIONS.flatMap((s) => s.fields)) expect(DEMO_PROFILE[f.id]).toBeTruthy();
  });
});

describe('честность', () => {
  test('на сайте сказано, что проект независимый', () => expect(allText).toContain('Независимый проект'));
  test('сказано, что сайт не заменяет полицию и отряд', () => expect(allText).toContain('не заменяет полицию'));
  test('страница для фонда содержит ограничения и план пилота', () => {
    const fund = readFileSync(join(ROOT, 'js/views/pages.js'), 'utf8');
    expect(fund).toContain('Честно об ограничениях');
    expect(fund).toContain('Пилот за четыре недели');
  });
  test('пункты, которых нет в официальной памятке, помечены', () => expect(READINESS_ITEMS.filter((i) => i.src === 'own').length).toBe(2));
});

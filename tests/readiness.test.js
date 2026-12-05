import { describe, test, expect } from 'bun:test';
import { evaluate, summary, sanitizeAnswers, ANSWERS } from '../js/core/readiness.js';
import { READINESS_ITEMS } from '../js/data/content.js';

const all = (v) => Object.fromEntries(READINESS_ITEMS.map((i) => [i.id, v]));

describe('проверка готовности', () => {
  test('без ответов — уровень empty', () => {
    const r = evaluate({});
    expect(r.level).toBe('empty');
    expect(r.unanswered).toHaveLength(READINESS_ITEMS.length);
  });
  test('все «да» — готово, список дел пуст', () => {
    const r = evaluate(all('yes'));
    expect(r.level).toBe('ready');
    expect(r.todo).toHaveLength(0);
  });
  test('все «нет» — всё в списке дел', () => {
    const r = evaluate(all('no'));
    expect(r.level).toBe('start');
    expect(r.todo).toHaveLength(READINESS_ITEMS.length);
  });
  test('«не знаю» тоже попадает в список дел', () => expect(evaluate({ photo: 'unknown' }).todo.map((i) => i.id)).toEqual(['photo']));
  test('половина «да» — partial', () => {
    const a = all('no');
    READINESS_ITEMS.slice(0, Math.ceil(READINESS_ITEMS.length / 2)).forEach((i) => (a[i.id] = 'yes'));
    expect(evaluate(a).level).toBe('partial');
  });
  test('answered = done + todo', () => {
    const r = evaluate({ photo: 'yes', notes: 'no' });
    expect(r.answered).toBe(2);
    expect(r.total).toBe(READINESS_ITEMS.length);
  });
  test('порядок дел совпадает с порядком вопросов', () => {
    const ids = evaluate(all('no')).todo.map((i) => i.id);
    expect(ids).toEqual(READINESS_ITEMS.map((i) => i.id));
  });
  test.each(['empty', 'start', 'partial', 'ready'])('итог для уровня %s — без упрёков', (level) => {
    const text = summary({ level, todo: [1, 2] });
    expect(text.length).toBeGreaterThan(10);
    expect(text).not.toMatch(/плохо|опасно|безответственн|вина|виноват/i);
  });
  test('sanitizeAnswers отбрасывает чужие ключи и значения', () => {
    expect(sanitizeAnswers({ photo: 'yes', notes: 'maybe', evil: 'yes' })).toEqual({ photo: 'yes' });
  });
  test('sanitizeAnswers выдерживает мусор', () => expect(sanitizeAnswers(null)).toEqual({}));
  test('допустимых ответов три', () => expect(ANSWERS).toEqual(['yes', 'no', 'unknown']));
});

describe('вопросы', () => {
  test('идентификаторы уникальны', () => expect(new Set(READINESS_ITEMS.map((i) => i.id)).size).toBe(READINESS_ITEMS.length));
  test.each(READINESS_ITEMS.map((i) => [i.id, i]))('%s: есть вопрос, пояснение и действие', (_, item) => {
    expect(item.question.endsWith('?')).toBe(true);
    expect(item.why.length).toBeGreaterThan(20);
    expect(item.todo.length).toBeGreaterThan(20);
    expect(['memo', 'own']).toContain(item.src);
  });
  test('пункты из официальной памятки идут первыми', () => {
    const firstOwn = READINESS_ITEMS.findIndex((i) => i.src === 'own');
    expect(READINESS_ITEMS.slice(firstOwn).every((i) => i.src === 'own')).toBe(true);
  });
});

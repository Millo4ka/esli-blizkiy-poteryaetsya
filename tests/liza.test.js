// Анкета должна покрывать каждое поле формы «Заявка на поиск» на сайте «ЛизаАлерт».
import { describe, test, expect } from 'bun:test';
import { LIZA_FORM_FIELDS, TODAY_LINES, PROFILE_SECTIONS, CONTACT_SLOTS } from '../js/data/content.js';
import { ALL_FIELDS } from '../js/core/profile.js';
import { SOURCES } from '../js/data/facts.js';

describe('соответствие заявке «ЛизаАлерт»', () => {
  test('в списке все 19 полей заявки, без повторов', () => {
    expect(LIZA_FORM_FIELDS).toHaveLength(19);
    expect(new Set(LIZA_FORM_FIELDS.map((f) => f.id)).size).toBe(19);
  });
  test.each(LIZA_FORM_FIELDS.filter((f) => f.where === 'field').map((f) => [f.label, f]))('«%s» есть в анкете', (_, f) => {
    expect(ALL_FIELDS.some((x) => x.liza === f.id)).toBe(true);
  });
  test.each(LIZA_FORM_FIELDS.filter((f) => f.where === 'today').map((f) => [f.label, f]))('«%s» есть в строках «в день пропажи»', (_, f) => {
    expect(TODAY_LINES.some((x) => x.liza.includes(f.id))).toBe(true);
  });
  test('заявитель и его телефон — это блок «Кому звонить»', () => {
    expect(LIZA_FORM_FIELDS.filter((f) => f.where === 'contact').map((f) => f.id)).toEqual(['declarant', 'contacts']);
    expect(CONTACT_SLOTS).toBeGreaterThanOrEqual(1);
  });
  test('каждая ссылка анкеты на заявку указывает на существующее поле', () => {
    const ids = new Set(LIZA_FORM_FIELDS.map((f) => f.id));
    for (const id of [...ALL_FIELDS.filter((x) => x.liza).map((x) => x.liza), ...TODAY_LINES.flatMap((x) => x.liza)]) expect(ids.has(id)).toBe(true);
  });
  test('обязательное в заявке ФИО — важное поле анкеты', () => expect(ALL_FIELDS.find((f) => f.liza === 'fio').important).toBe(true));
  test('состояние здоровья остаётся необязательным разделом', () => expect(PROFILE_SECTIONS.find((s) => s.fields.some((f) => f.liza === 'health')).optional).toBe(true));
  test('строк «в день пропажи» не больше пяти — чтобы поместились на лист', () => expect(TODAY_LINES.length).toBeLessThanOrEqual(5));
  test('источник — страница заявки на сайте отряда', () => expect(SOURCES.lizaForm.url).toBe('https://lizaalert.org/zayavka-na-poisk/'));
  test('в анкете есть поля сверх заявки', () => expect(ALL_FIELDS.filter((f) => !f.liza).length).toBeGreaterThanOrEqual(5));
});

// Сквозной тест интерфейса: настоящая страница и настоящий код в DOM-окружении (happy-dom).
// Проходит главный сценарий кнопками: проверка → анкета → записки → листы.
import { describe, test, expect, beforeAll, afterAll } from 'bun:test';
import { GlobalRegistrator } from '@happy-dom/global-registrator';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { looksLikeAddress } from '../js/core/text.js';

const ROOT = join(import.meta.dir, '..');
const tick = () => new Promise((r) => setTimeout(r, 0));

async function go(hash) {
  window.location.hash = hash;
  window.dispatchEvent(new window.Event('hashchange'));
  await tick();
}
const one = (sel) => document.querySelector(sel);
const all = (sel) => [...document.querySelectorAll(sel)];
const text = (sel) => one(sel)?.textContent ?? '';
function type(el, value) {
  el.value = value;
  el.dispatchEvent(new window.Event('input', { bubbles: true }));
}
function choose(input) {
  input.checked = true;
  input.dispatchEvent(new window.Event('change', { bubbles: true }));
}

beforeAll(async () => {
  GlobalRegistrator.register({ url: 'http://localhost/' });
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  document.body.innerHTML = html.slice(html.indexOf('<body>') + 6, html.indexOf('<noscript>'));
  window.scrollTo = () => {};
  window.print = () => {};
  await import('../js/app.js');
  await tick();
});

afterAll(async () => {
  await GlobalRegistrator.unregister();
});

describe('главная', () => {
  test('открывается с заголовком и числами фонда', () => {
    expect(text('#app h1')).toBe('Если близкий потеряется');
    expect(text('.stats')).toContain('9 522');
    expect(text('.stats')).toContain('свыше 75%');
  });
  test('у каждого числа есть ссылка на источник', () => {
    const hrefs = all('#app .source a').map((a) => a.getAttribute('href'));
    expect(hrefs.some((h) => h.includes('liza-alert-den-rozhdeniya'))).toBe(true);
    expect(hrefs.some((h) => h.includes('retail.ru'))).toBe(true);
  });
  test('диаграмма рисует столбец на каждый месяц', () => expect(all('.chart .chart__adults')).toHaveLength(8));
  test('в таблице ссылки на восемь отчётов фонда', () => expect(all('.table tbody a')).toHaveLength(8));
  test('внешние ссылки открываются безопасно', () => {
    for (const a of all('#app a[href^="http"]')) expect(a.getAttribute('rel')).toBe('noopener noreferrer');
  });
  test('в разметке нет встроенных стилей и обработчиков', () => {
    expect(all('#app [style]')).toHaveLength(0);
    expect(all('#app [onclick]')).toHaveLength(0);
  });
});

describe('шаг 1: проверка готовности', () => {
  test('восемь вопросов, у каждого три ответа', async () => {
    await go('#/komplekt/1');
    expect(text('#app h1')).toBe('Что уже готово');
    expect(all('.question')).toHaveLength(8);
    expect(all('.question input[type=radio]')).toHaveLength(24);
  });
  test('ответ «нет» попадает в список дел', () => {
    choose(one('input[name="q-photo"][value="no"]'));
    choose(one('input[name="q-notes"][value="yes"]'));
    expect(text('.card--green')).toContain('В списке дел: 1');
    expect(text('.card--green .checklist')).toContain('Сфотографируйте');
  });
  test('текущий шаг отмечен', () => expect(text('.stepper .is-current')).toContain('Проверка'));
});

describe('шаг 2: анкета', () => {
  test('форма пустая и предупреждает, чего не хватает', async () => {
    await go('#/komplekt/2');
    expect(text('#app h1')).toBe('Анкета для поисковиков');
    expect(text('.meter')).toContain('Важных полей заполнено: 0 из 8');
  });
  test('у каждого поля ввода есть подпись', () => {
    for (const el of all('.form input:not([type=radio]):not([type=file]), .form textarea')) expect(one(`label[for="${el.id}"]`)).not.toBeNull();
  });
  test('ввод обновляет счётчик важных полей', () => {
    type(one('#f-fullName'), 'Иванова Мария Петровна');
    type(one('#f-birthYear'), '05.05.1950');
    expect(text('.meter')).toContain('Важных полей заполнено: 2 из 8');
  });
  test('неверный телефон даёт предупреждение, верный — снимает', () => {
    type(one('#c-0-name'), 'Анна');
    type(one('#c-0-relation'), 'дочь');
    type(one('#c-0-phone'), '12345');
    expect(text('.warning')).toContain('Проверьте телефон');
    type(one('#c-0-phone'), '8 900 000-00-09');
    expect(one('.warning').hidden).toBe(true);
  });
  test('адрес в контактах вызывает предупреждение', () => {
    type(one('#c-1-name'), 'ул. Мира, д. 5');
    expect(text('.warning')).toContain('не нужен адрес');
    type(one('#c-1-name'), '');
  });
  test('в форме нет поля домашнего адреса', () => {
    for (const el of all('.form label, .form legend')) expect(el.textContent.toLowerCase()).not.toMatch(/домашн|адрес проживания|где жив/);
  });
});

describe('шаг 3: записки', () => {
  test('записка собрана из анкеты', async () => {
    await go('#/komplekt/3');
    expect(text('.note-card__name')).toBe('Меня зовут Мария Петровна.');
    expect(text('.note-card')).toContain('Анна, дочь: +7 900 000-00-09');
  });
  test('в записке нет адреса', () => {
    for (const p of all('.note-preview .note-card p')) expect(looksLikeAddress(p.textContent)).toBe(false);
  });
  test('можно выбрать число записок', async () => {
    choose(one('input[name="note-count"][value="16"]'));
    await tick();
    expect(text('.question .hint')).toContain('2 листа');
  });
  test('предложена заставка на телефон', () => expect(text('.lock-preview')).toContain('Заставка на телефон близкого'));
});

describe('шаг 4: печать', () => {
  test('построены анкета, два листа записок и план', async () => {
    await go('#/komplekt/4');
    expect(all('.sheet[data-sheet="anketa"]')).toHaveLength(1);
    expect(all('.sheet[data-sheet="notes"]')).toHaveLength(2);
    expect(all('.sheet[data-sheet="plan"]')).toHaveLength(1);
    expect(all('.sheet--notes .note-card')).toHaveLength(16);
  });
  test('в анкете — введённые данные и возраст', () => {
    expect(text('.sheet[data-sheet="anketa"]')).toContain('Иванова Мария Петровна');
    expect(text('.sheet[data-sheet="anketa"]')).toContain('05.05.1950 (76 лет)');
  });
  test('в плане — дело из проверки готовности', () => expect(text('.sheet[data-sheet="plan"]')).toContain('Сфотографируйте близкого'));
  test('на листах есть QR-код', () => expect(all('.sheet__qr svg path').length).toBeGreaterThanOrEqual(2));
  test('есть строки для заполнения в день пропажи', () => expect(text('.sheet__section--today')).toContain('Заявление в полицию'));
  test('пустые бланки не содержат введённых данных', async () => {
    const box = one('.check input');
    box.checked = true;
    box.dispatchEvent(new window.Event('change', { bubbles: true }));
    await tick();
    expect(text('.sheets')).not.toContain('Мария');
    expect(text('.sheets')).not.toContain('900 000-00-09');
    expect(all('.sheet[data-sheet="anketa"] .rule').length).toBeGreaterThan(20);
  });
});

describe('остальные экраны', () => {
  test('«Близкий пропал»: две кнопки звонка и шесть шагов', async () => {
    await go('#/propal');
    expect(all('.hero a[href^="tel:"]').map((a) => a.getAttribute('href'))).toEqual(['tel:112', 'tel:+78007005452']);
    expect(all('.steps__item')).toHaveLength(6);
  });
  test('«Встретили растерянного»: ведёт в магазин', async () => {
    await go('#/vstretil');
    expect(text('#app')).toContain('Островок безопасности');
  });
  test('«Для фонда»: код встраивания, ограничения, пилот, таблица соответствия', async () => {
    await go('#/fond');
    expect(text('.code')).toContain('<iframe src="http://localhost/?embed=1"');
    expect(text('#app')).toContain('Честно об ограничениях');
    expect(text('#app')).toContain('Пилот за четыре недели');
    expect(all('.details .table tbody tr')).toHaveLength(19);
  });
  test('плакат с QR-кодом', async () => {
    await go('#/plakat');
    expect(all('.sheet--poster .poster__qr svg')).toHaveLength(1);
    expect(text('.sheet--poster')).toContain('Независимый проект');
  });
  test('неизвестный адрес ведёт на главную', async () => {
    await go('#/chto-to-drugoe');
    expect(text('#app h1')).toBe('Если близкий потеряется');
  });
  test('в меню отмечен текущий раздел', async () => {
    await go('#/fond');
    expect(one('.nav a[aria-current="page"]').textContent).toBe('Для фонда');
  });
  test('заголовок вкладки меняется вместе с экраном', () => expect(document.title).toContain('Для фонда и жюри'));
});

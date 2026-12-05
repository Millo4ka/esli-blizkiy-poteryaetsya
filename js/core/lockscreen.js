// Заставка на экран блокировки телефона близкого: тот же текст, что в записке, только крупно.
// Здесь — раскладка (чистая функция). Рисует её на холсте views/kit.js.

export const LOCK_SIZE = { width: 1080, height: 1920 };

// Верх экрана занят часами, низ — кнопками. Текст держим в средней части.
export const SAFE_AREA = { top: 0.3, bottom: 0.86 };

const SIZES = { name: 78, text: 52, label: 50, phone: 88, small: 40 };
const WEIGHT = { name: 700, text: 500, label: 500, phone: 700, small: 500 };

/**
 * @param {{parts:{kind:string,text:string}[]}} note записка из core/notes.js
 * @returns {{width:number,height:number,card:{x:number,y:number,w:number,h:number,radius:number},blocks:{kind:string,text:string,size:number,weight:number}[],maxTextWidth:number}}
 */
export function lockScreenLayout(note, { width = LOCK_SIZE.width, height = LOCK_SIZE.height } = {}) {
  const margin = Math.round(width * 0.06);
  const top = Math.round(height * SAFE_AREA.top);
  const bottom = Math.round(height * SAFE_AREA.bottom);
  const scale = width / LOCK_SIZE.width;
  const padding = Math.round(56 * scale);
  // На заставке не нужна строка про магазины: она мелкая и уводит внимание от телефона.
  // Телефон — отдельной крупной строкой, чтобы номер не разрывался переносом.
  const parts = (note?.parts ?? [])
    .filter((p) => !/Пятёрочка/.test(p.text))
    .flatMap((p) => (p.kind === 'phone' && p.phone ? [...(p.label ? [{ kind: 'label', text: p.label }] : []), { kind: 'phone', text: p.phone }] : [p]));
  return {
    width,
    height,
    safe: { top, bottom },
    card: { x: margin, y: top, w: width - margin * 2, h: bottom - top, radius: Math.round(48 * scale) },
    padding,
    maxTextWidth: width - margin * 2 - padding * 2,
    blocks: parts.map((p) => ({ kind: p.kind, text: p.text, size: Math.round((SIZES[p.kind] ?? SIZES.text) * scale), weight: WEIGHT[p.kind] ?? 500 })),
  };
}

/**
 * Перенос строк по ширине. measure(text) возвращает ширину в пикселях —
 * на холсте это ctx.measureText, в тестах — простая оценка.
 */
export function wrapText(text, maxWidth, measure) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w;
    if (line && measure(candidate) > maxWidth) {
      lines.push(line);
      line = w;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Высота строки и отступ после блока для размера шрифта. */
export function lineMetrics(size) {
  return { line: Math.round(size * 1.22), gap: Math.round(size * 0.32) };
}

/**
 * Подгоняет карточку под высоту текста и ставит её по центру безопасной зоны.
 * Если текст не помещается, карточка занимает всю зону.
 */
export function fitCard(layout, contentHeight) {
  const zone = layout.safe.bottom - layout.safe.top;
  const h = Math.min(zone, Math.round(contentHeight + layout.padding * 2));
  const y = layout.safe.top + Math.round((zone - h) / 2);
  return { ...layout.card, y, h };
}

/** Имя файла без личных сведений. */
export const LOCK_FILE_NAME = 'zastavka-na-telefon.png';

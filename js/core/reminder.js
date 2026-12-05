// Напоминание в календарь: раз в месяц обновить фото и проверить записки.
// В файле нет ни имени близкого, ни телефонов — только текст напоминания и адрес сайта.

export const REMINDER_FILE_NAME = 'obnovit-foto.ics';

function pad(n) {
  return String(n).padStart(2, '0');
}

/** Дата в формате календаря: 20261206. */
export function icsDate(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  if (!y || !m || !d) throw new Error(`Не дата: ${iso}`);
  return `${y}${pad(m)}${pad(d)}`;
}

/** Через месяц от даты; 31 января → 28 февраля. */
export function nextMonth(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  const ny = m === 12 ? y + 1 : y;
  const nm = m === 12 ? 1 : m + 1;
  const last = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  return `${ny}-${pad(nm)}-${pad(Math.min(d, last))}`;
}

function escapeText(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

/**
 * Файл .ics с событием на весь день, которое повторяется каждый месяц.
 * @param {{today:string, siteUrl:string}} opts today — дата в формате ГГГГ-ММ-ДД
 */
export function buildReminderIcs({ today, siteUrl }) {
  const start = nextMonth(today);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//esli-blizkiy-poteryaetsya//RU',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:foto-${icsDate(today)}@esli-blizkiy-poteryaetsya`,
    `DTSTAMP:${icsDate(today)}T000000Z`,
    `DTSTART;VALUE=DATE:${icsDate(start)}`,
    'RRULE:FREQ=MONTHLY',
    `SUMMARY:${escapeText('Обновить фото близкого и проверить записки')}`,
    `DESCRIPTION:${escapeText(`Сфотографируйте близкого в той одежде, в которой он выходит на улицу. Проверьте записки в карманах и заряд телефона. Листы: ${siteUrl}`)}`,
    'TRANSP:TRANSPARENT',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.join('\r\n') + '\r\n';
}

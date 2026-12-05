// Расчёты по числам фонда. Каждый результат — расчёт автора, исходные числа лежат в data/facts.js.

export function sumPeople(rows) {
  return rows.reduce((s, r) => s + r.people, 0);
}

/** Только месяцы, где фонд выделил детей отдельно. */
export function withChildren(rows) {
  return rows.filter((r) => Number.isInteger(r.children));
}

export function sumChildren(rows) {
  return withChildren(rows).reduce((s, r) => s + r.children, 0);
}

/** Доля в процентах с одним знаком после запятой. */
export function sharePercent(part, whole) {
  if (!whole) return 0;
  return Math.round((part / whole) * 1000) / 10;
}

/**
 * Доля взрослых за всё время. Фонд пишет «почти 500 детей»,
 * поэтому 500 — верхняя граница для детей и нижняя для взрослых.
 */
export function adultShareAtLeast(total) {
  return Math.floor(((total.people - total.childrenUpTo) / total.people) * 100);
}

/** Сводка по месяцам, где есть разбивка. */
export function monthlySummary(rows) {
  const detailed = withChildren(rows);
  const people = sumPeople(detailed);
  const children = sumChildren(detailed);
  return {
    months: detailed.length,
    people,
    children,
    adults: people - children,
    childrenPercent: sharePercent(children, people),
    adultsPercent: sharePercent(people - children, people),
    from: detailed[0]?.month ?? null,
    to: detailed[detailed.length - 1]?.month ?? null,
  };
}

/**
 * Геометрия столбчатой диаграммы: взрослые снизу, дети сверху.
 * Возвращает прямоугольники в координатах viewBox.
 */
export function chartBars(rows, { width = 640, height = 220, gap = 14, top = 24, bottom = 28 } = {}) {
  const max = Math.max(...rows.map((r) => r.people), 1);
  const n = rows.length;
  const barW = (width - gap * (n - 1)) / n;
  const plotH = height - top - bottom;
  return rows.map((r, i) => {
    const x = i * (barW + gap);
    const totalH = (r.people / max) * plotH;
    const kids = Number.isInteger(r.children) ? r.children : 0;
    const kidsH = (kids / max) * plotH;
    const adultsH = totalH - kidsH;
    return {
      month: r.month,
      people: r.people,
      children: r.children,
      x: round(x),
      width: round(barW),
      adults: { y: round(top + plotH - adultsH), height: round(adultsH) },
      kids: { y: round(top + plotH - totalH), height: round(kidsH) },
      labelY: round(top + plotH - totalH - 6),
      axisY: height - 8,
    };
  });
}

function round(n) {
  return Math.round(n * 10) / 10;
}

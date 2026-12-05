// Все числа на сайте живут в этом файле. У каждого — источник и дата.
// Чтобы обновить данные, сотруднику фонда достаточно поправить этот файл.

export const FUND_SITE = 'https://xn--80adk2ars2a3a.xn--p1ai'; // выручаем.рф
export const FUND_SITE_LABEL = 'выручаем.рф';
export const CARE_SITE = 'https://zabota.5ka.ru';

export const SOURCES = {
  total: {
    title: 'Новость фонда «Выручаем», 17 ноября 2026',
    url: `${FUND_SITE}/news/liza-alert-den-rozhdeniya`,
  },
  lessons: {
    title: '«Уроки безопасности» — «Пятёрочка» и «ЛизаАлерт»',
    url: `${CARE_SITE}/obshchestvo/uroki-bezopasnosti`,
  },
  islands: {
    title: '«Островки безопасности» — страница проекта',
    url: `${CARE_SITE}/obshchestvo/ostrovki-bezopasnosti`,
  },
  amulet: {
    title: 'Браслет «Амулет» — страница проекта',
    url: `${CARE_SITE}/obshchestvo/braslet-amulet`,
  },
  elderly: {
    title: 'Пресс-релиз «Пятёрочки», 24 августа 2026',
    url: 'https://www.retail.ru/rbc/pressreleases/pyatyerochka-pomogla-vernutsya-domoy-7-000-pozhilym-lyudyam-s-kognitivnymi-narusheniyami/',
  },
  lizaForm: {
    title: 'Заявка на поиск — сайт «ЛизаАлерт»',
    url: 'https://lizaalert.org/zayavka-na-poisk/',
  },
  herbert: {
    title: 'Herbert Protocol — полиция Лондона',
    url: 'https://www.met.police.uk/advice/advice-and-information/missing-person/missing-persons/vulnerable-people-at-risk-of-going-missing/dementia-missing-risk-herbert-protocol/',
  },
};

// Итог с 2019 года. Формулировка фонда: «9 522 человека, из них почти 500 — дети».
export const TOTAL = {
  sinceYear: 2019,
  people: 9522,
  childrenUpTo: 500, // «почти 500» — верхняя граница
  stores: 27000, // «в более 27 тысячах» магазинов
  asOf: '2026-11-17',
  source: SOURCES.total,
};

// Данные «Пятёрочки»: «порядка 7000 человек старшего поколения с когнитивными нарушениями»,
// «свыше 75% всех обращений».
export const ELDERLY = {
  people: 7000,
  shareOver: 75,
  asOf: '2026-08-24',
  source: SOURCES.elderly,
};

// Ежемесячные отчёты фонда за 2026 год. children: null — в отчёте дети не выделены.
export const MONTHLY = [
  { month: '2026-03', people: 103, children: null, slug: 'otchet-mart-2026' },
  { month: '2026-04', people: 104, children: null, slug: 'otchet-aprel-2026' },
  { month: '2026-05', people: 160, children: 12, slug: 'otchet-may-2026' },
  { month: '2026-06', people: 136, children: 17, slug: 'otchet-june-2026' },
  { month: '2026-07', people: 147, children: 5, slug: 'otchet-july-2026' },
  { month: '2026-08', people: 127, children: 12, slug: 'otchet-avgust-2026' },
  { month: '2026-09', people: 205, children: 12, slug: 'otchet-sentyabr-2026' },
  { month: '2026-10', people: 186, children: 3, slug: 'otchet-oktyabr-2026' },
].map((m) => ({ ...m, url: `${FUND_SITE}/news/${m.slug}` }));

export const PHONES = {
  emergency: { label: 'Единый номер экстренных служб', number: '112' },
  lizaAlert: { label: 'Отряд «ЛизаАлерт»', number: '8-800-700-54-52', source: SOURCES.lessons },
  islands: { label: 'Центр реагирования «Островка безопасности»', number: '8-800-700-29-45', source: SOURCES.islands },
};

// Что уже есть у «Пятёрочки» — чтобы не выдавать чужое за своё.
export const EXISTING = {
  amuletIssued: 9000, // «> 9 000 браслетов выдано»
  amuletFreeCity: 'Уфа',
  lessonsPupils: 106000,
  lessonsRegions: 29,
  source: SOURCES.amulet,
};

export const DATA_CHECKED_ON = '2026-12-06';

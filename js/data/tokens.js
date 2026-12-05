// Цвета повторяют переменные сайта фонда (выручаем.рф), чтобы страница встраивалась без переделки.
// Те же значения записаны в css/site.css; тест следит, чтобы они не разошлись.
export const TOKENS = {
  '--primary-black': '#000000',
  '--primary-white': '#ffffff',
  '--bg-gray': '#f8f8f8',
  '--primary-green': '#5faf2d',
  '--primary-green-hover': '#6fcb35',
  '--primary-red': '#e64646',
  '--bg-green-light': '#c8e7b1',
  '--bg-blue': '#c5edfd',
  '--bg-yellow': '#ffeb98',
  '--button-yellow': '#ffd732',
  // Добавлено для доступности: белый текст на фирменном зелёном не проходит WCAG AA,
  // поэтому кнопки и ссылки используют более тёмный оттенок того же зелёного.
  '--green-strong': '#3f8017',
  '--green-strong-hover': '#35700f',
  '--red-strong': '#c22f2f',
  '--text-muted': '#595959',
};

// Пары «текст на фоне», которые реально встречаются в интерфейсе.
export const TEXT_PAIRS = [
  ['--primary-black', '--primary-white'],
  ['--primary-black', '--bg-gray'],
  ['--primary-black', '--bg-blue'],
  ['--primary-black', '--bg-yellow'],
  ['--primary-black', '--bg-green-light'],
  ['--primary-black', '--button-yellow'],
  ['--primary-white', '--green-strong'],
  ['--primary-white', '--green-strong-hover'],
  ['--primary-white', '--red-strong'],
  ['--green-strong', '--primary-white'],
  ['--green-strong', '--bg-gray'],
  ['--red-strong', '--primary-white'],
  ['--text-muted', '--primary-white'],
  ['--text-muted', '--bg-gray'],
];

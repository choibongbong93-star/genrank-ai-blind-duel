// GenRank.com week helpers.
// A GenRank.com week starts Sunday 00:00 KST. The API identifies an edition by `week_start`
// (that Sunday, YYYY-MM-DD). The public pages also print a week label like "2026-52", which is
// the Sunday-start week containing Jan 1 = week 1 of that year.

const DAY = 86_400_000;

function parseUTC(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function fmt(date) {
  return date.toISOString().slice(0, 10);
}

export function addDays(iso, days) {
  return fmt(new Date(parseUTC(iso).getTime() + days * DAY));
}

export function previousWeekStart(iso) {
  return addDays(iso, -7);
}

function week1Start(year) {
  const jan1 = new Date(Date.UTC(year, 0, 1));
  // Sunday on or before Jan 1
  return new Date(jan1.getTime() - jan1.getUTCDay() * DAY);
}

export function weekLabelFromStart(iso) {
  const d = parseUTC(iso);
  const wednesday = new Date(d.getTime() + 3 * DAY);
  const year = wednesday.getUTCFullYear();
  const start = week1Start(year);
  const n = Math.round((d.getTime() - start.getTime()) / (7 * DAY)) + 1;
  return `${year}-${String(n).padStart(2, '0')}`;
}

export function weekStartFromLabel(label) {
  const [year, week] = label.split('-').map(Number);
  return fmt(new Date(week1Start(year).getTime() + (week - 1) * 7 * DAY));
}

export function editionLabel(iso) {
  const d = parseUTC(iso);
  return `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`;
}

export function isoWeekday(iso) {
  return parseUTC(iso).getUTCDay();
}

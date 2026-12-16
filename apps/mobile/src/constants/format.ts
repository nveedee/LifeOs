export const MONTHS = [
  'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember',
];
const WEEKDAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

/** YYYY-MM-DD als lokales Datum (new Date(string) wäre UTC). */
export function parseDay(day: string) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export const longDate = (date: Date) => `${WEEKDAYS[date.getDay()]}, ${date.getDate()}. ${MONTHS[date.getMonth()]}`;
export const weekdayShort = (day: string) => WEEKDAYS[parseDay(day).getDay()].slice(0, 2);
export const number = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '’');

export function duration(minutes: number) {
  const h = Math.floor(minutes / 60);
  return h ? `${h} h ${minutes % 60} min` : `${minutes} min`;
}

export const dayFormatter = new Intl.DateTimeFormat(`en-CA`, {
  timeZone: `America/Sao_Paulo`,
  year: `numeric`,
  month: `2-digit`,
  day: `2-digit`,
});

export function toISODate(e) {
  return dayFormatter.format(e);
}

export function monthOf(e) {
  return e.slice(0, 7);
}

export function parseMonth(e) {
  let [t, n] = e.split(`-`).map(Number);
  if (!t || !n || n < 1 || n > 12) throw Error(`Mês inválido: ${e}`);
  return {
    year: t,
    month: n,
  };
}

export function daysInMonth(e) {
  let { year, month } = parseMonth(e);
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function dayOfMonth(e, t) {
  return `${e}-${String(t).padStart(2, `0`)}`;
}

export function dayNumber(e) {
  return Number(e.slice(8, 10));
}

export function clampDay(e, t) {
  return dayOfMonth(e, Math.min(t, daysInMonth(e)));
}

export function addMonths(e, t) {
  let { year, month } = parseMonth(e),
    i = year * 12 + (month - 1) + t;
  return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, `0`)}`;
}

export function monthsBetween(e, t) {
  let n = parseMonth(e),
    r = parseMonth(t);
  return (r.year - n.year) * 12 + (r.month - n.month);
}

export function weekdayOf(e) {
  let [t, n, r] = e.split(`-`).map(Number);
  return new Date(Date.UTC(t, n - 1, r)).getUTCDay();
}

export function isValidDayInMonth(e, t) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(e) &&
    monthOf(e) === t &&
    dayNumber(e) >= 1 &&
    dayNumber(e) <= daysInMonth(t)
  );
}

// Semanas de segunda a domingo. Um pedaço com menos de 4 dias no começo
// ou no fim do mês entra na semana vizinha.
export function weeksOfMonth(e) {
  let t = daysInMonth(e),
    n = [];
  for (let r = 1; r <= t; r++)
    if (r === 1 || weekdayOf(dayOfMonth(e, r)) === 1) n.push([r, r]);
    else n[n.length - 1][1] = r;
  if (n.length > 1 && n[0][1] - n[0][0] + 1 < 4) n.splice(0, 2, [1, n[1][1]]);
  let u = n.length - 1;
  if (u > 0 && n[u][1] - n[u][0] + 1 < 4) n.splice(u - 1, 2, [n[u - 1][0], t]);
  return n.map(([i, a]) => ({
    firstDay: i,
    lastDay: a,
    days: a - i + 1,
  }));
}

export function addDays(e, t) {
  let [n, r, i] = e.split(`-`).map(Number),
    a = new Date(Date.UTC(n, r - 1, i + t));
  return `${a.getUTCFullYear()}-${String(a.getUTCMonth() + 1).padStart(2, `0`)}-${String(a.getUTCDate()).padStart(2, `0`)}`;
}

export const monthNameFormatter = new Intl.DateTimeFormat(`pt-BR`, {
  month: `short`,
  year: `numeric`,
  timeZone: `UTC`,
});

export function monthLabel(e) {
  let [t, n] = e.split(`-`).map(Number);
  return monthNameFormatter
    .format(new Date(Date.UTC(t, n - 1, 1)))
    .replace(`.`, ``)
    .replace(` de `, ` `)
    .toUpperCase();
}

export const today = () => toISODate(new Date());

export const currentMonth = () => monthOf(today());

export const weekdayFormatter = new Intl.DateTimeFormat(`pt-BR`, {
  weekday: `short`,
  day: `2-digit`,
  month: `2-digit`,
  timeZone: `UTC`,
});

// Data e hora para históricos e comentários: "25/11 às 14:30"
export const dateTimeFormatter = new Intl.DateTimeFormat(`pt-BR`, {
  day: `2-digit`,
  month: `2-digit`,
  hour: `2-digit`,
  minute: `2-digit`,
  timeZone: `America/Sao_Paulo`,
});
export const formatDateTime = (item) =>
  dateTimeFormatter.format(new Date(item)).replace(`,`, ` às`);

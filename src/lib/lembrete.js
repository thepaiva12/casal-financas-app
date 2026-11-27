import { addDays } from "./datas";

const isDay = (e) => typeof e === `string` && /^\d{4}-\d{2}-\d{2}$/.test(e);

// Só aceita AAAA-MM-DD, para nada além da data entrar no calendário
export const compactDate = (e) => (isDay(e) ? e.replace(/-/g, ``) : ``);

export function recurrenceRule(e) {
  if (e.repeat === null) return null;
  let t = Number(e.day.slice(8)),
    n = t > 28 ? `BYMONTHDAY=-1` : `BYMONTHDAY=${t}`;
  return e.repeat === `forever`
    ? `RRULE:FREQ=MONTHLY;${n}`
    : `RRULE:FREQ=MONTHLY;${n};COUNT=${e.repeat}`;
}

export function googleCalendarLink(e) {
  let t = new URLSearchParams({
      action: `TEMPLATE`,
      text: e.title,
      details: e.details,
      dates: `${compactDate(e.day)}/${compactDate(addDays(e.day, 1))}`,
    }),
    n = recurrenceRule(e);
  if (n) {
    t.set(`recur`, n);
  }
  return `https://calendar.google.com/calendar/render?${t.toString()}`;
}

export const escapeIcs = (e) =>
  String(e ?? ``)
    .replace(/\\/g, `\\\\`)
    .replace(/;/g, `\\;`)
    .replace(/,/g, `\\,`)
    .replace(/\r\n|\r|\n/g, `\\n`);

export function buildIcs(e, t) {
  return [
    `BEGIN:VCALENDAR`,
    `VERSION:2.0`,
    `PRODID:-//Casal Financas//PT-BR`,
    `BEGIN:VEVENT`,
    `UID:${t}@casal-financas`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, ``).slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${compactDate(e.day)}`,
    `DTEND;VALUE=DATE:${compactDate(addDays(e.day, 1))}`,
    `SUMMARY:${escapeIcs(e.title)}`,
    `DESCRIPTION:${escapeIcs(e.details)}`,
    ...(recurrenceRule(e) ? [recurrenceRule(e)] : []),
    `BEGIN:VALARM`,
    `TRIGGER:PT9H`,
    `ACTION:DISPLAY`,
    `DESCRIPTION:${escapeIcs(e.title)}`,
    `END:VALARM`,
    `END:VEVENT`,
    `END:VCALENDAR`,
  ].join(`\r
`);
}

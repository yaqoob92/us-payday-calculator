/**
 * us-payday-calculator
 * US paydays and pay periods with federal holiday adjustments.
 *
 * Made by PayRateCheck — https://payratecheck.com/
 * MIT License.
 *
 * All dates are plain calendar dates (no time zone). Internally a date is a
 * JavaScript Date at 12:00 UTC so that adding days never crosses a DST edge.
 */

const DAY = 86400000;

/** Make a calendar date. month is 1-12. */
export function ymd(year, month, day) {
  return new Date(Date.UTC(year, month - 1, day, 12));
}

/** Parse "YYYY-MM-DD". */
export function parse(s) {
  const [y, m, d] = String(s).split("-").map(Number);
  if (!y || !m || !d) throw new Error(`Invalid date: ${s}`);
  return ymd(y, m, d);
}

/** Format as "YYYY-MM-DD". */
export function iso(d) {
  return d.toISOString().slice(0, 10);
}

export function addDays(d, n) {
  return new Date(d.getTime() + n * DAY);
}

const dow = (d) => d.getUTCDay(); // 0 Sunday … 6 Saturday
const key = (d) => iso(d);

function nthWeekday(year, month, weekday, n) {
  let d = ymd(year, month, 1);
  while (dow(d) !== weekday) d = addDays(d, 1);
  return addDays(d, 7 * (n - 1));
}

function lastWeekday(year, month, weekday) {
  let d = ymd(year, month + 1, 0);
  while (dow(d) !== weekday) d = addDays(d, -1);
  return d;
}

/**
 * The 11 US federal holidays (5 U.S.C. 6103) for a year, with the
 * observed day off: Saturday holidays move to Friday, Sunday holidays to Monday.
 */
export function federalHolidays(year) {
  const list = [
    ["New Year's Day", ymd(year, 1, 1)],
    ["Martin Luther King Jr. Day", nthWeekday(year, 1, 1, 3)],
    ["Washington's Birthday (Presidents Day)", nthWeekday(year, 2, 1, 3)],
    ["Memorial Day", lastWeekday(year, 5, 1)],
    ["Juneteenth National Independence Day", ymd(year, 6, 19)],
    ["Independence Day", ymd(year, 7, 4)],
    ["Labor Day", nthWeekday(year, 9, 1, 1)],
    ["Columbus Day", nthWeekday(year, 10, 1, 2)],
    ["Veterans Day", ymd(year, 11, 11)],
    ["Thanksgiving Day", nthWeekday(year, 11, 4, 4)],
    ["Christmas Day", ymd(year, 12, 25)],
  ];
  return list.map(([name, date]) => {
    const w = dow(date);
    const observed = w === 6 ? addDays(date, -1) : w === 0 ? addDays(date, 1) : date;
    return { name, date, observed };
  });
}

/**
 * Days that are closed for payroll purposes.
 *  - "federal": federal offices (Saturday holidays observed on Friday).
 *  - "bank": Federal Reserve schedule. Saturday holidays are NOT moved to
 *    Friday (banks stay open); Sunday holidays still close the Monday.
 * Returns a Map of "YYYY-MM-DD" -> holiday name.
 */
export function closedDays(year, calendar = "federal") {
  const out = new Map();
  for (const y of [year - 1, year, year + 1]) {
    for (const h of federalHolidays(y)) {
      if (calendar === "bank" && dow(h.date) === 6) continue;
      const d = calendar === "bank" ? (dow(h.date) === 0 ? addDays(h.date, 1) : h.date) : h.observed;
      out.set(key(d), h.name + (d.getTime() !== h.date.getTime() ? " (observed)" : ""));
    }
  }
  return out;
}

/** True if d is a weekday that is not a closed holiday. */
export function isBusinessDay(d, calendar = "federal") {
  const w = dow(d);
  if (w === 0 || w === 6) return false;
  return !closedDays(d.getUTCFullYear(), calendar).has(key(d));
}

/**
 * Move a payday off weekends and holidays.
 * rule "before" (most common): pay the business day before.
 * rule "after": pay the next business day.
 */
export function adjust(d, { rule = "before", calendar = "federal" } = {}) {
  const step = rule === "after" ? 1 : -1;
  let x = d;
  while (!isBusinessDay(x, calendar)) x = addDays(x, step);
  return x;
}

function result(nominal, opts) {
  const actual = adjust(nominal, opts);
  let reason = null;
  if (actual.getTime() !== nominal.getTime()) {
    const w = dow(nominal);
    reason = w === 0 || w === 6 ? "weekend" : closedDays(nominal.getUTCFullYear(), opts.calendar).get(key(nominal));
  }
  return { nominal, date: actual, moved: reason !== null, reason };
}

function inYear(list, year) {
  return list.filter((p) => p.date.getUTCFullYear() === year);
}

/**
 * Every-other-week paydays for a calendar year.
 * firstPayday: any real payday in the cycle (Date or "YYYY-MM-DD").
 */
export function biweekly(year, firstPayday, opts = {}) {
  let d = typeof firstPayday === "string" ? parse(firstPayday) : firstPayday;
  const start = ymd(year - 1, 12, 1), end = ymd(year + 1, 1, 31);
  while (d > start) d = addDays(d, -14);
  const out = [];
  for (; d <= end; d = addDays(d, 14)) if (d >= start) out.push(result(d, opts));
  return inYear(out, year);
}

/** Weekly paydays. weekday: 0 Sunday … 6 Saturday (5 = Friday). */
export function weekly(year, weekday = 5, opts = {}) {
  let d = ymd(year - 1, 12, 1);
  while (dow(d) !== weekday) d = addDays(d, 1);
  const out = [];
  for (; d <= ymd(year + 1, 1, 31); d = addDays(d, 7)) out.push(result(d, opts));
  return inYear(out, year);
}

/** Twice a month. days: e.g. [15, "last"] or [1, 15]. */
export function semiMonthly(year, days = [15, "last"], opts = {}) {
  const out = [];
  for (let m = 1; m <= 12; m++) {
    for (const dd of days) {
      const day = dd === "last" ? new Date(Date.UTC(year, m, 0)).getUTCDate() : dd;
      out.push(result(ymd(year, m, day), opts));
    }
  }
  return out.sort((a, b) => a.date - b.date);
}

/** Monthly on a day of the month, or "last". */
export function monthly(year, day = "last", opts = {}) {
  const out = [];
  for (let m = 1; m <= 12; m++) {
    const dd = day === "last" ? new Date(Date.UTC(year, m, 0)).getUTCDate() : day;
    out.push(result(ymd(year, m, dd), opts));
  }
  return out;
}

/** Count paydays per month: { 1: 2, 2: 2, ... }. */
export function perMonth(paydays) {
  const c = {};
  for (let m = 1; m <= 12; m++) c[m] = 0;
  for (const p of paydays) c[p.date.getUTCMonth() + 1]++;
  return c;
}

/** Months with more paychecks than usual (3 for biweekly, 5 for weekly). */
export function extraPaycheckMonths(paydays, usual) {
  const c = perMonth(paydays);
  const base = usual ?? Math.min(...Object.values(c).filter((n) => n > 0));
  return Object.entries(c).filter(([, n]) => n > base).map(([m]) => Number(m));
}

/**
 * US federal (OPM) biweekly pay periods for a leave year. Periods run Sunday
 * to Saturday. The leave year starts on the first day of the first full pay
 * period of the calendar year (5 CFR 630.201).
 * anchor: any known period start date (a Sunday). Default: Jan 11, 2026.
 */
export function federalPayPeriods(year, anchor = "2026-01-11") {
  let s = typeof anchor === "string" ? parse(anchor) : anchor;
  const jan1 = ymd(year, 1, 1);
  while (s > jan1) s = addDays(s, -14);
  while (s < jan1) s = addDays(s, 14);
  const next = ymd(year + 1, 1, 1);
  let e = s;
  while (e < next) e = addDays(e, 14);
  const out = [];
  for (let d = s, n = 1; d < e; d = addDays(d, 14), n++) {
    const end = addDays(d, 13);
    const holidays = [];
    for (let x = d; x <= end; x = addDays(x, 1)) {
      const h = closedDays(x.getUTCFullYear(), "federal").get(key(x));
      if (h) holidays.push({ date: x, name: h });
    }
    out.push({ number: n, start: d, end, holidays });
  }
  return out;
}

export default {
  ymd, parse, iso, addDays, federalHolidays, closedDays, isBusinessDay, adjust,
  biweekly, weekly, semiMonthly, monthly, perMonth, extraPaycheckMonths, federalPayPeriods,
};

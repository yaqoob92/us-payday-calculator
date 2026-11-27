# US Payday Calculator

A small, dependency-free JavaScript library and web page that lists **every US payday for a year** on a biweekly, weekly, semi-monthly or monthly schedule, with paydays moved for weekends and **federal holidays**. It also lists the **federal (OPM) biweekly pay periods** for a leave year.

**Live demo:** https://yaqoob92.github.io/us-payday-calculator/

Made by [PayRateCheck](https://payratecheck.com/), where you'll find printable payroll calendars, pay calculators and guides.

## Features

- Biweekly paydays from any known payday, including **27-payday years** (2026 has 27 for some Friday payrolls; most 2027 schedules have 26)
- Weekly paydays on any weekday, with **5-paycheck months**
- Semi-monthly (15th and last day, or 1st and 15th) and monthly paydays
- Federal holiday rules from 5 U.S.C. 6103: Saturday holidays observed Friday, Sunday holidays observed Monday
- Optional **bank (Federal Reserve) calendar**: banks stay open on the Friday before a Saturday holiday
- Pay "the business day before" (most common) or "the next business day"
- **Federal pay periods** (Sunday–Saturday) for the OPM leave year, with holidays in each period
- Months with extra paychecks (3 for biweekly, 5 for weekly)
- No dependencies, no build step, works in the browser and Node.js 18+

## Quick start

```html
<script type="module">
  import { biweekly, iso } from "https://yaqoob92.github.io/us-payday-calculator/src/payday.js";

  const paydays = biweekly(2027, "2027-01-08");
  console.log(paydays.length);            // 26
  console.log(paydays.map((p) => iso(p.date)));
</script>
```

Node.js:

```js
import { weekly, semiMonthly, federalPayPeriods, extraPaycheckMonths, iso } from "./src/payday.js";

const fridays = weekly(2027, 5);                 // 52 paydays
extraPaycheckMonths(fridays, 4);                 // [4, 7, 10, 12] -> April, July, October, December

semiMonthly(2027).map((p) => iso(p.date));       // 15th and last day, moved earlier for weekends/holidays

federalPayPeriods(2027).length;                  // 26 (Jan 10, 2027 – Jan 8, 2028)
```

## API

| Function | Returns |
|---|---|
| `biweekly(year, firstPayday, opts)` | Paydays every 14 days from any payday in the cycle (`Date` or `"YYYY-MM-DD"`) |
| `weekly(year, weekday = 5, opts)` | Weekly paydays; `weekday` 0 = Sunday … 5 = Friday |
| `semiMonthly(year, days = [15, "last"], opts)` | Twice-monthly paydays |
| `monthly(year, day = "last", opts)` | Monthly paydays |
| `federalPayPeriods(year)` | OPM biweekly pay periods `{ number, start, end, holidays }` |
| `federalHolidays(year)` | The 11 federal holidays `{ name, date, observed }` |
| `closedDays(year, calendar)` | `Map` of closed dates (`"federal"` or `"bank"`) |
| `isBusinessDay(date, calendar)` / `adjust(date, opts)` | Business-day helpers |
| `perMonth(paydays)` / `extraPaycheckMonths(paydays, usual)` | Monthly counts |

`opts` is `{ rule: "before" | "after", calendar: "federal" | "bank" }`. Each payday is `{ date, nominal, moved, reason }`, where `nominal` is the scheduled date and `reason` is `"weekend"` or the holiday name.

## 2027 at a glance

| Schedule | Paydays in 2027 | Extra-paycheck months |
|---|---|---|
| Biweekly Friday from Jan 8 | 26 | April, October |
| Biweekly Friday from Jan 15 | 26 | July, December (Dec 31 holiday → paid Dec 30) |
| Weekly Friday | 52 | April, July, October, December |
| Semi-monthly | 24 | – |
| Federal pay periods | 26 periods | Leave year Jan 10, 2027 – Jan 8, 2028 |

Full month-by-month calendars and free PDFs: [2027 payroll calendar](https://payratecheck.com/payroll-calendar-2027/) · [federal holidays 2027](https://payratecheck.com/federal-holidays-2027/) · [2027 federal pay period calendar](https://payratecheck.com/federal-pay-period-calendar-2027/) on payratecheck.com.

## Tests

```bash
node test/test.mjs
```

The tests check every 2027 schedule against the published calendars on [payratecheck.com](https://payratecheck.com/), plus the 2027 holiday dates, the bank calendar and the OPM leave year.

## Notes

- Results follow the common rule that a payday on a weekend or holiday is paid the business day before. Your employer's payroll calendar is the final word.
- State holidays are not included.

## License

MIT © [PayRateCheck](https://payratecheck.com/)

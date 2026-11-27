// Run: node test/test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as P from "../src/payday.js";

const fx = JSON.parse(readFileSync(new URL("./fixtures-2027.json", import.meta.url)));
const isoList = (l) => l.map((p) => P.iso(p.date));
let n = 0;
const t = (name, fn) => { fn(); n++; console.log("ok -", name); };

t("2027 observed federal holidays (12 days off incl. Dec 31, 2027)", () => {
  const days = [...P.closedDays(2027).keys()].filter((d) => d.startsWith("2027")).sort();
  assert.deepEqual(days, fx.holidays);
});
t("Juneteenth 2027 observed Fri Jun 18; Christmas Fri Dec 24; July 4 Mon Jul 5", () => {
  const h = P.federalHolidays(2027);
  assert.equal(P.iso(h[4].observed), "2027-06-18");
  assert.equal(P.iso(h[5].observed), "2027-07-05");
  assert.equal(P.iso(h[10].observed), "2027-12-24");
});
t("bank calendar: open on Saturday-holiday Fridays, closed Mon Jul 5", () => {
  assert.equal(P.isBusinessDay(P.parse("2027-06-18"), "bank"), true);
  assert.equal(P.isBusinessDay(P.parse("2027-06-18"), "federal"), false);
  assert.equal(P.isBusinessDay(P.parse("2027-07-05"), "bank"), false);
});
fx.biweekly.forEach((s) => t(`biweekly cycle from ${s.first}: ${s.pays.length} paydays`, () => {
  assert.deepEqual(isoList(P.biweekly(2027, s.first)), s.pays);
}));
t("weekly Friday 2027", () => assert.deepEqual(isoList(P.weekly(2027, 5)), fx.weekly));
t("semi-monthly 15th and last 2027", () => assert.deepEqual(isoList(P.semiMonthly(2027)), fx.semi));
t("monthly last business day 2027", () => assert.deepEqual(isoList(P.monthly(2027)), fx.monthly));
t("2026 has 27 Friday paydays for the Jan 2, 2026 cycle", () => assert.equal(P.biweekly(2026, "2026-01-02").length, 27));
t("OPM 2027 leave year: 26 periods, Jan 10, 2027 – Jan 8, 2028", () => {
  const pp = P.federalPayPeriods(2027);
  assert.equal(pp.length, 26);
  assert.equal(P.iso(pp[0].start), "2027-01-10");
  assert.equal(P.iso(pp.at(-1).end), "2028-01-08");
});
console.log(`\n${n} tests passed`);

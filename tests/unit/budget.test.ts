import assert from "node:assert/strict";
import { test } from "node:test";
import { convert, expenseSchema, parseAmount, summarise, type Expense } from "../../src/lib/budget.ts";

const exp = (over: Partial<Expense>): Expense => ({
  id: "x", title: "t", kind: "actual", category: "Food", amount: 100, currency: "INR", rate: 1, rateSource: "same",
  rateAt: "", convertedAmount: 100, convertedCurrency: "INR", spentOn: "2027-01-05", paymentMethod: "", paidBy: "",
  notes: "", shared: false, receiptUrl: "", ...over,
});

test("converts and rounds to two decimals", () => {
  assert.equal(convert(100, 83.5), 8350);
  assert.equal(convert(19.99, 83.123), 1661.63);
  assert.equal(convert(0.1, 3), 0.3); // no 0.30000000000000004
});

test("amounts accept commas and two decimals, nothing else", () => {
  assert.equal(parseAmount("1,250.5"), 1250.5);
  assert.equal(parseAmount(" 40 "), 40);
  for (const bad of ["", "0", "-5", "1.234", "abc", "1e3"]) assert.equal(parseAmount(bad), null, bad);
});

test("totals keep estimated and actual apart and add up exactly", () => {
  const s = summarise([
    exp({ kind: "estimate", category: "Flights", convertedAmount: 20000 }),
    exp({ kind: "actual", category: "Flights", convertedAmount: 18000.1 }),
    exp({ kind: "actual", category: "Food", convertedAmount: 0.2 }),
    exp({ kind: "actual", category: "Food", convertedAmount: 0.1, spentOn: "2027-01-06" }),
  ], "INR", 50000);
  assert.equal(s.estimated, 20000);
  assert.equal(s.actual, 18000.4);
  assert.equal(s.remaining, 31999.6);
  assert.equal(s.byCategory.find((c) => c.category === "Flights")?.actual, 18000.1);
  assert.deepEqual(s.byDay, [{ date: "2027-01-05", actual: 18000.3 }, { date: "2027-01-06", actual: 0.1 }]);
  assert.equal(s.over, false);
});

test("warns when over budget or close to it, and handles no budget", () => {
  const spent = (n: number) => [exp({ convertedAmount: n })];
  assert.equal(summarise(spent(1001), "INR", 1000).over, true);
  assert.equal(summarise(spent(1001), "INR", 1000).remaining, -1);
  assert.equal(summarise(spent(1000), "INR", 1000).over, false);
  assert.equal(summarise(spent(950), "INR", 1000).nearing, true);
  assert.equal(summarise(spent(500), "INR", 1000).nearing, false);
  const none = summarise(spent(500), "INR", null);
  assert.deepEqual([none.remaining, none.over, none.percentSpent], [null, false, null]);
  assert.equal(summarise(spent(500), "INR", 0).remaining, null);
});

test("expenses in an old trip currency are left out and counted", () => {
  const s = summarise([
    exp({ convertedAmount: 100 }),
    exp({ convertedAmount: 5000, convertedCurrency: "USD", amount: 5000, currency: "USD" }),
  ], "INR", null);
  assert.equal(s.actual, 100);
  assert.equal(s.needsRate, 1);
});

test("the form schema rejects bad money, currency and dates", () => {
  const ok = { tripId: "11111111-1111-4111-8111-111111111111", title: "Taxi", kind: "actual", category: "Transport", amount: 10, currency: "USD", rate: 83, rateSource: "auto", spentOn: "2027-01-05", paymentMethod: "UPI", paidBy: "", notes: "", shared: false };
  assert.ok(expenseSchema.safeParse(ok).success);
  for (const bad of [{ amount: 0 }, { amount: -1 }, { rate: 0 }, { currency: "XXX" }, { spentOn: "5 Jan" }, { category: "Gifts" }, { title: " " }, { rateSource: "same" }]) {
    assert.ok(!expenseSchema.safeParse({ ...ok, ...bad }).success, JSON.stringify(bad));
  }
});

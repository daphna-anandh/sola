import { z } from "zod";
export const currencies = ["INR", "USD", "EUR", "GBP", "JPY", "AED", "SGD", "THB", "IDR", "AUD"] as const;

export const expenseCategories = [
  "Flights", "Accommodation", "Food", "Transport", "Shopping", "Activities", "Entertainment", "Misc",
] as const;
export const paymentMethods = ["", "Cash", "Card", "UPI", "Other"] as const;

export type Category = (typeof expenseCategories)[number];

export type Expense = {
  id: string;
  title: string;
  kind: "estimate" | "actual";
  category: Category;
  amount: number;
  currency: string;
  rate: number;
  rateSource: "same" | "auto" | "manual";
  rateAt: string;
  convertedAmount: number;
  convertedCurrency: string;
  spentOn: string; // YYYY-MM-DD, "" when not set
  paymentMethod: (typeof paymentMethods)[number];
  paidBy: string;
  notes: string;
  shared: boolean;
  receiptUrl: string; // short-lived signed link, "" when there is no receipt
};

export const expenseSchema = z.strictObject({
  id: z.uuid().optional(),
  tripId: z.uuid(),
  title: z.string().trim().min(1, "Name the expense first.").max(120),
  kind: z.enum(["estimate", "actual"]),
  category: z.enum(expenseCategories),
  amount: z.number().positive("Enter an amount above zero.").max(999_999_999_999),
  currency: z.enum(currencies),
  rate: z.number().positive("Enter a rate above zero.").max(1_000_000),
  rateSource: z.enum(["auto", "manual"]),
  spentOn: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, "Use a valid date."),
  paymentMethod: z.enum(paymentMethods),
  paidBy: z.string().trim().max(60),
  notes: z.string().trim().max(1000),
  shared: z.boolean(),
});

const cents = (n: number) => Math.round(n * 100);

/** Amount times rate, rounded to 2 decimals. */
export const convert = (amount: number, rate: number) => cents(amount * rate) / 100;

/** "1,250.5" becomes 1250.5; null for blanks, zero, negatives and more than 2 decimals. */
export function parseAmount(text: string): number | null {
  const clean = text.trim().replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const n = Number(clean);
  return n > 0 ? n : null;
}

export type Summary = {
  estimated: number;
  actual: number;
  remaining: number | null;
  percentSpent: number | null; // of the budget, 0 or more
  over: boolean;
  nearing: boolean; // 90% or more of the budget spent, but not over
  needsRate: number; // expenses saved in another trip currency, left out of every total
  byCategory: { category: Category; estimated: number; actual: number }[];
  byDay: { date: string; actual: number }[];
  undated: number; // actual spending with no date
};

export function summarise(expenses: Expense[], tripCurrency: string, budget: number | null): Summary {
  const usable = expenses.filter((e) => e.convertedCurrency === tripCurrency);
  const sum = (list: Expense[]) => list.reduce((t, e) => t + cents(e.convertedAmount), 0) / 100;
  const estimated = sum(usable.filter((e) => e.kind === "estimate"));
  const spent = usable.filter((e) => e.kind === "actual");
  const actual = sum(spent);

  const days = new Map<string, Expense[]>();
  for (const e of spent) if (e.spentOn) days.set(e.spentOn, [...(days.get(e.spentOn) ?? []), e]);
  const hasBudget = budget !== null && budget > 0;
  const percentSpent = hasBudget ? (actual / budget) * 100 : null;

  return {
    estimated,
    actual,
    remaining: hasBudget ? cents(budget - actual) / 100 : null,
    percentSpent,
    over: hasBudget && actual > budget,
    nearing: percentSpent !== null && percentSpent >= 90 && actual <= budget!,
    needsRate: expenses.length - usable.length,
    byCategory: expenseCategories.map((category) => ({
      category,
      estimated: sum(usable.filter((e) => e.kind === "estimate" && e.category === category)),
      actual: sum(spent.filter((e) => e.category === category)),
    })),
    byDay: [...days].sort(([a], [b]) => a.localeCompare(b)).map(([date, list]) => ({ date, actual: sum(list) })),
    undated: sum(spent.filter((e) => !e.spentOn)),
  };
}

export const formatMoney = (amount: number, currency: string) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);

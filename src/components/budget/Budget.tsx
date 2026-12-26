"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { deleteExpense, listExpenses, saveExpense } from "@/app/actions/expenses";
import { themes } from "@/config/themes";
import { expenseCategories, formatMoney, parseAmount, summarise, type Expense } from "@/lib/budget";
import { updateTrip, useTrips } from "@/lib/store";
import { themeVars } from "../ThemePreview";
import { ExpenseForm } from "./ExpenseForm";

const select = "rounded-xl border border-black/20 bg-white px-3 py-2";

function Bar({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <div role="img" aria-label={label} className="h-3 w-full overflow-hidden rounded-full bg-black/10">
      <div className="h-full rounded-full bg-(--primary)" style={{ width: `${max > 0 ? Math.min(100, (value / max) * 100) : 0}%` }} />
    </div>
  );
}

export function Budget() {
  const { tripId } = useParams<{ tripId: string }>();
  const state = useTrips();
  const [expenses, setExpenses] = useState<Expense[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Bumping this reloads the expenses (retry, or after a change).
  const [version, setVersion] = useState(0);
  const reload = () => setVersion((v) => v + 1);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [kindFilter, setKindFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [budgetText, setBudgetText] = useState<string | null>(null);
  const [budgetError, setBudgetError] = useState("");

  useEffect(() => {
    let live = true;
    listExpenses(tripId).then(
      (result) => {
        if (!live) return;
        setExpenses(result.expenses);
        setError(result.error ?? "");
      },
      () => {
        if (!live) return;
        setExpenses((current) => current ?? []);
        setError("Your expenses couldn't be loaded. Check your connection and retry.");
      },
    );
    return () => { live = false; };
  }, [tripId, version]);

  const trip = state?.trips.find((t) => t.id === tripId);
  if (!state || !expenses) return <p role="status" className="p-10 text-center">Loading your budget…</p>;
  if (!trip) {
    return (
      <main className="p-10 text-center">
        <p role="alert">{state.error || "That trip couldn't be found."}</p>
        <Link href="/dashboard" className="underline">Back to my trips</Link>
      </main>
    );
  }

  const theme = themes.find((t) => t.id === trip.theme) ?? themes[0];
  const cur = trip.currency;
  const money = (n: number) => formatMoney(n, cur);
  const s = summarise(expenses, cur, trip.budget);
  const shown = expenses.filter((e) => (!kindFilter || e.kind === kindFilter) && (!categoryFilter || e.category === categoryFilter));
  const maxCategory = Math.max(0, ...s.byCategory.flatMap((c) => [c.estimated, c.actual]));
  const maxDay = Math.max(0, ...s.byDay.map((d) => d.actual));

  async function save(form: FormData) {
    const raw = JSON.parse(String(form.get("expense")));
    form.set("expense", JSON.stringify({ ...raw, tripId }));
    const { error: message } = await saveExpense(form);
    if (message) return message;
    setAdding(false);
    setEditing(null);
    reload();
  }

  async function remove(e: Expense) {
    if (!window.confirm(`Delete "${e.title}"?`)) return;
    setBusy(true);
    try {
      const { error: message } = await deleteExpense(e.id);
      if (message) setError(message); else { setError(""); reload(); }
    } catch {
      setError("The expense couldn't be deleted. Check your connection and retry.");
    }
    setBusy(false);
  }

  async function saveBudget(e: FormEvent) {
    e.preventDefault();
    const text = budgetText ?? "";
    const value = text.trim() === "" ? null : parseAmount(text);
    if (text.trim() !== "" && value === null) return setBudgetError("Enter an amount like 50000.");
    setBusy(true);
    setBudgetError("");
    try {
      await updateTrip(trip!.id, { budget: value });
      setBudgetText(null);
    } catch (err) {
      setBudgetError(err instanceof Error ? err.message : "The budget couldn't be saved.");
    }
    setBusy(false);
  }

  return (
    <div style={themeVars(theme)} className="theme-page-bg flex-1">
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-8">
        <Link href={`/trips/${trip.id}`} className="underline">← {trip.name}</Link>
        <h1 className="text-4xl" style={{ fontFamily: theme.headingFont, fontStyle: theme.headingStyle }}>Budget {theme.motifs[0]}</h1>
        {error && (
          <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl bg-red-50 p-4 text-red-800">
            <p>{error}</p><button className="font-semibold underline" onClick={reload}>Retry</button>
          </div>
        )}

        <section aria-label="Summary" className="rounded-3xl bg-white/80 p-5">
          {budgetText === null ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-lg font-semibold">Budget: {trip.budget ? money(trip.budget) : "not set"}</p>
              <button className="text-sm font-semibold underline" onClick={() => setBudgetText(trip.budget ? String(trip.budget) : "")}>{trip.budget ? "Change" : "Set a budget"}</button>
            </div>
          ) : (
            <form onSubmit={saveBudget} noValidate className="flex flex-wrap items-end gap-3">
              <label className="min-w-0 flex-1 font-semibold">Total budget ({cur})
                <input autoFocus inputMode="decimal" className="mt-1 w-full rounded-xl border border-black/20 bg-white px-3 py-2 font-normal text-[#23414a]" value={budgetText} onChange={(e) => setBudgetText(e.target.value)} />
              </label>
              <button type="submit" disabled={busy} className="rounded-full bg-(--primary) px-5 py-2 font-semibold text-(--on-primary) disabled:opacity-50">Save</button>
              <button type="button" className="underline" onClick={() => { setBudgetText(null); setBudgetError(""); }}>Cancel</button>
              <p className="w-full text-sm">Leave it empty to remove the budget.</p>
              {budgetError && <p role="alert" className="w-full text-red-800">{budgetError}</p>}
            </form>
          )}
          <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
            <div><dt className="text-sm">Planned</dt><dd className="font-semibold break-words">{money(s.estimated)}</dd></div>
            <div><dt className="text-sm">Spent</dt><dd className="font-semibold break-words">{money(s.actual)}</dd></div>
            <div><dt className="text-sm">Left</dt><dd className="font-semibold break-words">{s.remaining === null ? "—" : money(s.remaining)}</dd></div>
          </dl>
          {s.percentSpent !== null && (
            <div className="mt-3"><Bar value={s.actual} max={trip.budget ?? 0} label={`${Math.round(s.percentSpent)}% of the budget spent`} />
              <p className="mt-1 text-sm">{Math.round(s.percentSpent)}% of the budget spent</p></div>
          )}
          {s.over && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 font-semibold text-red-800">Over budget by {money(-(s.remaining ?? 0))}.</p>}
          {s.nearing && <p role="status" className="mt-3 rounded-xl bg-amber-50 p-3 font-semibold text-amber-900">You&apos;ve spent over 90% of your budget.</p>}
          {s.estimated > 0 && trip.budget && s.estimated > trip.budget && (
            <p role="status" className="mt-3 text-sm">Your planned costs ({money(s.estimated)}) are above the budget.</p>
          )}
        </section>

        {s.needsRate > 0 && (
          <p role="status" className="rounded-xl bg-amber-50 p-4 text-amber-900">
            {s.needsRate} {s.needsRate === 1 ? "expense was" : "expenses were"} saved in a different trip currency, so {s.needsRate === 1 ? "it isn't" : "they aren't"} in the totals. Edit {s.needsRate === 1 ? "it" : "each"} and enter the rate to {cur} to include {s.needsRate === 1 ? "it" : "them"}. The original amounts are kept.
          </p>
        )}

        {expenses.length > 0 && (
          <>
            <section aria-labelledby="by-category">
              <h2 id="by-category" className="font-serif text-2xl">By category</h2>
              <ul className="mt-3 flex flex-col gap-3">
                {s.byCategory.filter((c) => c.estimated > 0 || c.actual > 0).map((c) => (
                  <li key={c.category}>
                    <p className="flex flex-wrap justify-between gap-x-3 text-sm"><span className="font-semibold">{c.category}</span><span>Spent {money(c.actual)} · Planned {money(c.estimated)}</span></p>
                    <Bar value={c.actual} max={maxCategory} label={`${c.category} spent ${money(c.actual)}`} />
                    <div className="mt-1 opacity-50"><Bar value={c.estimated} max={maxCategory} label={`${c.category} planned ${money(c.estimated)}`} /></div>
                  </li>
                ))}
              </ul>
            </section>
            {s.byDay.length > 0 && (
              <section aria-labelledby="by-day">
                <h2 id="by-day" className="font-serif text-2xl">Day by day</h2>
                <ul className="mt-3 flex flex-col gap-2">
                  {s.byDay.map((d) => (
                    <li key={d.date}>
                      <p className="flex justify-between text-sm"><span>{new Date(`${d.date}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</span><span className="font-semibold">{money(d.actual)}</span></p>
                      <Bar value={d.actual} max={maxDay} label={`${d.date} spent ${money(d.actual)}`} />
                    </li>
                  ))}
                </ul>
                {s.undated > 0 && <p className="mt-2 text-sm">Plus {money(s.undated)} with no date.</p>}
              </section>
            )}
          </>
        )}

        <section aria-labelledby="expenses">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="expenses" className="font-serif text-2xl">Expenses</h2>
            {!adding && !editing && <button className="rounded-full bg-(--primary) px-5 py-2 font-semibold text-(--on-primary)" onClick={() => setAdding(true)}>+ Add expense</button>}
          </div>
          {adding && <div className="mt-3"><ExpenseForm tripCurrency={cur} tripStart={trip.startDate} onSave={save} onCancel={() => setAdding(false)} /></div>}
          {editing && <div className="mt-3"><ExpenseForm key={editing.id} tripCurrency={cur} tripStart={trip.startDate} initial={editing} onSave={save} onCancel={() => setEditing(null)} /></div>}
          {expenses.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              <select aria-label="Filter by type" className={select} value={kindFilter} onChange={(e) => setKindFilter(e.target.value)}>
                <option value="">Planned and spent</option><option value="actual">Spent</option><option value="estimate">Planned</option>
              </select>
              <select aria-label="Filter by category" className={select} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                <option value="">All categories</option>{expenseCategories.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
          )}
          {!error && expenses.length === 0 && !adding && (
            <div className="mt-4 rounded-3xl bg-white p-8 text-center">
              <p aria-hidden className="text-4xl">💸</p>
              <p className="mt-2 font-serif text-2xl">No expenses yet</p>
              <p className="text-sm">Add what you plan to spend, then what you actually spend.</p>
            </div>
          )}
          {expenses.length > 0 && shown.length === 0 && <p className="mt-3">Nothing matches those filters.</p>}
          <ul className="mt-3 flex flex-col gap-3">
            {shown.map((e) => {
              const stale = e.convertedCurrency !== cur;
              return (
                <li key={e.id} className="rounded-2xl bg-white/70 p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <p className="font-semibold break-words">{e.title}</p>
                    <p className="font-semibold">{e.currency === cur ? money(e.amount) : `${formatMoney(e.amount, e.currency)}${stale ? "" : ` ≈ ${money(e.convertedAmount)}`}`}</p>
                  </div>
                  <p className="text-sm break-words">
                    {[e.kind === "estimate" ? "Planned" : "Spent", e.category, e.spentOn && new Date(`${e.spentOn}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" }), e.paymentMethod, e.paidBy && `by ${e.paidBy}`, e.shared && "shared"].filter(Boolean).join(" · ")}
                  </p>
                  {e.currency !== e.convertedCurrency && !stale && <p className="text-sm">Rate used: 1 {e.currency} = {e.rate} {e.convertedCurrency} ({e.rateSource === "auto" ? "live rate" : "typed in"})</p>}
                  {stale && <p className="text-sm font-semibold text-amber-900">Needs a rate to {cur} (saved as {e.convertedCurrency}).</p>}
                  {e.notes && <p className="text-sm break-words italic">{e.notes}</p>}
                  <div className="mt-2 flex flex-wrap gap-4 text-sm font-semibold">
                    {e.receiptUrl && <a href={e.receiptUrl} target="_blank" rel="noopener noreferrer" className="underline">Receipt</a>}
                    <button disabled={busy} className="underline" onClick={() => { setAdding(false); setEditing(e); }}>Edit</button>
                    <button disabled={busy} className="underline" onClick={() => void remove(e)}>Delete</button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </main>
    </div>
  );
}

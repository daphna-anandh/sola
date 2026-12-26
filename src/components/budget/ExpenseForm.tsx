"use client";

import { useState, type FormEvent } from "react";
import { fetchRate } from "@/app/actions/expenses";
import { compressToBlob } from "@/lib/image";
import { convert, currencies, expenseCategories, formatMoney, parseAmount, paymentMethods, type Expense } from "@/lib/budget";

const field = "mt-1 w-full rounded-xl border border-black/20 bg-white px-3 py-2 font-normal text-[#23414a]";

type Props = {
  tripCurrency: string;
  tripStart: string;
  initial?: Expense;
  onSave: (form: FormData) => Promise<string | undefined>;
  onCancel: () => void;
};

export function ExpenseForm({ tripCurrency, tripStart, initial, onSave, onCancel }: Props) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [kind, setKind] = useState<Expense["kind"]>(initial?.kind ?? "actual");
  const [category, setCategory] = useState<Expense["category"]>(initial?.category ?? "Food");
  const [amount, setAmount] = useState(initial ? String(initial.amount) : "");
  const [currency, setCurrency] = useState(initial?.currency ?? tripCurrency);
  const [rate, setRate] = useState(initial && initial.rateSource !== "same" ? String(initial.rate) : "");
  const [rateSource, setRateSource] = useState<"auto" | "manual">(initial?.rateSource === "auto" ? "auto" : "manual");
  const [rateNote, setRateNote] = useState("");
  const [spentOn, setSpentOn] = useState(initial?.spentOn ?? "");
  const [method, setMethod] = useState<Expense["paymentMethod"]>(initial?.paymentMethod ?? "");
  const [paidBy, setPaidBy] = useState(initial?.paidBy ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [shared, setShared] = useState(initial?.shared ?? false);
  const [receipt, setReceipt] = useState<Blob | null>(null);
  const [removeReceipt, setRemoveReceipt] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const foreign = currency !== tripCurrency;
  const amountValue = parseAmount(amount);
  const rateValue = Number(rate);
  const preview = amountValue && foreign && rateValue > 0 ? convert(amountValue, rateValue) : null;

  async function getRate(from: string) {
    setRateNote("Looking up today's rate…");
    try {
      const result = await fetchRate(from, tripCurrency);
      if (result.rate) {
        setRate(String(result.rate));
        setRateSource("auto");
        setRateNote(`Rate from ${result.date}. You can still change it.`);
      } else setRateNote(result.error ?? "");
    } catch {
      setRateNote("The live rate isn't available right now. Type a rate yourself.");
    }
  }

  function changeCurrency(next: string) {
    setCurrency(next);
    setRate("");
    setRateSource("manual");
    setRateNote("");
    if (next !== tripCurrency) void getRate(next);
  }

  async function chooseReceipt(file?: File) {
    if (!file) return;
    try {
      setReceipt(await compressToBlob(file, 1200));
      setRemoveReceipt(false);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't read that image.");
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return setError("Name the expense first.");
    if (!amountValue) return setError("Enter an amount like 1250 or 49.99.");
    if (foreign && !(rateValue > 0)) return setError(`Enter the rate (1 ${currency} = how many ${tripCurrency}).`);
    setPending(true);
    setError("");
    const form = new FormData();
    form.set("expense", JSON.stringify({
      ...(initial ? { id: initial.id } : {}), tripId: "", title, kind, category, amount: amountValue, currency,
      rate: foreign ? rateValue : 1, rateSource, spentOn, paymentMethod: method, paidBy, notes, shared,
    }));
    if (receipt) form.set("receipt", receipt, "receipt.jpg");
    if (removeReceipt) form.set("removeReceipt", "1");
    try {
      const message = await onSave(form);
      if (message) setError(message);
    } catch {
      setError("The expense couldn't be saved. Check your connection and retry.");
    }
    setPending(false);
  }

  return (
    <form onSubmit={submit} noValidate aria-busy={pending} className="grid grid-cols-2 gap-3 rounded-2xl bg-white/80 p-4">
      <div role="group" aria-label="Planned or spent" className="col-span-2 flex gap-2">
        {([["actual", "Spent"], ["estimate", "Planned"]] as const).map(([value, label]) => (
          <button key={value} type="button" aria-pressed={kind === value} onClick={() => setKind(value)}
            className="rounded-full border-2 border-(--primary) px-4 py-1.5 text-sm font-semibold aria-pressed:bg-(--primary) aria-pressed:text-(--on-primary)">{label}</button>
        ))}
      </div>
      <label className="col-span-2 font-semibold">What for
        <input className={field} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label className="font-semibold">Amount
        <input className={field} inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </label>
      <label className="font-semibold">Currency
        <select className={field} value={currency} onChange={(e) => changeCurrency(e.target.value)}>
          {currencies.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      {foreign && (
        <div className="col-span-2 rounded-xl bg-black/5 p-3">
          <label className="font-semibold">Rate: 1 {currency} = how many {tripCurrency}
            <input className={field} inputMode="decimal" value={rate} onChange={(e) => { setRate(e.target.value); setRateSource("manual"); }} />
          </label>
          <button type="button" className="mt-1 text-sm underline" onClick={() => void getRate(currency)}>Use today&apos;s rate</button>
          {rateNote && <p role="status" className="text-sm">{rateNote}</p>}
          {preview !== null && <p className="mt-1 text-sm font-semibold">= {formatMoney(preview, tripCurrency)}. The rate is saved with the expense.</p>}
        </div>
      )}
      <label className="font-semibold">Category
        <select className={field} value={category} onChange={(e) => setCategory(e.target.value as Expense["category"])}>
          {expenseCategories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label className="font-semibold">Date
        <input type="date" className={field} value={spentOn} min={kind === "actual" ? undefined : tripStart} onChange={(e) => setSpentOn(e.target.value)} />
      </label>
      <label className="font-semibold">Paid with
        <select className={field} value={method} onChange={(e) => setMethod(e.target.value as Expense["paymentMethod"])}>
          {paymentMethods.map((m) => <option key={m} value={m}>{m || "Not set"}</option>)}
        </select>
      </label>
      <label className="font-semibold">Paid by
        <input className={field} maxLength={60} value={paidBy} onChange={(e) => setPaidBy(e.target.value)} />
      </label>
      <label className="col-span-2 font-semibold">Notes
        <input className={field} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      <label className="col-span-2 flex items-center gap-2"><input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} /> Shared with the group</label>
      <div className="col-span-2">
        <p className="font-semibold">Receipt (photo)</p>
        <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Upload a receipt" className="mt-1 block max-w-full" onChange={(e) => void chooseReceipt(e.target.files?.[0])} />
        {initial?.receiptUrl && !receipt && !removeReceipt && (
          <p className="mt-1 text-sm"><a href={initial.receiptUrl} target="_blank" rel="noopener noreferrer" className="underline">Current receipt</a>{" "}
            <button type="button" className="underline" onClick={() => setRemoveReceipt(true)}>Remove</button></p>
        )}
      </div>
      {error && <p role="alert" className="col-span-2 text-red-800">{error}</p>}
      <div className="col-span-2 flex gap-4">
        <button type="submit" disabled={pending} className="rounded-full bg-(--primary) px-5 py-2 font-semibold text-(--on-primary) disabled:opacity-50">
          {pending ? "Saving…" : initial ? "Save changes" : "Add expense"}
        </button>
        <button type="button" className="underline" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

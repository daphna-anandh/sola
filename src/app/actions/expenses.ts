"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { convert, currencies, expenseCategories, expenseSchema, paymentMethods, type Expense } from "@/lib/budget";

const BUCKET = "receipts";
const row = z.object({
  id: z.uuid(), title: z.string(), kind: z.enum(["estimate", "actual"]), category: z.enum(expenseCategories),
  amount: z.coerce.number(), currency: z.string(), rate: z.coerce.number(), rate_source: z.enum(["same", "auto", "manual"]),
  rate_at: z.string(), converted_amount: z.coerce.number(), converted_currency: z.string(), spent_on: z.string().nullable(),
  payment_method: z.enum(paymentMethods), paid_by: z.string(), notes: z.string(), shared: z.boolean(), receipt_path: z.string(),
});

async function context() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  return typeof userId === "string" ? { supabase, userId } : null;
}
const signIn = { error: "Please log in again." } as const;
const fail = (what: string, code?: string) => {
  if (code) console.error(what, code);
  return { error: `${what}. Please retry.` };
};

export async function listExpenses(tripId: unknown): Promise<{ expenses: Expense[]; error?: string }> {
  const ctx = await context();
  const trip = z.uuid().safeParse(tripId);
  if (!ctx || !trip.success) return { expenses: [], error: signIn.error };
  const { data, error } = await ctx.supabase.from("expenses")
    .select("id,title,kind,category,amount,currency,rate,rate_source,rate_at,converted_amount,converted_currency,spent_on,payment_method,paid_by,notes,shared,receipt_path")
    .eq("trip_id", trip.data).order("spent_on", { ascending: false, nullsFirst: true }).order("created_at", { ascending: false });
  const parsed = z.array(row).safeParse(data);
  if (error || !parsed.success) return { expenses: [], error: fail("Your expenses couldn't be loaded", error?.code).error };

  const paths = parsed.data.map((r) => r.receipt_path).filter(Boolean);
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await ctx.supabase.storage.from(BUCKET).createSignedUrls(paths, 3600);
    signed?.forEach((s) => s.path && s.signedUrl && urls.set(s.path, s.signedUrl));
  }
  return {
    expenses: parsed.data.map((r) => ({
      id: r.id, title: r.title, kind: r.kind, category: r.category, amount: r.amount, currency: r.currency, rate: r.rate,
      rateSource: r.rate_source, rateAt: r.rate_at, convertedAmount: r.converted_amount, convertedCurrency: r.converted_currency,
      spentOn: r.spent_on ?? "", paymentMethod: r.payment_method, paidBy: r.paid_by, notes: r.notes, shared: r.shared,
      receiptUrl: urls.get(r.receipt_path) ?? "",
    })),
  };
}

/** Today's rate for 1 unit of `from` in `to`, from the free Frankfurter service (European Central Bank rates). */
export async function fetchRate(from: unknown, to: unknown): Promise<{ rate?: number; date?: string; error?: string }> {
  const ctx = await context();
  const codes = z.object({ f: z.enum(currencies), t: z.enum(currencies) }).safeParse({ f: from, t: to });
  if (!ctx) return signIn;
  if (!codes.success) return { error: "That currency isn't supported." };
  if (codes.data.f === codes.data.t) return { rate: 1, date: new Date().toISOString().slice(0, 10) };
  const manual = "The live rate isn't available right now. Type a rate yourself.";
  try {
    const base = process.env.FX_API_BASE ?? "https://api.frankfurter.dev";
    const res = await fetch(`${base}/v1/latest?base=${codes.data.f}&symbols=${codes.data.t}`, { signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!res.ok) return { error: manual };
    const body = z.object({ date: z.string(), rates: z.record(z.string(), z.number().positive()) }).safeParse(await res.json());
    const rate = body.success ? body.data.rates[codes.data.t] : undefined;
    return rate ? { rate, date: body.data!.date } : { error: manual };
  } catch {
    return { error: manual };
  }
}

/** FormData: "expense" (JSON), optional "receipt" (a compressed JPEG), optional "removeReceipt". */
export async function saveExpense(form: FormData): Promise<{ error?: string }> {
  const ctx = await context();
  if (!ctx) return signIn;
  let raw: unknown;
  try { raw = JSON.parse(String(form.get("expense"))); } catch { return { error: "That expense is invalid." }; }
  const parsed = expenseSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const e = parsed.data;

  const { data: trip } = await ctx.supabase.from("trips").select("currency").eq("id", e.tripId).maybeSingle();
  if (!trip) return { error: "That trip couldn't be found." };
  // The server decides the conversion, so a wrong rate can't be smuggled in as "same currency".
  const same = e.currency === trip.currency;
  const rate = same ? 1 : e.rate;
  const fields = {
    title: e.title, kind: e.kind, category: e.category, amount: e.amount, currency: e.currency,
    rate, rate_source: same ? "same" : e.rateSource, rate_at: new Date().toISOString(),
    converted_amount: convert(e.amount, rate), converted_currency: trip.currency,
    spent_on: e.spentOn || null, payment_method: e.paymentMethod, paid_by: e.paidBy, notes: e.notes, shared: e.shared,
  };

  const receipt = form.get("receipt");
  const hasReceipt = receipt instanceof File && receipt.size > 0;
  if (hasReceipt && (receipt.type !== "image/jpeg" || receipt.size > 2 * 1024 * 1024)) return { error: "Receipts must be JPEG and under 2 MB." };
  let newPath = "";
  if (hasReceipt) {
    newPath = `${ctx.userId}/${crypto.randomUUID()}.jpg`;
    const { error } = await ctx.supabase.storage.from(BUCKET).upload(newPath, receipt, { contentType: "image/jpeg" });
    if (error) return fail("The receipt couldn't be uploaded");
  }

  let oldPath = "";
  let failure: { error: string } | null = null;
  if (e.id) {
    const { data: existing } = await ctx.supabase.from("expenses").select("receipt_path").eq("id", e.id).eq("trip_id", e.tripId).maybeSingle();
    if (!existing) failure = { error: "That expense no longer exists." };
    else {
      const drop = form.get("removeReceipt") === "1";
      const { error } = await ctx.supabase.from("expenses")
        .update({ ...fields, ...(newPath ? { receipt_path: newPath } : drop ? { receipt_path: "" } : {}) }).eq("id", e.id);
      if (error) failure = fail("The expense couldn't be saved", error.code);
      else if (newPath || drop) oldPath = existing.receipt_path;
    }
  } else {
    const { error } = await ctx.supabase.from("expenses").insert({ ...fields, trip_id: e.tripId, created_by: ctx.userId, receipt_path: newPath });
    if (error) failure = fail("The expense couldn't be saved", error.code);
  }

  if (failure) {
    if (newPath) await ctx.supabase.storage.from(BUCKET).remove([newPath]);
    return failure;
  }
  if (oldPath && oldPath.startsWith(`${ctx.userId}/`)) await ctx.supabase.storage.from(BUCKET).remove([oldPath]);
  return {};
}

export async function deleteExpense(id: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  const parsed = z.uuid().safeParse(id);
  if (!ctx || !parsed.success) return signIn;
  const { data, error } = await ctx.supabase.from("expenses").delete().eq("id", parsed.data).select("receipt_path").maybeSingle();
  if (error) return fail("The expense couldn't be deleted", error.code);
  if (data?.receipt_path?.startsWith(`${ctx.userId}/`)) await ctx.supabase.storage.from(BUCKET).remove([data.receipt_path]);
  return {};
}

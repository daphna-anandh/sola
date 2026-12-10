"use client";

import { useState } from "react";
import { logPackingReview } from "@/app/actions/ai";
import {
  packingAIResponseSchema,
  packingPreferenceOptions,
  packingSuggestionSchema,
  type PackingAISuggestion,
} from "@/lib/ai/packing";
import type { Activity } from "@/types/activity";
import { packingCategories, type PackingItem } from "@/types/packing";

type Preference = (typeof packingPreferenceOptions)[number]["value"];
type Draft = Omit<PackingItem, "id" | "packed">;
type ReviewSuggestion = PackingAISuggestion & {
  selected: boolean;
  original: PackingAISuggestion;
};

type Props = {
  tripId: string;
  durationDays: number;
  activityCategories: Activity["category"][];
  onAdd: (items: Draft[]) => boolean | Promise<boolean>;
};

const fieldClass = "mt-1 w-full rounded-xl border border-black/20 bg-white px-3 py-2 text-[#23414a]";

export function AIPackingSuggestions({
  tripId,
  durationDays,
  activityCategories,
  onAdd,
}: Props) {
  const [preferences, setPreferences] = useState<Preference[]>([]);
  const [consent, setConsent] = useState(false);
  const [suggestions, setSuggestions] = useState<ReviewSuggestion[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function togglePreference(value: Preference) {
    setPreferences((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    );
  }

  async function generate() {
    setPending(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch("/api/ai/packing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tripId,
          durationDays,
          activityCategories,
          preferences,
        }),
      });

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        setError("The AI service returned an unreadable response. Retry or use starter suggestions.");
        return;
      }

      if (!response.ok) {
        const message =
          typeof payload === "object" &&
          payload !== null &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : "AI suggestions couldn't be generated. Retry or use starter suggestions.";
        setError(message);
        return;
      }

      const parsed = packingAIResponseSchema.safeParse(payload);
      if (!parsed.success) {
        setError("The AI response didn't match the packing-list format. Retry or use starter suggestions.");
        return;
      }

      setSuggestions(
        parsed.data.suggestions.map((suggestion) => ({
          ...suggestion,
          selected: true,
          original: suggestion,
        })),
      );
    } catch {
      setError("Couldn't reach the AI service. Check your connection, retry, or use starter suggestions.");
    } finally {
      setPending(false);
    }
  }

  function updateSuggestion(index: number, patch: Partial<ReviewSuggestion>) {
    setSuggestions((current) =>
      current.map((suggestion, itemIndex) =>
        itemIndex === index ? { ...suggestion, ...patch } : suggestion,
      ),
    );
  }

  async function applySuggestions() {
    const selected = suggestions.filter((suggestion) => suggestion.selected);
    if (!selected.length) {
      setError("Select at least one suggestion to add.");
      return;
    }

    const validated = selected.map((suggestion) =>
      packingSuggestionSchema.safeParse({
        name: suggestion.name,
        category: suggestion.category,
        quantity: suggestion.quantity,
        notes: suggestion.notes,
        important: suggestion.important,
        reason: suggestion.reason,
      }),
    );
    if (validated.some((result) => !result.success)) {
      setError("Fix each selected item's name and quantity before adding it.");
      return;
    }

    const drafts = validated.flatMap((result) =>
      result.success
        ? [{
            name: result.data.name,
            category: result.data.category,
            quantity: result.data.quantity,
            notes: result.data.notes,
            important: result.data.important,
          }]
        : [],
    );
    const editedCount = selected.filter((suggestion) =>
      suggestion.name !== suggestion.original.name ||
      suggestion.category !== suggestion.original.category ||
      suggestion.quantity !== suggestion.original.quantity ||
      suggestion.notes !== suggestion.original.notes ||
      suggestion.important !== suggestion.original.important,
    ).length;

    setPending(true);
    setError("");
    try {
      const logged = await logPackingReview({
        tripId,
        action: "accepted",
        itemCount: drafts.length,
        editedCount,
      });
      if (logged.error) {
        setError(logged.error);
        return;
      }

      if (!await onAdd(drafts)) return;
      setSuggestions([]);
      setNotice(`Added ${drafts.length} reviewed ${drafts.length === 1 ? "suggestion" : "suggestions"} to the list.`);
    } catch {
      setError("AI review history couldn't be saved. Nothing was changed.");
    } finally {
      setPending(false);
    }
  }

  async function discardSuggestions() {
    setPending(true);
    setError("");
    try {
      const logged = await logPackingReview({
        tripId,
        action: "dismissed",
        itemCount: suggestions.length,
        editedCount: 0,
      });
      if (logged.error) {
        setError(logged.error);
        return;
      }

      setSuggestions([]);
      setNotice("Suggestions dismissed. Nothing was added.");
    } catch {
      setError("AI review history couldn't be saved. The suggestions are still available.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="rounded-3xl border border-black/10 bg-white/70 p-5">
      <h2 className="font-serif text-2xl">AI packing ideas</h2>
      <p className="mt-1 text-sm">Up to 5 requests per account each hour. You review every suggestion before it is saved.</p>

      <aside className="mt-4 rounded-2xl bg-white p-4 text-sm">
        <p className="font-semibold">What goes to OpenAI</p>
        <p className="mt-1">
          Only trip length, broad activity categories, and the preferences you select below. SOLA does not send your
          destination, activity names, notes, addresses, bookings, documents, or payment details. OpenAI says API
          content is not used for training by default, but prompts and responses may be kept in abuse-monitoring logs
          for up to 30 days. API usage may incur charges.
        </p>
      </aside>

      <fieldset className="mt-4">
        <legend className="font-semibold">Packing preferences (optional)</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {packingPreferenceOptions.map((option) => (
            <label key={option.value} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={preferences.includes(option.value)}
                onChange={() => togglePreference(option.value)}
              />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="mt-4 flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
          className="mt-1"
        />
        <span>I understand this trip context will be sent to OpenAI to generate suggestions.</span>
      </label>

      <button
        type="button"
        onClick={generate}
        disabled={!consent || pending || suggestions.length > 0}
        className="mt-4 rounded-full bg-(--primary) px-5 py-2 font-semibold text-(--on-primary) disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? "Creating ideas…" : error ? "Retry AI suggestions" : "Suggest with AI"}
      </button>

      {error && <p role="alert" className="mt-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="mt-3 text-sm">{notice}</p>}

      {suggestions.length > 0 && (
        <div className="mt-5">
          <p className="mb-3 text-sm">Edit or uncheck anything you don&apos;t want. Nothing is saved yet.</p>
          <ul className="flex flex-col gap-3">
            {suggestions.map((suggestion, index) => (
              <li key={`${suggestion.name}-${index}`} className="rounded-2xl bg-white p-4">
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={suggestion.selected}
                    onChange={(event) => updateSuggestion(index, { selected: event.target.checked })}
                    aria-label={`Select ${suggestion.name}`}
                  />
                  Include this suggestion
                </label>
                <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_10rem_6rem]">
                  <label className="text-sm font-semibold">
                    Item
                    <input
                      className={fieldClass}
                      maxLength={80}
                      value={suggestion.name}
                      onChange={(event) => updateSuggestion(index, { name: event.target.value })}
                    />
                  </label>
                  <label className="text-sm font-semibold">
                    Category
                    <select
                      className={fieldClass}
                      value={suggestion.category}
                      onChange={(event) =>
                        updateSuggestion(index, {
                          category: event.target.value as PackingAISuggestion["category"],
                        })
                      }
                    >
                      {packingCategories.map((category) => <option key={category}>{category}</option>)}
                    </select>
                  </label>
                  <label className="text-sm font-semibold">
                    Quantity
                    <input
                      className={fieldClass}
                      type="number"
                      min={1}
                      max={20}
                      step={1}
                      value={suggestion.quantity}
                      onChange={(event) =>
                        updateSuggestion(index, {
                          quantity: event.target.value === "" ? 0 : Number(event.target.value),
                        })
                      }
                    />
                  </label>
                  <label className="text-sm font-semibold sm:col-span-2">
                    Notes
                    <input
                      className={fieldClass}
                      maxLength={180}
                      value={suggestion.notes}
                      onChange={(event) => updateSuggestion(index, { notes: event.target.value })}
                    />
                  </label>
                  <label className="flex items-center gap-2 text-sm font-semibold">
                    <input
                      type="checkbox"
                      checked={suggestion.important}
                      onChange={(event) => updateSuggestion(index, { important: event.target.checked })}
                    />
                    Important
                  </label>
                </div>
                <p className="mt-2 text-sm italic">Why: {suggestion.reason}</p>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={applySuggestions}
              disabled={pending || !suggestions.some((suggestion) => suggestion.selected)}
              className="rounded-full bg-(--primary) px-5 py-2 font-semibold text-(--on-primary) disabled:opacity-50"
            >
              Add selected to packing list
            </button>
            <button
              type="button"
              onClick={discardSuggestions}
              disabled={pending}
              className="px-3 py-2 font-semibold underline disabled:opacity-50"
            >
              Discard suggestions
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

import type { Invoice, LineItem, Receipt } from "./types";

export const CURRENCIES: Record<string, { symbol: string; label: string }> = {
  NGN: { symbol: "₦", label: "Nigerian Naira" },
  USD: { symbol: "$", label: "US Dollar" },
};

export function currencySymbol(code: string) {
  return CURRENCIES[code]?.symbol ?? code + " ";
}

/**
 * Documents render on the server and hydrate on the client, so formatting must
 * be pinned to one locale. Left to the runtime default, Node would produce
 * "4,020.50 / Sep 15, 2026" while a German or British browser produced
 * "4.020,50 / 15. Sept. 2026" — a hydration mismatch on every invoice.
 */
const LOCALE = "en-US";

// Constructing an `Intl` formatter is expensive relative to using one, and a
// long invoice formats every rate, line total and date. Build each once.
const moneyFormatter = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const countFormatter = new Intl.NumberFormat(LOCALE);

const dateFormatter = new Intl.DateTimeFormat(LOCALE, {
  year: "numeric",
  month: "short",
  day: "numeric",
});

export function money(amount: number, currency = "USD") {
  const value = Number.isFinite(amount) ? amount : 0;
  return `${currencySymbol(currency)}${moneyFormatter.format(value)}`;
}

/** Whole-number formatting that matches `money`'s locale. */
export function count(value: number) {
  return countFormatter.format(Math.round(value));
}

export function lineTotal(item: LineItem) {
  return (Number(item.quantity) || 0) * (Number(item.rate) || 0);
}

export function subtotal(items: LineItem[]) {
  return items.reduce((sum, it) => sum + lineTotal(it), 0);
}

export function totals(inv: Pick<Invoice, "items" | "taxRate" | "discount">) {
  const sub = subtotal(inv.items);
  const discount = Number(inv.discount) || 0;
  const taxed = Math.max(sub - discount, 0);
  const tax = taxed * ((Number(inv.taxRate) || 0) / 100);
  const total = taxed + tax;
  return { sub, discount, tax, total };
}

/** Rounds to whole cents, so float sums like 0.1 + 0.2 settle a balance exactly. */
export function roundMoney(amount: number) {
  return Math.round((Number(amount) || 0) * 100) / 100;
}

/**
 * What an invoice has collected so far. Payments live on receipts, so the
 * amount paid is always derived from them rather than stored twice.
 */
export function paymentProgress(
  inv: Pick<Invoice, "id" | "items" | "taxRate" | "discount">,
  receipts: Pick<Receipt, "invoiceId" | "amount">[],
) {
  const total = roundMoney(totals(inv).total);
  const paid = roundMoney(
    receipts.reduce((sum, r) => (r.invoiceId === inv.id ? sum + r.amount : sum), 0),
  );
  return { total, paid, balance: Math.max(roundMoney(total - paid), 0) };
}

/** A receipt for less than what was owed. Legacy receipts were all in full. */
export function isPartialReceipt(rc: Pick<Receipt, "balanceDue">) {
  return (rc.balanceDue ?? 0) > 0;
}

export function formatDate(iso: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return dateFormatter.format(d);
}

const dateTimeFormatter = new Intl.DateTimeFormat(LOCALE, {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/**
 * Date and time of day, in the viewer's time zone. Because the zone differs
 * between server and browser, render this through `<Timestamp>`, which only
 * shows the time once it is running in the browser.
 */
export function formatDateTime(iso: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return dateTimeFormatter.format(d);
}

/** Case-insensitive match of a query against any of the given fields. */
export function matchesQuery(query: string, fields: (string | undefined)[]) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return fields.some((f) => f?.toLowerCase().includes(q));
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysISO(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function uid() {
  return (
    Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
  ).toUpperCase();
}

/** The `PREFIX-YYYY-` stem that this year's document numbers share. */
export function numberPrefix(prefix: string, year = new Date().getFullYear()) {
  return `${prefix}-${year}-`;
}

/**
 * The next number in the `PREFIX-YYYY-NNNN` series.
 *
 * Only the counters from the current year are considered, so a hand-edited
 * number from a previous year cannot drag the sequence along with it.
 */
export function nextNumber(prefix: string, existing: string[]) {
  const year = new Date().getFullYear();
  const stem = numberPrefix(prefix, year);
  const max = existing.reduce((highest, candidate) => {
    if (!candidate.startsWith(stem)) return highest;
    const parsed = parseInt(candidate.slice(stem.length), 10);
    return Number.isFinite(parsed) && parsed > highest ? parsed : highest;
  }, 0);
  return `${stem}${String(max + 1).padStart(4, "0")}`;
}

/**
 * Where to fetch the business logo. The URL carries the content version, so the
 * browser can cache the bytes indefinitely and still pick up a new upload the
 * moment it is saved. Returns undefined when no logo is set.
 */
export function logoUrl(logoVersion?: string): string | undefined {
  return logoVersion ? `/api/logo?v=${encodeURIComponent(logoVersion)}` : undefined;
}

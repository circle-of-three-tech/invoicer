"use client";

import { useSyncExternalStore } from "react";
import { formatDate, formatDateTime } from "@/lib/format";
import type { InvoiceStatus } from "@/lib/types";

export function StatusPill({ status }: { status: InvoiceStatus }) {
  const map: Record<InvoiceStatus, { label: string; dot: string; cls: string }> = {
    draft: {
      label: "Draft",
      dot: "#a7abce",
      cls: "text-fg-muted bg-black/5 border-black/10",
    },
    sent: {
      label: "Sent",
      dot: "#d99a15",
      cls: "text-[#b7791f] bg-[#d99a15]/10 border-[#d99a15]/30",
    },
    partial: {
      label: "Part paid",
      dot: "#3b82f6",
      cls: "text-[#2563eb] bg-[#3b82f6]/10 border-[#3b82f6]/30",
    },
    paid: {
      label: "Paid",
      dot: "#12a366",
      cls: "text-[#0f9d63] bg-[#12a366]/10 border-[#12a366]/30",
    },
  };
  const s = map[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${s.cls}`}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ background: s.dot }}
      />
      {s.label}
    </span>
  );
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-fg-dim">
        {label}
      </span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-fg-dim">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-xl border border-black/10 bg-black/[0.03] px-3.5 py-2.5 text-sm text-fg outline-none transition placeholder:text-fg-dim focus:border-iris/60 focus:bg-black/[0.05] focus:ring-2 focus:ring-iris/20";

const subscribeNoop = () => () => {};

/**
 * A creation/payment timestamp. The server renders the date alone; the time of
 * day appears once hydrated, so it is in the viewer's own time zone without a
 * hydration mismatch.
 */
export function Timestamp({ iso, className }: { iso: string; className?: string }) {
  const hydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  return (
    <time dateTime={iso} title={iso} className={className}>
      {hydrated ? formatDateTime(iso) : formatDate(iso)}
    </time>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative w-full sm:w-64">
      <svg
        aria-hidden
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-dim"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" />
      </svg>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full rounded-xl border border-black/10 bg-black/[0.03] py-2 pl-9 pr-3 text-sm text-fg outline-none transition placeholder:text-fg-dim focus:border-iris/60"
      />
    </div>
  );
}

export function SortSelect<K extends string>({
  value,
  onChange,
  options,
}: {
  value: K;
  onChange: (v: K) => void;
  options: Record<K, string>;
}) {
  return (
    <label className="flex shrink-0 items-center gap-2 text-xs text-fg-dim">
      Sort
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as K)}
        className="rounded-xl border border-black/10 bg-black/[0.03] px-3 py-2 text-sm text-fg outline-none transition focus:border-iris/60"
      >
        {(Object.keys(options) as K[]).map((k) => (
          <option key={k} value={k}>
            {options[k]}
          </option>
        ))}
      </select>
    </label>
  );
}

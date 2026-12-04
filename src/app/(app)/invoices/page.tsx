"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useStore } from "@/lib/store";
import { formatDate, matchesQuery, money, totals } from "@/lib/format";
import { SearchInput, SortSelect, StatusPill, Timestamp } from "@/components/ui";
import { Reveal } from "@/components/motion";
import type { Invoice, InvoiceStatus } from "@/lib/types";

const FILTERS: (InvoiceStatus | "all")[] = ["all", "draft", "sent", "partial", "paid"];

const SORTS = {
  newest: "Newest first",
  oldest: "Oldest first",
  due: "Due date (soonest)",
  amountDesc: "Amount (high → low)",
  amountAsc: "Amount (low → high)",
  client: "Client (A → Z)",
  number: "Number",
} as const;
type SortKey = keyof typeof SORTS;

type Row = { inv: Invoice; total: number };

const COMPARE: Record<SortKey, (a: Row, b: Row) => number> = {
  newest: (a, b) => b.inv.createdAt.localeCompare(a.inv.createdAt),
  oldest: (a, b) => a.inv.createdAt.localeCompare(b.inv.createdAt),
  due: (a, b) => a.inv.dueDate.localeCompare(b.inv.dueDate),
  amountDesc: (a, b) => b.total - a.total,
  amountAsc: (a, b) => a.total - b.total,
  client: (a, b) =>
    a.inv.to.name.localeCompare(b.inv.to.name, undefined, { sensitivity: "base" }),
  number: (a, b) => a.inv.number.localeCompare(b.inv.number, undefined, { numeric: true }),
};

export default function InvoicesPage() {
  const { invoices } = useStore();
  const [filter, setFilter] = useState<InvoiceStatus | "all">("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortKey>("newest");

  const rows = useMemo(() => {
    return invoices
      .filter(
        (i) =>
          (filter === "all" || i.status === filter) &&
          matchesQuery(q, [i.number, i.to.name, i.to.email, i.notes]),
      )
      .map((inv) => ({ inv, total: totals(inv).total }))
      .sort(COMPARE[sort]);
  }, [invoices, filter, q, sort]);

  return (
    <div className="mx-auto max-w-6xl">
      <Reveal>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-fg sm:text-3xl">Invoices</h1>
            <p className="mt-1 text-sm text-fg-muted">
              {invoices.length} total · manage, view, and collect.
            </p>
          </div>
          <Link
            href="/invoices/new"
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition tri-bg hover:opacity-90 glow"
          >
            + New Invoice
          </Link>
        </div>
      </Reveal>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1.5 rounded-xl border border-black/[0.07] bg-black/[0.02] p-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className="relative rounded-lg px-3.5 py-1.5 text-xs font-medium capitalize transition"
            >
              {filter === f && (
                <motion.span
                  layoutId="inv-filter"
                  className="absolute inset-0 rounded-lg bg-black/10"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                />
              )}
              <span className={`relative z-10 ${filter === f ? "text-fg" : "text-fg-dim"}`}>
                {f}
              </span>
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <SearchInput value={q} onChange={setQ} placeholder="Search client, email or number…" />
          <SortSelect value={sort} onChange={setSort} options={SORTS} />
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-3xl border border-black/[0.07] py-16 text-center glass">
          <p className="text-sm text-fg-dim">No invoices match.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-black/[0.07] glass">
          <div className="hidden grid-cols-[1.4fr_1fr_1.2fr_0.9fr_0.9fr_auto] gap-4 border-b border-black/[0.06] px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-fg-dim sm:grid">
            <div>Client</div>
            <div>Number</div>
            <div>Created</div>
            <div>Due</div>
            <div className="text-right">Total</div>
            <div className="text-right">Status</div>
          </div>
          <AnimatePresence initial={false}>
            {rows.map(({ inv, total }, i) => (
              <motion.div
                key={inv.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ delay: Math.min(i * 0.03, 0.3) }}
              >
                <Link
                  href={`/invoices/${inv.id}`}
                  className="grid grid-cols-2 gap-2 border-b border-black/[0.05] px-5 py-4 transition hover:bg-black/[0.03] sm:grid-cols-[1.4fr_1fr_1.2fr_0.9fr_0.9fr_auto] sm:items-center sm:gap-4"
                >
                  <div className="col-span-2 sm:col-span-1">
                    <div className="text-sm font-medium text-fg">
                      {inv.to.name || "Untitled client"}
                    </div>
                    <div className="text-[11px] text-fg-dim sm:hidden">
                      {inv.number} · <Timestamp iso={inv.createdAt} />
                    </div>
                  </div>
                  <div className="hidden font-mono text-xs text-fg-muted sm:block">
                    {inv.number}
                  </div>
                  <Timestamp
                    iso={inv.createdAt}
                    className="hidden text-xs text-fg-muted sm:block"
                  />
                  <div className="hidden text-xs text-fg-muted sm:block">
                    {formatDate(inv.dueDate)}
                  </div>
                  <div className="font-mono text-sm font-semibold text-fg sm:text-right">
                    {money(total, inv.currency)}
                  </div>
                  <div className="flex justify-end">
                    <StatusPill status={inv.status} />
                  </div>
                </Link>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

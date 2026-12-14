'use client';

import { useState } from 'react';
import useFetch from '@/hooks/useFetch';
import DateRange from '@/components/DateRange';
import { Loading, ErrorState } from '@/components/StateView';
import { rp } from '@/lib/format';
import { getProfitLoss, inDateRange, sumBy } from '@/lib/calc';

export default function FinancePage() {
  const reports = useFetch('/data/reports.json');
  const expenses = useFetch('/data/expenses.json');
  const payments = useFetch('/data/payments.json');
  const [from, setFrom] = useState('2026-10-01');
  const [to, setTo] = useState('2026-10-31');

  const ready = reports.data && expenses.data && payments.data;
  const loading = reports.loading || expenses.loading || payments.loading;
  const failed = [reports, expenses, payments].find((r) => r.error);

  const sales = (reports.data?.salesDaily ?? []).filter((d) => inDateRange(d.date, from, to));
  const periodExpenses = (expenses.data ?? []).filter((e) => inDateRange(e.date, from, to));
  const periodPayments = (payments.data ?? []).filter((p) => inDateRange(p.createdAt, from, to));
  const pl = getProfitLoss(sales, periodExpenses);
  const cash = sumBy(periodPayments.filter((p) => p.method === 'CASH'), 'amount');
  const nonCash = sumBy(periodPayments.filter((p) => p.method !== 'CASH'), 'amount');

  const cards = [
    { label: 'Pendapatan', value: pl.revenue },
    { label: 'HPP', value: pl.cogs },
    { label: 'Laba kotor', value: pl.grossProfit },
    { label: 'Beban', value: pl.totalExpenses },
    { label: 'Laba bersih', value: pl.netProfit },
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Ringkasan Keuangan</h1>
          <p className="muted">Pendapatan, HPP, beban, dan posisi kas</p>
        </div>
      </div>

      <div className="toolbar">
        <DateRange
          from={from}
          to={to}
          onChange={(newFrom, newTo) => {
            setFrom(newFrom);
            setTo(newTo);
          }}
        />
      </div>

      {loading && <Loading rows={3} />}
      {failed && <ErrorState message={failed.error} onRetry={failed.retry} />}
      {ready && (
        <>
          <section className="kpi-grid" aria-label="Laba rugi periode">
            {cards.map((c) => (
              <article key={c.label} className="card">
                <p className="kpi-label">{c.label}</p>
                <p className={`kpi-value ${c.value < 0 ? 'text-danger' : ''}`}>{rp(c.value)}</p>
              </article>
            ))}
          </section>

          <div className="grid-2">
            <section className="card" aria-labelledby="cash-title">
              <h2 id="cash-title">Posisi kas dari transaksi</h2>
              <p className="row-between">
                <span className="muted">Kas tunai (1101)</span>
                <span className="strong">{rp(cash)}</span>
              </p>
              <p className="row-between">
                <span className="muted">Kas non-tunai (1102)</span>
                <span className="strong">{rp(nonCash)}</span>
              </p>
              <p className="muted small">Dihitung dari pembayaran yang tercatat pada periode ini.</p>
            </section>

            <section className="card" aria-labelledby="expense-title">
              <h2 id="expense-title">Beban per kategori</h2>
              {periodExpenses.length === 0 ? (
                <p className="muted">Tidak ada pengeluaran pada periode ini.</p>
              ) : (
                <ul className="list">
                  {[...new Set(periodExpenses.map((e) => e.category))].map((category) => (
                    <li key={category}>
                      <span>{category}</span>
                      <span>{rp(sumBy(periodExpenses.filter((e) => e.category === category), 'amount'))}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
}

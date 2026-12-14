'use client';

import { useState } from 'react';
import useFetch from '@/hooks/useFetch';
import { Loading, ErrorState, EmptyState } from '@/components/StateView';
import { rp, tglJam } from '@/lib/format';
import { inDateRange, sumBy } from '@/lib/calc';
import { PAYMENT_METHODS } from '@/constants/status';

export default function TransactionsPage() {
  const { data: payments, loading, error, retry } = useFetch('/data/payments.json');
  const [date, setDate] = useState('');
  const [method, setMethod] = useState('ALL');
  const [cashier, setCashier] = useState('ALL');

  const cashiers = [...new Set((payments ?? []).map((p) => p.cashier))];
  const filtered = (payments ?? []).filter(
    (p) =>
      inDateRange(p.createdAt, date, date) &&
      (method === 'ALL' || p.method === method) &&
      (cashier === 'ALL' || p.cashier === cashier)
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Transaksi</h1>
          <p className="muted">Pembayaran yang dicatat kasir</p>
        </div>
      </div>

      {payments && (
        <section className="kpi-grid kpi-grid-4" aria-label="Total per metode bayar">
          {Object.entries(PAYMENT_METHODS).map(([code, label]) => (
            <article key={code} className="card">
              <p className="kpi-label">{label}</p>
              <p className="kpi-value">{rp(sumBy(filtered.filter((p) => p.method === code), 'amount'))}</p>
            </article>
          ))}
        </section>
      )}

      <section className="card">
        <div className="toolbar">
          <div className="field">
            <label htmlFor="date">Tanggal</label>
            <input id="date" type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="method">Metode bayar</label>
            <select id="method" className="input" value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="ALL">Semua</option>
              {Object.entries(PAYMENT_METHODS).map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="cashier">Kasir</label>
            <select id="cashier" className="input" value={cashier} onChange={(e) => setCashier(e.target.value)}>
              <option value="ALL">Semua</option>
              {cashiers.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>
        </div>

        {loading && <Loading />}
        {error && <ErrorState message={error} onRetry={retry} />}
        {payments && filtered.length === 0 && (
          <EmptyState title="Belum ada transaksi">
            <p className="muted">Tidak ada pembayaran untuk filter ini.</p>
          </EmptyState>
        )}
        {filtered.length > 0 && (
          <div className="table-wrap">
            <table>
              <caption className="sr-only">Daftar transaksi pembayaran</caption>
              <thead>
                <tr>
                  <th scope="col">Kode</th>
                  <th scope="col">Waktu</th>
                  <th scope="col">Pesanan</th>
                  <th scope="col">Metode</th>
                  <th scope="col">Kasir</th>
                  <th scope="col" className="num">Jumlah</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <td className="strong">{p.code}</td>
                    <td>{tglJam(p.createdAt)}</td>
                    <td>{p.orderCode}</td>
                    <td>{PAYMENT_METHODS[p.method]}</td>
                    <td>{p.cashier}</td>
                    <td className="num">{rp(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row" colSpan={5}>
                    Total
                  </th>
                  <td className="num strong">{rp(sumBy(filtered, 'amount'))}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

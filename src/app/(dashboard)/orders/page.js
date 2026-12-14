'use client';

import { useState } from 'react';
import Link from 'next/link';
import useFetch from '@/hooks/useFetch';
import StatusBadge from '@/components/StatusBadge';
import { Loading, ErrorState, EmptyState } from '@/components/StateView';
import { rp, tglJam } from '@/lib/format';
import { getOrderTotals, inDateRange } from '@/lib/calc';
import { ORDER_TYPES } from '@/constants/status';

export default function OrdersPage() {
  const { data: orders, loading, error, retry } = useFetch('/data/orders.json');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [type, setType] = useState('ALL');
  const [date, setDate] = useState('');

  const filtered = (orders ?? []).filter(
    (o) =>
      o.code.toLowerCase().includes(search.toLowerCase()) &&
      (status === 'ALL' || o.status === status) &&
      (type === 'ALL' || o.type === type) &&
      inDateRange(o.createdAt, date, date)
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Pesanan</h1>
          <p className="muted">Pantau pesanan dari aplikasi kasir dan pelayan</p>
        </div>
      </div>

      <section className="card">
        <div className="toolbar">
          <div className="field">
            <label htmlFor="search">Cari nomor pesanan</label>
            <input
              id="search"
              type="search"
              className="input"
              placeholder="ORD-2026..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="date">Tanggal</label>
            <input id="date" type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="status">Status</label>
            <select id="status" className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="ALL">Semua</option>
              <option value="ACTIVE">Aktif</option>
              <option value="PAID">Dibayar</option>
              <option value="CANCELLED">Dibatalkan</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="type">Tipe</label>
            <select id="type" className="input" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="ALL">Semua</option>
              <option value="DINE_IN">Dine-in</option>
              <option value="TAKEAWAY">Takeaway</option>
            </select>
          </div>
        </div>

        {loading && <Loading />}
        {error && <ErrorState message={error} onRetry={retry} />}
        {orders && filtered.length === 0 && (
          <EmptyState title="Pesanan tidak ditemukan">
            <p className="muted">Ubah filter atau kosongkan tanggal.</p>
          </EmptyState>
        )}
        {filtered.length > 0 && (
          <div className="table-wrap">
            <table>
              <caption className="sr-only">Daftar pesanan</caption>
              <thead>
                <tr>
                  <th scope="col">Nomor</th>
                  <th scope="col">Waktu</th>
                  <th scope="col">Tipe</th>
                  <th scope="col">Meja / Pelanggan</th>
                  <th scope="col">Pelayan</th>
                  <th scope="col" className="num">Total</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link href={`/orders/${o.id}`} className="strong">
                        {o.code}
                      </Link>
                    </td>
                    <td>{tglJam(o.createdAt)}</td>
                    <td>{ORDER_TYPES[o.type]}</td>
                    <td>{o.table || o.customer}</td>
                    <td>{o.waiter}</td>
                    <td className="num">{rp(getOrderTotals(o.items).total)}</td>
                    <td>
                      <StatusBadge status={o.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

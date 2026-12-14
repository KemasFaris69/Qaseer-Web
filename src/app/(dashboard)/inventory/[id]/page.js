'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import useFetch from '@/hooks/useFetch';
import useForm from '@/hooks/useForm';
import useUser from '@/hooks/useUser';
import StatusBadge from '@/components/StatusBadge';
import Field from '@/components/Field';
import { Loading, ErrorState, EmptyState } from '@/components/StateView';
import { angka, rp, tglJam } from '@/lib/format';
import { getStockStatus, inDateRange } from '@/lib/calc';
import { MOVEMENT_TYPES } from '@/constants/status';

const EMPTY_ADJUSTMENT = { direction: 'ADJUSTMENT_IN', qty: '', reason: '' };

export default function StockCardPage() {
  const { id } = useParams();
  const { data: items, setData: setItems, loading, error, retry } = useFetch('/data/ingredients.json');
  const { data: movements, setData: setMovements } = useFetch('/data/stock-movements.json');
  const { user, can } = useUser();
  const [type, setType] = useState('ALL');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [notice, setNotice] = useState('');

  const item = items?.find((i) => String(i.id) === id);

  // Stok keluar tidak boleh melebihi stok saat ini (stok tidak boleh negatif)
  const validate = (values) => {
    const errors = {};
    const qty = Number(values.qty);
    if (!(qty > 0)) errors.qty = 'Jumlah harus lebih dari 0.';
    else if (values.direction === 'ADJUSTMENT_OUT' && qty > item.stock) errors.qty = `Maksimal ${angka(item.stock)} ${item.unit}.`;
    if (!values.reason.trim()) errors.reason = 'Alasan wajib diisi.';
    return errors;
  };
  const form = useForm(EMPTY_ADJUSTMENT, validate);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={retry} />;
  if (!item) {
    return (
      <EmptyState title="Bahan tidak ditemukan">
        <Link href="/inventory">Kembali ke daftar bahan</Link>
      </EmptyState>
    );
  }

  const history = (movements ?? [])
    .filter((m) => m.ingredientId === item.id && (type === 'ALL' || m.type === type) && inDateRange(m.date, from, to))
    .sort((a, b) => b.date.localeCompare(a.date));

  const adjust = (values) => {
    const qty = values.direction === 'ADJUSTMENT_IN' ? Number(values.qty) : -Number(values.qty);
    const balanceAfter = item.stock + qty;
    setItems(items.map((i) => (i.id === item.id ? { ...i, stock: balanceAfter } : i)));
    setMovements([
      ...movements,
      {
        id: Date.now(),
        ingredientId: item.id,
        date: new Date().toISOString(),
        type: values.direction,
        qty,
        balanceAfter,
        reason: values.reason.trim(),
        user: user.name,
      },
    ]);
    setNotice(`Stok ${item.name} sekarang ${angka(balanceAfter)} ${item.unit}.`);
    form.reset();
  };

  return (
    <>
      <nav aria-label="Breadcrumb" className="small">
        <Link href="/inventory">Bahan & Stok</Link> / <span aria-current="page">{item.name}</span>
      </nav>

      <div className="page-head">
        <div>
          <h1>Kartu Stok: {item.name}</h1>
          <p className="muted">
            {item.sku} · stok {angka(item.stock)} {item.unit} · minimum {angka(item.minStock)} {item.unit} · harga beli{' '}
            {rp(item.cost)}
          </p>
        </div>
        <StatusBadge status={getStockStatus(item)} />
      </div>

      <p className="notice" role="status" aria-live="polite">
        {notice}
      </p>

      <div className="grid-detail">
        <section className="card" aria-labelledby="history-title">
          <h2 id="history-title">Riwayat pergerakan</h2>
          <div className="toolbar">
            <div className="field">
              <label htmlFor="type">Jenis</label>
              <select id="type" className="input" value={type} onChange={(e) => setType(e.target.value)}>
                <option value="ALL">Semua</option>
                {Object.entries(MOVEMENT_TYPES).map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="from">Dari tanggal</label>
              <input id="from" type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="to">Sampai tanggal</label>
              <input id="to" type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
          </div>

          {history.length === 0 ? (
            <EmptyState title="Belum ada pergerakan">
              <p className="muted">Tidak ada pergerakan stok untuk filter ini.</p>
            </EmptyState>
          ) : (
            <div className="table-wrap">
              <table>
                <caption className="sr-only">Kartu stok {item.name}</caption>
                <thead>
                  <tr>
                    <th scope="col">Waktu</th>
                    <th scope="col">Jenis</th>
                    <th scope="col" className="num">Jumlah</th>
                    <th scope="col" className="num">Saldo</th>
                    <th scope="col">Keterangan</th>
                    <th scope="col">Oleh</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((m) => (
                    <tr key={m.id}>
                      <td>{tglJam(m.date)}</td>
                      <td>{MOVEMENT_TYPES[m.type]}</td>
                      <td className={`num ${m.qty < 0 ? 'text-danger' : 'text-success'}`}>
                        {m.qty > 0 ? '+' : ''}
                        {angka(m.qty)}
                      </td>
                      <td className="num">{angka(m.balanceAfter)}</td>
                      <td>{m.reason}</td>
                      <td>{m.user}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {can('inventory:adjust') && (
          <section className="card" aria-labelledby="adjust-title">
            <h2 id="adjust-title">Penyesuaian stok</h2>
            <form onSubmit={form.handleSubmit(adjust)} noValidate className="stack">
              <Field
                id="direction"
                name="direction"
                label="Jenis penyesuaian"
                as="select"
                value={form.values.direction}
                onChange={form.handleChange}
              >
                <option value="ADJUSTMENT_IN">Masuk</option>
                <option value="ADJUSTMENT_OUT">Keluar (rusak, hilang, dll.)</option>
              </Field>
              <Field
                id="adjust-qty"
                name="qty"
                label={`Jumlah (${item.unit})`}
                type="number"
                min="0"
                step="any"
                value={form.values.qty}
                onChange={form.handleChange}
                error={form.errors.qty}
              />
              <Field
                id="reason"
                name="reason"
                label="Alasan"
                as="textarea"
                rows={2}
                value={form.values.reason}
                onChange={form.handleChange}
                error={form.errors.reason}
              />
              <button type="submit" className="btn btn-primary">
                Simpan Penyesuaian
              </button>
            </form>
          </section>
        )}
      </div>
    </>
  );
}

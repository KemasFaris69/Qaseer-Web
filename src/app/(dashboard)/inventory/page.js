'use client';

import { useState } from 'react';
import Link from 'next/link';
import useFetch from '@/hooks/useFetch';
import useUser from '@/hooks/useUser';
import StatusBadge from '@/components/StatusBadge';
import IngredientForm from '@/components/IngredientForm';
import { Loading, ErrorState, EmptyState } from '@/components/StateView';
import { rp } from '@/lib/format';
import { getStockStatus } from '@/lib/calc';

export default function InventoryPage() {
  const { data: items, setData: setItems, loading, error, retry } = useFetch('/data/ingredients.json');
  const { data: movements, setData: setMovements } = useFetch('/data/stock-movements.json');
  const { user, can } = useUser();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState('');

  const filtered = (items ?? []).filter(
    (item) =>
      item.name.toLowerCase().includes(search.toLowerCase()) && (status === 'ALL' || getStockStatus(item) === status)
  );
  const totalValue = (items ?? []).reduce((total, item) => total + item.stock * item.cost, 0);

  const addItem = (item) => {
    setItems([...items, item]);
    // Stok awal dicatat sebagai penyesuaian masuk di kartu stok
    if (item.stock > 0 && movements) {
      setMovements([
        ...movements,
        {
          id: Date.now(),
          ingredientId: item.id,
          date: new Date().toISOString(),
          type: 'ADJUSTMENT_IN',
          qty: item.stock,
          balanceAfter: item.stock,
          reason: 'Stok awal',
          user: user.name,
        },
      ]);
    }
    setShowForm(false);
    setNotice(`${item.name} (${item.sku}) ditambahkan.`);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Bahan & Stok</h1>
          <p className="muted">Nilai persediaan: {items ? rp(totalValue) : '-'}</p>
        </div>
        {can('inventory:manage') && !showForm && (
          <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>
            Tambah Bahan
          </button>
        )}
      </div>

      <p className="notice" role="status" aria-live="polite">
        {notice}
      </p>

      {showForm && items && (
        <section className="card" aria-labelledby="ingredient-form-title">
          <h2 id="ingredient-form-title">Tambah bahan</h2>
          <IngredientForm items={items} onSave={addItem} onCancel={() => setShowForm(false)} />
        </section>
      )}

      <section className="card">
        <div className="toolbar">
          <div className="field">
            <label htmlFor="search">Cari bahan</label>
            <input
              id="search"
              type="search"
              className="input"
              placeholder="Contoh: Beras"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="status">Status stok</label>
            <select id="status" className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="ALL">Semua</option>
              <option value="SAFE">Aman</option>
              <option value="LOW">Menipis</option>
              <option value="OUT">Habis</option>
            </select>
          </div>
        </div>

        {loading && <Loading />}
        {error && <ErrorState message={error} onRetry={retry} />}
        {items && filtered.length === 0 && (
          <EmptyState title="Bahan tidak ditemukan">
            <p className="muted">Coba kata kunci atau status lain.</p>
          </EmptyState>
        )}
        {filtered.length > 0 && (
          <div className="table-wrap">
            <table>
              <caption className="sr-only">Daftar bahan baku dan stok</caption>
              <thead>
                <tr>
                  <th scope="col">SKU</th>
                  <th scope="col">Nama</th>
                  <th scope="col" className="num">Stok</th>
                  <th scope="col" className="num">Stok minimum</th>
                  <th scope="col" className="num">Harga beli</th>
                  <th scope="col" className="num">Nilai</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td className="muted">{item.sku}</td>
                    <td>
                      <Link href={`/inventory/${item.id}`} className="strong">
                        {item.name}
                      </Link>
                    </td>
                    <td className="num">
                      {item.stock.toLocaleString('id-ID')} {item.unit}
                    </td>
                    <td className="num">
                      {item.minStock.toLocaleString('id-ID')} {item.unit}
                    </td>
                    <td className="num">{rp(item.cost)}</td>
                    <td className="num">{rp(item.stock * item.cost)}</td>
                    <td>
                      <StatusBadge status={getStockStatus(item)} />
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

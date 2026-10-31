'use client';

import { useState } from 'react';
import Link from 'next/link';
import useFetch from '@/hooks/useFetch';
import StatusBadge from '@/components/StatusBadge';
import { Loading, ErrorState, EmptyState } from '@/components/StateView';
import { rp, persen } from '@/lib/format';
import { getHpp, getMargin } from '@/lib/calc';

const CATEGORIES = ['Semua', 'Makanan', 'Minuman', 'Camilan'];

export default function MenuPage() {
  const { data: menus, loading, error, retry } = useFetch('/data/menu.json');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Semua');

  const filtered = (menus ?? []).filter(
    (m) =>
      m.name.toLowerCase().includes(search.toLowerCase()) && (category === 'Semua' || m.category === category)
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Menu</h1>
          <p className="muted">{menus ? `${menus.length} menu terdaftar` : 'Daftar menu dan harga jual'}</p>
        </div>
      </div>

      <section className="card">
        <div className="toolbar">
          <div className="field">
            <label htmlFor="search">Cari menu</label>
            <input
              id="search"
              type="search"
              className="input"
              placeholder="Contoh: Nasi Goreng"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="category">Kategori</label>
            <select id="category" className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        {loading && <Loading />}
        {error && <ErrorState message={error} onRetry={retry} />}
        {menus && filtered.length === 0 && (
          <EmptyState title="Menu tidak ditemukan">
            <p className="muted">Coba kata kunci atau kategori lain.</p>
          </EmptyState>
        )}
        {filtered.length > 0 && (
          <div className="table-wrap">
            <table>
              <caption className="sr-only">Daftar menu</caption>
              <thead>
                <tr>
                  <th scope="col">Nama</th>
                  <th scope="col">Kategori</th>
                  <th scope="col" className="num">Harga</th>
                  <th scope="col" className="num">HPP</th>
                  <th scope="col" className="num">Margin</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((m) => {
                  const hpp = getHpp(m.recipe);
                  return (
                    <tr key={m.id}>
                      <td>
                        <Link href={`/menu/${m.id}`} className="strong">
                          {m.name}
                        </Link>
                        {m.recipe.length === 0 && <span className="warn-text"> · Resep belum diisi</span>}
                      </td>
                      <td>{m.category}</td>
                      <td className="num">{rp(m.price)}</td>
                      <td className="num">{m.recipe.length ? rp(hpp) : '-'}</td>
                      <td className="num">{m.recipe.length ? persen(getMargin(m.price, hpp)) : '-'}</td>
                      <td>
                        <StatusBadge status={m.available ? 'AVAILABLE' : 'OUT'} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

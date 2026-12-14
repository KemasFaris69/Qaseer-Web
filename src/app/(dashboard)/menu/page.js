'use client';

import { useState } from 'react';
import Link from 'next/link';
import useFetch from '@/hooks/useFetch';
import useUser from '@/hooks/useUser';
import StatusBadge from '@/components/StatusBadge';
import MenuForm from '@/components/MenuForm';
import { Loading, ErrorState, EmptyState } from '@/components/StateView';
import { rp } from '@/lib/format';
import { getHpp } from '@/lib/calc';

export default function MenuPage() {
  const { data: menus, setData: setMenus, loading, error, retry } = useFetch('/data/menu.json');
  const { data: categories } = useFetch('/data/categories.json');
  const { can } = useUser();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Semua');
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState('');

  const filtered = (menus ?? []).filter(
    (m) =>
      m.name.toLowerCase().includes(search.toLowerCase()) && (category === 'Semua' || m.category === category)
  );

  const addMenu = (menu) => {
    setMenus([...menus, menu]);
    setShowForm(false);
    setNotice(`${menu.name} ditambahkan. Lengkapi resepnya di halaman detail.`);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Menu</h1>
          <p className="muted">{menus ? `${menus.length} menu terdaftar` : 'Daftar menu dan harga jual'}</p>
        </div>
        {can('menu:manage') && !showForm && (
          <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>
            Tambah Menu
          </button>
        )}
      </div>

      <p className="notice" role="status" aria-live="polite">
        {notice}
      </p>

      {showForm && menus && categories && (
        <section className="card" aria-labelledby="menu-form-title">
          <h2 id="menu-form-title">Tambah menu</h2>
          <MenuForm menus={menus} categories={categories} onSave={addMenu} onCancel={() => setShowForm(false)} />
        </section>
      )}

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
            <label htmlFor="filter-category">Kategori</label>
            <select
              id="filter-category"
              className="input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option>Semua</option>
              {(categories ?? []).map((c) => (
                <option key={c.id}>{c.name}</option>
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

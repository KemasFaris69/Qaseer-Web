'use client';

import { useState } from 'react';
import Link from 'next/link';
import useFetch from '@/hooks/useFetch';
import useUser from '@/hooks/useUser';
import SupplierForm from '@/components/SupplierForm';
import { Loading, ErrorState, EmptyState } from '@/components/StateView';
import { osmEmbedUrl } from '@/lib/map';

export default function SuppliersPage() {
  const { data: suppliers, setData: setSuppliers, loading, error, retry } = useFetch('/data/suppliers.json');
  const { can } = useUser();
  const [search, setSearch] = useState('');
  const [view, setView] = useState('table');
  const [mapId, setMapId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState('');

  const filtered = (suppliers ?? []).filter((s) => s.name.toLowerCase().includes(search.toLowerCase()));
  const mapSupplier = filtered.find((s) => s.id === mapId) ?? filtered[0];

  const addSupplier = (supplier) => {
    setSuppliers([...suppliers, supplier]);
    setShowForm(false);
    setNotice(`${supplier.name} ditambahkan.`);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Supplier</h1>
          <p className="muted">Pemasok bahan baku beserta titik lokasinya</p>
        </div>
        {can('supplier:manage') && !showForm && (
          <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>
            Tambah Supplier
          </button>
        )}
      </div>

      <p className="notice" role="status" aria-live="polite">
        {notice}
      </p>

      {showForm && suppliers && (
        <section className="card" aria-labelledby="supplier-form-title">
          <h2 id="supplier-form-title">Tambah supplier</h2>
          <SupplierForm suppliers={suppliers} onSave={addSupplier} onCancel={() => setShowForm(false)} />
        </section>
      )}

      <section className="card">
        <div className="toolbar toolbar-between">
          <div className="field">
            <label htmlFor="search">Cari supplier</label>
            <input
              id="search"
              type="search"
              className="input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="chips" role="group" aria-label="Tampilan">
            <button type="button" className="chip" aria-pressed={view === 'table'} onClick={() => setView('table')}>
              Tabel
            </button>
            <button type="button" className="chip" aria-pressed={view === 'map'} onClick={() => setView('map')}>
              Peta
            </button>
          </div>
        </div>

        {loading && <Loading />}
        {error && <ErrorState message={error} onRetry={retry} />}
        {suppliers && filtered.length === 0 && (
          <EmptyState title="Supplier tidak ditemukan">
            <p className="muted">Coba kata kunci lain atau tambah supplier baru.</p>
          </EmptyState>
        )}

        {filtered.length > 0 && view === 'table' && (
          <div className="table-wrap">
            <table>
              <caption className="sr-only">Daftar supplier</caption>
              <thead>
                <tr>
                  <th scope="col">Nama</th>
                  <th scope="col">Kontak</th>
                  <th scope="col">Telepon</th>
                  <th scope="col">Alamat</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <Link href={`/suppliers/${s.id}`} className="strong">
                        {s.name}
                      </Link>
                    </td>
                    <td>{s.contact || '-'}</td>
                    <td>
                      <a href={`tel:${s.phone}`}>{s.phone}</a>
                    </td>
                    <td className="wrap">{s.address}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* shortcut: embed OpenStreetMap hanya bisa 1 marker; peta semua marker sekaligus butuh React Leaflet */}
        {filtered.length > 0 && view === 'map' && (
          <div className="map-layout">
            <ul className="list" aria-label="Pilih supplier untuk ditampilkan di peta">
              {filtered.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    className="link-button"
                    aria-pressed={s.id === mapSupplier.id}
                    onClick={() => setMapId(s.id)}
                  >
                    {s.name}
                  </button>
                  <span className="muted small">{s.address}</span>
                </li>
              ))}
            </ul>
            <iframe
              key={mapSupplier.id}
              title={`Peta lokasi ${mapSupplier.name}`}
              src={osmEmbedUrl(mapSupplier.lat, mapSupplier.lng)}
              className="map"
              loading="lazy"
            />
          </div>
        )}
      </section>
    </>
  );
}

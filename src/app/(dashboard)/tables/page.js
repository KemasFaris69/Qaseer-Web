'use client';

import { useState } from 'react';
import useFetch from '@/hooks/useFetch';
import useForm from '@/hooks/useForm';
import useUser from '@/hooks/useUser';
import StatusBadge from '@/components/StatusBadge';
import Field from '@/components/Field';
import { Loading, ErrorState } from '@/components/StateView';
import { STATUS } from '@/constants/status';

const AREAS = ['Semua', 'Indoor', 'Outdoor', 'Lantai 2'];
const TABLE_STATUSES = ['AVAILABLE', 'OCCUPIED', 'RESERVED', 'NEEDS_CLEANING'];
const EMPTY_FORM = { number: '', area: 'Indoor', capacity: '4' };

export default function TablesPage() {
  const { data: tables, setData: setTables, loading, error, retry } = useFetch('/data/tables.json');
  const { can } = useUser();
  const [area, setArea] = useState('Semua');
  const [notice, setNotice] = useState('');

  const shown = (tables ?? []).filter((t) => area === 'Semua' || t.area === area);
  const count = (status) => shown.filter((t) => t.status === status).length;

  const validate = (values) => {
    const errors = {};
    const number = values.number.trim().toUpperCase();
    const capacity = Number(values.capacity);
    if (!number) errors.number = 'Nomor meja wajib diisi.';
    else if (tables.some((t) => t.number === number)) errors.number = `Meja ${number} sudah ada.`;
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 20) errors.capacity = 'Kapasitas 1 sampai 20 kursi.';
    return errors;
  };
  const form = useForm(EMPTY_FORM, validate);

  const addTable = (values) => {
    const number = values.number.trim().toUpperCase();
    const newTable = { id: Date.now(), number, area: values.area, capacity: Number(values.capacity), status: 'AVAILABLE' };
    setTables([...tables, newTable]);
    setNotice(`Meja ${number} ditambahkan.`);
    form.reset();
  };

  // Meja yang sedang Terisi tidak boleh dihapus atau dinonaktifkan
  const toggleActive = (table) => {
    if (table.status === 'OCCUPIED') return setNotice(`Meja ${table.number} sedang terisi, tidak dapat dinonaktifkan.`);
    const isActive = table.isActive === false;
    setTables(tables.map((t) => (t.id === table.id ? { ...t, isActive } : t)));
    setNotice(`Meja ${table.number} ${isActive ? 'diaktifkan' : 'dinonaktifkan'}.`);
  };

  const removeTable = (table) => {
    if (table.status === 'OCCUPIED') return setNotice(`Meja ${table.number} sedang terisi, tidak dapat dihapus.`);
    if (!window.confirm(`Hapus meja ${table.number}?`)) return;
    setTables(tables.filter((t) => t.id !== table.id));
    setNotice(`Meja ${table.number} dihapus.`);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Area & Meja</h1>
          <p className="muted">Status meja terkini, sama dengan aplikasi kasir</p>
        </div>
      </div>

      <p className="notice" role="status" aria-live="polite">
        {notice}
      </p>

      <div className="chips" role="group" aria-label="Filter area">
        {AREAS.map((a) => (
          <button key={a} type="button" className="chip" aria-pressed={area === a} onClick={() => setArea(a)}>
            {a}
          </button>
        ))}
      </div>

      {loading && <Loading />}
      {error && <ErrorState message={error} onRetry={retry} />}
      {tables && (
        <>
          <ul className="summary" aria-label="Jumlah meja per status">
            {TABLE_STATUSES.map((s) => (
              <li key={s}>
                {STATUS[s].label}: <span className="strong">{count(s)}</span>
              </li>
            ))}
          </ul>

          <ul className="table-grid">
            {shown.map((t) => (
              <li
                key={t.id}
                className={`table-card ${t.status === 'OCCUPIED' ? 'is-occupied' : ''} ${t.isActive === false ? 'is-inactive' : ''}`}
              >
                <span className="table-number">{t.number}</span>
                <span className="muted small">
                  {t.area} · {t.capacity} kursi
                </span>
                {t.isActive === false ? <span className="badge badge-neutral">Nonaktif</span> : <StatusBadge status={t.status} />}
                {can('table:manage') && (
                  <div className="card-actions">
                    <button type="button" className="btn btn-soft btn-sm" onClick={() => toggleActive(t)}>
                      {t.isActive === false ? 'Aktifkan' : 'Nonaktifkan'}
                      <span className="sr-only"> meja {t.number}</span>
                    </button>
                    <button type="button" className="btn btn-soft btn-sm" onClick={() => removeTable(t)}>
                      Hapus<span className="sr-only"> meja {t.number}</span>
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>

          {can('table:manage') && (
            <section className="card" aria-labelledby="add-table-title">
              <h2 id="add-table-title">Tambah meja</h2>
              <form onSubmit={form.handleSubmit(addTable)} noValidate className="form-grid">
                <Field
                  id="number"
                  name="number"
                  label="Nomor meja"
                  placeholder="Contoh: A9"
                  value={form.values.number}
                  onChange={form.handleChange}
                  error={form.errors.number}
                />
                <Field id="area" name="area" label="Area" as="select" value={form.values.area} onChange={form.handleChange}>
                  {AREAS.slice(1).map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </Field>
                <Field
                  id="capacity"
                  name="capacity"
                  label="Kapasitas (kursi)"
                  type="number"
                  min="1"
                  max="20"
                  value={form.values.capacity}
                  onChange={form.handleChange}
                  error={form.errors.capacity}
                />
                <div className="form-submit">
                  <button type="submit" className="btn btn-primary">
                    Tambah Meja
                  </button>
                </div>
              </form>
            </section>
          )}
        </>
      )}
    </>
  );
}

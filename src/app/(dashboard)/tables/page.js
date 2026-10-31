'use client';

import { useState } from 'react';
import useFetch from '@/hooks/useFetch';
import StatusBadge from '@/components/StatusBadge';
import { Loading, ErrorState } from '@/components/StateView';
import { STATUS } from '@/constants/status';

const AREAS = ['Semua', 'Indoor', 'Outdoor', 'Lantai 2'];
const TABLE_STATUSES = ['AVAILABLE', 'OCCUPIED', 'RESERVED', 'NEEDS_CLEANING'];

export default function TablesPage() {
  const { data: tables, loading, error, retry } = useFetch('/data/tables.json');
  const [area, setArea] = useState('Semua');

  const shown = (tables ?? []).filter((t) => area === 'Semua' || t.area === area);
  const count = (status) => shown.filter((t) => t.status === status).length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Area & Meja</h1>
          <p className="muted">Status meja terkini, sama dengan aplikasi kasir</p>
        </div>
      </div>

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
              <li key={t.id} className={`table-card ${t.status === 'OCCUPIED' ? 'is-occupied' : ''}`}>
                <span className="table-number">{t.number}</span>
                <span className="muted small">
                  {t.area} · {t.capacity} kursi
                </span>
                <StatusBadge status={t.status} />
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

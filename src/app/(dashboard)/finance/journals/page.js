'use client';

import { useState } from 'react';
import Link from 'next/link';
import useFetch from '@/hooks/useFetch';
import DateRange from '@/components/DateRange';
import { Loading, ErrorState, EmptyState } from '@/components/StateView';
import { rp, tgl } from '@/lib/format';
import { inDateRange, sumBy } from '@/lib/calc';
import { JOURNAL_SOURCES } from '@/constants/status';

export default function JournalsPage() {
  const { data: journals, loading, error, retry } = useFetch('/data/journals.json');
  const [source, setSource] = useState('ALL');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const filtered = (journals ?? [])
    .filter((j) => (source === 'ALL' || j.source === source) && inDateRange(j.date, from, to))
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Jurnal</h1>
          <p className="muted">Jurnal otomatis dari penjualan, pembelian, dan pengeluaran</p>
        </div>
      </div>

      <section className="card">
        <div className="toolbar">
          <div className="field">
            <label htmlFor="source">Sumber</label>
            <select id="source" className="input" value={source} onChange={(e) => setSource(e.target.value)}>
              <option value="ALL">Semua</option>
              {Object.entries(JOURNAL_SOURCES).map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <DateRange
            from={from}
            to={to}
            onChange={(newFrom, newTo) => {
              setFrom(newFrom);
              setTo(newTo);
            }}
          />
        </div>

        {loading && <Loading />}
        {error && <ErrorState message={error} onRetry={retry} />}
        {journals && filtered.length === 0 && <EmptyState title="Tidak ada jurnal untuk filter ini" />}
        {filtered.length > 0 && (
          <div className="table-wrap">
            <table>
              <caption className="sr-only">Daftar jurnal</caption>
              <thead>
                <tr>
                  <th scope="col">Tanggal</th>
                  <th scope="col">Keterangan</th>
                  <th scope="col">Sumber</th>
                  <th scope="col" className="num">Total</th>
                  <th scope="col">Dibuat oleh</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((j) => (
                  <tr key={j.id}>
                    <td>{tgl(j.date)}</td>
                    <td className="wrap">
                      <Link href={`/finance/journals/${j.id}`} className="strong">
                        {j.description}
                      </Link>
                    </td>
                    <td>{JOURNAL_SOURCES[j.source]}</td>
                    <td className="num">{rp(sumBy(j.lines, 'debit'))}</td>
                    <td>{j.createdBy}</td>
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

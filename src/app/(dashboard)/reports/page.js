'use client';

import { useState } from 'react';
import useFetch from '@/hooks/useFetch';
import useUser from '@/hooks/useUser';
import DateRange from '@/components/DateRange';
import { Loading, ErrorState, EmptyState } from '@/components/StateView';
import { rp, rpShort, tgl } from '@/lib/format';
import { getProfitLoss, inDateRange, sumBy } from '@/lib/calc';
import { PAYMENT_METHODS } from '@/constants/status';

// Laporan penjualan dan laba rugi (PRD WM-14). Laba rugi hanya untuk yang boleh melihat keuangan.
const TABS = [
  { key: 'sales', label: 'Penjualan', permission: 'payment:read' },
  { key: 'profit', label: 'Laba Rugi', permission: 'finance:read' },
];

// Tabel sederhana dari array baris; baris pertama = header
function ReportTable({ caption, rows }) {
  const [header, ...body] = rows;
  if (body.length === 0) return <EmptyState title="Tidak ada data pada periode ini" />;
  return (
    <div className="table-wrap">
      <table>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {header.map((cell, i) => (
              <th key={cell} scope="col" className={i > 0 ? 'num' : ''}>
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((row, r) => (
            <tr key={r}>
              {row.map((cell, i) => (
                <td key={i} className={i > 0 ? 'num' : ''}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ReportsPage() {
  const { can } = useUser();
  const tabs = TABS.filter((t) => can(t.permission));
  const [tab, setTab] = useState(tabs[0]?.key);
  const [from, setFrom] = useState('2026-10-01');
  const [to, setTo] = useState('2026-10-31');

  const reports = useFetch('/data/reports.json');
  const expenses = useFetch('/data/expenses.json');
  const loading = reports.loading || expenses.loading;
  const failed = [reports, expenses].find((s) => s.error);
  const ready = reports.data && expenses.data;

  const sales = ready ? reports.data.salesDaily.filter((d) => inDateRange(d.date, from, to)) : [];
  const maxSales = Math.max(1, ...sales.map((d) => d.total));
  let title = '';
  let sections = [];
  if (ready && tab === 'sales') {
    title = 'Laporan Penjualan';
    sections = [
      {
        caption: 'Penjualan per hari',
        rows: [['Tanggal', 'Transaksi', 'Penjualan'], ...sales.map((d) => [tgl(d.date), d.transactions, rp(d.total)])],
      },
      // shortcut: rincian per metode/kategori/menu adalah data contoh satu periode, belum ikut filter tanggal
      {
        caption: 'Per metode bayar',
        rows: [['Metode', 'Total'], ...reports.data.salesByMethod.map((m) => [PAYMENT_METHODS[m.method], rp(m.total)])],
      },
      {
        caption: 'Per kategori',
        rows: [['Kategori', 'Total'], ...reports.data.salesByCategory.map((c) => [c.name, rp(c.total)])],
      },
      {
        caption: 'Per menu',
        rows: [['Menu', 'Porsi', 'Total'], ...reports.data.salesByMenu.map((m) => [m.name, m.qty, rp(m.total)])],
      },
    ];
  }
  if (ready && tab === 'profit') {
    const periodExpenses = expenses.data.filter((e) => inDateRange(e.date, from, to));
    const pl = getProfitLoss(sales, periodExpenses);
    const categories = [...new Set(periodExpenses.map((e) => e.category))];
    title = 'Laporan Laba Rugi';
    sections = [
      {
        caption: 'Laba rugi',
        rows: [
          ['Pos', 'Jumlah'],
          ['Pendapatan penjualan', rp(pl.revenue)],
          ['Harga pokok penjualan', rp(-pl.cogs)],
          ['Laba kotor', rp(pl.grossProfit)],
          ...categories.map((c) => [`Beban ${c}`, rp(-sumBy(periodExpenses.filter((e) => e.category === c), 'amount'))]),
          ['Laba bersih', rp(pl.netProfit)],
        ],
      },
    ];
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Laporan</h1>
          <p className="muted">
            Periode {from ? tgl(from) : 'awal'} sampai {to ? tgl(to) : 'sekarang'}
          </p>
        </div>
      </div>

      <div className="chips" role="group" aria-label="Jenis laporan">
        {tabs.map((t) => (
          <button key={t.key} type="button" className="chip" aria-pressed={tab === t.key} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="toolbar">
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
      {failed && <ErrorState message={failed.error} onRetry={failed.retry} />}
      {ready && (
        <section className="card stack" aria-labelledby="report-title">
          <h2 id="report-title">{title}</h2>

          {tab === 'sales' && sales.length > 0 && (
            <ul className="chart chart-wide" aria-label="Grafik penjualan per hari">
              {sales.map((d) => (
                <li key={d.date}>
                  <span className="small muted">{rpShort(d.total)}</span>
                  <div className="chart-bar" style={{ height: `${(d.total / maxSales) * 100}%` }} aria-hidden="true" />
                  <span className="small strong">{d.date.slice(8)}</span>
                </li>
              ))}
            </ul>
          )}

          {sections.map((s) => (
            <div key={s.caption}>
              <h3 className="section-title">{s.caption}</h3>
              <ReportTable caption={s.caption} rows={s.rows} />
            </div>
          ))}
        </section>
      )}
    </>
  );
}

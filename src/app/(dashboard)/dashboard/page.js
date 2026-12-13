'use client';

import Link from 'next/link';
import useFetch from '@/hooks/useFetch';
import useUser from '@/hooks/useUser';
import StatusBadge from '@/components/StatusBadge';
import { Loading, ErrorState } from '@/components/StateView';
import { rp, rpShort } from '@/lib/format';
import { getPoTotal, getStockStatus } from '@/lib/calc';

export default function DashboardPage() {
  const summary = useFetch('/data/dashboard.json');
  const stock = useFetch('/data/ingredients.json');
  const po = useFetch('/data/purchase-orders.json');
  const { can } = useUser();

  // Widget menyesuaikan izin: Gudang hanya melihat stok & PO, tanpa angka penjualan
  const showSales = can('payment:read');
  const d = showSales ? summary.data : null;
  const lowStock = (stock.data ?? []).filter((item) => getStockStatus(item) !== 'SAFE');
  const pendingPo = (po.data ?? []).filter((order) => order.status === 'SUBMITTED');
  const maxSales = d ? Math.max(...d.sales7.map((s) => s.total)) : 0;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">Ringkasan operasional hari ini</p>
        </div>
      </div>

      {showSales && summary.loading && <Loading rows={2} />}
      {showSales && summary.error && <ErrorState message={summary.error} onRetry={summary.retry} />}
      {d && (
        <>
          <section className="kpi-grid" aria-label="Ringkasan hari ini">
            <article className="card">
              <p className="kpi-label">Penjualan hari ini</p>
              <p className="kpi-value">{rp(d.salesToday)}</p>
            </article>
            <article className="card">
              <p className="kpi-label">Jumlah transaksi</p>
              <p className="kpi-value">{d.transactions}</p>
            </article>
            <article className="card">
              <p className="kpi-label">Rata-rata transaksi</p>
              <p className="kpi-value">{rp(d.salesToday / d.transactions)}</p>
            </article>
            <article className="card">
              <p className="kpi-label">Meja terisi</p>
              <p className="kpi-value">
                {d.occupiedTables}/{d.totalTables}
              </p>
            </article>
            <article className="card">
              <p className="kpi-label">Pesanan aktif</p>
              <p className="kpi-value">{d.activeOrders}</p>
            </article>
          </section>

          <div className="grid-dash">
            <section className="card" aria-labelledby="chart-title">
              <h2 id="chart-title">Penjualan 7 hari terakhir</h2>
              <ul className="chart">
                {d.sales7.map((s) => (
                  <li key={s.day}>
                    <span className="small muted">{rpShort(s.total)}</span>
                    <div className="chart-bar" style={{ height: `${(s.total / maxSales) * 100}%` }} aria-hidden="true" />
                    <span className="small strong">{s.day}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="card" aria-labelledby="top-title">
              <h2 id="top-title">Top 5 menu terlaris</h2>
              <ol className="list">
                {d.topMenu.map((m) => (
                  <li key={m.name}>
                    <span>{m.name}</span>
                    <span className="muted">{m.qty} porsi</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </>
      )}

      <div className="grid-2">
        {can('inventory:read') && (
          <section className="card" aria-labelledby="stock-title">
            <div className="card-head">
              <h2 id="stock-title">Stok menipis</h2>
              <Link href="/inventory">Lihat semua</Link>
            </div>
            {stock.loading && <Loading rows={3} />}
            {stock.error && <ErrorState message={stock.error} onRetry={stock.retry} />}
            {stock.data && (
              <ul className="list">
                {lowStock.map((item) => (
                  <li key={item.id}>
                    <span>
                      {item.name}
                      <span className="muted small"> · sisa {item.stock.toLocaleString('id-ID')} {item.unit}</span>
                    </span>
                    <StatusBadge status={getStockStatus(item)} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {can('po:read') && (
          <section className="card" aria-labelledby="po-title">
            <div className="card-head">
              <h2 id="po-title">PO menunggu persetujuan</h2>
              <Link href="/purchase-orders">Lihat semua</Link>
            </div>
            {po.loading && <Loading rows={2} />}
            {po.error && <ErrorState message={po.error} onRetry={po.retry} />}
            {po.data && (
              <ul className="list">
                {pendingPo.map((order) => (
                  <li key={order.id}>
                    <span>
                      {order.code}
                      <span className="muted small"> · {order.supplier}</span>
                    </span>
                    <span className="strong">{rp(getPoTotal(order))}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </>
  );
}

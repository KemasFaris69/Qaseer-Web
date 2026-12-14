
'use client';

import Link from 'next/link';
import useFetch from '@/hooks/useFetch';
import useUser from '@/hooks/useUser';
import StatusBadge from '@/components/StatusBadge';
import { Loading, ErrorState } from '@/components/StateView';
import { rp, rpShort } from '@/lib/format';
import { getStockStatus } from '@/lib/calc';

export default function DashboardPage() {
  const summary = useFetch('/dashboard/summary');
  const { can } = useUser();

  const d = summary.data;
  const showSales = can('payment:read');

  const sales = d?.sales;
  const sales7 = sales?.last7Days ?? [];
  const topMenu = d?.topMenus ?? [];
  const lowStock = d?.lowStock ?? [];
  const pendingPo = d?.pendingPurchaseOrders ?? [];

  const maxSales = Math.max(
    1,
    ...sales7.map((s) => Number(s.total))
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">
            Ringkasan operasional hari ini
          </p>
        </div>
      </div>

      {summary.loading && <Loading rows={2} />}

      {summary.error && (
        <ErrorState
          message={summary.error}
          onRetry={summary.retry}
        />
      )}

      {d && (
        <>
          {showSales && sales && (
            <>
              <section
                className="kpi-grid"
                aria-label="Ringkasan hari ini"
              >
                <article className="card">
                  <p className="kpi-label">
                    Penjualan hari ini
                  </p>
                  <p className="kpi-value">
                    {rp(sales.today ?? 0)}
                  </p>
                </article>

                <article className="card">
                  <p className="kpi-label">
                    Jumlah transaksi
                  </p>
                  <p className="kpi-value">
                    {sales.transactions ?? 0}
                  </p>
                </article>

                <article className="card">
                  <p className="kpi-label">
                    Rata-rata transaksi
                  </p>
                  <p className="kpi-value">
                    {rp(sales.averageTransaction ?? 0)}
                  </p>
                </article>

                <article className="card">
                  <p className="kpi-label">
                    Meja terisi
                  </p>
                  <p className="kpi-value">
                    {d.tables?.occupied ?? 0}/
                    {d.tables?.total ?? 0}
                  </p>
                </article>

                <article className="card">
                  <p className="kpi-label">
                    Pesanan aktif
                  </p>
                  <p className="kpi-value">
                    {d.activeOrders ?? 0}
                  </p>
                </article>
              </section>

              <div className="grid-dash">
                <section
                  className="card"
                  aria-labelledby="chart-title"
                >
                  <h2 id="chart-title">
                    Penjualan 7 hari terakhir
                  </h2>

                  <ul className="chart">
                    {sales7.map((s) => (
                      <li key={s.date}>
                        <span className="small muted">
                          {rpShort(s.total)}
                        </span>

                        <div
                          className="chart-bar"
                          style={{
                            height: `${(Number(s.total) / maxSales) * 100}%`,
                          }}
                          aria-hidden="true"
                        />

                        <span className="small strong">
                          {new Date(
                            `${s.date}T00:00:00+07:00`
                          ).toLocaleDateString('id-ID', {
                            weekday: 'short',
                            timeZone: 'Asia/Jakarta',
                          })}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>

                <section
                  className="card"
                  aria-labelledby="top-title"
                >
                  <h2 id="top-title">
                    Top 5 menu terlaris
                  </h2>

                  <ol className="list">
                    {topMenu.map((m) => (
                      <li key={m.name}>
                        <span>{m.name}</span>
                        <span className="muted">
                          {m.qty} porsi
                        </span>
                      </li>
                    ))}
                  </ol>

                  {topMenu.length === 0 && (
                    <p className="muted">
                      Belum ada data penjualan.
                    </p>
                  )}
                </section>
              </div>
            </>
          )}

          <div className="grid-2">
            {can('inventory:read') && (
              <section
                className="card"
                aria-labelledby="stock-title"
              >
                <div className="card-head">
                  <h2 id="stock-title">
                    Stok menipis
                  </h2>
                  <Link href="/inventory">
                    Lihat semua
                  </Link>
                </div>

                <ul className="list">
                  {lowStock.map((item) => (
                    <li key={item.id}>
                      <span>
                        {item.name}
                        <span className="muted small">
                          {' · sisa '}
                          {Number(item.stock).toLocaleString('id-ID')}
                          {' '}
                          {item.unit}
                        </span>
                      </span>

                      <StatusBadge
                        status={getStockStatus(item)}
                      />
                    </li>
                  ))}
                </ul>

                {lowStock.length === 0 && (
                  <p className="muted">
                    Tidak ada stok menipis.
                  </p>
                )}
              </section>
            )}

            {can('po:read') && (
              <section
                className="card"
                aria-labelledby="po-title"
              >
                <div className="card-head">
                  <h2 id="po-title">
                    PO menunggu persetujuan
                  </h2>
                  <Link href="/purchase-orders">
                    Lihat semua
                  </Link>
                </div>

                <ul className="list">
                  {pendingPo.map((order) => (
                    <li key={order.id}>
                      <span>
                        {order.code}
                        <span className="muted small">
                          {' · '}
                          {order.supplier}
                        </span>
                      </span>

                      <span className="strong">
                        {rp(order.total)}
                      </span>
                    </li>
                  ))}
                </ul>

                {pendingPo.length === 0 && (
                  <p className="muted">
                    Tidak ada PO menunggu persetujuan.
                  </p>
                )}
              </section>
            )}
          </div>
        </>
      )}
    </>
  );
}

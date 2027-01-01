'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import useUser from '@/hooks/useUser';
import StatusBadge from '@/components/StatusBadge';
import { Loading, ErrorState } from '@/components/StateView';
import { rp, rpShort } from '@/lib/format';
import { getStockStatus } from '@/lib/calc';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

function normalizeDashboard(payload) {
  if (!payload) return null;

  const salesObj = payload.sales ?? {
    today: payload.kpi?.revenue7d ?? 0,
    transactions: payload.kpi?.ordersToday ?? 0,
    averageTransaction: 0,
    last7Days: Array.isArray(payload.series7d) ? payload.series7d : [],
  };

  return {
    sales: {
      ...salesObj,
      last7Days: Array.isArray(salesObj.last7Days) ? salesObj.last7Days : [],
    },
    tables: payload.tables ?? { occupied: 0, total: 0 },
    activeOrders: payload.activeOrders ?? 0,
    topMenus: Array.isArray(payload.topMenus)
      ? payload.topMenus
      : Array.isArray(payload.topMenu)
        ? payload.topMenu
        : [],
    lowStock: Array.isArray(payload.lowStock) ? payload.lowStock : [],
    pendingPurchaseOrders: Array.isArray(payload.pendingPurchaseOrders)
      ? payload.pendingPurchaseOrders
      : Array.isArray(payload.pendingPo)
        ? payload.pendingPo
        : [],
  };
}

export default function DashboardPage() {
  const { can } = useUser();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const token =
        typeof window !== 'undefined'
          ? sessionStorage.getItem('qaseer_access_token')
          : null;

      const res = await fetch(`${API_BASE_URL}/api/dashboard`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        cache: 'no-store',
      });

      const body = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(body.message || `Server membalas dengan status ${res.status}.`);
        setData(null);
        return;
      }

      setData(normalizeDashboard(body));
    } catch {
      setError('Tidak dapat terhubung ke server API (port 4000).');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const d = data;
  const showSales = can('payment:read');

  const sales = d?.sales;
  const sales7 = sales?.last7Days ?? [];
  const topMenu = d?.topMenus ?? [];
  const lowStock = d?.lowStock ?? [];
  const pendingPo = d?.pendingPurchaseOrders ?? [];

  const maxSales = Math.max(1, ...sales7.map((s) => Number(s.total)));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">Ringkasan operasional hari ini</p>
        </div>
      </div>

      {loading && <Loading rows={2} />}

      {!loading && error && (
        <ErrorState message={error} onRetry={loadSummary} />
      )}

      {!loading && d && (
        <>
          {showSales && sales && (
            <>
              <section className="kpi-grid" aria-label="Ringkasan hari ini">
                <article className="card">
                  <p className="kpi-label">Penjualan hari ini</p>
                  <p className="kpi-value">{rp(sales.today ?? 0)}</p>
                </article>

                <article className="card">
                  <p className="kpi-label">Jumlah transaksi</p>
                  <p className="kpi-value">{sales.transactions ?? 0}</p>
                </article>

                <article className="card">
                  <p className="kpi-label">Rata-rata transaksi</p>
                  <p className="kpi-value">
                    {rp(sales.averageTransaction ?? 0)}
                  </p>
                </article>

                <article className="card">
                  <p className="kpi-label">Meja terisi</p>
                  <p className="kpi-value">
                    {d.tables?.occupied ?? 0}/{d.tables?.total ?? 0}
                  </p>
                </article>

                <article className="card">
                  <p className="kpi-label">Pesanan aktif</p>
                  <p className="kpi-value">{d.activeOrders ?? 0}</p>
                </article>
              </section>

              <div className="grid-dash">
                <section className="card" aria-labelledby="chart-title">
                  <h2 id="chart-title">Penjualan 7 hari terakhir</h2>

                  <ul className="chart">
                    {sales7.map((s) => (
                      <li key={s.date}>
                        <span className="small muted">{rpShort(s.total)}</span>

                        <div
                          className="chart-bar"
                          style={{
                            height: `${(Number(s.total) / maxSales) * 100}%`,
                          }}
                          aria-hidden="true"
                        />

                        <span className="small strong">
                          {new Date(`${s.date}T00:00:00+07:00`).toLocaleDateString(
                            'id-ID',
                            {
                              weekday: 'short',
                              timeZone: 'Asia/Jakarta',
                            }
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="card" aria-labelledby="top-title">
                  <h2 id="top-title">Top 5 menu terlaris</h2>

                  <ol className="list">
                    {topMenu.map((m) => (
                      <li key={m.name}>
                        <span>{m.name}</span>
                        <span className="muted">{m.qty} porsi</span>
                      </li>
                    ))}
                  </ol>

                  {topMenu.length === 0 && (
                    <p className="muted">Belum ada data penjualan.</p>
                  )}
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

                <ul className="list">
                  {lowStock.map((item) => (
                    <li key={item.id}>
                      <span>
                        {item.name}
                        <span className="muted small">
                          {' · sisa '}
                          {Number(item.stock).toLocaleString('id-ID')}{' '}
                          {item.unit}
                        </span>
                      </span>

                      <StatusBadge status={getStockStatus(item)} />
                    </li>
                  ))}
                </ul>

                {lowStock.length === 0 && (
                  <p className="muted">Tidak ada stok menipis.</p>
                )}
              </section>
            )}

            {can('po:read') && (
              <section className="card" aria-labelledby="po-title">
                <div className="card-head">
                  <h2 id="po-title">PO menunggu persetujuan</h2>
                  <Link href="/purchase-orders">Lihat semua</Link>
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

                      <span className="strong">{rp(order.total)}</span>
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
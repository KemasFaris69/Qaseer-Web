'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import useFetch from '@/hooks/useFetch';
import StatusBadge from '@/components/StatusBadge';
import { Loading, ErrorState, EmptyState } from '@/components/StateView';
import { rp, persen } from '@/lib/format';
import { getHpp, getMargin } from '@/lib/calc';

const TARGET_MARGIN = 60;

export default function MenuDetailPage() {
  const { id } = useParams();
  const { data: menus, loading, error, retry } = useFetch('/data/menu.json');
  const menu = menus?.find((m) => String(m.id) === id);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={retry} />;
  if (!menu) {
    return (
      <EmptyState title="Menu tidak ditemukan">
        <Link href="/menu">Kembali ke daftar menu</Link>
      </EmptyState>
    );
  }

  const hpp = getHpp(menu.recipe);
  const margin = getMargin(menu.price, hpp);

  return (
    <>
      <nav aria-label="Breadcrumb" className="small">
        <Link href="/menu">Menu</Link> / <span aria-current="page">{menu.name}</span>
      </nav>

      <div className="page-head">
        <div>
          <h1>{menu.name}</h1>
          <p className="muted">{menu.category}</p>
        </div>
        <StatusBadge status={menu.available ? 'AVAILABLE' : 'OUT'} />
      </div>

      <div className="grid-detail">
        <div className="stack">
          <section className="card" aria-labelledby="info-title">
            <h2 id="info-title">Info menu</h2>
            <dl className="detail-list">
              <dt>Harga jual</dt>
              <dd>{rp(menu.price)}</dd>
              <dt>Deskripsi</dt>
              <dd>{menu.description}</dd>
            </dl>
          </section>

          <section className="card" aria-labelledby="recipe-title">
            <h2 id="recipe-title">Resep per porsi</h2>
            {menu.recipe.length === 0 ? (
              <p className="warn-text">Resep belum diisi, stok dan HPP menu ini tidak akan terhitung.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <caption className="sr-only">Bahan dan takaran {menu.name}</caption>
                  <thead>
                    <tr>
                      <th scope="col">Bahan</th>
                      <th scope="col" className="num">Takaran</th>
                      <th scope="col" className="num">Harga / satuan</th>
                      <th scope="col" className="num">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {menu.recipe.map((r) => (
                      <tr key={r.ingredient}>
                        <td>{r.ingredient}</td>
                        <td className="num">
                          {r.qty} {r.unit}
                        </td>
                        <td className="num">{rp(r.cost)}</td>
                        <td className="num">{rp(r.qty * r.cost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <aside className="card" aria-labelledby="hpp-title">
          <h2 id="hpp-title" className="muted small">
            Perkiraan HPP
          </h2>
          <p className="kpi-value">{rp(hpp)}</p>
          <hr />
          <p className="row-between">
            <span className="muted">Harga jual</span>
            <span>{rp(menu.price)}</span>
          </p>
          <p className="row-between">
            <span className="muted">Laba kotor / porsi</span>
            <span>{rp(menu.price - hpp)}</span>
          </p>
          <p className="row-between strong">
            <span>Margin</span>
            <span className={margin >= TARGET_MARGIN ? 'text-success' : 'text-warning'}>{persen(margin)}</span>
          </p>
          <div className="progress" role="progressbar" aria-label="Margin" aria-valuenow={Math.round(margin)} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${Math.max(0, Math.min(margin, 100))}%` }} />
          </div>
          <p className="muted small">Target margin outlet minimal {TARGET_MARGIN}%.</p>
        </aside>
      </div>
    </>
  );
}

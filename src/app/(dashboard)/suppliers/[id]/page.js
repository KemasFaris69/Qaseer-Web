'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import useFetch from '@/hooks/useFetch';
import useUser from '@/hooks/useUser';
import StatusBadge from '@/components/StatusBadge';
import { Loading, ErrorState, EmptyState } from '@/components/StateView';
import { rp, tgl } from '@/lib/format';
import { getPoTotal } from '@/lib/calc';
import { osmEmbedUrl, osmLink } from '@/lib/map';

export default function SupplierDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { data: suppliers, setData: setSuppliers, loading, error, retry } = useFetch('/data/suppliers.json');
  const { data: orders } = useFetch('/data/purchase-orders.json');
  const { can } = useUser();
  const supplier = suppliers?.find((s) => String(s.id) === id);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={retry} />;
  if (!supplier) {
    return (
      <EmptyState title="Supplier tidak ditemukan">
        <Link href="/suppliers">Kembali ke daftar supplier</Link>
      </EmptyState>
    );
  }

  const history = (orders ?? []).filter((o) => o.supplier === supplier.name);
  // Total pembelian hanya dari PO yang sudah diterima
  const totalPurchased = history.filter((o) => o.status === 'RECEIVED').reduce((total, o) => total + getPoTotal(o), 0);

  const remove = () => {
    if (history.length > 0) return window.alert('Supplier yang sudah punya riwayat PO tidak dapat dihapus.');
    if (!window.confirm(`Hapus ${supplier.name}?`)) return;
    setSuppliers(suppliers.filter((s) => s.id !== supplier.id));
    router.push('/suppliers');
  };

  return (
    <>
      <nav aria-label="Breadcrumb" className="small">
        <Link href="/suppliers">Supplier</Link> / <span aria-current="page">{supplier.name}</span>
      </nav>

      <div className="page-head">
        <div>
          <h1>{supplier.name}</h1>
          <p className="muted">{supplier.address}</p>
        </div>
        {can('supplier:manage') && (
          <button type="button" className="btn btn-soft" onClick={remove}>
            Hapus Supplier
          </button>
        )}
      </div>

      <div className="grid-detail">
        <div className="stack">
          <section className="card" aria-labelledby="po-history-title">
            <div className="card-head">
              <h2 id="po-history-title">Riwayat PO</h2>
              <span className="strong">Total pembelian: {rp(totalPurchased)}</span>
            </div>
            {history.length === 0 ? (
              <EmptyState title="Belum ada PO ke supplier ini" />
            ) : (
              <div className="table-wrap">
                <table>
                  <caption className="sr-only">Riwayat purchase order {supplier.name}</caption>
                  <thead>
                    <tr>
                      <th scope="col">Kode</th>
                      <th scope="col">Tanggal</th>
                      <th scope="col" className="num">Total</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((o) => (
                      <tr key={o.id}>
                        <td className="strong">{o.code}</td>
                        <td>{tgl(o.date)}</td>
                        <td className="num">{rp(getPoTotal(o))}</td>
                        <td>
                          <StatusBadge status={o.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="card" aria-labelledby="map-title">
            <h2 id="map-title">Lokasi</h2>
            <iframe title={`Peta lokasi ${supplier.name}`} src={osmEmbedUrl(supplier.lat, supplier.lng)} className="map" loading="lazy" />
            <a href={osmLink(supplier.lat, supplier.lng)} target="_blank" rel="noreferrer" className="small">
              Buka peta lebih besar
            </a>
          </section>
        </div>

        <aside className="card" aria-labelledby="contact-title">
          <h2 id="contact-title">Kontak</h2>
          <dl className="detail-list">
            <dt>Nama</dt>
            <dd>{supplier.contact || '-'}</dd>
            <dt>Telepon</dt>
            <dd>
              <a href={`tel:${supplier.phone}`}>{supplier.phone}</a>
            </dd>
            <dt>Email</dt>
            <dd>{supplier.email ? <a href={`mailto:${supplier.email}`}>{supplier.email}</a> : '-'}</dd>
            <dt>Koordinat</dt>
            <dd>
              {supplier.lat}, {supplier.lng}
            </dd>
            <dt>Catatan</dt>
            <dd>{supplier.notes || '-'}</dd>
          </dl>
        </aside>
      </div>
    </>
  );
}

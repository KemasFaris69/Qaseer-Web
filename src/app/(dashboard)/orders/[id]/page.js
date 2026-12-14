'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import useFetch from '@/hooks/useFetch';
import useUser from '@/hooks/useUser';
import StatusBadge from '@/components/StatusBadge';
import Field from '@/components/Field';
import { Loading, ErrorState, EmptyState } from '@/components/StateView';
import { rp, tglJam } from '@/lib/format';
import { getOrderTotals } from '@/lib/calc';
import { ORDER_TYPES } from '@/constants/status';

export default function OrderDetailPage() {
  const { id } = useParams();
  const { data: orders, setData: setOrders, loading, error, retry } = useFetch('/data/orders.json');
  const { can } = useUser();
  const [voidTarget, setVoidTarget] = useState(null); // 'ORDER' atau id item
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [notice, setNotice] = useState('');

  const order = orders?.find((o) => String(o.id) === id);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={retry} />;
  if (!order) {
    return (
      <EmptyState title="Pesanan tidak ditemukan">
        <Link href="/orders">Kembali ke daftar pesanan</Link>
      </EmptyState>
    );
  }

  const totals = getOrderTotals(order.items);
  const canVoid = can('order:void') && order.status === 'ACTIVE';

  const submitVoid = (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setReasonError('Alasan wajib diisi saat membatalkan.');
      return;
    }
    const updated =
      voidTarget === 'ORDER'
        ? { ...order, status: 'CANCELLED', items: order.items.map((item) => ({ ...item, status: 'VOID' })) }
        : { ...order, items: order.items.map((item) => (item.id === voidTarget ? { ...item, status: 'VOID' } : item)) };
    setOrders(orders.map((o) => (o.id === order.id ? updated : o)));
    setNotice(voidTarget === 'ORDER' ? 'Pesanan dibatalkan.' : 'Item dibatalkan.');
    setVoidTarget(null);
    setReason('');
    setReasonError('');
  };

  return (
    <>
      <nav aria-label="Breadcrumb" className="small">
        <Link href="/orders">Pesanan</Link> / <span aria-current="page">{order.code}</span>
      </nav>

      <div className="page-head">
        <div>
          <h1>{order.code}</h1>
          <p className="muted">
            {ORDER_TYPES[order.type]} · {order.table ? `Meja ${order.table}` : order.customer} · {order.pax} orang ·{' '}
            {tglJam(order.createdAt)}
          </p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <p className="notice" role="status" aria-live="polite">
        {notice}
      </p>

      <div className="grid-detail">
        <section className="card" aria-labelledby="items-title">
          <h2 id="items-title">Item pesanan</h2>
          <div className="table-wrap">
            <table>
              <caption className="sr-only">Item pada {order.code}</caption>
              <thead>
                <tr>
                  <th scope="col">Menu</th>
                  <th scope="col" className="num">Qty</th>
                  <th scope="col" className="num">Subtotal</th>
                  <th scope="col">Status</th>
                  {canVoid && (
                    <th scope="col">
                      <span className="sr-only">Aksi</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item.id} className={item.status === 'VOID' ? 'is-void' : ''}>
                    <td>
                      {item.name}
                      {item.note && <span className="muted small"> · {item.note}</span>}
                    </td>
                    <td className="num">{item.qty}</td>
                    <td className="num">{rp(item.qty * item.price)}</td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                    {canVoid && (
                      <td>
                        {item.status !== 'VOID' && (
                          <button type="button" className="btn btn-soft btn-sm" onClick={() => setVoidTarget(item.id)}>
                            Void<span className="sr-only"> {item.name}</span>
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="card stack" aria-labelledby="summary-title">
          <h2 id="summary-title">Ringkasan</h2>
          <div>
            <p className="row-between">
              <span className="muted">Pelayan</span>
              <span>{order.waiter}</span>
            </p>
            <p className="row-between">
              <span className="muted">Subtotal</span>
              <span>{rp(totals.subtotal)}</span>
            </p>
            <p className="row-between">
              <span className="muted">Pajak 10%</span>
              <span>{rp(totals.tax)}</span>
            </p>
            <p className="row-between strong">
              <span>Total</span>
              <span>{rp(totals.total)}</span>
            </p>
          </div>

          {canVoid && voidTarget === null && (
            <button type="button" className="btn btn-danger" onClick={() => setVoidTarget('ORDER')}>
              Void Pesanan
            </button>
          )}

          {voidTarget !== null && (
            <form onSubmit={submitVoid} noValidate className="stack">
              <p className="strong">
                {voidTarget === 'ORDER'
                  ? 'Batalkan seluruh pesanan?'
                  : `Batalkan ${order.items.find((item) => item.id === voidTarget)?.name}?`}
              </p>
              <Field
                id="void-reason"
                label="Alasan pembatalan"
                as="textarea"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                error={reasonError}
              />
              <div className="actions">
                <button type="button" className="btn btn-soft" onClick={() => setVoidTarget(null)}>
                  Batal
                </button>
                <button type="submit" className="btn btn-danger">
                  Void
                </button>
              </div>
            </form>
          )}
        </aside>
      </div>
    </>
  );
}

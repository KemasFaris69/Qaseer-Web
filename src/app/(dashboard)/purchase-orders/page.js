'use client';

import { useState } from 'react';
import useFetch from '@/hooks/useFetch';
import StatusBadge from '@/components/StatusBadge';
import { Loading, ErrorState, EmptyState } from '@/components/StateView';
import { rp, tgl } from '@/lib/format';
import { getPoTotal } from '@/lib/calc';

export default function PurchaseOrdersPage() {
  const { data: orders, setData: setOrders, loading, error, retry } = useFetch('/data/purchase-orders.json');
  const [status, setStatus] = useState('ALL');
  const [selectedId, setSelectedId] = useState(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [notice, setNotice] = useState('');

  const filtered = (orders ?? []).filter((o) => status === 'ALL' || o.status === status);
  const selected = orders?.find((o) => o.id === selectedId);

  const openDetail = (id) => {
    setSelectedId(id);
    setReason('');
    setReasonError('');
    setNotice('');
  };

  // shortcut: perubahan status hanya di state (mock API), hilang saat reload; ganti ke POST API saat backend siap
  const updateStatus = (newStatus) =>
    setOrders(orders.map((o) => (o.id === selectedId ? { ...o, status: newStatus } : o)));

  const approve = () => {
    updateStatus('APPROVED');
    setNotice(`${selected.code} disetujui.`);
  };

  const reject = (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setReasonError('Alasan wajib diisi saat menolak PO.');
      return;
    }
    updateStatus('REJECTED');
    setNotice(`${selected.code} ditolak.`);
    setReason('');
    setReasonError('');
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Purchase Order</h1>
          <p className="muted">Pembelian bahan ke supplier</p>
        </div>
      </div>

      <p className="notice" role="status" aria-live="polite">
        {notice}
      </p>

      <div className="grid-detail">
        <section className="card">
          <div className="toolbar">
            <div className="field">
              <label htmlFor="status">Status</label>
              <select id="status" className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="ALL">Semua</option>
                <option value="SUBMITTED">Diajukan</option>
                <option value="APPROVED">Disetujui</option>
                <option value="RECEIVED">Diterima</option>
                <option value="REJECTED">Ditolak</option>
              </select>
            </div>
          </div>

          {loading && <Loading />}
          {error && <ErrorState message={error} onRetry={retry} />}
          {orders && filtered.length === 0 && <EmptyState title="Tidak ada PO dengan status ini" />}
          {filtered.length > 0 && (
            <div className="table-wrap">
              <table>
                <caption className="sr-only">Daftar purchase order</caption>
                <thead>
                  <tr>
                    <th scope="col">Kode</th>
                    <th scope="col">Supplier</th>
                    <th scope="col">Tanggal</th>
                    <th scope="col" className="num">Total</th>
                    <th scope="col">Status</th>
                    <th scope="col">
                      <span className="sr-only">Aksi</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((o) => (
                    <tr key={o.id} className={o.id === selectedId ? 'is-selected' : ''}>
                      <td className="strong">{o.code}</td>
                      <td>{o.supplier}</td>
                      <td>{tgl(o.date)}</td>
                      <td className="num">{rp(getPoTotal(o))}</td>
                      <td>
                        <StatusBadge status={o.status} />
                      </td>
                      <td>
                        <button type="button" className="btn btn-soft btn-sm" onClick={() => openDetail(o.id)}>
                          Detail<span className="sr-only"> {o.code}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside className="card" aria-labelledby="po-detail-title">
          {!selected ? (
            <EmptyState title="Pilih PO">
              <p className="muted">Klik Detail pada tabel untuk melihat isi PO.</p>
            </EmptyState>
          ) : (
            <div className="stack">
              <div className="card-head">
                <h2 id="po-detail-title">{selected.code}</h2>
                <StatusBadge status={selected.status} />
              </div>
              <p className="muted small">
                {selected.supplier} · {tgl(selected.date)} · {selected.paymentTerm}
              </p>
              <ul className="list">
                {selected.items.map((item) => (
                  <li key={item.name}>
                    <span>
                      {item.name}
                      <span className="muted small">
                        {' '}
                        · {item.qty.toLocaleString('id-ID')} {item.unit} x {rp(item.price)}
                      </span>
                    </span>
                    <span>{rp(item.qty * item.price)}</span>
                  </li>
                ))}
              </ul>
              <p className="row-between strong">
                <span>Total</span>
                <span>{rp(getPoTotal(selected))}</span>
              </p>

              {selected.status === 'SUBMITTED' && (
                <form onSubmit={reject} noValidate className="stack">
                  <div className="field">
                    <label htmlFor="reason">Alasan penolakan</label>
                    <textarea
                      id="reason"
                      className="input"
                      rows={3}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      aria-invalid={!!reasonError}
                      aria-describedby={reasonError ? 'reason-error' : undefined}
                    />
                    {reasonError && (
                      <p id="reason-error" className="field-error" role="alert">
                        {reasonError}
                      </p>
                    )}
                  </div>
                  <div className="actions">
                    <button type="submit" className="btn btn-danger">
                      Tolak
                    </button>
                    <button type="button" className="btn btn-primary" onClick={approve}>
                      Setujui
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </aside>
      </div>
    </>
  );
}

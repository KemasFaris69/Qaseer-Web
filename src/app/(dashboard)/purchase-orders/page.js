'use client';

import { useState } from 'react';
import useFetch from '@/hooks/useFetch';
import useUser from '@/hooks/useUser';
import StatusBadge from '@/components/StatusBadge';
import PoForm from '@/components/PoForm';
import { Loading, ErrorState, EmptyState } from '@/components/StateView';
import { rp, tgl, tglJam } from '@/lib/format';
import { getPoTotal } from '@/lib/calc';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

export default function PurchaseOrdersPage() {
  const { data: orders, setData: setOrders, loading, error, retry } = useFetch('/data/purchase-orders.json');
  const { data: suppliers } = useFetch('/data/suppliers.json');
  const { data: ingredients, setData: setIngredients } = useFetch('/data/ingredients.json');
  const { data: movements, setData: setMovements } = useFetch('/data/stock-movements.json');
  const { user, can } = useUser();
  const [status, setStatus] = useState('ALL');
  const [selectedId, setSelectedId] = useState(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [photo, setPhoto] = useState(null);
  const [photoError, setPhotoError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState('');

  const filtered = (orders ?? []).filter((o) => status === 'ALL' || o.status === status);
  const selected = orders?.find((o) => o.id === selectedId);

  const openDetail = (id) => {
    setSelectedId(id);
    setReason('');
    setReasonError('');
    setPhoto(null);
    setPhotoError('');
    setNotice('');
  };

  const updateSelected = (changes) =>
    setOrders(orders.map((o) => (o.id === selectedId ? { ...o, ...changes } : o)));

  const approve = () => {
    updateSelected({ status: 'APPROVED', approvedBy: user.name });
    setNotice(`${selected.code} disetujui.`);
  };

  const reject = (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setReasonError('Alasan wajib diisi saat menolak PO.');
      return;
    }
    updateSelected({ status: 'REJECTED', rejectReason: reason.trim() });
    setNotice(`${selected.code} ditolak.`);
    setReason('');
    setReasonError('');
  };

  // Barang diterima: stok bertambah dan harga bahan diganti harga beli terakhir
  const receive = (e) => {
    e.preventDefault();
    if (!photo) {
      setPhotoError('Foto surat jalan wajib diunggah.');
      return;
    }
    if (ingredients && movements) {
      const newMovements = [];
      setIngredients(
        ingredients.map((ingredient) => {
          const item = selected.items.find((i) => i.name === ingredient.name);
          if (!item) return ingredient;
          const stock = ingredient.stock + item.qty;
          newMovements.push({
            id: Date.now() + newMovements.length,
            ingredientId: ingredient.id,
            date: new Date().toISOString(),
            type: 'PURCHASE',
            qty: item.qty,
            balanceAfter: stock,
            reason: selected.code,
            user: user.name,
          });
          return { ...ingredient, stock, cost: item.price };
        })
      );
      setMovements([...movements, ...newMovements]);
    }
    updateSelected({
      status: 'RECEIVED',
      receipt: { receivedBy: user.name, receivedAt: new Date().toISOString(), photoName: photo.name },
    });
    setNotice(`${selected.code} diterima. Stok bahan sudah bertambah.`);
    setPhoto(null);
  };

  const handlePhoto = (e) => {
    const file = e.target.files[0];
    setPhoto(null);
    setPhotoError('');
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) return setPhotoError('Format foto harus JPG, PNG, atau WebP.');
    if (file.size > MAX_IMAGE_SIZE) return setPhotoError('Ukuran foto maksimal 2 MB.');
    setPhoto(file);
  };

  const addOrder = (order) => {
    setOrders([order, ...orders]);
    setShowForm(false);
    setSelectedId(order.id);
    setNotice(`${order.code} diajukan dan menunggu persetujuan.`);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Purchase Order</h1>
          <p className="muted">Pembelian bahan ke supplier</p>
        </div>
        {can('po:create') && !showForm && (
          <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>
            Buat PO
          </button>
        )}
      </div>

      <p className="notice" role="status" aria-live="polite">
        {notice}
      </p>

      {showForm && orders && suppliers && ingredients && (
        <section className="card" aria-labelledby="po-form-title">
          <h2 id="po-form-title">Buat purchase order</h2>
          <PoForm
            orders={orders}
            suppliers={suppliers}
            ingredients={ingredients}
            onSave={addOrder}
            onCancel={() => setShowForm(false)}
          />
        </section>
      )}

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

              {selected.rejectReason && <p className="alert">Alasan ditolak: {selected.rejectReason}</p>}
              {selected.receipt && (
                <p className="muted small">
                  Diterima {selected.receipt.receivedBy}, {tglJam(selected.receipt.receivedAt)} · surat jalan:{' '}
                  {selected.receipt.photoName}
                </p>
              )}

              {selected.status === 'SUBMITTED' && can('po:approve') && (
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
              {selected.status === 'SUBMITTED' && !can('po:approve') && (
                <p className="muted small">Menunggu persetujuan Owner atau Manager.</p>
              )}

              {selected.status === 'APPROVED' && can('po:receive') && (
                <form onSubmit={receive} noValidate className="stack">
                  <div className="field">
                    <label htmlFor="receipt-photo">Foto surat jalan</label>
                    <input
                      id="receipt-photo"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="input"
                      onChange={handlePhoto}
                      aria-invalid={!!photoError}
                      aria-describedby={photoError ? 'receipt-photo-error' : 'receipt-photo-hint'}
                    />
                    <p id="receipt-photo-hint" className="muted small">
                      JPG, PNG, atau WebP, maks. 2 MB
                    </p>
                    {photoError && (
                      <p id="receipt-photo-error" className="field-error" role="alert">
                        {photoError}
                      </p>
                    )}
                  </div>
                  <button type="submit" className="btn btn-primary">
                    Terima Barang
                  </button>
                </form>
              )}
            </div>
          )}
        </aside>
      </div>
    </>
  );
}

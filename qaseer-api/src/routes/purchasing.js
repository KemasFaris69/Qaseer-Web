import { Router } from 'express';
import { insert, one, query, update, withTransaction } from '../db.js';
import { authorize } from '../middleware/auth.js';
import { notify, receivePurchaseOrder } from '../services.js';
import {
  conflict, created, notFound, ok, toId, validate,
  isDate, isEmail, isLat, isLng, isPhone, isPositive, isPositiveInt, isText, oneOf,
} from '../utils/http.js';

const router = Router();

// ===== Supplier =====
router.get('/suppliers', authorize('supplier:read'), async (req, res) => {
  const { search = '' } = req.query;
  ok(res, await query('SELECT * FROM suppliers WHERE name LIKE ? OR address LIKE ? ORDER BY name', [`%${search}%`, `%${search}%`]));
});

// Detail + riwayat PO + total pembelian (PO yang sudah diterima)
router.get('/suppliers/:id', authorize('supplier:read'), async (req, res) => {
  const supplier = await one('SELECT * FROM suppliers WHERE id = ?', [toId(req.params.id)]);
  if (!supplier) throw notFound('Supplier');
  const purchaseOrders = await query('SELECT id, code, status, total, payment_term, created_at FROM purchase_orders WHERE supplier_id = ? ORDER BY created_at DESC', [supplier.id]);
  const totalPurchase = purchaseOrders.filter((po) => po.status === 'RECEIVED').reduce((total, po) => total + po.total, 0);
  ok(res, { ...supplier, purchaseOrders, totalPurchase });
});

async function checkSupplier(body, currentId = 0) {
  validate([
    ['name', isText(body.name), 'Nama supplier wajib diisi'],
    ['phone', isPhone(body.phone), 'Nomor telepon diawali 0, 9 sampai 14 digit'],
    ['email', !body.email || isEmail(body.email), 'Format email tidak valid'],
    ['address', isText(body.address), 'Alamat wajib diisi'],
    ['lat', isLat(body.lat), 'Latitude antara -90 dan 90'],
    ['lng', isLng(body.lng), 'Longitude antara -180 dan 180'],
  ]);
  if (await one('SELECT id FROM suppliers WHERE name = ? AND id <> ?', [body.name.trim(), currentId])) {
    validate([['name', false, 'Supplier sudah terdaftar']]);
  }
}

const supplierColumns = (body) => ({
  name: body.name.trim(),
  contact_name: (body.contactName ?? '').trim(),
  phone: body.phone.trim(),
  email: (body.email ?? '').trim(),
  address: body.address.trim(),
  lat: body.lat,
  lng: body.lng,
  notes: (body.notes ?? '').trim(),
});

router.post('/suppliers', authorize('supplier:manage'), async (req, res) => {
  const body = req.body ?? {};
  await checkSupplier(body);
  const id = await insert('suppliers', supplierColumns(body));
  created(res, await one('SELECT * FROM suppliers WHERE id = ?', [id]));
});

router.patch('/suppliers/:id', authorize('supplier:manage'), async (req, res) => {
  const supplier = await one('SELECT * FROM suppliers WHERE id = ?', [toId(req.params.id)]);
  if (!supplier) throw notFound('Supplier');
  const body = { ...supplier, ...req.body };
  await checkSupplier(body, supplier.id);
  await update('suppliers', supplier.id, supplierColumns(body));
  ok(res, await one('SELECT * FROM suppliers WHERE id = ?', [supplier.id]));
});

router.delete('/suppliers/:id', authorize('supplier:manage'), async (req, res) => {
  const id = toId(req.params.id);
  if (!(await one('SELECT id FROM suppliers WHERE id = ?', [id]))) throw notFound('Supplier');
  if (await one('SELECT id FROM purchase_orders WHERE supplier_id = ? LIMIT 1', [id])) {
    throw conflict('Supplier punya riwayat PO sehingga tidak dapat dihapus');
  }
  await query('DELETE FROM suppliers WHERE id = ?', [id]);
  ok(res, null);
});

// ===== Purchase Order =====
const PO_SELECT = `SELECT po.*, s.name AS supplier, c.name AS created_by_name, a.name AS approved_by_name
  FROM purchase_orders po JOIN suppliers s ON s.id = po.supplier_id
  JOIN users c ON c.id = po.created_by LEFT JOIN users a ON a.id = po.approved_by`;

async function findPo(id, conn) {
  const po = await one(`${PO_SELECT} WHERE po.id = ?`, [id], conn);
  if (!po) throw notFound('Purchase order');
  const items = await query(
    'SELECT p.*, i.name AS ingredient, i.unit FROM po_items p JOIN ingredients i ON i.id = p.ingredient_id WHERE p.po_id = ? ORDER BY p.id',
    [id],
    conn
  );
  const receipts = (await query(
    'SELECT g.*, u.name AS received_by_name FROM goods_receipts g JOIN users u ON u.id = g.received_by WHERE g.po_id = ? ORDER BY g.created_at',
    [id],
    conn
  )).map((r) => ({ ...r, photoUrls: JSON.parse(r.photoUrls) }));
  return { ...po, items, receipts };
}

router.get('/purchase-orders', authorize('po:read'), async (req, res) => {
  const { status = '', supplierId = '' } = req.query;
  ok(res, await query(
    `${PO_SELECT} WHERE (? = '' OR po.status = ?) AND (? = '' OR po.supplier_id = ?) ORDER BY po.created_at DESC`,
    [status, status, supplierId, Number(supplierId) || 0]
  ));
});

router.get('/purchase-orders/:id', authorize('po:read'), async (req, res) => ok(res, await findPo(toId(req.params.id))));

function checkPo(body) {
  validate([
    ['supplierId', isPositiveInt(body.supplierId), 'Supplier wajib dipilih'],
    ['paymentTerm', oneOf(['CASH', 'CREDIT'])(body.paymentTerm), 'Metode bayar CASH (tunai) atau CREDIT (tempo)'],
    ['expectedDate', !body.expectedDate || isDate(body.expectedDate), 'Tanggal kirim format YYYY-MM-DD'],
    ['items', Array.isArray(body.items) && body.items.length > 0, 'Minimal satu item'],
  ]);
  body.items.forEach((item, index) =>
    validate([
      [`items[${index}].ingredientId`, isPositiveInt(item?.ingredientId), 'Bahan wajib dipilih'],
      [`items[${index}].qty`, isPositive(item?.qty), 'Qty harus lebih dari 0'],
      [`items[${index}].unitPrice`, isPositive(item?.unitPrice), 'Harga satuan harus lebih dari 0'],
    ])
  );
}

async function saveItems(conn, poId, items) {
  await conn.query('DELETE FROM po_items WHERE po_id = ?', [poId]);
  for (const item of items) {
    if (!(await one('SELECT id FROM ingredients WHERE id = ?', [item.ingredientId], conn))) throw notFound(`Bahan #${item.ingredientId}`);
    await insert('po_items', { po_id: poId, ingredient_id: item.ingredientId, qty: item.qty, unit_price: item.unitPrice }, conn);
  }
  return Math.round(items.reduce((total, item) => total + item.qty * item.unitPrice, 0));
}

const notifyApprovers = (conn, po, now) =>
  notify(conn, { roles: ['Owner', 'Manager'], type: 'PO_SUBMITTED', title: 'PO perlu persetujuan', body: `${po.code} dari ${po.supplier}`, refId: po.id }, now);

// Body: { supplierId, paymentTerm, expectedDate?, notes?, items: [{ ingredientId, qty, unitPrice }], submit? }
// submit: true = langsung diajukan; tanpa submit tersimpan sebagai Draft
router.post('/purchase-orders', authorize('po:create'), async (req, res) => {
  const body = req.body ?? {};
  checkPo(body);
  const po = await withTransaction(async (conn) => {
    if (!(await one('SELECT id FROM suppliers WHERE id = ?', [body.supplierId], conn))) throw notFound('Supplier');
    const now = new Date();
    const year = now.getUTCFullYear();
    const { count } = await one('SELECT COUNT(*) AS count FROM purchase_orders WHERE code LIKE ?', [`PO-${year}-%`], conn);
    const id = await insert('purchase_orders', {
      code: `PO-${year}-${String(count + 1).padStart(4, '0')}`,
      supplier_id: body.supplierId,
      status: body.submit ? 'SUBMITTED' : 'DRAFT',
      payment_term: body.paymentTerm,
      expected_date: body.expectedDate || null,
      notes: (body.notes ?? '').trim(),
      created_by: req.user.id,
      created_at: now,
    }, conn);
    await update('purchase_orders', id, { total: await saveItems(conn, id, body.items) }, conn);
    const saved = await findPo(id, conn);
    if (body.submit) await notifyApprovers(conn, saved, now);
    return saved;
  });
  created(res, po);
});

// Ubah PO hanya selama masih Draft
router.patch('/purchase-orders/:id', authorize('po:create'), async (req, res) => {
  const current = await findPo(toId(req.params.id));
  if (current.status !== 'DRAFT') throw conflict('Hanya PO berstatus Draft yang bisa diubah');
  const body = {
    supplierId: current.supplierId,
    paymentTerm: current.paymentTerm,
    expectedDate: current.expectedDate,
    notes: current.notes,
    items: current.items.map((i) => ({ ingredientId: i.ingredientId, qty: i.qty, unitPrice: i.unitPrice })),
    ...req.body,
  };
  checkPo(body);
  const po = await withTransaction(async (conn) => {
    const total = await saveItems(conn, current.id, body.items);
    await update('purchase_orders', current.id, {
      supplier_id: body.supplierId,
      payment_term: body.paymentTerm,
      expected_date: body.expectedDate || null,
      notes: (body.notes ?? '').trim(),
      total,
    }, conn);
    return findPo(current.id, conn);
  });
  ok(res, po);
});

// Perubahan status: from = status yang diizinkan, lalu efek tambahan (notifikasi)
async function changeStatus(req, from, changes, after) {
  return withTransaction(async (conn) => {
    const po = await findPo(toId(req.params.id), conn);
    if (!from.includes(po.status)) throw conflict(`PO berstatus ${po.status}, aksi ini tidak dapat dilakukan`);
    await update('purchase_orders', po.id, changes, conn);
    if (after) await after(conn, po, new Date());
    return findPo(po.id, conn);
  });
}

router.post('/purchase-orders/:id/submit', authorize('po:create'), async (req, res) => {
  ok(res, await changeStatus(req, ['DRAFT'], { status: 'SUBMITTED' }, notifyApprovers));
});

router.post('/purchase-orders/:id/cancel', authorize('po:create'), async (req, res) => {
  ok(res, await changeStatus(req, ['DRAFT', 'SUBMITTED'], { status: 'CANCELLED' }));
});

router.post('/purchase-orders/:id/approve', authorize('po:approve'), async (req, res) => {
  const po = await changeStatus(req, ['SUBMITTED'], { status: 'APPROVED', approved_by: req.user.id, approved_at: new Date() }, (conn, current, now) =>
    notify(conn, { userIds: [current.createdBy], type: 'PO_APPROVED', title: 'PO disetujui', body: `${current.code} disetujui oleh ${req.user.name}`, refId: current.id }, now)
  );
  ok(res, po);
});

// Tolak wajib dengan alasan
router.post('/purchase-orders/:id/reject', authorize('po:approve'), async (req, res) => {
  const reason = req.body?.reason;
  validate([['reason', isText(reason), 'Alasan wajib diisi saat menolak PO']]);
  const po = await changeStatus(req, ['SUBMITTED'], { status: 'REJECTED', approved_by: req.user.id, approved_at: new Date(), reject_reason: reason.trim() }, (conn, current, now) =>
    notify(conn, { userIds: [current.createdBy], type: 'PO_REJECTED', title: 'PO ditolak', body: `${current.code}: ${reason.trim()}`, refId: current.id }, now)
  );
  ok(res, po);
});

// Penerimaan barang. Body: { photoUrls: ['/uploads/...'], items?: [{ poItemId, qty }], notes? }
// Foto diunggah dulu lewat POST /uploads. Tanpa items = semua sisa barang diterima.
router.post('/purchase-orders/:id/receipts', authorize('po:receive'), async (req, res) => {
  const id = toId(req.params.id);
  const po = await withTransaction(async (conn) => {
    await receivePurchaseOrder(conn, id, { ...req.body, notes: (req.body?.notes ?? '').toString().slice(0, 255), user: req.user }, new Date());
    return findPo(id, conn);
  });
  created(res, po);
});

export default router;

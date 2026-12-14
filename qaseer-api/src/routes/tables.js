import { Router } from 'express';
import { insert, one, query, update, withTransaction } from '../db.js';
import { authorize } from '../middleware/auth.js';
import { getSettings } from '../services.js';
import { cleanTable, openTable } from '../services/table.service.js';
import { conflict, created, notFound, ok, toId, validate, isPositiveInt, isText } from '../utils/http.js';

const router = Router();

// ===== Area =====
router.get('/areas', authorize('table:read'), async (req, res) => {
  ok(res, await query('SELECT a.*, (SELECT COUNT(*) FROM dining_tables t WHERE t.area_id = a.id) AS table_count FROM areas a ORDER BY a.sort_order'));
});

router.post('/areas', authorize('table:manage'), async (req, res) => {
  const { name, sortOrder } = req.body ?? {};
  validate([
    ['name', isText(name), 'Nama area wajib diisi'],
    ['sortOrder', isPositiveInt(sortOrder), 'Urutan minimal 1'],
  ]);
  if (await one('SELECT id FROM areas WHERE name = ?', [name.trim()])) validate([['name', false, 'Area sudah ada']]);
  const id = await insert('areas', { name: name.trim(), sort_order: sortOrder });
  created(res, await one('SELECT * FROM areas WHERE id = ?', [id]));
});

router.patch('/areas/:id', authorize('table:manage'), async (req, res) => {
  const area = await one('SELECT * FROM areas WHERE id = ?', [toId(req.params.id)]);
  if (!area) throw notFound('Area');
  const { name, sortOrder } = { ...area, ...req.body };
  validate([
    ['name', isText(name), 'Nama area wajib diisi'],
    ['sortOrder', isPositiveInt(sortOrder), 'Urutan minimal 1'],
  ]);
  if (await one('SELECT id FROM areas WHERE name = ? AND id <> ?', [name.trim(), area.id])) validate([['name', false, 'Area sudah ada']]);
  await update('areas', area.id, { name: name.trim(), sort_order: sortOrder });
  ok(res, await one('SELECT * FROM areas WHERE id = ?', [area.id]));
});

router.delete('/areas/:id', authorize('table:manage'), async (req, res) => {
  const id = toId(req.params.id);
  if (await one('SELECT id FROM dining_tables WHERE area_id = ? LIMIT 1', [id])) throw conflict('Area masih berisi meja');
  await query('DELETE FROM areas WHERE id = ?', [id]);
  ok(res, null);
});

// ===== Meja =====
// Termasuk pesanan aktif dan total berjalan (sudah termasuk service & pajak) untuk denah meja di mobile
async function listTables(where = '1 = 1', params = []) {
  const settings = await getSettings();
  const tables = await query(
    `SELECT t.*, a.name AS area, o.id AS active_order_id, o.code AS active_order_code,
       (SELECT COALESCE(SUM(oi.qty * oi.unit_price), 0) FROM order_items oi WHERE oi.order_id = o.id AND oi.status <> 'VOID') AS running_subtotal
     FROM dining_tables t
     JOIN areas a ON a.id = t.area_id
     LEFT JOIN orders o ON o.table_id = t.id AND o.status = 'ACTIVE'
     WHERE ${where} ORDER BY a.sort_order, t.number`,
    params
  );
  return tables.map(({ runningSubtotal, ...table }) => {
    const service = Math.round((runningSubtotal * settings.servicePercent) / 100);
    return { ...table, runningTotal: runningSubtotal + service + Math.round(((runningSubtotal + service) * settings.taxPercent) / 100) };
  });
}

async function findTable(id) {
  const [table] = await listTables('t.id = ?', [id]);
  if (!table) throw notFound('Meja');
  return table;
}

router.get('/tables', authorize('table:read'), async (req, res) => {
  const { areaId = '', status = '' } = req.query;
  ok(res, await listTables("(? = '' OR t.area_id = ?) AND (? = '' OR t.status = ?)", [areaId, Number(areaId) || 0, status, status]));
});

router.get('/tables/:id', authorize('table:read'), async (req, res) => ok(res, await findTable(toId(req.params.id))));

async function checkTable(body, currentId = 0) {
  validate([
    ['number', isText(body.number), 'Nomor meja wajib diisi'],
    ['areaId', isPositiveInt(body.areaId), 'Area wajib dipilih'],
    ['capacity', isPositiveInt(body.capacity) && body.capacity <= 20, 'Kapasitas 1 sampai 20 kursi'],
  ]);
  if (!(await one('SELECT id FROM areas WHERE id = ?', [body.areaId]))) throw notFound('Area');
  if (await one('SELECT id FROM dining_tables WHERE number = ? AND id <> ?', [body.number.trim().toUpperCase(), currentId])) {
    validate([['number', false, 'Nomor meja sudah ada']]);
  }
}

router.post('/tables', authorize('table:manage'), async (req, res) => {
  const body = req.body ?? {};
  await checkTable(body);
  const id = await insert('dining_tables', { number: body.number.trim().toUpperCase(), area_id: body.areaId, capacity: body.capacity });
  created(res, await findTable(id));
});

// Meja Terisi tidak boleh dinonaktifkan atau dihapus
router.patch('/tables/:id', authorize('table:manage'), async (req, res) => {
  const table = await findTable(toId(req.params.id));
  const body = { ...table, ...req.body };
  await checkTable(body, table.id);
  validate([['isActive', typeof body.isActive === 'boolean', 'isActive harus true atau false']]);
  if (!body.isActive && table.status === 'OCCUPIED') throw conflict(`Meja ${table.number} sedang terisi`);
  await update('dining_tables', table.id, {
    number: body.number.trim().toUpperCase(),
    area_id: body.areaId,
    capacity: body.capacity,
    is_active: body.isActive,
  });
  ok(res, await findTable(table.id));
});

router.delete('/tables/:id', authorize('table:manage'), async (req, res) => {
  const table = await findTable(toId(req.params.id));
  if (table.status === 'OCCUPIED') throw conflict(`Meja ${table.number} sedang terisi`);
  if (await one('SELECT id FROM orders WHERE table_id = ? LIMIT 1', [table.id])) {
    throw conflict('Meja punya riwayat pesanan, nonaktifkan saja');
  }
  await query('DELETE FROM dining_tables WHERE id = ?', [table.id]);
  ok(res, null);
});

// Buka meja: Tersedia -> Terisi (409 bila meja tidak tersedia)
router.post('/tables/:id/open', authorize('table:operate'), async (req, res) => {
  const id = toId(req.params.id);
  validate([['guests', isPositiveInt(req.body?.guests), 'Jumlah tamu minimal 1']]);
  await withTransaction((conn) => openTable(conn, id, req.body.guests, new Date()));
  ok(res, await findTable(id));
});

// Tandai bersih: Perlu Dibersihkan -> Tersedia
router.post('/tables/:id/clean', authorize('table:operate'), async (req, res) => {
  const id = toId(req.params.id);
  await withTransaction((conn) => cleanTable(conn, id));
  ok(res, await findTable(id));
});

export default router;

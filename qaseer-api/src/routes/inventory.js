import { Router } from 'express';
import { insert, one, query, update, withTransaction } from '../db.js';
import { authorize } from '../middleware/auth.js';
import { adjustStock, moveStock } from '../services.js';
import { conflict, created, notFound, ok, toId, validate, isNonNegative, isPositive, isText, oneOf } from '../utils/http.js';
import { wibRange } from '../utils/time.js';

const router = Router();
const UNITS = ['g', 'kg', 'ml', 'l', 'pcs'];

// Status stok: Habis (0 atau kurang), Menipis (<= minimum), Aman
const withStatus = (item) => ({
  ...item,
  stockValue: Math.round(Math.max(0, item.stock) * item.cost),
  stockStatus: item.stock <= 0 ? 'OUT' : item.stock <= item.minStock ? 'LOW' : 'SAFE',
});

async function findIngredient(where, value) {
  const item = await one(`SELECT * FROM ingredients WHERE ${where} = ?`, [value]);
  if (!item) throw notFound('Bahan');
  return withStatus(item);
}

router.get('/ingredients', authorize('inventory:read'), async (req, res) => {
  const { search = '', status = '' } = req.query;
  const items = (await query('SELECT * FROM ingredients WHERE name LIKE ? OR sku LIKE ? ORDER BY name', [`%${search}%`, `%${search}%`])).map(withStatus);
  ok(res, status ? items.filter((i) => i.stockStatus === status) : items);
});

// Untuk scan barcode/QR SKU di aplikasi mobile
router.get('/ingredients/by-code/:code', authorize('inventory:read'), async (req, res) => {
  ok(res, await findIngredient('sku', req.params.code.trim().toUpperCase()));
});

router.get('/ingredients/:id', authorize('inventory:read'), async (req, res) => ok(res, await findIngredient('id', toId(req.params.id))));

// Kartu stok
router.get('/ingredients/:id/movements', authorize('inventory:read'), async (req, res) => {
  const item = await findIngredient('id', toId(req.params.id));
  const { type = '', from, to } = req.query;
  const [start, end] = wibRange(from, to);
  ok(res, await query(
    `SELECT m.*, u.name AS user FROM stock_movements m LEFT JOIN users u ON u.id = m.user_id
     WHERE m.ingredient_id = ? AND (? = '' OR m.type = ?) AND m.created_at >= ? AND m.created_at < ?
     ORDER BY m.created_at DESC, m.id DESC`,
    [item.id, type, type, start, end]
  ));
});

async function checkIngredient(body, currentId = 0) {
  validate([
    ['name', isText(body.name), 'Nama bahan wajib diisi'],
    ['unit', oneOf(UNITS)(body.unit), `Satuan harus salah satu dari ${UNITS.join(', ')}`],
    ['minStock', isNonNegative(body.minStock), 'Stok minimum 0 atau lebih'],
    ['sku', body.sku === undefined || body.sku === '' || isText(body.sku), 'SKU tidak valid'],
  ]);
  if (await one('SELECT id FROM ingredients WHERE name = ? AND id <> ?', [body.name.trim(), currentId])) {
    validate([['name', false, 'Bahan dengan nama ini sudah ada']]);
  }
  if (body.sku && (await one('SELECT id FROM ingredients WHERE sku = ? AND id <> ?', [body.sku.trim().toUpperCase(), currentId]))) {
    validate([['sku', false, 'SKU sudah dipakai bahan lain']]);
  }
}

// SKU dibuat otomatis (BHN-011, ...) bila kosong; stok awal dicatat di kartu stok sebagai penyesuaian masuk
router.post('/ingredients', authorize('inventory:manage'), async (req, res) => {
  const body = req.body ?? {};
  await checkIngredient(body);
  const stock = body.stock ?? 0;
  const cost = body.cost ?? 0;
  validate([
    ['stock', isNonNegative(stock), 'Stok awal 0 atau lebih'],
    ['cost', stock === 0 ? isNonNegative(cost) : isPositive(cost), 'Harga per satuan wajib diisi bila ada stok awal'],
  ]);

  const id = await withTransaction(async (conn) => {
    const { maxId } = await one('SELECT COALESCE(MAX(id), 0) AS max_id FROM ingredients', [], conn);
    const newId = await insert('ingredients', {
      sku: body.sku ? body.sku.trim().toUpperCase() : `TMP-${Date.now()}`,
      name: body.name.trim(),
      unit: body.unit,
      min_stock: body.minStock,
      cost,
    }, conn);
    if (!body.sku) await update('ingredients', newId, { sku: `BHN-${String(maxId + 1).padStart(3, '0')}` }, conn);
    if (stock > 0) await moveStock(conn, { ingredientId: newId, type: 'ADJUSTMENT_IN', qty: stock, reason: 'Stok awal', userId: req.user.id }, new Date());
    return newId;
  });
  created(res, await findIngredient('id', id));
});

// Stok hanya berubah lewat pergerakan stok (kartu stok), tidak lewat edit
router.patch('/ingredients/:id', authorize('inventory:manage'), async (req, res) => {
  const item = await findIngredient('id', toId(req.params.id));
  const body = { name: item.name, unit: item.unit, minStock: item.minStock, sku: item.sku, ...req.body };
  await checkIngredient(body, item.id);
  await update('ingredients', item.id, { name: body.name.trim(), unit: body.unit, min_stock: body.minStock, sku: body.sku.trim().toUpperCase() });
  ok(res, await findIngredient('id', item.id));
});

router.delete('/ingredients/:id', authorize('inventory:manage'), async (req, res) => {
  const item = await findIngredient('id', toId(req.params.id));
  const used =
    (await one('SELECT id FROM recipe_items WHERE ingredient_id = ? LIMIT 1', [item.id])) ||
    (await one('SELECT id FROM po_items WHERE ingredient_id = ? LIMIT 1', [item.id])) ||
    (await one('SELECT id FROM stock_movements WHERE ingredient_id = ? LIMIT 1', [item.id]));
  if (used) throw conflict('Bahan sudah dipakai di resep, PO, atau kartu stok sehingga tidak dapat dihapus');
  await query('DELETE FROM ingredients WHERE id = ?', [item.id]);
  ok(res, null);
});

// Body: { ingredientId, direction: 'IN'|'OUT', qty, reason }
router.post('/stock-adjustments', authorize('inventory:adjust'), async (req, res) => {
  const { ingredientId, direction, qty, reason } = req.body ?? {};
  validate([
    ['ingredientId', Number.isInteger(ingredientId), 'Bahan wajib dipilih'],
    ['direction', oneOf(['IN', 'OUT'])(direction), 'Jenis penyesuaian IN atau OUT'],
    ['qty', isPositive(qty), 'Jumlah harus lebih dari 0'],
    ['reason', isText(reason), 'Alasan wajib diisi'],
  ]);
  await withTransaction((conn) => adjustStock(conn, { ingredientId, direction, qty, reason: reason.trim(), user: req.user }, new Date()));
  created(res, await findIngredient('id', ingredientId));
});

export default router;

// Aturan bisnis otomatis (PRD 7.3 & 7.4). Setiap fungsi menerima `conn` dari withTransaction
// supaya semua efek satu peristiwa tersimpan bersama atau dibatalkan bersama.
import { insert, one, query, update } from './db.js';
import { EXPENSE_ACCOUNTS } from './permissions.js';
import { HttpError, badRequest, conflict, notFound, validate, isPositiveInt, isText } from './utils/http.js';
import { wibDate, wibStart } from './utils/time.js';

const round3 = (n) => Math.round(n * 1000) / 1000;
const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);

export const getSettings = (conn) => one('SELECT * FROM settings WHERE id = 1', [], conn);

// ===== Notifikasi: satu baris per user aktif penerima =====
export async function notify(conn, { roles = [], userIds = [], type, title, body, refId = null }, now) {
  const users = await query(
    `SELECT u.id FROM users u JOIN roles r ON r.id = u.role_id
     WHERE u.is_active = 1 AND (r.name IN (?) OR u.id IN (?))`,
    [roles.length ? roles : [''], userIds.length ? userIds : [0]],
    conn
  );
  for (const user of users) {
    await insert('notifications', { user_id: user.id, type, title, body, ref_id: refId, created_at: now }, conn);
  }
}

// ===== Jurnal: total debit wajib sama dengan total kredit =====
export async function addJournal(conn, { date, description, sourceType, sourceId = null, createdBy = null, lines }, now) {
  const filled = lines.filter((line) => line.debit > 0 || line.credit > 0).map((line) => ({
    account: line.account,
    debit: Math.round(line.debit ?? 0),
    credit: Math.round(line.credit ?? 0),
  }));
  const debit = sum(filled, 'debit');
  const credit = sum(filled, 'credit');
  if (debit === 0 || debit !== credit) {
    throw new HttpError(422, 'VALIDATION_ERROR', 'Jurnal tidak seimbang', [
      { field: 'lines', message: `Total debit ${debit} harus sama dengan total kredit ${credit}` },
    ]);
  }
  const journalId = await insert(
    'journals',
    { date: date ?? wibDate(now), description, source_type: sourceType, source_id: sourceId, created_by: createdBy, created_at: now },
    conn
  );
  for (const line of filled) {
    await insert('journal_lines', { journal_id: journalId, account_code: line.account, debit: line.debit, credit: line.credit }, conn);
  }
  return journalId;
}

// ===== Stok: setiap perubahan stok lewat sini agar kartu stok selalu lengkap =====
export async function moveStock(conn, { ingredientId, type, qty, unitCost, refType = null, refId = null, reason = '', userId = null }, now) {
  const ingredient = await one('SELECT * FROM ingredients WHERE id = ? FOR UPDATE', [ingredientId], conn);
  if (!ingredient) throw notFound('Bahan');
  const stock = round3(ingredient.stock + qty);
  await update('ingredients', ingredient.id, { stock }, conn);
  await insert(
    'stock_movements',
    {
      ingredient_id: ingredient.id,
      type,
      qty,
      balance_after: stock,
      unit_cost: unitCost ?? ingredient.cost,
      ref_type: refType,
      ref_id: refId,
      reason,
      user_id: userId,
      created_at: now,
    },
    conn
  );

  // Stok baru saja turun melewati batas minimum: kabari Gudang & Manager
  if (ingredient.stock > ingredient.minStock && stock <= ingredient.minStock) {
    await notify(conn, {
      roles: ['Gudang', 'Manager'],
      type: 'LOW_STOCK',
      title: 'Stok menipis',
      body: `${ingredient.name} tersisa ${stock} ${ingredient.unit} (minimum ${ingredient.minStock})`,
      refId: ingredient.id,
    }, now);
  }
  return stock;
}

// Penyesuaian stok manual (rusak, hilang, salah hitung)
export async function adjustStock(conn, { ingredientId, direction, qty, reason, user }, now) {
  const ingredient = await one('SELECT * FROM ingredients WHERE id = ?', [ingredientId], conn);
  if (!ingredient) throw notFound('Bahan');
  if (direction === 'OUT' && qty > ingredient.stock) {
    throw new HttpError(422, 'VALIDATION_ERROR', 'Data tidak valid', [
      { field: 'qty', message: `Stok keluar maksimal ${ingredient.stock} ${ingredient.unit}` },
    ]);
  }
  return moveStock(conn, {
    ingredientId,
    type: direction === 'IN' ? 'ADJUSTMENT_IN' : 'ADJUSTMENT_OUT',
    qty: direction === 'IN' ? qty : -qty,
    reason,
    userId: user.id,
  }, now);
}

// ===== Meja =====
export async function openTable(conn, tableId, guests, now) {
  const table = await one('SELECT * FROM dining_tables WHERE id = ? FOR UPDATE', [tableId], conn);
  if (!table || !table.isActive) throw notFound('Meja');
  if (table.status !== 'AVAILABLE') throw conflict(`Meja ${table.number} tidak tersedia`);
  await update('dining_tables', table.id, { status: 'OCCUPIED', guests, opened_at: now }, conn);
}

export async function cleanTable(conn, tableId) {
  const table = await one('SELECT * FROM dining_tables WHERE id = ? FOR UPDATE', [tableId], conn);
  if (!table) throw notFound('Meja');
  if (table.status !== 'NEEDS_CLEANING') throw conflict(`Meja ${table.number} tidak perlu dibersihkan`);
  await update('dining_tables', table.id, { status: 'AVAILABLE', guests: null, opened_at: null }, conn);
}

// ===== Pesanan =====
// Subtotal item yang tidak dibatalkan, lalu service, lalu pajak dari (subtotal + service)
export function orderTotals(items, settings) {
  const subtotal = items.filter((i) => i.status !== 'VOID').reduce((total, i) => total + i.qty * i.unitPrice, 0);
  const service = Math.round((subtotal * settings.servicePercent) / 100);
  const tax = Math.round(((subtotal + service) * settings.taxPercent) / 100);
  return { subtotal, service, tax, total: subtotal + service + tax };
}

export async function addOrderItems(conn, order, items, now) {
  validate([['items', Array.isArray(items) && items.length > 0, 'Minimal satu item']]);
  for (const [index, item] of items.entries()) {
    validate([
      [`items[${index}].menuItemId`, isPositiveInt(item?.menuItemId), 'Menu wajib dipilih'],
      [`items[${index}].qty`, isPositiveInt(item?.qty), 'Qty minimal 1'],
    ]);
    const menu = await one('SELECT * FROM menu_items WHERE id = ?', [item.menuItemId], conn);
    if (!menu || !menu.isActive) throw notFound(`Menu #${item.menuItemId}`);
    if (!menu.isAvailable) throw conflict(`${menu.name} sedang habis`);
    await insert(
      'order_items',
      {
        order_id: order.id,
        menu_item_id: menu.id,
        name: menu.name,
        qty: item.qty,
        unit_price: menu.price,
        note: typeof item.note === 'string' ? item.note.trim().slice(0, 255) : '',
        created_at: now,
      },
      conn
    );
  }
  const where = order.tableNumber ? `meja ${order.tableNumber}` : order.customerName || 'takeaway';
  await notify(conn, { roles: ['Dapur'], type: 'NEW_ORDER', title: 'Pesanan baru', body: `${order.code} (${where}): ${items.length} item`, refId: order.id }, now);
}

export async function createOrder(conn, { type, tableId, customerName = '', pax = 1, items, user }, now) {
  validate([
    ['type', ['DINE_IN', 'TAKEAWAY'].includes(type), 'Tipe pesanan DINE_IN atau TAKEAWAY'],
    ['tableId', type !== 'DINE_IN' || isPositiveInt(tableId), 'Pilih meja untuk dine-in'],
    ['customerName', type !== 'TAKEAWAY' || isText(customerName), 'Nama pelanggan wajib untuk takeaway'],
    ['pax', isPositiveInt(pax), 'Jumlah tamu minimal 1'],
  ]);

  let table = null;
  if (type === 'DINE_IN') {
    table = await one('SELECT * FROM dining_tables WHERE id = ? FOR UPDATE', [tableId], conn);
    if (!table) throw notFound('Meja');
    if (table.status !== 'OCCUPIED') throw conflict(`Buka meja ${table.number} terlebih dahulu`);
    const active = await one("SELECT code FROM orders WHERE table_id = ? AND status = 'ACTIVE'", [table.id], conn);
    if (active) throw conflict(`Meja ${table.number} sudah punya pesanan ${active.code}, tambahkan item ke pesanan itu`);
  }

  // Kode pesanan: ORD-YYYYMMDD-0001 per hari (WIB)
  const day = wibDate(now);
  const { count } = await one('SELECT COUNT(*) AS count FROM orders WHERE created_at >= ? AND created_at < ?', [wibStart(day), new Date(wibStart(day).getTime() + 86400000)], conn);
  const code = `ORD-${day.replaceAll('-', '')}-${String(count + 1).padStart(4, '0')}`;

  const orderId = await insert(
    'orders',
    {
      code,
      type,
      table_id: table?.id ?? null,
      customer_name: type === 'TAKEAWAY' ? customerName.trim() : '',
      pax: type === 'DINE_IN' ? table.guests ?? pax : pax,
      waiter_id: user.id,
      created_at: now,
    },
    conn
  );
  await addOrderItems(conn, { id: orderId, code, tableNumber: table?.number, customerName }, items, now);
  return orderId;
}

// Pembayaran lunas: pesanan Dibayar, meja Perlu Dibersihkan, stok dipotong sesuai resep, jurnal penjualan & HPP
export async function payOrder(conn, orderId, { method, paidAmount, reference = '', user }, now) {
  validate([['method', ['CASH', 'QRIS', 'CARD', 'TRANSFER'].includes(method), 'Metode bayar CASH, QRIS, CARD, atau TRANSFER']]);
  const settings = await getSettings(conn);
  const enabled = { CASH: settings.payCash, QRIS: settings.payQris, CARD: settings.payCard, TRANSFER: settings.payTransfer };
  if (!enabled[method]) throw conflict('Metode bayar ini sedang tidak aktif di pengaturan outlet');

  const order = await one('SELECT * FROM orders WHERE id = ? FOR UPDATE', [orderId], conn);
  if (!order) throw notFound('Pesanan');
  if (order.status !== 'ACTIVE') throw conflict('Pesanan sudah dibayar atau dibatalkan');
  const shift = await one('SELECT * FROM shifts WHERE cashier_id = ? AND closed_at IS NULL', [user.id], conn);
  if (!shift) throw conflict('Buka shift kasir terlebih dahulu');

  const items = await query('SELECT * FROM order_items WHERE order_id = ?', [order.id], conn);
  const totals = orderTotals(items, settings);
  if (totals.subtotal === 0) throw conflict('Pesanan tidak punya item yang bisa dibayar');
  const paid = method === 'CASH' ? paidAmount : totals.total;
  validate([['paidAmount', method !== 'CASH' || (Number.isInteger(paidAmount) && paidAmount >= totals.total), `Uang diterima minimal ${totals.total}`]]);

  await update('orders', order.id, { status: 'PAID', paid_at: now, ...totals }, conn);
  if (order.tableId) await update('dining_tables', order.tableId, { status: 'NEEDS_CLEANING', guests: null, opened_at: null }, conn);

  const { count } = await one('SELECT COUNT(*) AS count FROM payments', [], conn);
  const code = `PAY-${wibDate(now).replaceAll('-', '')}-${String(count + 1).padStart(5, '0')}`;
  const paymentId = await insert(
    'payments',
    {
      code,
      order_id: order.id,
      shift_id: shift.id,
      cashier_id: user.id,
      method,
      amount: totals.total,
      paid_amount: paid,
      change_amount: paid - totals.total,
      reference: typeof reference === 'string' ? reference.slice(0, 100) : '',
      created_at: now,
    },
    conn
  );

  // Potong stok: takaran resep x qty, HPP pakai harga beli bahan saat itu
  let cogs = 0;
  for (const item of items.filter((i) => i.status !== 'VOID')) {
    const recipe = await query(
      'SELECT r.ingredient_id, r.qty, i.cost FROM recipe_items r JOIN ingredients i ON i.id = r.ingredient_id WHERE r.menu_item_id = ?',
      [item.menuItemId],
      conn
    );
    for (const row of recipe) {
      const used = round3(row.qty * item.qty);
      cogs += used * row.cost;
      await moveStock(conn, { ingredientId: row.ingredientId, type: 'SALE', qty: -used, refType: 'ORDER', refId: order.id, reason: order.code, userId: user.id }, now);
    }
  }

  await addJournal(conn, {
    description: `Penjualan ${order.code}`,
    sourceType: 'SALE',
    sourceId: order.id,
    createdBy: user.id,
    lines: [
      { account: method === 'CASH' ? '1101' : '1102', debit: totals.total },
      { account: '4101', credit: totals.subtotal },
      { account: '4102', credit: totals.service },
      { account: '2102', credit: totals.tax },
    ],
  }, now);
  if (Math.round(cogs) > 0) {
    await addJournal(conn, {
      description: `HPP ${order.code}`,
      sourceType: 'SALE',
      sourceId: order.id,
      createdBy: user.id,
      lines: [{ account: '5101', debit: cogs }, { account: '1201', credit: cogs }],
    }, now);
  }
  return paymentId;
}

// ===== Shift kasir =====
export async function closeShift(conn, shift, closingCash, now) {
  const { cash } = await one("SELECT COALESCE(SUM(amount), 0) AS cash FROM payments WHERE shift_id = ? AND method = 'CASH'", [shift.id], conn);
  const expected = shift.openingCash + Number(cash);
  await update('shifts', shift.id, { expected_cash: expected, closing_cash: closingCash, difference: closingCash - expected, closed_at: now }, conn);
}

// ===== Penerimaan barang PO: stok bertambah, harga bahan = harga beli terakhir, jurnal pembelian =====
export async function receivePurchaseOrder(conn, poId, { items, photoUrls, notes = '', user }, now) {
  validate([
    ['photoUrls', Array.isArray(photoUrls) && photoUrls.length > 0 && photoUrls.every((u) => typeof u === 'string' && u.startsWith('/uploads/')), 'Minimal satu foto surat jalan (unggah lewat POST /uploads)'],
  ]);
  const po = await one('SELECT * FROM purchase_orders WHERE id = ? FOR UPDATE', [poId], conn);
  if (!po) throw notFound('Purchase order');
  if (!['APPROVED', 'PARTIALLY_RECEIVED'].includes(po.status)) throw conflict('Hanya PO yang sudah disetujui yang bisa diterima');

  const poItems = await query('SELECT p.*, i.name FROM po_items p JOIN ingredients i ON i.id = p.ingredient_id WHERE p.po_id = ?', [po.id], conn);
  // Tanpa daftar item = terima semua sisa
  const received = (items ?? poItems.map((p) => ({ poItemId: p.id, qty: round3(p.qty - p.receivedQty) }))).filter((r) => r.qty > 0);
  if (received.length === 0) throw badRequest('Tidak ada item yang diterima');

  const receiptId = await insert('goods_receipts', { po_id: po.id, received_by: user.id, photo_urls: JSON.stringify(photoUrls), notes, created_at: now }, conn);
  let value = 0;
  for (const [index, row] of received.entries()) {
    const poItem = poItems.find((p) => p.id === row.poItemId);
    const remaining = poItem ? round3(poItem.qty - poItem.receivedQty) : 0;
    validate([[`items[${index}].qty`, poItem && typeof row.qty === 'number' && row.qty <= remaining, `Qty maksimal ${remaining}`]]);

    const ingredient = await one('SELECT * FROM ingredients WHERE id = ? FOR UPDATE', [poItem.ingredientId], conn);
    await update('ingredients', ingredient.id, { cost: poItem.unitPrice }, conn);
    await moveStock(conn, { ingredientId: ingredient.id, type: 'PURCHASE', qty: row.qty, unitCost: poItem.unitPrice, refType: 'PO', refId: po.id, reason: po.code, userId: user.id }, now);
    await update('po_items', poItem.id, { received_qty: round3(poItem.receivedQty + row.qty) }, conn);
    await insert('gr_items', { receipt_id: receiptId, po_item_id: poItem.id, qty: row.qty, unit_price: poItem.unitPrice }, conn);
    poItem.receivedQty = round3(poItem.receivedQty + row.qty);
    value += row.qty * poItem.unitPrice;
  }

  const allReceived = poItems.every((p) => p.receivedQty >= p.qty);
  await update('purchase_orders', po.id, { status: allReceived ? 'RECEIVED' : 'PARTIALLY_RECEIVED' }, conn);
  await addJournal(conn, {
    description: `Penerimaan ${po.code} (${po.paymentTerm === 'CASH' ? 'tunai' : 'tempo'})`,
    sourceType: 'PURCHASE',
    sourceId: po.id,
    createdBy: user.id,
    lines: [{ account: '1201', debit: value }, { account: po.paymentTerm === 'CASH' ? '1101' : '2101', credit: value }],
  }, now);
  return receiptId;
}

// ===== Pengeluaran: jurnal beban otomatis (debit akun beban, kredit kas) =====
export async function addExpense(conn, { date, category, amount, notes, photoUrl = null, user }, now) {
  const expenseId = await insert(
    'expenses',
    { date, category, account_code: EXPENSE_ACCOUNTS[category], amount, notes: notes.trim(), photo_url: photoUrl, created_by: user.id, created_at: now },
    conn
  );
  await addJournal(conn, {
    date,
    description: `Pengeluaran: ${notes.trim()}`,
    sourceType: 'EXPENSE',
    sourceId: expenseId,
    createdBy: user.id,
    lines: [{ account: EXPENSE_ACCOUNTS[category], debit: amount }, { account: '1101', credit: amount }],
  }, now);
  return expenseId;
}

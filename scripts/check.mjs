// Cek cepat fungsi hitungan: npm run check
import assert from 'node:assert/strict';
import {
  getHpp,
  getStockStatus,
  getPoTotal,
  getOrderTotals,
  getProfitLoss,
  inDateRange,
} from '../src/lib/calc.js';
import { findLink } from '../src/constants/nav.js';

assert.equal(getHpp([{ qty: 150, cost: 13 }, { qty: 1, cost: 2200 }]), 4150);

assert.equal(getStockStatus({ stock: 0, minStock: 5 }), 'OUT');
assert.equal(getStockStatus({ stock: 5, minStock: 5 }), 'LOW');
assert.equal(getStockStatus({ stock: 6, minStock: 5 }), 'SAFE');

assert.equal(getPoTotal({ items: [{ qty: 2, price: 1500 }, { qty: 10, price: 52 }] }), 3520);

// Item VOID tidak dihitung; pajak 10% setelah service 5%
assert.deepEqual(
  getOrderTotals([{ qty: 2, price: 10000, status: 'SERVED' }, { qty: 1, price: 5000, status: 'VOID' }], 10, 5),
  { subtotal: 20000, service: 1000, tax: 2100, total: 23100 }
);

assert.deepEqual(getProfitLoss([{ total: 1000, cogs: 300 }], [{ amount: 200 }]), {
  revenue: 1000,
  cogs: 300,
  grossProfit: 700,
  totalExpenses: 200,
  netProfit: 500,
});

assert.ok(inDateRange('2026-10-24T10:00:00', '2026-10-24', '2026-10-24'));
assert.ok(!inDateRange('2026-10-25', '2026-10-01', '2026-10-24'));
assert.ok(inDateRange('2026-10-25', '', ''));

assert.equal(findLink('/menu/categories').label, 'Kategori');
assert.equal(findLink('/menu/3').label, 'Daftar Menu');
assert.equal(findLink('/finance/journals/2').label, 'Jurnal');
assert.equal(findLink('/menus'), undefined);
assert.equal(findLink('/profile'), undefined);

console.log('Semua cek lulus.');

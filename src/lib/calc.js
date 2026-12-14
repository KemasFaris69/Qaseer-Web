// HPP per porsi = jumlah (takaran x harga bahan)
export const getHpp = (recipe) => recipe.reduce((total, item) => total + item.qty * item.cost, 0);

// Habis jika stok 0, Menipis jika stok <= stok minimum
export const getStockStatus = (item) => {
  if (item.stock === 0) return 'OUT';
  if (item.stock <= item.minStock) return 'LOW';
  return 'SAFE';
};

export const getPoTotal = (po) => po.items.reduce((total, item) => total + item.qty * item.price, 0);

// Subtotal item yang tidak dibatalkan, lalu service dan pajak (pajak dihitung setelah service)
export const getOrderTotals = (items, taxPercent = 10, servicePercent = 0) => {
  const subtotal = items
    .filter((item) => item.status !== 'VOID')
    .reduce((total, item) => total + item.qty * item.price, 0);
  const service = Math.round((subtotal * servicePercent) / 100);
  const tax = Math.round(((subtotal + service) * taxPercent) / 100);
  return { subtotal, service, tax, total: subtotal + service + tax };
};

// Laba rugi dari penjualan harian dan pengeluaran pada rentang tanggal yang sama
export const getProfitLoss = (salesDaily, expenses) => {
  const revenue = salesDaily.reduce((total, day) => total + day.total, 0);
  const cogs = salesDaily.reduce((total, day) => total + day.cogs, 0);
  const totalExpenses = expenses.reduce((total, item) => total + item.amount, 0);
  return { revenue, cogs, grossProfit: revenue - cogs, totalExpenses, netProfit: revenue - cogs - totalExpenses };
};

export const sumBy = (rows, key) => rows.reduce((total, row) => total + row[key], 0);

// Tanggal ISO (2026-10-24 atau 2026-10-24T10:00) masuk rentang [from, to], batas kosong = tidak dibatasi
export const inDateRange = (isoDate, from, to) => {
  const day = isoDate.slice(0, 10);
  return (!from || day >= from) && (!to || day <= to);
};

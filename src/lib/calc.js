// HPP per porsi = jumlah (takaran x harga bahan)
export const getHpp = (recipe) => recipe.reduce((total, item) => total + item.qty * item.cost, 0);

export const getMargin = (price, hpp) => ((price - hpp) / price) * 100;

// Habis jika stok 0, Menipis jika stok <= stok minimum
export const getStockStatus = (item) => {
  if (item.stock === 0) return 'OUT';
  if (item.stock <= item.minStock) return 'LOW';
  return 'SAFE';
};

export const getPoTotal = (po) => po.items.reduce((total, item) => total + item.qty * item.price, 0);

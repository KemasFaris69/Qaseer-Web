// Label dan warna status, sama dengan aplikasi mobile Qaseer.
export const STATUS = {
  // Meja (juga dipakai untuk ketersediaan menu)
  AVAILABLE: { label: 'Tersedia', tone: 'success' },
  OCCUPIED: { label: 'Terisi', tone: 'warning' },
  RESERVED: { label: 'Dipesan', tone: 'info' },
  NEEDS_CLEANING: { label: 'Perlu Dibersihkan', tone: 'neutral' },
  // Stok bahan
  SAFE: { label: 'Aman', tone: 'success' },
  LOW: { label: 'Menipis', tone: 'warning' },
  OUT: { label: 'Habis', tone: 'danger' },
  // Purchase Order
  DRAFT: { label: 'Draft', tone: 'neutral' },
  SUBMITTED: { label: 'Diajukan', tone: 'info' },
  APPROVED: { label: 'Disetujui', tone: 'success' },
  PARTIALLY_RECEIVED: { label: 'Diterima Sebagian', tone: 'warning' },
  RECEIVED: { label: 'Diterima', tone: 'success' },
  REJECTED: { label: 'Ditolak', tone: 'danger' },
  CANCELLED: { label: 'Dibatalkan', tone: 'danger' },
  // Pesanan
  ACTIVE: { label: 'Aktif', tone: 'info' },
  PAID: { label: 'Dibayar', tone: 'success' },
  // Item pesanan
  QUEUED: { label: 'Antre', tone: 'neutral' },
  COOKING: { label: 'Dimasak', tone: 'warning' },
  READY: { label: 'Siap', tone: 'success' },
  SERVED: { label: 'Disajikan', tone: 'info' },
  VOID: { label: 'Dibatalkan', tone: 'danger' },
  // User
  USER_ACTIVE: { label: 'Aktif', tone: 'success' },
  USER_INACTIVE: { label: 'Nonaktif', tone: 'neutral' },
};

export const PAYMENT_METHODS = { CASH: 'Tunai', QRIS: 'QRIS', CARD: 'Kartu', TRANSFER: 'Transfer' };

export const ORDER_TYPES = { DINE_IN: 'Dine-in', TAKEAWAY: 'Takeaway' };

export const MOVEMENT_TYPES = {
  SALE: 'Penjualan',
  PURCHASE: 'Pembelian',
  ADJUSTMENT_IN: 'Penyesuaian masuk',
  ADJUSTMENT_OUT: 'Penyesuaian keluar',
};

export const JOURNAL_SOURCES = {
  SALE: 'Penjualan',
  PURCHASE: 'Pembelian',
  EXPENSE: 'Pengeluaran',
  MANUAL: 'Manual',
};

// Kategori pengeluaran dan akun beban yang dibebani
export const EXPENSE_CATEGORIES = {
  Operasional: '6101',
  Utilitas: '6102',
  'Gaji Harian': '6103',
  'Lain-lain': '6105',
};

export const ACCOUNT_TYPES = {
  ASSET: 'Aset',
  LIABILITY: 'Kewajiban',
  EQUITY: 'Ekuitas',
  REVENUE: 'Pendapatan',
  COGS: 'Beban Pokok',
  EXPENSE: 'Beban',
};

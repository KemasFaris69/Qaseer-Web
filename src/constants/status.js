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
  RECEIVED: { label: 'Diterima', tone: 'success' },
  REJECTED: { label: 'Ditolak', tone: 'danger' },
};

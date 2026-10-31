// Rp 28.000
export const rp = (value) => `Rp ${Math.round(value).toLocaleString('id-ID')}`;

// Rp 4,3 jt (dipakai di grafik)
export const rpShort = (value) => `Rp ${(value / 1_000_000).toFixed(1).replace('.', ',')} jt`;

// 24 Okt 2026
export const tgl = (isoDate) =>
  new Date(isoDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

// 65,8%
export const persen = (value) => `${value.toFixed(1).replace('.', ',')}%`;

// Rp 28.000
export const rp = (value) => `Rp ${Math.round(value).toLocaleString('id-ID')}`;

// Rp 4,3 jt (dipakai di grafik)
export const rpShort = (value) => `Rp ${(value / 1_000_000).toFixed(1).replace('.', ',')} jt`;

// 24 Okt 2026
export const tgl = (isoDate) =>
  new Date(isoDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

// 24 Okt 2026, 14.30
export const tglJam = (isoDate) =>
  new Date(isoDate).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

// 12.500
export const angka = (value) => value.toLocaleString('id-ID');

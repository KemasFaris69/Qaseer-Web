import Link from 'next/link';

// Tampilan loading, error, kosong, dan akses ditolak yang dipakai ulang di semua halaman.

export function Loading({ rows = 4 }) {
  return (
    <div className="skeleton-list" aria-busy="true">
      <span className="sr-only" role="status">Memuat data...</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton" />
      ))}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state-box" role="alert">
      <p className="state-title">Gagal memuat data</p>
      <p className="muted">{message}</p>
      <button type="button" className="btn btn-primary" onClick={onRetry}>
        Coba Lagi
      </button>
    </div>
  );
}

export function EmptyState({ title, children }) {
  return (
    <div className="state-box">
      <p className="state-title">{title}</p>
      {children}
    </div>
  );
}

export function Forbidden() {
  return (
    <section className="card state-box">
      <h1>Akses ditolak</h1>
      <p className="muted">Peran kamu tidak memiliki izin untuk membuka halaman ini.</p>
      <Link href="/dashboard" className="btn btn-primary">
        Kembali ke Dashboard
      </Link>
    </section>
  );
}

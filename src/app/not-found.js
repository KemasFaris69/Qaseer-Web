import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="center-page">
      <section className="card state-box">
        <h1>Halaman tidak ditemukan</h1>
        <p className="muted">Alamat yang kamu buka tidak ada.</p>
        <Link href="/dashboard" className="btn btn-primary">
          Kembali ke Dashboard
        </Link>
      </section>
    </main>
  );
}

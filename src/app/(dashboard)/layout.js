'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import { Forbidden } from '@/components/StateView';
import { UserContext } from '@/hooks/useUser';
import { findLink } from '@/constants/nav';

export default function DashboardLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  // Belum login (atau sesi versi lama tanpa permission) -> ke login, lalu kembali ke halaman ini
  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem('qaseer_user') || 'null');
    if (saved?.permissions) setUser(saved);
    else router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [router, pathname]);

  // Tombol Esc menutup sidebar di layar kecil
  useEffect(() => {
    const handleKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  // Dipakai halaman Profil saat nama diubah, agar header ikut berubah
  const updateUser = (changes) => {
    const updated = { ...user, ...changes };
    localStorage.setItem('qaseer_user', JSON.stringify(updated));
    setUser(updated);
  };

  const logout = () => {
    localStorage.removeItem('qaseer_user');
    sessionStorage.clear(); // buang perubahan data mock dari useFetch
    router.push('/login');
  };

  if (!user) return null;

  // Guard halaman: izin diambil dari menu yang cocok dengan URL (lihat constants/nav.js)
  const link = findLink(pathname);
  const allowed = !link || user.permissions.includes(link.permission);

  return (
    <UserContext.Provider value={{ user, updateUser }}>
      <div className="app">
        <a href="#konten" className="skip-link">
          Lewati ke konten utama
        </a>
        <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />

        <div className="app-body">
          <header className="topbar">
            <button
              type="button"
              className="btn btn-soft menu-toggle"
              aria-expanded={menuOpen}
              aria-controls="sidebar"
              onClick={() => setMenuOpen(true)}
            >
              Menu
            </button>
            <Link href="/profile" className="topbar-user" aria-label={`Profil ${user.name}`}>
              <span className="strong">{user.name}</span>
              <span className="muted small">{user.role}</span>
            </Link>
            <button type="button" className="btn btn-soft" onClick={logout}>
              Keluar
            </button>
          </header>

          <main id="konten" className="content">
            {allowed ? children : <Forbidden />}
          </main>
        </div>
      </div>
    </UserContext.Provider>
  );
}

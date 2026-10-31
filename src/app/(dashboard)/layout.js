'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

export default function DashboardLayout({ children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  // Belum login -> kembali ke halaman login
  useEffect(() => {
    const saved = localStorage.getItem('qaseer_user');
    if (saved) setUser(JSON.parse(saved));
    else router.replace('/login');
  }, [router]);

  // Tombol Esc menutup sidebar di layar kecil
  useEffect(() => {
    const handleKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const logout = () => {
    localStorage.removeItem('qaseer_user');
    router.push('/login');
  };

  if (!user) return null;

  return (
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
          <div className="topbar-user">
            <span className="strong">{user.name}</span>
            <span className="muted small">{user.role}</span>
          </div>
          <button type="button" className="btn btn-soft" onClick={logout}>
            Keluar
          </button>
        </header>

        <main id="konten" className="content">
          {children}
        </main>
      </div>
    </div>
  );
}

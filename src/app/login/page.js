'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate({ email, password }) {
  const errors = {};
  if (!email) errors.email = 'Email wajib diisi.';
  else if (!EMAIL_REGEX.test(email)) errors.email = 'Format email tidak valid.';
  if (!password) errors.password = 'Password wajib diisi.';
  else if (password.length < 8) errors.password = 'Password minimal 8 karakter.';
  return errors;
}

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    const newErrors = validate(form);
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setLoading(true);
    try {
      const [usersRes, rolesRes] = await Promise.all([fetch('/data/users.json'), fetch('/data/roles.json')]);
      if (!usersRes.ok || !rolesRes.ok) throw new Error();
      const users = await usersRes.json();
      const roles = await rolesRes.json();

      const email = form.email.trim().toLowerCase();
      const user = users.find((u) => u.email === email && u.password === form.password);
      const permissions = roles.find((r) => r.name === user?.role)?.permissions ?? [];

      if (!user) {
        setMessage('Email atau password salah. Coba lagi.');
      } else if (!user.isActive) {
        setMessage('Akun kamu dinonaktifkan. Hubungi owner restoran.');
      } else if (!permissions.includes('backoffice:access')) {
        setMessage('Akun Anda hanya dapat digunakan di aplikasi mobile Qaseer.');
      } else {
        localStorage.setItem(
          'qaseer_user',
          JSON.stringify({ id: user.id, name: user.name, email: user.email, role: user.role, permissions })
        );
        // Kembali ke halaman yang tadi diminta, hanya path internal (cegah redirect ke situs lain)
        const next = new URLSearchParams(window.location.search).get('next');
        router.push(/^\/(?![/\\])/.test(next ?? '') ? next : '/dashboard');
      }
    } catch {
      setMessage('Tidak dapat terhubung ke server. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="center-page">
      <section className="card login-card" aria-labelledby="login-title">
        <p className="brand">
          Qaseer<span>.</span>
        </p>
        <div>
          <h1 id="login-title">Masuk ke Backoffice</h1>
          <p className="muted">Kelola menu, stok, dan pembelian restoran kamu.</p>
        </div>

        {message && (
          <p className="alert" role="alert">
            {message}
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              className="input"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? 'email-error' : undefined}
            />
            {errors.email && (
              <p id="email-error" className="field-error">
                {errors.email}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              className="input"
              autoComplete="current-password"
              value={form.password}
              onChange={handleChange}
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? 'password-error' : undefined}
            />
            {errors.password && (
              <p id="password-error" className="field-error">
                {errors.password}
              </p>
            )}
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>

        <p className="muted small">
          Akun demo (password: password123): owner@qaseer.id, manager@qaseer.id, gudang@qaseer.id,
          akuntan@qaseer.id
        </p>
      </section>
    </main>
  );
}

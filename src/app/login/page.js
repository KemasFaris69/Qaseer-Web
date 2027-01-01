'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

const ROLE_PERMISSIONS = {
  owner: [
    'backoffice:access',
    'dashboard:read',
    'order:read',
    'payment:read',
    'table:read',
    'menu:read',
    'menu:manage',
    'inventory:read',
    'supplier:read',
    'po:read',
    'po:approve',
    'finance:read',
    'account:manage',
    'report:read',
    'user:read',
    'role:read',
    'settings:read',
  ],
  manager: [
    'backoffice:access',
    'dashboard:read',
    'order:read',
    'payment:read',
    'table:read',
    'menu:read',
    'menu:manage',
    'inventory:read',
    'supplier:read',
    'po:read',
    'report:read',
  ],
  gudang: [
    'backoffice:access',
    'dashboard:read',
    'inventory:read',
    'supplier:read',
    'po:read',
  ],
  akuntan: [
    'backoffice:access',
    'dashboard:read',
    'payment:read',
    'po:read',
    'finance:read',
    'account:manage',
    'report:read',
  ],
};

export default function LoginPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    email: '',
    password: '',
  });

  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = (values) => {
    const nextErrors = {};

    if (!values.email.trim()) {
      nextErrors.email = 'Email wajib diisi.';
    } else if (!values.email.includes('@')) {
      nextErrors.email = 'Email tidak valid.';
    }

    if (!values.password) {
      nextErrors.password = 'Password wajib diisi.';
    }

    return nextErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');

    const newErrors = validate(form);
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) return;

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: form.email.trim().toLowerCase(),
          password: form.password,
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        setMessage(result.message || 'Login gagal. Periksa email dan password.');
        return;
      }

      const rawUser = result.user ?? result.data?.user;
      const accessToken = result.token ?? result.data?.accessToken;

      if (!rawUser || !accessToken) {
        setMessage('Respons autentikasi tidak valid.');
        return;
      }

      const normalizedUser = {
        ...rawUser,
        permissions:
          Array.isArray(rawUser.permissions) && rawUser.permissions.length > 0
            ? rawUser.permissions
            : ROLE_PERMISSIONS[String(rawUser.role || '').toLowerCase()] || [],
      };

      if (!normalizedUser.permissions.includes('backoffice:access')) {
        setMessage('Akun Anda tidak memiliki akses Backoffice.');
        return;
      }

      localStorage.setItem('qaseer_user', JSON.stringify(normalizedUser));
      sessionStorage.setItem('qaseer_access_token', accessToken);

      const nextParam =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('next')
          : null;
      const targetPath =
        nextParam && nextParam.startsWith('/') ? nextParam : '/dashboard';

      router.replace(targetPath);
    } catch {
      setMessage('Tidak dapat terhubung ke server. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: '24px',
      }}
    >
      <section
        className="card"
        style={{
          width: '100%',
          maxWidth: '480px',
          padding: '40px',
        }}
      >
        <h1
          style={{
            fontSize: '36px',
            fontWeight: 900,
            marginBottom: '32px',
          }}
        >
          Qaseer<span style={{ color: '#ff7a18' }}>.</span>
        </h1>

        <h2>Masuk ke Backoffice</h2>

        <p className="muted">
          Kelola menu, stok, dan pembelian restoran kamu.
        </p>

        <form
          onSubmit={handleSubmit}
          style={{
            display: 'grid',
            gap: '18px',
            marginTop: '24px',
          }}
        >
          <div>
            <label htmlFor="email">Email</label>

            <input
              id="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) =>
                setForm({
                  ...form,
                  email: e.target.value,
                })
              }
              style={{
                width: '100%',
                padding: '14px',
                marginTop: '8px',
                borderRadius: '12px',
                border: '1px solid #ccc',
              }}
            />

            {errors.email && (
              <p style={{ color: '#b91c1c' }}>{errors.email}</p>
            )}
          </div>

          <div>
            <label htmlFor="password">Password</label>

            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={form.password}
              onChange={(e) =>
                setForm({
                  ...form,
                  password: e.target.value,
                })
              }
              style={{
                width: '100%',
                padding: '14px',
                marginTop: '8px',
                borderRadius: '12px',
                border: '1px solid #ccc',
              }}
            />

            {errors.password && (
              <p style={{ color: '#b91c1c' }}>{errors.password}</p>
            )}
          </div>

          {message && (
            <p role="alert" style={{ color: '#b91c1c' }}>
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '14px',
              borderRadius: '30px',
              background: '#c44b00',
              color: '#fff',
              fontWeight: 700,
              border: 'none',
              cursor: loading ? 'wait' : 'pointer',
            }}
          >
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>

        <p className="muted small" style={{ marginTop: '24px' }}>
          Akun demo (password: password123): owner@qaseer.id,
          manager@qaseer.id, gudang@qaseer.id, akuntan@qaseer.id
        </p>
      </section>
    </main>
  );
}
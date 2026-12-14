'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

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
    const errors = {};

    if (!values.email.trim()) {
      errors.email = 'Email wajib diisi.';
    } else if (!values.email.includes('@')) {
      errors.email = 'Email tidak valid.';
    }

    if (!values.password) {
      errors.password = 'Password wajib diisi.';
    }

    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');

    const newErrors = validate(form);
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) return;

    setLoading(true);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/login`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: form.email.trim().toLowerCase(),
            password: form.password,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        setMessage('Login gagal. Periksa email dan password.');
        return;
      }

      const { user, accessToken } = result.data;

      if (!user || !accessToken) {
        setMessage('Respons autentikasi tidak valid.');
        return;
      }

      if (!user.permissions?.includes('backoffice:access')) {
        setMessage('Akun Anda tidak memiliki akses Backoffice.');
        return;
      }

      localStorage.setItem(
        'qaseer_user',
        JSON.stringify(user)
      );

      sessionStorage.setItem(
        'qaseer_access_token',
        accessToken
      );

      router.replace('/dashboard');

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
              <p style={{ color: '#b91c1c' }}>
                {errors.email}
              </p>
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
              <p style={{ color: '#b91c1c' }}>
                {errors.password}
              </p>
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

        <p
          className="muted small"
          style={{ marginTop: '24px' }}
        >
          Akun demo (password: password123):
          owner@qaseer.id, manager@qaseer.id,
          gudang@qaseer.id, akuntan@qaseer.id
        </p>
      </section>
    </main>
  );
}
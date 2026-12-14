'use client';

import { useState } from 'react';
import useFetch from '@/hooks/useFetch';
import useForm from '@/hooks/useForm';
import useUser from '@/hooks/useUser';
import StatusBadge from '@/components/StatusBadge';
import Field from '@/components/Field';
import { Loading, ErrorState, EmptyState } from '@/components/StateView';
import { tglJam } from '@/lib/format';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMPTY = { name: '', email: '', role: '', password: '' };

// Password sementara acak untuk reset (wajib diganti saat login berikutnya)
const tempPassword = () => `Qsr${Math.random().toString(36).slice(2, 8)}`;

export default function UsersPage() {
  const { data: users, setData: setUsers, loading, error, retry } = useFetch('/data/users.json');
  const { data: roles } = useFetch('/data/roles.json');
  const { user: me, can } = useUser();
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');

  const filtered = (users ?? []).filter(
    (u) => u.name.toLowerCase().includes(search.toLowerCase()) || u.email.includes(search.toLowerCase())
  );

  const validate = (values) => {
    const errors = {};
    const email = values.email.trim().toLowerCase();
    if (!values.name.trim()) errors.name = 'Nama wajib diisi.';
    if (!EMAIL_REGEX.test(email)) errors.email = 'Format email tidak valid.';
    else if (users.some((u) => u.email === email)) errors.email = 'Email sudah dipakai user lain.';
    if (!values.role) errors.role = 'Pilih role.';
    if (values.password.length < 8) errors.password = 'Password minimal 8 karakter.';
    return errors;
  };
  const form = useForm(EMPTY, validate);

  // shortcut: user baru hanya tersimpan di sesi tab ini, belum bisa dipakai login sampai ada backend
  const addUser = (values) => {
    const newUser = {
      id: Date.now(),
      name: values.name.trim(),
      email: values.email.trim().toLowerCase(),
      password: values.password,
      role: values.role,
      isActive: true,
      mustChangePassword: true,
      lastLogin: null,
    };
    setUsers([...users, newUser]);
    setNotice(`${newUser.name} ditambahkan sebagai ${newUser.role}.`);
    form.reset();
  };

  // User dinonaktifkan, tidak dihapus, agar riwayat transaksinya tetap utuh
  const toggleActive = (target) => {
    if (target.id === me.id) return setNotice('Kamu tidak dapat menonaktifkan akunmu sendiri.');
    setUsers(users.map((u) => (u.id === target.id ? { ...u, isActive: !u.isActive } : u)));
    setNotice(`${target.name} ${target.isActive ? 'dinonaktifkan' : 'diaktifkan'}.`);
  };

  const resetPassword = (target) => {
    if (!window.confirm(`Reset password ${target.name}?`)) return;
    const password = tempPassword();
    setUsers(users.map((u) => (u.id === target.id ? { ...u, password, mustChangePassword: true } : u)));
    setNotice(`Password sementara ${target.name}: ${password} (wajib diganti saat login berikutnya).`);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>User</h1>
          <p className="muted">Akun staf untuk aplikasi mobile dan Backoffice</p>
        </div>
      </div>

      <p className="notice" role="status" aria-live="polite">
        {notice}
      </p>

      <div className="grid-detail">
        <section className="card">
          <div className="toolbar">
            <div className="field">
              <label htmlFor="search">Cari nama atau email</label>
              <input id="search" type="search" className="input" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>

          {loading && <Loading />}
          {error && <ErrorState message={error} onRetry={retry} />}
          {users && filtered.length === 0 && <EmptyState title="User tidak ditemukan" />}
          {filtered.length > 0 && (
            <div className="table-wrap">
              <table>
                <caption className="sr-only">Daftar user</caption>
                <thead>
                  <tr>
                    <th scope="col">Nama</th>
                    <th scope="col">Email</th>
                    <th scope="col">Role</th>
                    <th scope="col">Status</th>
                    <th scope="col">Login terakhir</th>
                    {can('user:manage') && (
                      <th scope="col">
                        <span className="sr-only">Aksi</span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((u) => (
                    <tr key={u.id}>
                      <td className="strong">
                        {u.name}
                        {u.id === me.id && <span className="muted small"> (kamu)</span>}
                      </td>
                      <td>{u.email}</td>
                      <td>{u.role}</td>
                      <td>
                        <StatusBadge status={u.isActive ? 'USER_ACTIVE' : 'USER_INACTIVE'} />
                      </td>
                      <td>{u.lastLogin ? tglJam(u.lastLogin) : 'Belum pernah'}</td>
                      {can('user:manage') && (
                        <td>
                          <div className="card-actions">
                            <button
                              type="button"
                              className="btn btn-soft btn-sm"
                              onClick={() => toggleActive(u)}
                              disabled={u.id === me.id}
                            >
                              {u.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                              <span className="sr-only"> {u.name}</span>
                            </button>
                            <button type="button" className="btn btn-soft btn-sm" onClick={() => resetPassword(u)}>
                              Reset Password<span className="sr-only"> {u.name}</span>
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {can('user:manage') && (
          <section className="card" aria-labelledby="user-form-title">
            <h2 id="user-form-title">Tambah user</h2>
            <form onSubmit={form.handleSubmit(addUser)} noValidate className="stack">
              <Field id="name" name="name" label="Nama" value={form.values.name} onChange={form.handleChange} error={form.errors.name} />
              <Field
                id="email"
                name="email"
                label="Email"
                type="email"
                value={form.values.email}
                onChange={form.handleChange}
                error={form.errors.email}
              />
              <Field id="role" name="role" label="Role" as="select" value={form.values.role} onChange={form.handleChange} error={form.errors.role}>
                <option value="">Pilih role</option>
                {(roles ?? []).map((r) => (
                  <option key={r.id}>{r.name}</option>
                ))}
              </Field>
              <Field
                id="password"
                name="password"
                label="Password sementara"
                type="password"
                autoComplete="new-password"
                hint="Wajib diganti user saat login pertama"
                value={form.values.password}
                onChange={form.handleChange}
                error={form.errors.password}
              />
              <button type="submit" className="btn btn-primary" disabled={!users}>
                Simpan
              </button>
            </form>
          </section>
        )}
      </div>
    </>
  );
}

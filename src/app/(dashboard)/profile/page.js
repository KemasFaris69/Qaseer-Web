'use client';

import { useState } from 'react';
import useFetch from '@/hooks/useFetch';
import useForm from '@/hooks/useForm';
import useUser from '@/hooks/useUser';
import Field from '@/components/Field';

export default function ProfilePage() {
  const { user, updateUser } = useUser();
  const { data: users, setData: setUsers } = useFetch('/data/users.json');
  const [notice, setNotice] = useState('');

  const nameForm = useForm({ name: user.name }, (values) => (values.name.trim() ? {} : { name: 'Nama wajib diisi.' }));

  const validatePassword = (values) => {
    const errors = {};
    const me = users?.find((u) => u.id === user.id);
    if (!values.oldPassword) errors.oldPassword = 'Masukkan password lama.';
    else if (me && me.password !== values.oldPassword) errors.oldPassword = 'Password lama salah.';
    if (values.newPassword.length < 8) errors.newPassword = 'Password baru minimal 8 karakter.';
    else if (values.newPassword === values.oldPassword) errors.newPassword = 'Password baru harus berbeda dari password lama.';
    if (values.confirmPassword !== values.newPassword) errors.confirmPassword = 'Konfirmasi password tidak sama.';
    return errors;
  };
  const passwordForm = useForm({ oldPassword: '', newPassword: '', confirmPassword: '' }, validatePassword);

  const saveName = (values) => {
    updateUser({ name: values.name.trim() });
    setNotice('Nama diperbarui.');
  };

  // shortcut: password baru hanya tersimpan di sesi tab ini (mock API), login tetap memakai users.json
  const savePassword = (values) => {
    setUsers(users.map((u) => (u.id === user.id ? { ...u, password: values.newPassword, mustChangePassword: false } : u)));
    setNotice('Password diperbarui.');
    passwordForm.reset();
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Profil</h1>
          <p className="muted">
            {user.email} · {user.role}
          </p>
        </div>
      </div>

      <p className="notice" role="status" aria-live="polite">
        {notice}
      </p>

      <div className="grid-2">
        <section className="card" aria-labelledby="name-title">
          <h2 id="name-title">Data diri</h2>
          <form onSubmit={nameForm.handleSubmit(saveName)} noValidate className="stack">
            <Field
              id="name"
              name="name"
              label="Nama"
              autoComplete="name"
              value={nameForm.values.name}
              onChange={nameForm.handleChange}
              error={nameForm.errors.name}
            />
            <button type="submit" className="btn btn-primary">
              Simpan Nama
            </button>
          </form>
        </section>

        <section className="card" aria-labelledby="password-title">
          <h2 id="password-title">Ganti password</h2>
          <form onSubmit={passwordForm.handleSubmit(savePassword)} noValidate className="stack">
            <Field
              id="oldPassword"
              name="oldPassword"
              label="Password lama"
              type="password"
              autoComplete="current-password"
              value={passwordForm.values.oldPassword}
              onChange={passwordForm.handleChange}
              error={passwordForm.errors.oldPassword}
            />
            <Field
              id="newPassword"
              name="newPassword"
              label="Password baru"
              type="password"
              autoComplete="new-password"
              value={passwordForm.values.newPassword}
              onChange={passwordForm.handleChange}
              error={passwordForm.errors.newPassword}
            />
            <Field
              id="confirmPassword"
              name="confirmPassword"
              label="Ulangi password baru"
              type="password"
              autoComplete="new-password"
              value={passwordForm.values.confirmPassword}
              onChange={passwordForm.handleChange}
              error={passwordForm.errors.confirmPassword}
            />
            <button type="submit" className="btn btn-primary" disabled={!users}>
              Ganti Password
            </button>
          </form>
        </section>
      </div>
    </>
  );
}

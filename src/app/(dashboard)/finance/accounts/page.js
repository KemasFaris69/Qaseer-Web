'use client';

import { useState } from 'react';
import useFetch from '@/hooks/useFetch';
import useForm from '@/hooks/useForm';
import Field from '@/components/Field';
import { Loading, ErrorState } from '@/components/StateView';
import { ACCOUNT_TYPES } from '@/constants/status';

export default function AccountsPage() {
  const { data: accounts, setData: setAccounts, loading, error, retry } = useFetch('/data/accounts.json');
  const [notice, setNotice] = useState('');

  const sorted = [...(accounts ?? [])].sort((a, b) => a.code.localeCompare(b.code));

  const validate = (values) => {
    const errors = {};
    if (!/^\d{4}$/.test(values.code)) errors.code = 'Kode akun 4 digit angka.';
    else if (accounts.some((a) => a.code === values.code)) errors.code = 'Kode akun sudah dipakai.';
    if (!values.name.trim()) errors.name = 'Nama akun wajib diisi.';
    return errors;
  };
  const form = useForm({ code: '', name: '', type: 'EXPENSE' }, validate);

  const addAccount = (values) => {
    setAccounts([...accounts, { id: Date.now(), code: values.code, name: values.name.trim(), type: values.type, isSystem: false, used: false }]);
    setNotice(`Akun ${values.code} ditambahkan.`);
    form.reset();
  };

  // Akun yang sudah dipakai jurnal atau akun bawaan tidak dapat dihapus
  const removeAccount = (account) => {
    if (!window.confirm(`Hapus akun ${account.code} ${account.name}?`)) return;
    setAccounts(accounts.filter((a) => a.id !== account.id));
    setNotice(`Akun ${account.code} dihapus.`);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Daftar Akun</h1>
          <p className="muted">Chart of accounts untuk jurnal otomatis dan manual</p>
        </div>
      </div>

      <p className="notice" role="status" aria-live="polite">
        {notice}
      </p>

      <div className="grid-detail">
        <section className="card">
          {loading && <Loading />}
          {error && <ErrorState message={error} onRetry={retry} />}
          {accounts && (
            <div className="table-wrap">
              <table>
                <caption className="sr-only">Daftar akun</caption>
                <thead>
                  <tr>
                    <th scope="col">Kode</th>
                    <th scope="col">Nama akun</th>
                    <th scope="col">Tipe</th>
                    <th scope="col">
                      <span className="sr-only">Aksi</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((a) => (
                    <tr key={a.id}>
                      <td className="strong">{a.code}</td>
                      <td className="wrap">{a.name}</td>
                      <td>{ACCOUNT_TYPES[a.type]}</td>
                      <td>
                        {a.isSystem || a.used ? (
                          <span className="muted small">{a.isSystem ? 'Bawaan' : 'Sudah dipakai'}</span>
                        ) : (
                          <button type="button" className="btn btn-soft btn-sm" onClick={() => removeAccount(a)}>
                            Hapus<span className="sr-only"> akun {a.code}</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card" aria-labelledby="account-form-title">
          <h2 id="account-form-title">Tambah akun</h2>
          <form onSubmit={form.handleSubmit(addAccount)} noValidate className="stack">
            <Field
              id="code"
              name="code"
              label="Kode akun"
              inputMode="numeric"
              placeholder="6106"
              value={form.values.code}
              onChange={form.handleChange}
              error={form.errors.code}
            />
            <Field id="name" name="name" label="Nama akun" value={form.values.name} onChange={form.handleChange} error={form.errors.name} />
            <Field id="type" name="type" label="Tipe" as="select" value={form.values.type} onChange={form.handleChange}>
              {Object.entries(ACCOUNT_TYPES).map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </Field>
            <button type="submit" className="btn btn-primary" disabled={!accounts}>
              Simpan
            </button>
          </form>
        </section>
      </div>
    </>
  );
}

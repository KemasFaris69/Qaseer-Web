'use client';

import { useState } from 'react';
import useFetch from '@/hooks/useFetch';
import useForm from '@/hooks/useForm';
import Field from '@/components/Field';
import { Loading, ErrorState, EmptyState } from '@/components/StateView';

export default function CategoriesPage() {
  const { data: categories, setData: setCategories, loading, error, retry } = useFetch('/data/categories.json');
  const { data: menus } = useFetch('/data/menu.json');
  const [notice, setNotice] = useState('');

  const sorted = [...(categories ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
  const menuCount = (name) => (menus ?? []).filter((m) => m.category === name).length;

  const validate = (values) => {
    const errors = {};
    const name = values.name.trim().toLowerCase();
    if (!name) errors.name = 'Nama kategori wajib diisi.';
    else if (categories.some((c) => c.name.toLowerCase() === name)) errors.name = 'Kategori sudah ada.';
    if (!(Number(values.sortOrder) >= 1)) errors.sortOrder = 'Urutan minimal 1.';
    return errors;
  };
  const form = useForm({ name: '', sortOrder: '' }, validate);

  const addCategory = (values) => {
    const newCategory = { id: Date.now(), name: values.name.trim(), sortOrder: Number(values.sortOrder) };
    setCategories([...categories, newCategory]);
    setNotice(`Kategori ${newCategory.name} ditambahkan.`);
    form.reset();
  };

  // Kategori yang masih berisi menu tidak boleh dihapus
  const removeCategory = (category) => {
    if (menuCount(category.name) > 0) {
      setNotice(`${category.name} masih berisi menu, pindahkan menunya dulu.`);
      return;
    }
    if (!window.confirm(`Hapus kategori ${category.name}?`)) return;
    setCategories(categories.filter((c) => c.id !== category.id));
    setNotice(`Kategori ${category.name} dihapus.`);
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Kategori Menu</h1>
          <p className="muted">Urutan kategori mengikuti tampilan di aplikasi kasir</p>
        </div>
      </div>

      <p className="notice" role="status" aria-live="polite">
        {notice}
      </p>

      <div className="grid-detail">
        <section className="card">
          {loading && <Loading />}
          {error && <ErrorState message={error} onRetry={retry} />}
          {categories && sorted.length === 0 && <EmptyState title="Belum ada kategori" />}
          {sorted.length > 0 && (
            <div className="table-wrap">
              <table>
                <caption className="sr-only">Daftar kategori menu</caption>
                <thead>
                  <tr>
                    <th scope="col" className="num">Urutan</th>
                    <th scope="col">Nama</th>
                    <th scope="col" className="num">Jumlah menu</th>
                    <th scope="col">
                      <span className="sr-only">Aksi</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((c) => (
                    <tr key={c.id}>
                      <td className="num">{c.sortOrder}</td>
                      <td className="strong">{c.name}</td>
                      <td className="num">{menuCount(c.name)}</td>
                      <td>
                        <button type="button" className="btn btn-soft btn-sm" onClick={() => removeCategory(c)}>
                          Hapus<span className="sr-only"> {c.name}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card" aria-labelledby="category-form-title">
          <h2 id="category-form-title">Tambah kategori</h2>
          <form onSubmit={form.handleSubmit(addCategory)} noValidate className="stack">
            <Field id="name" name="name" label="Nama kategori" value={form.values.name} onChange={form.handleChange} error={form.errors.name} />
            <Field
              id="sortOrder"
              name="sortOrder"
              label="Urutan tampil"
              type="number"
              min="1"
              value={form.values.sortOrder}
              onChange={form.handleChange}
              error={form.errors.sortOrder}
            />
            <button type="submit" className="btn btn-primary" disabled={!categories}>
              Simpan
            </button>
          </form>
        </section>
      </div>
    </>
  );
}

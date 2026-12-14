'use client';

import { useEffect, useState } from 'react';
import useForm from '@/hooks/useForm';
import Field from '@/components/Field';

const EMPTY_MENU = { name: '', category: '', price: '', description: '', available: true };
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

// Form tambah menu: nama wajib & unik, harga > 0, foto JPG/PNG/WebP maks. 2 MB dengan pratinjau.
export default function MenuForm({ menus, categories, onSave, onCancel }) {
  const [photo, setPhoto] = useState(null);
  const [photoError, setPhotoError] = useState('');
  const [preview, setPreview] = useState('');

  const validate = (values) => {
    const errors = {};
    const name = values.name.trim().toLowerCase();
    if (!name) errors.name = 'Nama menu wajib diisi.';
    else if (menus.some((m) => m.name.toLowerCase() === name)) errors.name = 'Nama menu sudah dipakai.';
    if (!values.category) errors.category = 'Pilih kategori.';
    if (!(Number(values.price) > 0)) errors.price = 'Harga harus lebih dari 0.';
    return errors;
  };
  const form = useForm({ ...EMPTY_MENU, category: categories[0]?.name ?? '' }, validate);

  // Lepas URL pratinjau lama agar memori browser tidak bocor
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const handlePhoto = (e) => {
    const file = e.target.files[0];
    setPhotoError('');
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) return setPhotoError('Format foto harus JPG, PNG, atau WebP.');
    if (file.size > MAX_IMAGE_SIZE) return setPhotoError('Ukuran foto maksimal 2 MB.');
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  };

  const submit = (values) => {
    if (photoError) return;
    onSave({
      id: Date.now(),
      name: values.name.trim(),
      category: values.category,
      price: Number(values.price),
      description: values.description.trim(),
      available: values.available,
      photoName: photo?.name ?? '',
      recipe: [],
    });
  };

  return (
    <form onSubmit={form.handleSubmit(submit)} noValidate className="form-grid">
      <Field id="name" name="name" label="Nama menu" value={form.values.name} onChange={form.handleChange} error={form.errors.name} />
      <Field
        id="category"
        name="category"
        label="Kategori"
        as="select"
        value={form.values.category}
        onChange={form.handleChange}
        error={form.errors.category}
      >
        {categories.map((c) => (
          <option key={c.id}>{c.name}</option>
        ))}
      </Field>
      <Field
        id="price"
        name="price"
        label="Harga jual (Rp)"
        type="number"
        min="0"
        inputMode="numeric"
        hint="Sebelum pajak & service"
        value={form.values.price}
        onChange={form.handleChange}
        error={form.errors.price}
      />
      <Field
        id="photo"
        label="Foto menu"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hint="JPG, PNG, atau WebP, maks. 2 MB"
        onChange={handlePhoto}
        error={photoError}
      />
      <div className="form-wide">
        <Field
          id="description"
          name="description"
          label="Deskripsi singkat"
          as="textarea"
          rows={3}
          value={form.values.description}
          onChange={form.handleChange}
        />
      </div>
      {preview && (
        <div className="form-wide">
          {/* Pratinjau dari file lokal (blob URL), next/image tidak diperlukan */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Pratinjau foto menu" className="photo-preview" />
        </div>
      )}
      <label className="check form-wide">
        <input type="checkbox" name="available" checked={form.values.available} onChange={form.handleChange} />
        Tersedia di aplikasi kasir
      </label>
      <p className="muted small form-wide">Resep diisi di halaman detail menu setelah menu disimpan.</p>
      <div className="form-submit actions">
        <button type="button" className="btn btn-soft" onClick={onCancel}>
          Batal
        </button>
        <button type="submit" className="btn btn-primary">
          Simpan
        </button>
      </div>
    </form>
  );
}

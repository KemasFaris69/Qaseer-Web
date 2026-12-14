'use client';

import useForm from '@/hooks/useForm';
import Field from '@/components/Field';

const UNITS = ['g', 'kg', 'ml', 'l', 'pcs'];
const EMPTY = { name: '', sku: '', unit: 'g', minStock: '', stock: '0', cost: '' };

// Form bahan baru. SKU dibuat otomatis (BHN-011, dst.) bila dikosongkan.
export default function IngredientForm({ items, onSave, onCancel }) {
  const validate = (values) => {
    const errors = {};
    const name = values.name.trim().toLowerCase();
    const sku = values.sku.trim().toUpperCase();
    if (!name) errors.name = 'Nama bahan wajib diisi.';
    else if (items.some((i) => i.name.toLowerCase() === name)) errors.name = 'Bahan dengan nama ini sudah ada.';
    if (sku && items.some((i) => i.sku === sku)) errors.sku = 'SKU sudah dipakai bahan lain.';
    if (values.minStock === '' || Number(values.minStock) < 0) errors.minStock = 'Stok minimum 0 atau lebih.';
    if (values.stock === '' || Number(values.stock) < 0) errors.stock = 'Stok awal 0 atau lebih.';
    if (!(Number(values.cost) > 0)) errors.cost = 'Harga per satuan harus lebih dari 0.';
    return errors;
  };
  const form = useForm(EMPTY, validate);

  const submit = (values) => {
    const nextNumber = Math.max(0, ...items.map((i) => Number(i.sku.replace(/\D/g, '')) || 0)) + 1;
    onSave({
      id: Date.now(),
      sku: values.sku.trim().toUpperCase() || `BHN-${String(nextNumber).padStart(3, '0')}`,
      name: values.name.trim(),
      unit: values.unit,
      stock: Number(values.stock),
      minStock: Number(values.minStock),
      cost: Number(values.cost),
    });
  };

  return (
    <form onSubmit={form.handleSubmit(submit)} noValidate className="form-grid">
      <Field id="name" name="name" label="Nama bahan" value={form.values.name} onChange={form.handleChange} error={form.errors.name} />
      <Field
        id="sku"
        name="sku"
        label="SKU"
        hint="Kosongkan untuk dibuat otomatis"
        value={form.values.sku}
        onChange={form.handleChange}
        error={form.errors.sku}
      />
      <Field id="unit" name="unit" label="Satuan" as="select" value={form.values.unit} onChange={form.handleChange}>
        {UNITS.map((u) => (
          <option key={u}>{u}</option>
        ))}
      </Field>
      <Field
        id="minStock"
        name="minStock"
        label="Stok minimum"
        type="number"
        min="0"
        value={form.values.minStock}
        onChange={form.handleChange}
        error={form.errors.minStock}
      />
      <Field
        id="stock"
        name="stock"
        label="Stok awal"
        type="number"
        min="0"
        hint="Dicatat sebagai penyesuaian masuk"
        value={form.values.stock}
        onChange={form.handleChange}
        error={form.errors.stock}
      />
      <Field
        id="cost"
        name="cost"
        label="Harga per satuan (Rp)"
        type="number"
        min="0"
        step="any"
        value={form.values.cost}
        onChange={form.handleChange}
        error={form.errors.cost}
      />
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

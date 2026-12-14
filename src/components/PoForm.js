'use client';

import { useState } from 'react';
import useForm from '@/hooks/useForm';
import Field from '@/components/Field';
import { rp } from '@/lib/format';

const EMPTY_ROW = { ingredientId: '', qty: '', price: '' };

// Form PO: supplier, item bahan (qty & harga), tanggal kirim, metode bayar. Minimal satu item, qty > 0.
export default function PoForm({ orders, suppliers, ingredients, onSave, onCancel }) {
  const [rows, setRows] = useState([EMPTY_ROW]);
  const [rowErrors, setRowErrors] = useState([]);

  // Field dan baris item divalidasi bersamaan agar semua pesan error muncul sekaligus
  const validate = (values) => {
    const errors = {};
    if (!values.supplier) errors.supplier = 'Pilih supplier.';
    if (!values.expectedDate) errors.expectedDate = 'Tanggal kirim wajib diisi.';
    if (!validateRows()) errors.rows = 'Periksa item bahan.';
    return errors;
  };
  const form = useForm({ supplier: '', expectedDate: '', paymentTerm: 'Tunai', notes: '' }, validate);

  const updateRow = (index, field, value) => setRows(rows.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
  const total = rows.reduce((sum, row) => sum + (Number(row.qty) || 0) * (Number(row.price) || 0), 0);

  const validateRows = () => {
    const errors = rows.map((row) => {
      if (!row.ingredientId) return 'Pilih bahan.';
      if (!(Number(row.qty) > 0)) return 'Qty harus lebih dari 0.';
      if (!(Number(row.price) > 0)) return 'Harga harus lebih dari 0.';
      return '';
    });
    setRowErrors(errors);
    return errors.every((e) => !e);
  };

  const submit = (values) => {
    const lastNumber = Math.max(0, ...orders.map((o) => Number(o.code.split('-').pop())));
    onSave({
      id: Date.now(),
      code: `PO-2026-${String(lastNumber + 1).padStart(4, '0')}`,
      supplier: values.supplier,
      date: new Date().toISOString().slice(0, 10),
      expectedDate: values.expectedDate,
      status: 'SUBMITTED',
      paymentTerm: values.paymentTerm,
      notes: values.notes.trim(),
      items: rows.map((row) => {
        const ingredient = ingredients.find((i) => String(i.id) === row.ingredientId);
        return { name: ingredient.name, qty: Number(row.qty), unit: ingredient.unit, price: Number(row.price) };
      }),
    });
  };

  return (
    <form onSubmit={form.handleSubmit(submit)} noValidate className="stack">
      <div className="form-grid">
        <Field
          id="supplier"
          name="supplier"
          label="Supplier"
          as="select"
          value={form.values.supplier}
          onChange={form.handleChange}
          error={form.errors.supplier}
        >
          <option value="">Pilih supplier</option>
          {suppliers.map((s) => (
            <option key={s.id}>{s.name}</option>
          ))}
        </Field>
        <Field
          id="expectedDate"
          name="expectedDate"
          label="Tanggal kirim diharapkan"
          type="date"
          value={form.values.expectedDate}
          onChange={form.handleChange}
          error={form.errors.expectedDate}
        />
        <Field id="paymentTerm" name="paymentTerm" label="Metode bayar" as="select" value={form.values.paymentTerm} onChange={form.handleChange}>
          <option>Tunai</option>
          <option>Tempo</option>
        </Field>
        <Field id="po-notes" name="notes" label="Catatan" value={form.values.notes} onChange={form.handleChange} />
      </div>

      <fieldset className="fieldset">
        <legend>Item bahan</legend>
        {rows.map((row, index) => (
          <div key={index} className="po-row">
            <div className="field">
              <label htmlFor={`row-ingredient-${index}`}>Bahan</label>
              <select
                id={`row-ingredient-${index}`}
                className="input"
                value={row.ingredientId}
                onChange={(e) => updateRow(index, 'ingredientId', e.target.value)}
                aria-describedby={rowErrors[index] ? `row-error-${index}` : undefined}
              >
                <option value="">Pilih bahan</option>
                {ingredients.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} ({i.unit})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor={`row-qty-${index}`}>Qty</label>
              <input
                id={`row-qty-${index}`}
                type="number"
                min="0"
                className="input"
                value={row.qty}
                onChange={(e) => updateRow(index, 'qty', e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor={`row-price-${index}`}>Harga satuan (Rp)</label>
              <input
                id={`row-price-${index}`}
                type="number"
                min="0"
                step="any"
                className="input"
                value={row.price}
                onChange={(e) => updateRow(index, 'price', e.target.value)}
              />
            </div>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => setRows(rows.filter((_, i) => i !== index))}
              disabled={rows.length === 1}
            >
              Hapus<span className="sr-only"> item {index + 1}</span>
            </button>
            {rowErrors[index] && (
              <p id={`row-error-${index}`} className="field-error form-wide" role="alert">
                {rowErrors[index]}
              </p>
            )}
          </div>
        ))}
        <button type="button" className="btn btn-soft btn-sm" onClick={() => setRows([...rows, EMPTY_ROW])}>
          Tambah Item
        </button>
      </fieldset>

      <p className="row-between strong">
        <span>Total</span>
        <span>{rp(total)}</span>
      </p>
      <div className="actions">
        <button type="button" className="btn btn-soft" onClick={onCancel}>
          Batal
        </button>
        <button type="submit" className="btn btn-primary">
          Ajukan PO
        </button>
      </div>
    </form>
  );
}

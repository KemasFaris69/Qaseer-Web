'use client';

import useForm from '@/hooks/useForm';
import Field from '@/components/Field';

const EMPTY = { name: '', contact: '', phone: '', email: '', address: '', lat: '', lng: '', notes: '' };
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^0\d{8,13}$/;

// shortcut: titik lokasi diisi manual (lat/lng); pemilih klik di peta butuh React Leaflet, tambahkan bila diperlukan
export default function SupplierForm({ suppliers, onSave, onCancel }) {
  const validate = (values) => {
    const errors = {};
    const lat = Number(values.lat);
    const lng = Number(values.lng);
    if (!values.name.trim()) errors.name = 'Nama supplier wajib diisi.';
    else if (suppliers.some((s) => s.name.toLowerCase() === values.name.trim().toLowerCase()))
      errors.name = 'Supplier sudah terdaftar.';
    if (!PHONE_REGEX.test(values.phone.trim())) errors.phone = 'Nomor telepon diawali 0, 9 sampai 14 digit.';
    if (values.email && !EMAIL_REGEX.test(values.email)) errors.email = 'Format email tidak valid.';
    if (!values.address.trim()) errors.address = 'Alamat wajib diisi.';
    if (values.lat === '' || lat < -90 || lat > 90) errors.lat = 'Latitude antara -90 dan 90.';
    if (values.lng === '' || lng < -180 || lng > 180) errors.lng = 'Longitude antara -180 dan 180.';
    return errors;
  };
  const form = useForm(EMPTY, validate);

  const submit = (values) =>
    onSave({
      id: Date.now(),
      name: values.name.trim(),
      contact: values.contact.trim(),
      phone: values.phone.trim(),
      email: values.email.trim(),
      address: values.address.trim(),
      lat: Number(values.lat),
      lng: Number(values.lng),
      notes: values.notes.trim(),
    });

  return (
    <form onSubmit={form.handleSubmit(submit)} noValidate className="form-grid">
      <Field id="name" name="name" label="Nama supplier" value={form.values.name} onChange={form.handleChange} error={form.errors.name} />
      <Field id="contact" name="contact" label="Nama kontak" value={form.values.contact} onChange={form.handleChange} />
      <Field
        id="phone"
        name="phone"
        label="Telepon"
        type="tel"
        placeholder="08xxxxxxxxxx"
        value={form.values.phone}
        onChange={form.handleChange}
        error={form.errors.phone}
      />
      <Field id="email" name="email" label="Email (opsional)" type="email" value={form.values.email} onChange={form.handleChange} error={form.errors.email} />
      <div className="form-wide">
        <Field id="address" name="address" label="Alamat" value={form.values.address} onChange={form.handleChange} error={form.errors.address} />
      </div>
      <Field
        id="lat"
        name="lat"
        label="Latitude"
        type="number"
        step="any"
        placeholder="-6.9733"
        value={form.values.lat}
        onChange={form.handleChange}
        error={form.errors.lat}
      />
      <Field
        id="lng"
        name="lng"
        label="Longitude"
        type="number"
        step="any"
        placeholder="107.6303"
        hint="Salin dari Google Maps / OpenStreetMap"
        value={form.values.lng}
        onChange={form.handleChange}
        error={form.errors.lng}
      />
      <div className="form-wide">
        <Field id="notes" name="notes" label="Catatan" as="textarea" rows={2} value={form.values.notes} onChange={form.handleChange} />
      </div>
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

'use client';

import { useState } from 'react';
import useFetch from '@/hooks/useFetch';
import useUser from '@/hooks/useUser';
import Field from '@/components/Field';
import { Loading, ErrorState } from '@/components/StateView';
import { osmEmbedUrl } from '@/lib/map';
import { PAYMENT_METHODS } from '@/constants/status';

const PHONE_REGEX = /^0\d{8,13}$/;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function validate(values) {
  const errors = {};
  const percent = (v) => v !== '' && Number(v) >= 0 && Number(v) <= 100;
  if (!values.outletName.trim()) errors.outletName = 'Nama outlet wajib diisi.';
  if (!values.address.trim()) errors.address = 'Alamat wajib diisi.';
  if (!PHONE_REGEX.test(String(values.phone).trim())) errors.phone = 'Nomor telepon diawali 0, 9 sampai 14 digit.';
  if (!percent(values.taxPercent)) errors.taxPercent = 'Pajak antara 0 dan 100%.';
  if (!percent(values.servicePercent)) errors.servicePercent = 'Service charge antara 0 dan 100%.';
  if (!(Number(values.kitchenWaitMinutes) >= 1)) errors.kitchenWaitMinutes = 'Minimal 1 menit.';
  if (values.lat === '' || Math.abs(values.lat) > 90) errors.lat = 'Latitude antara -90 dan 90.';
  if (values.lng === '' || Math.abs(values.lng) > 180) errors.lng = 'Longitude antara -180 dan 180.';
  if (!Object.values(values.paymentMethods).some(Boolean)) errors.paymentMethods = 'Aktifkan minimal satu metode bayar.';
  return errors;
}

export default function SettingsPage() {
  const { data: settings, setData: setSettings, loading, error, retry } = useFetch('/data/settings.json');
  const { can } = useUser();
  const [draft, setDraft] = useState(null);
  const [errors, setErrors] = useState({});
  const [qrisError, setQrisError] = useState('');
  const [notice, setNotice] = useState('');

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={retry} />;

  const values = draft ?? settings;
  const readOnly = !can('settings:manage');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setDraft({ ...values, [name]: e.target.type === 'number' && value !== '' ? Number(value) : value });
  };
  const toggleMethod = (code) =>
    setDraft({ ...values, paymentMethods: { ...values.paymentMethods, [code]: !values.paymentMethods[code] } });

  const handleQris = (e) => {
    const file = e.target.files[0];
    setQrisError('');
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) return setQrisError('Format gambar harus JPG, PNG, atau WebP.');
    if (file.size > 2 * 1024 * 1024) return setQrisError('Ukuran gambar maksimal 2 MB.');
    setDraft({ ...values, qrisImageName: file.name });
  };

  const save = (e) => {
    e.preventDefault();
    const newErrors = validate(values);
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0 || qrisError) return;
    setSettings(values);
    setDraft(null);
    setNotice('Pengaturan outlet disimpan.');
  };

  const field = (name, label, props = {}) => (
    <Field id={name} name={name} label={label} value={values[name]} onChange={handleChange} error={errors[name]} {...props} />
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Pengaturan Outlet</h1>
          <p className="muted">Dipakai di struk, laporan, dan aplikasi mobile</p>
        </div>
      </div>

      <p className="notice" role="status" aria-live="polite">
        {notice}
      </p>
      {readOnly && <p className="muted">Kamu hanya dapat melihat pengaturan. Perubahan dilakukan oleh Owner.</p>}

      <form onSubmit={save} noValidate>
        <fieldset disabled={readOnly} className="stack plain-fieldset">
          <section className="card" aria-labelledby="profile-title">
            <h2 id="profile-title">Profil outlet</h2>
            <div className="form-grid">
              {field('outletName', 'Nama outlet')}
              {field('phone', 'Telepon', { type: 'tel' })}
              <div className="form-wide">{field('address', 'Alamat')}</div>
              {field('lat', 'Latitude', { type: 'number', step: 'any' })}
              {field('lng', 'Longitude', { type: 'number', step: 'any' })}
            </div>
            {values.lat !== '' && values.lng !== '' && (
              <iframe title="Peta lokasi outlet" src={osmEmbedUrl(values.lat, values.lng)} className="map" loading="lazy" />
            )}
          </section>

          <section className="card" aria-labelledby="tax-title">
            <h2 id="tax-title">Pajak, service, dan dapur</h2>
            <div className="form-grid">
              {field('taxPercent', 'Pajak restoran (%)', { type: 'number', min: 0, max: 100 })}
              {field('servicePercent', 'Service charge (%)', { type: 'number', min: 0, max: 100 })}
              {field('kitchenWaitMinutes', 'Batas waktu tunggu dapur (menit)', {
                type: 'number',
                min: 1,
                hint: 'Pesanan lebih lama dari ini ditandai merah di Kitchen Display',
              })}
            </div>
          </section>

          <section className="card" aria-labelledby="payment-title">
            <h2 id="payment-title">Metode pembayaran</h2>
            <div className="check-list" aria-describedby={errors.paymentMethods ? 'payment-error' : undefined}>
              {Object.entries(PAYMENT_METHODS).map(([code, label]) => (
                <label key={code} className="check">
                  <input type="checkbox" checked={values.paymentMethods[code]} onChange={() => toggleMethod(code)} />
                  {label}
                </label>
              ))}
            </div>
            {errors.paymentMethods && (
              <p id="payment-error" className="field-error" role="alert">
                {errors.paymentMethods}
              </p>
            )}
            <Field
              id="qris"
              label="Gambar QRIS statis"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hint={values.qrisImageName ? `File saat ini: ${values.qrisImageName}` : 'JPG, PNG, atau WebP, maks. 2 MB'}
              onChange={handleQris}
              error={qrisError}
            />
          </section>

          {!readOnly && (
            <div className="actions">
              <button type="button" className="btn btn-soft" onClick={() => setDraft(null)} disabled={!draft}>
                Batal
              </button>
              <button type="submit" className="btn btn-primary" disabled={!draft}>
                Simpan
              </button>
            </div>
          )}
        </fieldset>
      </form>
    </>
  );
}

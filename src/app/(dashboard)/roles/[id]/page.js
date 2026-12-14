'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import useFetch from '@/hooks/useFetch';
import useUser from '@/hooks/useUser';
import { Loading, ErrorState, EmptyState } from '@/components/StateView';
import { PERMISSION_GROUPS } from '@/constants/permissions';

export default function RoleDetailPage() {
  const { id } = useParams();
  const { data: roles, setData: setRoles, loading, error, retry } = useFetch('/data/roles.json');
  const { can } = useUser();
  const [draft, setDraft] = useState(null); // permission yang sedang diedit, null = belum diubah
  const [notice, setNotice] = useState('');

  const role = roles?.find((r) => String(r.id) === id);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={retry} />;
  if (!role) {
    return (
      <EmptyState title="Role tidak ditemukan">
        <Link href="/roles">Kembali ke daftar role</Link>
      </EmptyState>
    );
  }

  // Izin Owner selalu lengkap dan terkunci
  const locked = role.name === 'Owner' || !can('role:manage');
  const selected = draft ?? role.permissions;

  const toggle = (code) => {
    setNotice('');
    setDraft(selected.includes(code) ? selected.filter((c) => c !== code) : [...selected, code]);
  };

  const save = (e) => {
    e.preventDefault();
    if (!window.confirm(`Simpan perubahan izin role ${role.name}? User dengan role ini perlu login ulang.`)) return;
    setRoles(roles.map((r) => (r.id === role.id ? { ...r, permissions: selected } : r)));
    setDraft(null);
    setNotice(`Izin role ${role.name} disimpan.`);
  };

  return (
    <>
      <nav aria-label="Breadcrumb" className="small">
        <Link href="/roles">Role & Izin</Link> / <span aria-current="page">{role.name}</span>
      </nav>

      <div className="page-head">
        <div>
          <h1>Role {role.name}</h1>
          <p className="muted">
            {role.description} · {selected.length} izin
          </p>
        </div>
      </div>

      <p className="notice" role="status" aria-live="polite">
        {notice}
      </p>
      {role.name === 'Owner' && <p className="muted">Izin role Owner terkunci dan selalu lengkap.</p>}

      <form onSubmit={save} className="stack">
        <div className="permission-grid">
          {PERMISSION_GROUPS.map((group) => (
            <fieldset key={group.module} className="card fieldset" disabled={locked}>
              <legend>{group.module}</legend>
              {group.codes.map((code) => (
                <label key={code} className="check">
                  <input type="checkbox" checked={selected.includes(code)} onChange={() => toggle(code)} />
                  <code>{code}</code>
                </label>
              ))}
            </fieldset>
          ))}
        </div>
        {!locked && (
          <div className="actions">
            <button type="button" className="btn btn-soft" onClick={() => setDraft(null)} disabled={!draft}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary" disabled={!draft}>
              Simpan
            </button>
          </div>
        )}
      </form>
    </>
  );
}

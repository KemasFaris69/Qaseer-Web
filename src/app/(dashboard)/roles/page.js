'use client';

import Link from 'next/link';
import useFetch from '@/hooks/useFetch';
import { Loading, ErrorState } from '@/components/StateView';

export default function RolesPage() {
  const { data: roles, loading, error, retry } = useFetch('/data/roles.json');
  const { data: users } = useFetch('/data/users.json');

  const userCount = (roleName) => (users ?? []).filter((u) => u.role === roleName).length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Role & Izin</h1>
          <p className="muted">Setiap user punya satu role; izin role menentukan menu dan tombol yang tampil</p>
        </div>
      </div>

      <section className="card">
        {loading && <Loading />}
        {error && <ErrorState message={error} onRetry={retry} />}
        {roles && (
          <div className="table-wrap">
            <table>
              <caption className="sr-only">Daftar role</caption>
              <thead>
                <tr>
                  <th scope="col">Role</th>
                  <th scope="col">Deskripsi</th>
                  <th scope="col" className="num">Jumlah izin</th>
                  <th scope="col" className="num">Jumlah user</th>
                  <th scope="col">Akses Backoffice</th>
                </tr>
              </thead>
              <tbody>
                {roles.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <Link href={`/roles/${r.id}`} className="strong">
                        {r.name}
                      </Link>
                    </td>
                    <td className="wrap">{r.description}</td>
                    <td className="num">{r.permissions.length}</td>
                    <td className="num">{userCount(r.name)}</td>
                    <td>{r.permissions.includes('backoffice:access') ? 'Ya' : 'Hanya mobile'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

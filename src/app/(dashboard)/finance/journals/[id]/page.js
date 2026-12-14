'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import useFetch from '@/hooks/useFetch';
import { Loading, ErrorState, EmptyState } from '@/components/StateView';
import { rp, tgl } from '@/lib/format';
import { sumBy } from '@/lib/calc';
import { JOURNAL_SOURCES } from '@/constants/status';

export default function JournalDetailPage() {
  const { id } = useParams();
  const { data: journals, loading, error, retry } = useFetch('/data/journals.json');
  const { data: accounts } = useFetch('/data/accounts.json');
  const journal = journals?.find((j) => String(j.id) === id);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={retry} />;
  if (!journal) {
    return (
      <EmptyState title="Jurnal tidak ditemukan">
        <Link href="/finance/journals">Kembali ke daftar jurnal</Link>
      </EmptyState>
    );
  }

  const accountName = (code) => accounts?.find((a) => a.code === code)?.name ?? '';

  return (
    <>
      <nav aria-label="Breadcrumb" className="small">
        <Link href="/finance/journals">Jurnal</Link> / <span aria-current="page">#{journal.id}</span>
      </nav>

      <div className="page-head">
        <div>
          <h1>{journal.description}</h1>
          <p className="muted">
            {tgl(journal.date)} · {JOURNAL_SOURCES[journal.source]} · {journal.createdBy}
          </p>
        </div>
      </div>

      <section className="card">
        <div className="table-wrap">
          <table>
            <caption className="sr-only">Baris debit dan kredit</caption>
            <thead>
              <tr>
                <th scope="col">Akun</th>
                <th scope="col" className="num">Debit</th>
                <th scope="col" className="num">Kredit</th>
              </tr>
            </thead>
            <tbody>
              {journal.lines.map((line, index) => (
                <tr key={index}>
                  <td className={line.credit > 0 ? 'indent' : ''}>
                    {line.account} {accountName(line.account)}
                  </td>
                  <td className="num">{line.debit ? rp(line.debit) : '-'}</td>
                  <td className="num">{line.credit ? rp(line.credit) : '-'}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                <td className="num strong">{rp(sumBy(journal.lines, 'debit'))}</td>
                <td className="num strong">{rp(sumBy(journal.lines, 'credit'))}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </>
  );
}

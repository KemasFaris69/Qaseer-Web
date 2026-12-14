'use client';

import { useState } from 'react';
import useFetch from '@/hooks/useFetch';
import useForm from '@/hooks/useForm';
import useUser from '@/hooks/useUser';
import Field from '@/components/Field';
import { Loading, ErrorState, EmptyState } from '@/components/StateView';
import { rp, tgl } from '@/lib/format';
import { sumBy } from '@/lib/calc';
import { EXPENSE_CATEGORIES } from '@/constants/status';

const EMPTY = { date: '', category: 'Operasional', amount: '', notes: '' };

export default function ExpensesPage() {
  const { data: expenses, setData: setExpenses, loading, error, retry } = useFetch('/data/expenses.json');
  const { data: journals, setData: setJournals } = useFetch('/data/journals.json');
  const { user, can } = useUser();
  const [notice, setNotice] = useState('');

  const validate = (values) => {
    const errors = {};
    if (!values.date) errors.date = 'Tanggal wajib diisi.';
    if (!(Number(values.amount) > 0)) errors.amount = 'Nominal harus lebih dari 0.';
    if (!values.notes.trim()) errors.notes = 'Catatan wajib diisi.';
    return errors;
  };
  const form = useForm(EMPTY, validate);

  // Pengeluaran disimpan -> jurnal beban otomatis: debit akun beban, kredit 1101 Kas
  const addExpense = (values) => {
    const expense = { id: Date.now(), date: values.date, category: values.category, amount: Number(values.amount), notes: values.notes.trim() };
    setExpenses([expense, ...expenses]);
    if (journals) {
      setJournals([
        {
          id: Date.now(),
          date: expense.date,
          description: `Pengeluaran: ${expense.notes}`,
          source: 'EXPENSE',
          createdBy: user.name,
          lines: [
            { account: EXPENSE_CATEGORIES[expense.category], debit: expense.amount, credit: 0 },
            { account: '1101', debit: 0, credit: expense.amount },
          ],
        },
        ...journals,
      ]);
    }
    setNotice(`Pengeluaran ${rp(expense.amount)} disimpan dan dijurnal.`);
    form.reset();
  };

  const removeExpense = (expense) => {
    if (!window.confirm(`Hapus pengeluaran "${expense.notes}"?`)) return;
    setExpenses(expenses.filter((e) => e.id !== expense.id));
    setNotice('Pengeluaran dihapus.');
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Pengeluaran</h1>
          <p className="muted">Total tercatat: {expenses ? rp(sumBy(expenses, 'amount')) : '-'}</p>
        </div>
      </div>

      <p className="notice" role="status" aria-live="polite">
        {notice}
      </p>

      <div className="grid-detail">
        <section className="card">
          {loading && <Loading />}
          {error && <ErrorState message={error} onRetry={retry} />}
          {expenses && expenses.length === 0 && <EmptyState title="Belum ada pengeluaran" />}
          {expenses?.length > 0 && (
            <div className="table-wrap">
              <table>
                <caption className="sr-only">Daftar pengeluaran</caption>
                <thead>
                  <tr>
                    <th scope="col">Tanggal</th>
                    <th scope="col">Kategori</th>
                    <th scope="col">Akun</th>
                    <th scope="col">Catatan</th>
                    <th scope="col" className="num">Nominal</th>
                    {can('expense:create') && (
                      <th scope="col">
                        <span className="sr-only">Aksi</span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((e) => (
                    <tr key={e.id}>
                      <td>{tgl(e.date)}</td>
                      <td>{e.category}</td>
                      <td>{EXPENSE_CATEGORIES[e.category]}</td>
                      <td className="wrap">{e.notes}</td>
                      <td className="num">{rp(e.amount)}</td>
                      {can('expense:create') && (
                        <td>
                          <button type="button" className="btn btn-soft btn-sm" onClick={() => removeExpense(e)}>
                            Hapus<span className="sr-only"> {e.notes}</span>
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {can('expense:create') && (
          <section className="card" aria-labelledby="expense-form-title">
            <h2 id="expense-form-title">Catat pengeluaran</h2>
            <form onSubmit={form.handleSubmit(addExpense)} noValidate className="stack">
              <Field id="date" name="date" label="Tanggal" type="date" value={form.values.date} onChange={form.handleChange} error={form.errors.date} />
              <Field id="category" name="category" label="Kategori" as="select" value={form.values.category} onChange={form.handleChange}>
                {Object.entries(EXPENSE_CATEGORIES).map(([name, code]) => (
                  <option key={name} value={name}>
                    {name} ({code})
                  </option>
                ))}
              </Field>
              <Field
                id="amount"
                name="amount"
                label="Nominal (Rp)"
                type="number"
                min="0"
                value={form.values.amount}
                onChange={form.handleChange}
                error={form.errors.amount}
              />
              <Field
                id="notes"
                name="notes"
                label="Catatan"
                as="textarea"
                rows={2}
                value={form.values.notes}
                onChange={form.handleChange}
                error={form.errors.notes}
              />
              <button type="submit" className="btn btn-primary" disabled={!expenses}>
                Simpan
              </button>
            </form>
          </section>
        )}
      </div>
    </>
  );
}

// Filter rentang tanggal (dari - sampai) yang dipakai halaman keuangan dan laporan.
export default function DateRange({ from, to, onChange }) {
  return (
    <>
      <div className="field">
        <label htmlFor="date-from">Dari tanggal</label>
        <input
          id="date-from"
          type="date"
          className="input"
          value={from}
          max={to || undefined}
          onChange={(e) => onChange(e.target.value, to)}
        />
      </div>
      <div className="field">
        <label htmlFor="date-to">Sampai tanggal</label>
        <input
          id="date-to"
          type="date"
          className="input"
          value={to}
          min={from || undefined}
          onChange={(e) => onChange(from, e.target.value)}
        />
      </div>
    </>
  );
}

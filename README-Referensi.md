# Qaseer Backoffice Web

Admin panel web untuk aplikasi POS restoran **Qaseer**: owner, manager, gudang, dan akuntan mengelola menu, stok, pembelian, keuangan, laporan, user, dan hak akses (RBAC).

## Tech stack

- Next.js 16 (App Router) + React 19, JavaScript ES6+
- CSS biasa dengan CSS variables, Flexbox, Grid, dan media query (tanpa library UI)
- Fetch API ke mock API berupa file JSON di `public/data/`
- Peta lokasi memakai embed OpenStreetMap (tanpa API key)

## Cara menjalankan

Butuh Node.js 20.9 atau lebih baru.

```bash
npm install
npm run dev
```

Buka http://localhost:3000. Semua akun demo memakai password `password123`:

| Email | Role | Yang terlihat |
| --- | --- | --- |
| owner@qaseer.id | Owner | Semua menu |
| manager@qaseer.id | Manager | Operasional, master data, persetujuan PO (tanpa Role & Izin, Daftar Akun) |
| gudang@qaseer.id | Gudang | Dashboard stok & PO, menu (baca), bahan, supplier, PO |
| akuntan@qaseer.id | Akuntan | Pesanan & transaksi (baca), keuangan, laporan |
| kasir@qaseer.id | Kasir | Ditolak: hanya untuk aplikasi mobile |
| tono@qaseer.id | Pelayan | Ditolak: akun nonaktif |

Perintah lain:

- `npm run build` lalu `npm run start`: mode produksi
- `npm run check`: cek otomatis fungsi hitungan (HPP, status stok, total PO, total pesanan, laba rugi, filter tanggal, guard route)

## Halaman

| Grup | Route | Fitur |
| --- | --- | --- |
| — | `/login` | Validasi email & password, tolak akun mobile/nonaktif, kembali ke halaman yang diminta |
| Operasional | `/dashboard` | KPI, grafik 7 hari, top menu, stok menipis, PO menunggu (widget menyesuaikan role) |
| Operasional | `/orders`, `/orders/[id]` | Filter tanggal/status/tipe, detail item, void pesanan/item dengan alasan |
| Operasional | `/transactions` | Filter tanggal/metode/kasir, total per metode bayar |
| Operasional | `/tables` | Status meja per area, tambah/nonaktifkan/hapus meja (meja terisi dikunci) |
| Menu | `/menu`, `/menu/[id]` | Cari & filter, tambah menu + pratinjau foto, editor resep, HPP langsung |
| Menu | `/menu/categories` | Tambah/hapus kategori (kategori berisi menu dikunci) |
| Gudang | `/inventory`, `/inventory/[id]` | Bahan & nilai persediaan, kartu stok, penyesuaian masuk/keluar |
| Purchasing | `/suppliers`, `/suppliers/[id]` | Tabel & peta, tambah supplier, riwayat PO |
| Purchasing | `/purchase-orders` | Buat PO, setujui/tolak, terima barang + foto (stok bertambah, harga bahan = harga beli terakhir) |
| Keuangan | `/finance` | Pendapatan, HPP, laba, beban, posisi kas per rentang tanggal |
| Keuangan | `/finance/journals`, `/finance/journals/[id]` | Daftar & detail jurnal otomatis |
| Keuangan | `/finance/expenses` | Catat pengeluaran, jurnal beban dibuat otomatis |
| Keuangan | `/finance/accounts` | Chart of accounts, tambah akun |
| Laporan | `/reports` | Penjualan dan laba rugi per rentang tanggal |
| Sistem | `/users` | Tambah user, nonaktifkan, reset password |
| Sistem | `/roles`, `/roles/[id]` | Checklist izin per modul, Owner terkunci |
| Sistem | `/settings` | Profil & lokasi outlet, pajak, service, metode bayar, QRIS |
| — | `/profile` | Ubah nama dan password |

## Struktur folder

```text
src/
├── app/
│   ├── login/  forbidden/  not-found.js  layout.js  globals.css  icon.svg
│   └── (dashboard)/
│       ├── layout.js        # sidebar + header + cek login + guard izin per halaman
│       └── dashboard/ orders/ transactions/ tables/ menu/ inventory/
│           suppliers/ purchase-orders/ finance/ reports/ users/ roles/
│           settings/ profile/
├── components/   # Sidebar, Field, StatusBadge, StateView, DateRange, form per modul
├── hooks/        # useFetch (data + loading + error + retry), useForm, useUser (izin)
├── lib/          # format (rp, tgl), calc (rumus bisnis), map (peta OpenStreetMap)
└── constants/    # status, menu + izin halaman (nav.js), daftar permission
public/data/      # mock API (JSON)
scripts/check.mjs # self-check fungsi hitungan
```

Pola setiap halaman sama: `useFetch('/data/xxx.json')`, lalu tampilkan `Loading` saat memuat, `ErrorState` dengan tombol **Coba Lagi** saat gagal, `EmptyState` saat hasil kosong, dan data jika berhasil. Izin dicek dengan `can('izin')` dari `useUser()`.

## Batasan (mock API)

- Perubahan data disimpan di `sessionStorage` per tab: tetap ada saat pindah halaman, hilang saat tab ditutup atau logout.
- Login selalu membaca `users.json`, jadi user baru atau password baru dari halaman User/Profil belum bisa dipakai login.
- Peta supplier menampilkan satu lokasi sekaligus; koordinat diisi manual.

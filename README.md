# Qaseer Backoffice Web

Admin panel web untuk aplikasi POS restoran **Qaseer**. Dibuat dengan Next.js (App Router) dan CSS biasa (Flexbox, Grid, media query). Data diambil dengan `fetch` dari mock API berupa file JSON di `public/data/`.

## Cara menjalankan

```bash
npm install
npm run dev
```

Buka http://localhost:3000. Akun demo: `owner@qaseer.id` / `password123`.
Akun `kasir@qaseer.id` sengaja ditolak karena kasir hanya memakai aplikasi mobile.

## Halaman

| Route | Isi | Data |
| --- | --- | --- |
| `/login` | Form login + validasi client-side | `users.json` |
| `/dashboard` | KPI, grafik 7 hari, top menu, stok menipis, PO menunggu | `dashboard.json`, `ingredients.json`, `purchase-orders.json` |
| `/menu` | Daftar menu, cari, filter kategori, HPP & margin | `menu.json` |
| `/menu/[id]` | Detail menu, resep, perkiraan HPP & margin | `menu.json` |
| `/tables` | Status meja per area | `tables.json` |
| `/inventory` | Bahan & stok, cari, filter status | `ingredients.json` |
| `/purchase-orders` | Daftar PO, detail, setujui/tolak dengan alasan | `purchase-orders.json` |

## Struktur folder

```text
src/
├── app/
│   ├── login/page.js
│   ├── (dashboard)/layout.js     # sidebar + header + cek login
│   ├── (dashboard)/dashboard/ menu/ tables/ inventory/ purchase-orders/
│   ├── layout.js  globals.css  not-found.js
├── components/   # Sidebar, StatusBadge, StateView (Loading, ErrorState, EmptyState)
├── hooks/        # useFetch: data + loading + error + retry
├── lib/          # format (rp, tgl, persen), calc (HPP, margin, status stok, total PO)
└── constants/    # label & warna status
public/data/      # mock API (JSON)
```

Pola setiap halaman sama: `useFetch('/data/xxx.json')`, lalu tampilkan `Loading` saat memuat, `ErrorState` dengan tombol **Coba Lagi** saat gagal, `EmptyState` saat hasil filter kosong, dan data jika berhasil.

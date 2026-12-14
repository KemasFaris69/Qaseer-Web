// Daftar permission per modul (PRD bagian 4.3), dipakai halaman Role & Izin.
export const PERMISSION_GROUPS = [
  { module: 'Backoffice', codes: ['backoffice:access'] },
  { module: 'Dashboard', codes: ['dashboard:read'] },
  { module: 'User', codes: ['user:read', 'user:manage'] },
  { module: 'Role', codes: ['role:read', 'role:manage'] },
  { module: 'Menu & resep', codes: ['menu:read', 'menu:manage', 'menu:availability'] },
  { module: 'Meja', codes: ['table:read', 'table:manage', 'table:operate'] },
  { module: 'Pesanan', codes: ['order:read', 'order:create', 'order:update', 'order:void'] },
  { module: 'Dapur', codes: ['kitchen:operate'] },
  { module: 'Pembayaran & shift', codes: ['payment:read', 'payment:create', 'shift:manage'] },
  {
    module: 'Gudang',
    codes: ['inventory:read', 'inventory:manage', 'inventory:adjust'],
  },
  { module: 'Supplier', codes: ['supplier:read', 'supplier:manage'] },
  { module: 'Purchase Order', codes: ['po:read', 'po:create', 'po:approve', 'po:receive'] },
  { module: 'Keuangan', codes: ['finance:read', 'expense:create', 'account:manage'] },
  { module: 'Laporan', codes: ['report:read'] },
  { module: 'Pengaturan', codes: ['settings:read', 'settings:manage'] },
];

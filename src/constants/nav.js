// Menu sidebar beserta izin tiap halaman. Dipakai Sidebar (sembunyikan menu) dan layout (guard halaman).
export const NAV = [
  {
    group: 'Operasional',
    links: [
      { href: '/dashboard', label: 'Dashboard', permission: 'dashboard:read' },
      { href: '/orders', label: 'Pesanan', permission: 'order:read' },
      { href: '/transactions', label: 'Transaksi', permission: 'payment:read' },
      { href: '/tables', label: 'Area & Meja', permission: 'table:read' },
    ],
  },
  {
    group: 'Menu',
    links: [
      { href: '/menu', label: 'Daftar Menu', permission: 'menu:read' },
      { href: '/menu/categories', label: 'Kategori', permission: 'menu:manage' },
    ],
  },
  {
    group: 'Gudang',
    links: [{ href: '/inventory', label: 'Bahan & Stok', permission: 'inventory:read' }],
  },
  {
    group: 'Purchasing',
    links: [
      { href: '/suppliers', label: 'Supplier', permission: 'supplier:read' },
      { href: '/purchase-orders', label: 'Purchase Order', permission: 'po:read' },
    ],
  },
  {
    group: 'Keuangan',
    links: [
      { href: '/finance', label: 'Ringkasan', permission: 'finance:read' },
      { href: '/finance/journals', label: 'Jurnal', permission: 'finance:read' },
      { href: '/finance/expenses', label: 'Pengeluaran', permission: 'finance:read' },
      { href: '/finance/accounts', label: 'Daftar Akun', permission: 'account:manage' },
    ],
  },
  {
    group: 'Laporan',
    links: [{ href: '/reports', label: 'Laporan', permission: 'report:read' }],
  },
  {
    group: 'Sistem',
    links: [
      { href: '/users', label: 'User', permission: 'user:read' },
      { href: '/roles', label: 'Role & Izin', permission: 'role:read' },
      { href: '/settings', label: 'Pengaturan', permission: 'settings:read' },
    ],
  },
];

const LINKS = NAV.flatMap((section) => section.links);

// Link paling spesifik yang cocok dengan URL: /menu/categories -> Kategori, /menu/3 -> Daftar Menu
export const findLink = (pathname) =>
  LINKS.filter((link) => pathname === link.href || pathname.startsWith(`${link.href}/`)).sort(
    (a, b) => b.href.length - a.href.length
  )[0];

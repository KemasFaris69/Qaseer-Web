'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV = [
  { group: 'Operasional', links: [{ href: '/dashboard', label: 'Dashboard' }, { href: '/tables', label: 'Area & Meja' }] },
  { group: 'Menu', links: [{ href: '/menu', label: 'Daftar Menu' }] },
  { group: 'Gudang', links: [{ href: '/inventory', label: 'Bahan & Stok' }] },
  { group: 'Purchasing', links: [{ href: '/purchase-orders', label: 'Purchase Order' }] },
];

export default function Sidebar({ open, onClose }) {
  const pathname = usePathname();

  return (
    <>
      {open && <div className="overlay" onClick={onClose} aria-hidden="true" />}
      <aside id="sidebar" className={`sidebar ${open ? 'is-open' : ''}`}>
        <p className="brand">
          Qaseer<span>.</span>
        </p>
        <nav aria-label="Menu utama">
          {NAV.map((section) => (
            <div key={section.group}>
              <p className="nav-title">{section.group}</p>
              <ul className="nav-list">
                {section.links.map((link) => {
                  const active = pathname.startsWith(link.href);
                  return (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className={`nav-link ${active ? 'is-active' : ''}`}
                        aria-current={active ? 'page' : undefined}
                        onClick={onClose}
                      >
                        {link.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}

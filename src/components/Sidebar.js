'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import useUser from '@/hooks/useUser';
import { NAV, findLink } from '@/constants/nav';

export default function Sidebar({ open, onClose }) {
  const pathname = usePathname();
  const { can } = useUser();
  const activeHref = findLink(pathname)?.href;

  // Menu tanpa izin disembunyikan; grup yang kosong ikut disembunyikan
  const sections = NAV.map((section) => ({
    ...section,
    links: section.links.filter((link) => can(link.permission)),
  })).filter((section) => section.links.length > 0);

  return (
    <>
      {open && <div className="overlay" onClick={onClose} aria-hidden="true" />}
      <aside id="sidebar" className={`sidebar ${open ? 'is-open' : ''}`}>
        <p className="brand">
          Qaseer<span>.</span>
        </p>
        <nav aria-label="Menu utama">
          {sections.map((section) => (
            <div key={section.group}>
              <p className="nav-title">{section.group}</p>
              <ul className="nav-list">
                {section.links.map((link) => {
                  const active = link.href === activeHref;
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

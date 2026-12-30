import type { ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { auth } from '../supabase.ts';

const pages = [
  { path: '/', name: 'Products' },
  { path: '/upload', name: 'Upload' },
  { path: '/history', name: 'History' },
  { path: '/business', name: 'Business details' },
];

export function Layout({ children }: { children: ReactNode }) {
  const [current] = useLocation();
  return (
    <>
      <header className="top">
        <img src="/logo/logo-horizontal.svg" alt="Kodimalar" height={40} />
        <button className="link" onClick={() => void auth.signOut({ scope: 'local' })}>Sign out</button>
        <nav>
          {pages.map(({ path, name }) => (
            <Link key={path} href={path} aria-current={path === current ? 'page' : undefined}>{name}</Link>
          ))}
        </nav>
      </header>
      <main>{children}</main>
    </>
  );
}

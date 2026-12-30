import type { ReactNode } from 'react';
import { auth } from '../supabase.ts';

export function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="top">
        <img src="/logo/logo-horizontal.svg" alt="Kodimalar" height={40} />
        <button className="link" onClick={() => void auth.signOut({ scope: 'local' })}>Sign out</button>
      </header>
      <main className="page">{children}</main>
    </>
  );
}

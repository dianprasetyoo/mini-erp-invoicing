import type { ReactNode } from 'react';
import { MobileNav } from './MobileNav.js';
import type { NavItem } from './nav.js';
import { NavList } from './NavList.js';

export interface AppShellUser {
  name: string;
  email: string;
  role?: string;
}

export interface AppShellProps {
  nav: NavItem[];
  current?: string;
  user: AppShellUser;
  // e.g. the logout form; the shell doesn't know how signing out works
  userActions?: ReactNode;
  // where the logo links to, usually the dashboard
  homeHref?: string;
  children: ReactNode;
}

function Brand({ href }: { href: string }) {
  return (
    <a href={href} className="flex items-center gap-2 px-5 py-5">
      <span className="flex size-8 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">
        M
      </span>
      <span className="text-base font-semibold text-gray-900">Mini ERP</span>
    </a>
  );
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export function AppShell({
  nav,
  current,
  user,
  userActions,
  homeHref = '/',
  children,
}: AppShellProps) {
  const sidebar = (
    <>
      <Brand href={homeHref} />
      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 pb-4">
        <NavList items={nav} current={current} />
      </nav>
    </>
  );

  return (
    <div className="min-h-dvh bg-gray-50">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-gray-200 bg-white lg:flex">
        {sidebar}
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-gray-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <MobileNav>{sidebar}</MobileNav>
          <div className="flex-1" />
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-gray-900">{user.name}</p>
              <p className="text-xs text-gray-500">{user.role ?? user.email}</p>
            </div>
            <span
              aria-hidden
              className="flex size-9 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700"
            >
              {initials(user.name)}
            </span>
            {userActions}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}

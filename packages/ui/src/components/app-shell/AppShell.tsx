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
  // the company logo, drawn on the navy sidebar; a plain mark is shown without one
  logo?: ReactNode;
  // right side of the top bar, e.g. today's date
  topbarEnd?: ReactNode;
  children: ReactNode;
}

function Brand({ href, logo }: { href: string; logo?: ReactNode }) {
  return (
    <a href={href} className="flex h-16 shrink-0 items-center gap-3 px-5">
      {logo ?? (
        <span className="flex size-8 items-center justify-center rounded-md bg-white text-sm font-bold text-brand-700">
          M
        </span>
      )}
      <span className="border-l border-white/20 pl-3 text-[13px] leading-tight font-medium text-brand-100">
        Mini ERP
        <span className="block text-[11px] font-normal text-brand-300">Invoicing</span>
      </span>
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

function UserBlock({ user }: { user: AppShellUser }) {
  return (
    <div className="flex items-center gap-3 border-t border-white/10 px-4 py-4">
      <span
        aria-hidden
        className="flex size-9 shrink-0 items-center justify-center rounded-md bg-white/10 text-xs font-semibold tracking-wide text-white"
      >
        {initials(user.name)}
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-white">{user.name}</p>
        <p className="truncate text-xs text-brand-300">{user.role ?? user.email}</p>
      </div>
    </div>
  );
}

export function AppShell({
  nav,
  current,
  user,
  userActions,
  homeHref = '/',
  logo,
  topbarEnd,
  children,
}: AppShellProps) {
  const title = nav.find((item) => item.href === current)?.label;
  const sidebar = (
    <div className="flex h-full flex-col bg-brand-800">
      <Brand href={homeHref} logo={logo} />
      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-4">
        <NavList items={nav} current={current} />
      </nav>
      <UserBlock user={user} />
    </div>
  );

  return (
    <div className="min-h-dvh bg-gray-50">
      <aside className="fixed inset-y-0 left-0 hidden w-60 lg:block">{sidebar}</aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-gray-200 bg-white px-4 sm:px-6 lg:px-8">
          <MobileNav>{sidebar}</MobileNav>
          {title && <h1 className="text-base font-semibold text-gray-900">{title}</h1>}
          <div className="ml-auto flex items-center gap-4 sm:gap-5">
            {topbarEnd && (
              <div className="hidden border-r border-gray-200 pr-5 text-sm text-gray-500 md:block">
                {topbarEnd}
              </div>
            )}
            {userActions}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}

import 'server-only';
import { AppShell, Button, LogoutIcon } from '@mini-erp/ui';
import type { ReactNode } from 'react';
import { buildNav, roleLabel } from './app-nav.js';
import { getNavBadges } from './nav-badges.js';
import { getCurrentUser, requireSession } from './session.js';
import { zonePaths } from './zones.js';

export interface AppLayoutProps {
  // the nav item to highlight, i.e. the zone's root path
  current: string;
  children: ReactNode;
}

// the date next to the page title, so "overdue" on the page has a reference point
const longDate = new Intl.DateTimeFormat('en-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
});

// every zone's layout renders this, so the app looks like one product across the zones
export async function AppLayout({ current, children }: AppLayoutProps) {
  const session = await requireSession();
  const [user, badges] = await Promise.all([getCurrentUser(), getNavBadges()]);

  return (
    <AppShell
      nav={buildNav(session, badges)}
      current={current}
      homeHref={zonePaths.dashboard}
      // a plain <img>: zones have a basePath, and their image optimizer would look for the file on
      // themselves, while it lives in web-shell's public/brand
      logo={
        <img
          src="/brand/slm-logo-white.png"
          alt="SLM"
          width={70}
          height={26}
          className="h-[26px] w-auto"
        />
      }
      topbarEnd={longDate.format(new Date())}
      user={{ name: user.fullName, email: user.email, role: roleLabel(user.role) }}
      userActions={
        // a plain form: /logout lives in web-shell and works from any zone without JavaScript
        <form method="post" action="/logout">
          <Button type="submit" variant="secondary" size="sm" className="h-9 text-sm">
            <LogoutIcon className="size-4" />
            Log out
          </Button>
        </form>
      }
    >
      {children}
    </AppShell>
  );
}

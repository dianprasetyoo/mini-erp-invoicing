import 'server-only';
import { AppShell, Button } from '@mini-erp/ui';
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

// every zone's layout renders this, so the app looks like one product across the zones
export async function AppLayout({ current, children }: AppLayoutProps) {
  const session = await requireSession();
  const [user, badges] = await Promise.all([getCurrentUser(), getNavBadges()]);

  return (
    <AppShell
      nav={buildNav(session, badges)}
      current={current}
      homeHref={zonePaths.dashboard}
      user={{ name: user.fullName, email: user.email, role: roleLabel(user.role) }}
      userActions={
        // a plain form: /logout lives in web-shell and works from any zone without JavaScript
        <form method="post" action="/logout">
          <Button type="submit" variant="ghost" size="sm">
            Log out
          </Button>
        </form>
      }
    >
      {children}
    </AppShell>
  );
}

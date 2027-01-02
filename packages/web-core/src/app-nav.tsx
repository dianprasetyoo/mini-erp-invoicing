import { Permission } from '@mini-erp/contracts';
import { DocumentIcon, HomeIcon, type NavItem, UsersIcon } from '@mini-erp/ui';
import type { NavBadges } from './nav-badges-types.js';
import { can, type Session } from './permissions.js';
import { zonePaths } from './zones.js';

const items: (NavItem & { permission: Permission })[] = [
  {
    href: zonePaths.dashboard,
    label: 'Dashboard',
    icon: <HomeIcon />,
    permission: Permission.DASHBOARD_READ,
  },
  {
    href: zonePaths.customers,
    label: 'Customers',
    icon: <UsersIcon />,
    permission: Permission.CUSTOMER_READ,
  },
  {
    href: zonePaths.invoices,
    label: 'Invoices',
    icon: <DocumentIcon />,
    permission: Permission.INVOICE_READ,
  },
];

// the same menu in every zone; items the user can't open are left out
export function buildNav(session: Session | null, badges: NavBadges): NavItem[] {
  return items
    .filter((item) => can(session, item.permission))
    .map(({ permission: _permission, ...item }) => {
      if (item.href !== zonePaths.invoices || !badges.overdueInvoices) return item;
      const overdue = badges.overdueInvoices;
      return {
        ...item,
        badge: overdue,
        badgeLabel: `${overdue} overdue ${overdue === 1 ? 'invoice' : 'invoices'}`,
      };
    });
}

// ADMIN -> Admin
export function roleLabel(role: string): string {
  return role.charAt(0).toUpperCase() + role.slice(1).toLowerCase();
}

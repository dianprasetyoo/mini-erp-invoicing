import { cn } from '../../cn.js';
import type { NavItem } from './nav.js';

export interface NavListProps {
  items: NavItem[];
  // href of the item for the page we are on
  current?: string;
}

// plain <a> on purpose: every item may belong to another zone, which needs a full page load
export function NavList({ items, current }: NavListProps) {
  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const active = item.href === current;
        return (
          <li key={item.href}>
            <a
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                active
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900',
              )}
            >
              {item.icon && (
                <span className={active ? 'text-brand-600' : 'text-gray-400'}>{item.icon}</span>
              )}
              <span className="flex-1">{item.label}</span>
              {!!item.badge && (
                <span
                  className={cn(
                    'min-w-5 rounded-full px-1.5 py-0.5 text-center text-xs font-semibold tabular-nums',
                    item.badgeTone === 'gray'
                      ? 'bg-gray-100 text-gray-600'
                      : 'bg-red-100 text-red-700',
                  )}
                >
                  <span aria-hidden>{item.badge > 99 ? '99+' : item.badge}</span>
                  <span className="sr-only">{item.badgeLabel ?? String(item.badge)}</span>
                </span>
              )}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

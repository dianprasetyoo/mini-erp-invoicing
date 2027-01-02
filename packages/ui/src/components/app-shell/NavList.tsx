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
    <ul className="space-y-0.5">
      {items.map((item) => {
        const active = item.href === current;
        return (
          <li key={item.href}>
            <a
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                active
                  ? 'bg-white/10 font-medium text-white'
                  : 'text-brand-200 hover:bg-white/5 hover:text-white',
              )}
            >
              {/* the red stroke from the logo marks where you are */}
              {active && (
                <span
                  aria-hidden
                  className="absolute inset-y-2 -left-3 w-[3px] rounded-r bg-accent-500"
                />
              )}
              {item.icon && (
                <span className={active ? 'text-white' : 'text-brand-300'}>{item.icon}</span>
              )}
              <span className="flex-1">{item.label}</span>
              {!!item.badge && (
                <span
                  className={cn(
                    'min-w-5 rounded px-1.5 py-px text-center text-[11px] font-semibold tabular-nums',
                    item.badgeTone === 'gray'
                      ? 'bg-white/10 text-brand-100'
                      : 'bg-accent-500 text-white',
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

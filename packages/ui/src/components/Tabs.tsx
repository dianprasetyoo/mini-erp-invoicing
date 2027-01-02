import Link from 'next/link';
import { cn } from '../cn.js';

export interface TabItem {
  // compared with `current`, e.g. 'overdue'
  key: string;
  label: string;
  // a URL in the same zone, usually the list with ?status=... and the other filters kept
  href: string;
  count?: number;
  // red for counts that need attention, like overdue
  countTone?: 'gray' | 'red';
}

export interface TabsProps {
  items: TabItem[];
  current: string;
  // what the tabs switch between, read out by screen readers
  label: string;
  className?: string;
}

// tabs are links, so the chosen tab lives in the URL and works in server components
export function Tabs({ items, current, label, className }: TabsProps) {
  return (
    <nav aria-label={label} className={cn('border-b border-gray-200', className)}>
      {/* swipes sideways on small screens; the scrollbar itself is just noise there */}
      <ul className="-mb-px flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((item) => {
          const active = item.key === current;
          return (
            <li key={item.key} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors',
                  active
                    ? 'border-brand-600 text-brand-700'
                    : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700',
                )}
              >
                {item.label}
                {item.count !== undefined && (
                  <span
                    className={cn(
                      'min-w-5 rounded-full px-1.5 py-0.5 text-center text-xs font-semibold tabular-nums',
                      item.countTone === 'red' && item.count > 0
                        ? 'bg-red-100 text-red-700'
                        : active
                          ? 'bg-brand-100 text-brand-700'
                          : 'bg-gray-100 text-gray-600',
                    )}
                  >
                    {item.count}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

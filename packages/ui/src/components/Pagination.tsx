import Link from 'next/link';
import type { MouseEvent } from 'react';
import { cn } from '../cn.js';
import { pageWindow } from './page-window.js';

export interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  // builds the URL of a page, keeping the current filters, e.g. (p) => `?status=SENT&page=${p}`
  hrefFor: (page: number) => string;
  // takes over plain clicks, e.g. to change the URL without a server render; the href still works
  // for opening a page in a new tab
  onNavigate?: (page: number) => void;
  className?: string;
}

const itemClass =
  'inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-sm font-medium';

// plain links, so paging works in server components and the page number lives in the URL
export function Pagination({
  page,
  totalPages,
  total,
  hrefFor,
  onNavigate,
  className,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const handle = (target: number) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (!onNavigate || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0)
      return;
    event.preventDefault();
    onNavigate(target);
  };

  const step = (target: number, label: string, rel: 'prev' | 'next') =>
    target < 1 || target > totalPages ? (
      <span aria-disabled className={cn(itemClass, 'cursor-not-allowed text-gray-300')}>
        {label}
      </span>
    ) : (
      <Link
        href={hrefFor(target)}
        onClick={handle(target)}
        rel={rel}
        className={cn(itemClass, 'text-gray-700 hover:bg-gray-100')}
      >
        {label}
      </Link>
    );

  return (
    <nav
      aria-label="Pagination"
      className={cn('flex flex-wrap items-center justify-between gap-3 px-4 py-3', className)}
    >
      <p className="text-sm text-gray-500">
        Page {page} of {totalPages} · {total} total
      </p>
      <div className="flex items-center gap-1">
        {step(page - 1, 'Previous', 'prev')}
        <span className="hidden items-center gap-1 sm:flex">
          {pageWindow(page, totalPages).map((item, index) =>
            item === 'gap' ? (
              <span key={`gap-${index}`} className={cn(itemClass, 'text-gray-400')}>
                …
              </span>
            ) : (
              <Link
                key={item}
                href={hrefFor(item)}
                onClick={handle(item)}
                aria-current={item === page ? 'page' : undefined}
                className={cn(
                  itemClass,
                  item === page ? 'bg-brand-600 text-white' : 'text-gray-700 hover:bg-gray-100',
                )}
              >
                {item}
              </Link>
            ),
          )}
        </span>
        {step(page + 1, 'Next', 'next')}
      </div>
    </nav>
  );
}

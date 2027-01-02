import type { ComponentProps } from 'react';
import { cn } from '../cn.js';

type Align = 'left' | 'right' | 'center';

const alignClass: Record<Align, string> = {
  left: 'text-left',
  right: 'text-right tabular-nums',
  center: 'text-center',
};

// wide tables scroll sideways on small screens instead of squeezing the columns
export function Table({ className, ...props }: ComponentProps<'table'>) {
  return (
    <div className="overflow-x-auto">
      <table className={cn('w-full border-collapse text-sm', className)} {...props} />
    </div>
  );
}

export function TableHeader({ className, ...props }: ComponentProps<'thead'>) {
  return <thead className={cn('border-b border-gray-200 bg-gray-50', className)} {...props} />;
}

export function TableBody({ className, ...props }: ComponentProps<'tbody'>) {
  return <tbody className={cn('divide-y divide-gray-100', className)} {...props} />;
}

export function TableRow({ className, ...props }: ComponentProps<'tr'>) {
  return <tr className={cn('hover:bg-gray-50/60', className)} {...props} />;
}

export interface TableHeadProps extends ComponentProps<'th'> {
  align?: Align;
}

export function TableHead({ align = 'left', className, ...props }: TableHeadProps) {
  return (
    <th
      scope="col"
      className={cn(
        'px-4 py-2.5 text-xs font-medium tracking-wide whitespace-nowrap text-gray-500 uppercase',
        alignClass[align],
        className,
      )}
      {...props}
    />
  );
}

export interface TableCellProps extends ComponentProps<'td'> {
  // right-aligned cells also get tabular numbers, so amounts line up
  align?: Align;
}

export function TableCell({ align = 'left', className, ...props }: TableCellProps) {
  return <td className={cn('px-4 py-3 text-gray-700', alignClass[align], className)} {...props} />;
}

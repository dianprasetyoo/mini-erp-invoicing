import type { ComponentProps } from 'react';
import { cn } from '../cn.js';
import { controlClass } from './control.js';

export interface TextareaProps extends ComponentProps<'textarea'> {
  invalid?: boolean;
}

export function Textarea({ invalid, rows = 3, className, ...props }: TextareaProps) {
  return (
    <textarea
      rows={rows}
      aria-invalid={invalid || undefined}
      className={cn(controlClass, 'resize-y', className)}
      {...props}
    />
  );
}

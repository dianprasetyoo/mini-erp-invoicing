import type { ComponentProps } from 'react';
import { cn } from '../cn.js';
import { controlClass } from './control.js';

export interface InputProps extends ComponentProps<'input'> {
  invalid?: boolean;
}

export function Input({ invalid, className, ...props }: InputProps) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(controlClass, 'h-10', className)}
      {...props}
    />
  );
}

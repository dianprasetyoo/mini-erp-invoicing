import type { ReactNode } from 'react';
import { cn } from '../cn.js';
import { Label } from './Label.js';

export interface FieldProps {
  label: string;
  // id of the control inside, so clicking the label focuses it
  htmlFor: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
}

// label + control + hint or error; give the control aria-describedby={`${htmlFor}-message`}
export function Field({ label, htmlFor, required, hint, error, className, children }: FieldProps) {
  const message = error ?? hint;
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={htmlFor} required={required}>
        {label}
      </Label>
      {children}
      {message && (
        <p
          id={`${htmlFor}-message`}
          role={error ? 'alert' : undefined}
          className={cn('text-xs', error ? 'text-red-600' : 'text-gray-500')}
        >
          {message}
        </p>
      )}
    </div>
  );
}

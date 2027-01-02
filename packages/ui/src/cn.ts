import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

// later classes win over conflicting earlier ones, so a caller's className can override defaults
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

import { describe, expect, it } from 'vitest';
import { cn } from './cn.js';

describe('cn', () => {
  it('lets a later class override a conflicting one', () => {
    expect(cn('px-3 py-2', 'px-4')).toBe('py-2 px-4');
  });

  it('skips falsy values', () => {
    expect(cn('rounded', false, undefined, { 'font-bold': true, italic: false })).toBe(
      'rounded font-bold',
    );
  });
});

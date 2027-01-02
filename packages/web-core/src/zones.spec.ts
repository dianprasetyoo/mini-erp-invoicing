import { describe, expect, it } from 'vitest';
import { safeNextPath } from './zones.js';

describe('safeNextPath', () => {
  it('keeps our own paths', () => {
    expect(safeNextPath('/invoices?status=SENT')).toBe('/invoices?status=SENT');
  });

  it.each([null, undefined, '', 'https://evil.example', '//evil.example', '/\\evil.example'])(
    'falls back to the dashboard for %s',
    (next) => {
      expect(safeNextPath(next)).toBe('/');
    },
  );
});

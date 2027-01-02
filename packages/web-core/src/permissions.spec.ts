import { describe, expect, it } from 'vitest';
import { can, type Session } from './permissions.js';

const session: Session = {
  userId: 'u1',
  sessionId: 's1',
  role: 'STAFF',
  permissions: ['invoice.read', 'invoice.write'],
  expiresAt: new Date(),
};

describe('can', () => {
  it('is true when the user has every permission asked for', () => {
    expect(can(session, 'invoice.read')).toBe(true);
    expect(can(session, 'invoice.read', 'invoice.write')).toBe(true);
  });

  it('is false when one is missing', () => {
    expect(can(session, 'invoice.read', 'invoice.status.settle')).toBe(false);
  });

  it('is false without a session', () => {
    expect(can(null, 'invoice.read')).toBe(false);
  });
});

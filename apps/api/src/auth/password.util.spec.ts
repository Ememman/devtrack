import * as bcrypt from 'bcryptjs';
import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from './password.util';

describe('password.util (scrypt + transparent bcrypt rehash)', () => {
  it('hashes and verifies passwords with scrypt without needing rehash', async () => {
    const hash = await hashPassword('DevTrack!2026Strong');
    expect(hash.startsWith('scrypt$')).toBe(true);

    const ok = await verifyPassword('DevTrack!2026Strong', hash);
    expect(ok).toEqual({ valid: true, needsRehash: false });

    const bad = await verifyPassword('WrongPassword!1', hash);
    expect(bad).toEqual({ valid: false, needsRehash: false });
  });

  it('verifies legacy bcryptjs hashes and flags needsRehash = true', async () => {
    const legacyHash = await bcrypt.hash('LegacyPass123!', 8);
    const ok = await verifyPassword('LegacyPass123!', legacyHash);
    expect(ok).toEqual({ valid: true, needsRehash: true });

    const bad = await verifyPassword('Nope123!', legacyHash);
    expect(bad).toEqual({ valid: false, needsRehash: false });
  });
});

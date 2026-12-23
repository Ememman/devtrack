import { createHash, generateKeyPairSync, type KeyObject, sign } from 'crypto';
import { describe, expect, it } from 'vitest';
import { generateWebAuthnChallenge, verifyWebAuthnAssertion } from './passkey.util';

function buildSignedAssertion(opts: {
  privateKey: KeyObject;
  rpId: string;
  origin: string;
  challenge: string;
  signCount: number;
  flags?: number;
}) {
  const clientDataObj = {
    type: 'webauthn.get',
    challenge: opts.challenge,
    origin: opts.origin,
  };
  const rawClientData = Buffer.from(JSON.stringify(clientDataObj), 'utf8');
  const rpIdHash = createHash('sha256').update(opts.rpId, 'utf8').digest();
  const flagsBuf = Buffer.from([opts.flags ?? 0x05]); // UP + UV
  const counterBuf = Buffer.alloc(4);
  counterBuf.writeUInt32BE(opts.signCount, 0);
  const authData = Buffer.concat([rpIdHash, flagsBuf, counterBuf]);

  const clientDataHash = createHash('sha256').update(rawClientData).digest();
  const sig = sign('sha256', Buffer.concat([authData, clientDataHash]), opts.privateKey);

  return {
    clientDataJSON: rawClientData.toString('base64url'),
    authenticatorData: authData.toString('base64url'),
    signature: sig.toString('base64url'),
  };
}

describe('Passkey / WebAuthn cryptographic verification (ES256 P-256)', () => {
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const publicKeySpki = (publicKey.export({ format: 'der', type: 'spki' }) as Buffer).toString(
    'base64url',
  );
  const rpId = 'devtrack-dun-gamma.vercel.app';
  const origin = 'https://devtrack-dun-gamma.vercel.app';

  it('verifies a valid P-256 WebAuthn assertion and advances signCount', () => {
    const challenge = generateWebAuthnChallenge();
    const assertion = buildSignedAssertion({
      privateKey,
      rpId,
      origin,
      challenge,
      signCount: 5,
    });

    const result = verifyWebAuthnAssertion({
      ...assertion,
      publicKeySpki,
      expectedChallenge: challenge,
      expectedRpId: rpId,
      allowedOrigins: [origin],
      previousCounter: 4,
    });

    expect(result).toEqual({ valid: true, newCounter: 5 });
  });

  it('rejects assertions with wrong origin, wrong challenge, or signCount regression (cloned key)', () => {
    const challenge = generateWebAuthnChallenge();
    const assertion = buildSignedAssertion({
      privateKey,
      rpId,
      origin,
      challenge,
      signCount: 3,
    });

    const badOrigin = verifyWebAuthnAssertion({
      ...assertion,
      publicKeySpki,
      expectedChallenge: challenge,
      expectedRpId: rpId,
      allowedOrigins: ['https://other.example.com'],
      previousCounter: 0,
    });
    expect(badOrigin.valid).toBe(false);

    const badChallenge = verifyWebAuthnAssertion({
      ...assertion,
      publicKeySpki,
      expectedChallenge: 'wrong-challenge',
      expectedRpId: rpId,
      allowedOrigins: [origin],
      previousCounter: 0,
    });
    expect(badChallenge.valid).toBe(false);

    const clonedKey = verifyWebAuthnAssertion({
      ...assertion,
      publicKeySpki,
      expectedChallenge: challenge,
      expectedRpId: rpId,
      allowedOrigins: [origin],
      previousCounter: 3, // signCount 3 <= previousCounter 3 -> cloned!
    });
    expect(clonedKey.valid).toBe(false);
    expect(clonedKey.reason).toContain('cloned');
  });
});

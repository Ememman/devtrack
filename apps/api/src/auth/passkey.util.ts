import { createHash, createPublicKey, randomBytes, verify } from 'crypto';

export function generateWebAuthnChallenge(): string {
  return randomBytes(32).toString('base64url');
}

export function fromBase64Url(input: string): Buffer {
  return Buffer.from(input, 'base64url');
}

export interface ParsedAuthenticatorData {
  rpIdHash: Buffer;
  flags: number;
  userPresent: boolean;
  userVerified: boolean;
  signCount: number;
}

export function parseAuthenticatorData(authData: Buffer): ParsedAuthenticatorData {
  if (authData.length < 37) {
    throw new Error('Invalid authenticatorData length');
  }
  const rpIdHash = authData.subarray(0, 32);
  const flags = authData[32];
  const signCount = authData.readUInt32BE(33);
  return {
    rpIdHash,
    flags,
    userPresent: Boolean(flags & 0x01),
    userVerified: Boolean(flags & 0x04),
    signCount,
  };
}

export interface VerifyClientDataParams {
  clientDataJSON: string; // base64url
  expectedType: 'webauthn.create' | 'webauthn.get';
  expectedChallenge: string;
  allowedOrigins: string[];
}

export function verifyClientDataJson(params: VerifyClientDataParams): {
  rawClientData: Buffer;
  origin: string;
} {
  const rawClientData = fromBase64Url(params.clientDataJSON);
  const parsed = JSON.parse(rawClientData.toString('utf8')) as {
    type?: string;
    challenge?: string;
    origin?: string;
  };

  if (parsed.type !== params.expectedType) {
    throw new Error(`Unexpected WebAuthn clientData type: ${parsed.type ?? 'missing'}`);
  }
  if (parsed.challenge !== params.expectedChallenge) {
    throw new Error('WebAuthn challenge mismatch');
  }
  const normalizedOrigin = (parsed.origin ?? '').replace(/\/+$/, '');
  const allowed = new Set(params.allowedOrigins.map((o) => o.trim().replace(/\/+$/, '')));
  if (!normalizedOrigin || !allowed.has(normalizedOrigin)) {
    throw new Error(`WebAuthn origin not allowed: ${normalizedOrigin}`);
  }

  return { rawClientData, origin: normalizedOrigin };
}

export function verifyRpIdHash(rpIdHash: Buffer, expectedRpId: string): boolean {
  const expectedHash = createHash('sha256').update(expectedRpId, 'utf8').digest();
  return rpIdHash.length === expectedHash.length && rpIdHash.equals(expectedHash);
}

export interface VerifyAssertionParams {
  clientDataJSON: string; // base64url
  authenticatorData: string; // base64url
  signature: string; // base64url
  publicKeySpki: string; // base64url DER SPKI
  expectedChallenge: string;
  expectedRpId: string;
  allowedOrigins: string[];
  previousCounter: number;
}

export function verifyWebAuthnAssertion(params: VerifyAssertionParams): {
  valid: boolean;
  newCounter: number;
  reason?: string;
} {
  try {
    const { rawClientData } = verifyClientDataJson({
      clientDataJSON: params.clientDataJSON,
      expectedType: 'webauthn.get',
      expectedChallenge: params.expectedChallenge,
      allowedOrigins: params.allowedOrigins,
    });

    const authDataBuf = fromBase64Url(params.authenticatorData);
    const parsedAuth = parseAuthenticatorData(authDataBuf);

    if (!verifyRpIdHash(parsedAuth.rpIdHash, params.expectedRpId)) {
      return { valid: false, newCounter: params.previousCounter, reason: 'rpIdHash mismatch' };
    }
    if (!parsedAuth.userPresent) {
      return { valid: false, newCounter: params.previousCounter, reason: 'User presence flag missing' };
    }

    // Anti-cloning check per WebAuthn Level 2 §7.2 step 21
    if (
      (parsedAuth.signCount > 0 || params.previousCounter > 0) &&
      parsedAuth.signCount <= params.previousCounter
    ) {
      return {
        valid: false,
        newCounter: params.previousCounter,
        reason: 'Authenticator signCount regression (possible cloned credential)',
      };
    }

    const clientDataHash = createHash('sha256').update(rawClientData).digest();
    const signedPayload = Buffer.concat([authDataBuf, clientDataHash]);
    const signatureBuf = fromBase64Url(params.signature);

    const keyObj = createPublicKey({
      key: fromBase64Url(params.publicKeySpki),
      format: 'der',
      type: 'spki',
    });

    const ok = verify('sha256', signedPayload, keyObj, signatureBuf);
    if (!ok) {
      return { valid: false, newCounter: params.previousCounter, reason: 'Invalid cryptographic signature' };
    }

    return { valid: true, newCounter: parsedAuth.signCount };
  } catch (err) {
    return {
      valid: false,
      newCounter: params.previousCounter,
      reason: err instanceof Error ? err.message : 'Verification error',
    };
  }
}

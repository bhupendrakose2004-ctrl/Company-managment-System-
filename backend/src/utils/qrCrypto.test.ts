import { describe, expect, it } from 'vitest';
import {
  buildCardQrToken,
  generateQrNonce,
  hashQrToken,
  verifySignedQrToken,
} from './qrCrypto';

describe('QR Cryptographic Token Security', () => {
  it('signs and verifies a valid employee ID token deterministically', () => {
    const issuedAt = new Date('2026-01-01T00:00:00Z');
    const expiresAt = new Date('2028-01-01T00:00:00Z');
    const nonce = generateQrNonce();

    const token1 = buildCardQrToken({
      cardNumber: 'NC-ID-2026-0001',
      employeeCode: 'EMP-2026-0001',
      qrNonce: nonce,
      issuedAt,
      expiresAt,
    });

    const token2 = buildCardQrToken({
      cardNumber: 'NC-ID-2026-0001',
      employeeCode: 'EMP-2026-0001',
      qrNonce: nonce,
      issuedAt,
      expiresAt,
    });

    expect(token1).toBe(token2);
    expect(hashQrToken(token1)).toBe(hashQrToken(token2));

    const result = verifySignedQrToken(token1);
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.payload.cn).toBe('NC-ID-2026-0001');
      expect(result.payload.ec).toBe('EMP-2026-0001');
      expect(result.payload.n).toBe(nonce);
    }
  });

  it('rejects tampered payloads or invalid signatures', () => {
    const issuedAt = new Date('2026-01-01T00:00:00Z');
    const expiresAt = new Date('2028-01-01T00:00:00Z');
    const token = buildCardQrToken({
      cardNumber: 'NC-ID-2026-0001',
      employeeCode: 'EMP-2026-0001',
      qrNonce: generateQrNonce(),
      issuedAt,
      expiresAt,
    });

    const [payload, sig] = token.split('.');
    const tamperedPayload = Buffer.from(
      JSON.stringify({
        cn: 'NC-ID-2026-9999',
        ec: 'EMP-2026-0001',
        n: 'fake',
        iat: 1,
        exp: 9999999999,
      })
    ).toString('base64url');

    expect(verifySignedQrToken(`${tamperedPayload}.${sig}`).valid).toBe(false);
    expect(verifySignedQrToken(`${payload}.invalid-sig`).valid).toBe(false);
    expect(verifySignedQrToken('not-a-valid-token').valid).toBe(false);
  });
});

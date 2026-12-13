import crypto from 'crypto';
import { env } from '../config/env';

export interface QrTokenPayload {
  /** Unique corporate card number, e.g. NC-ID-2026-0001 */
  cn: string;
  /** Employee corporate code, e.g. EMP-2026-0001 */
  ec: string;
  /** Card-specific cryptographic nonce */
  n: string;
  /** Issued at (unix seconds) */
  iat: number;
  /** Expires at (unix seconds) */
  exp: number;
}

export function generateQrNonce(): string {
  return crypto.randomBytes(16).toString('hex');
}

export function hashQrToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function signPayload(encodedPayload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(encodedPayload).digest('base64url');
}

export function createSignedQrToken(
  payload: QrTokenPayload,
  secret: string = env.QR_HMAC_SECRET
): string {
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signPayload(encodedPayload, secret);
  return `${encodedPayload}.${signature}`;
}

export function verifySignedQrToken(
  token: string,
  secret: string = env.QR_HMAC_SECRET
): { valid: true; payload: QrTokenPayload } | { valid: false; reason: string } {
  if (!token || typeof token !== 'string') {
    return { valid: false, reason: 'Empty or invalid QR token format' };
  }

  const parts = token.trim().split('.');
  if (parts.length !== 2) {
    return { valid: false, reason: 'Malformed QR verification token' };
  }

  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) {
    return { valid: false, reason: 'Incomplete QR verification token' };
  }

  const expectedSig = signPayload(encodedPayload, secret);
  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');

  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return { valid: false, reason: 'Cryptographic signature verification failed' };
  }

  try {
    const json = Buffer.from(encodedPayload, 'base64url').toString('utf8');
    const parsed = JSON.parse(json) as Partial<QrTokenPayload>;
    if (!parsed.cn || !parsed.ec || !parsed.n || !parsed.iat || !parsed.exp) {
      return { valid: false, reason: 'Missing claims in QR token payload' };
    }
    return { valid: true, payload: parsed as QrTokenPayload };
  } catch {
    return { valid: false, reason: 'Corrupted QR token payload' };
  }
}

export function buildVerificationUrl(token: string, frontendUrl: string = env.FRONTEND_URL): string {
  const base = frontendUrl.replace(/\/+$/, '');
  return `${base}/verify/${encodeURIComponent(token)}`;
}

export function buildCardQrToken(params: {
  cardNumber: string;
  employeeCode: string;
  qrNonce: string;
  issuedAt: Date;
  expiresAt: Date;
}): string {
  return createSignedQrToken({
    cn: params.cardNumber,
    ec: params.employeeCode,
    n: params.qrNonce,
    iat: Math.floor(params.issuedAt.getTime() / 1000),
    exp: Math.floor(params.expiresAt.getTime() / 1000),
  });
}

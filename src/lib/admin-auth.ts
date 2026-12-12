import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { getAdminSecret } from '@/lib/project-store';

// Two ways in: an email address and a short number. Both are kept as SHA-256
// hashes, server side only, so neither value is in the code or in the browser.
const EMAIL_HASH =
  (process.env.ADMIN_EMAIL_HASH ||
    '5938a33ed40863eb637961b21c453fdbcddc90b5229f968d1e0c6c3d139afaab').toLowerCase();

const CODE_HASH =
  (process.env.ADMIN_CODE_HASH ||
    '1eabdd53b17d5882718eab37d7f7fc95aaa636af8236e8900f6f47296306ebf4').toLowerCase();

const COOKIE_NAME = 'hub_admin';
const COOKIE_MAX_AGE = 60 * 60 * 8;

export type SignInKind = 'email' | 'code' | null;

const sameHash = (a: string, b: string) => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};

// Which way in the text matches, if any. The email shows the word DOBBER on the
// admin page. The number only opens the page.
export function signInKind(input: string): SignInKind {
  const hash = createHash('sha256').update(input.trim().toLowerCase()).digest('hex');
  if (sameHash(hash, EMAIL_HASH)) return 'email';
  if (sameHash(hash, CODE_HASH)) return 'code';
  return null;
}

export function emailMatches(email: string): boolean {
  return signInKind(email) !== null;
}

// The key for the cookie and the token. It comes from the store. If the store is
// down, a key for this server process is used, so a store problem never blocks
// sign-in. Set ADMIN_SECRET to use a fixed key instead.
let processKey: string | null = null;

async function sessionKey(): Promise<string> {
  if (process.env.ADMIN_SECRET) return process.env.ADMIN_SECRET;

  try {
    return await getAdminSecret();
  } catch {
    if (!processKey) processKey = randomUUID();
    return processKey;
  }
}

async function sessionValue(): Promise<string> {
  const secret = await sessionKey();
  return createHmac('sha256', secret).update('heggiehub-admin').digest('hex');
}

export async function startSession(): Promise<string> {
  const value = await sessionValue();
  const jar = await cookies();
  jar.set(COOKIE_NAME, value, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: COOKIE_MAX_AGE,
    secure: process.env.NODE_ENV === 'production',
  });
  return value;
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

async function valueMatches(value: string | null | undefined): Promise<boolean> {
  if (!value) return false;

  let expected: string;
  try {
    expected = await sessionValue();
  } catch {
    return false;
  }

  const given = Buffer.from(value);
  const want = Buffer.from(expected);
  return given.length === want.length && timingSafeEqual(given, want);
}

export async function isAdmin(): Promise<boolean> {
  return valueMatches((await cookies()).get(COOKIE_NAME)?.value);
}

// Same check for a request. The header carries the token the admin page keeps,
// which protects a page inside a frame where the cookie is dropped.
export async function isAdminRequest(request: Request): Promise<boolean> {
  if (await valueMatches(request.headers.get('x-admin-token'))) return true;
  return isAdmin();
}

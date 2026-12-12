import { NextResponse } from 'next/server';
import { endSession } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST() {
  try {
    await endSession();
  } catch {
    // The cookie may already be gone. The page clears its own token.
  }

  return NextResponse.json({ ok: true });
}

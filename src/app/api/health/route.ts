import { NextResponse } from 'next/server';
import { getEntriesWithStatus } from '@/lib/project-store';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// A quick check of the site itself. It reports where the list comes from and
// whether the store answered, so a slow store is visible without guessing.
// It never shows entries, values or error text.
export async function GET() {
  const started = Date.now();
  const { entries, storage, storeError } = await getEntriesWithStatus();

  return NextResponse.json({
    ok: true,
    storage,
    storeReachable: storeError === null,
    entries: entries.length,
    ms: Date.now() - started,
  });
}

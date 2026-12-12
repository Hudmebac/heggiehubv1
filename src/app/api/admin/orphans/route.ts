import { NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/admin-auth';
import { getEntriesWithStatus } from '@/lib/project-store';
import { deleteShot, listShotKeys, ORPHAN_GRACE_MS, uploadedAt } from '@/lib/shot-store';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Find uploaded screenshots that no entry uses.
// The list is built here every time, from the entries and the store. The browser
// never sends a file name, so it cannot ask for a picture that is in use.
type Found =
  | { ok: true; orphans: { key: string; url: string }[]; tooNew: number }
  | { ok: false; error: string; status: number };

async function findOrphans(): Promise<Found> {
  const { entries, storeError } = await getEntriesWithStatus();

  // With a broken store the list is only the seed copy. Every upload would look
  // unused, so stop here instead of deleting good files.
  if (storeError) {
    return {
      ok: false,
      error: 'The entry list could not be read, so no file was touched.',
      status: 503,
    };
  }

  const used = new Set<string>();
  for (const entry of entries) {
    if (!Array.isArray(entry.shots)) continue;
    for (const shot of entry.shots) used.add(shot);
  }

  const now = Date.now();
  const orphans: { key: string; url: string }[] = [];
  let tooNew = 0;

  for (const key of await listShotKeys()) {
    const url = `/api/shots/${key}`;
    if (used.has(url)) continue;

    const at = uploadedAt(key);
    if (at === null || now - at < ORPHAN_GRACE_MS) {
      tooNew += 1;
      continue;
    }

    orphans.push({ key, url });
  }

  return { ok: true, orphans, tooNew };
}

export async function GET(request: Request) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
  }

  const found = await findOrphans();
  if (!found.ok) {
    return NextResponse.json({ error: found.error }, { status: found.status });
  }

  return NextResponse.json({ orphans: found.orphans, tooNew: found.tooNew });
}

export async function DELETE(request: Request) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: 'Not signed in.' }, { status: 401 });
  }

  const found = await findOrphans();
  if (!found.ok) {
    return NextResponse.json({ saved: false, error: found.error }, { status: found.status });
  }

  let deleted = 0;
  let failed = 0;

  for (const orphan of found.orphans) {
    if (await deleteShot(orphan.key)) {
      deleted += 1;
    } else {
      failed += 1;
    }
  }

  return NextResponse.json({
    saved: failed === 0,
    deleted,
    failed,
    tooNew: found.tooNew,
    ...(failed > 0 ? { error: `${failed} file(s) could not be deleted.` } : {}),
  });
}
